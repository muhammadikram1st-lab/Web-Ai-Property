"""
Geospatial POI Reference Network & Spatial KNN-10 Engine for DKI Jakarta
========================================================================
Powered by real empirical datasets from Penelitian Muhammad Ikram (41523010113):
- 11,267 clean POI points across 12 categories (data_poi_jakarta.csv)
- Real-time OSRM Driving Table API routing (Top-5 candidates per category)
  with Haversine x 1.25 fallback only if OSRM is unreachable
- Real Spatial KNN-10 reference from 6,089 training houses (spatial_knn_reference.csv)
- Empirical per-kecamatan median Rp/m² from model_metadata.json (Percobaan ke-5)
"""

import json
import math
import os
import numpy as np
import pandas as pd
import requests
from sklearn.neighbors import BallTree

POI_CATALOG_METADATA = [
    {"no": 1, "key": "sekolah", "ikram_cat": "sekolah_kampus", "name": "Sekolah dan Kampus", "source": "OpenStreetMap (Overpass & Nominatim)", "total_points": 5638},
    {"no": 2, "key": "rs", "ikram_cat": "rumah_sakit", "name": "Rumah Sakit, Klinik, dan Puskesmas", "source": "OpenStreetMap + Satu Data DKI Jakarta", "total_points": 2323},
    {"no": 3, "key": "air", "ikram_cat": "sungai_danau", "name": "Sungai dan Danau (Hidrografi)", "source": "OpenStreetMap (Overpass & Nominatim)", "total_points": 1073},
    {"no": 4, "key": "spbu", "ikram_cat": "spbu", "name": "SPBU", "source": "OpenStreetMap (Overpass & Nominatim)", "total_points": 734},
    {"no": 5, "key": "mall", "ikram_cat": "mall_pasar", "name": "Mall dan Pasar Besar", "source": "OpenStreetMap (Overpass & Nominatim)", "total_points": 638},
    {"no": 6, "key": "tol", "ikram_cat": "gerbang_tol", "name": "Gerbang Tol", "source": "OpenStreetMap (Overpass & Nominatim)", "total_points": 306},
    {"no": 7, "key": "transjakarta", "ikram_cat": "halte_transjakarta", "name": "Halte TransJakarta", "source": "Satu Data DKI Jakarta", "total_points": 269},
    {"no": 8, "key": "banjir", "ikram_cat": "titik_banjir", "name": "Titik Rawan Bencana Banjir", "source": "Satu Data DKI Jakarta", "total_points": 154},
    {"no": 9, "key": "krl", "ikram_cat": "stasiun_krl", "name": "Stasiun KRL Commuter Line", "source": "OpenStreetMap", "total_points": 85},
    {"no": 10, "key": "lrt", "ikram_cat": "stasiun_lrt", "name": "Stasiun LRT", "source": "OpenStreetMap", "total_points": 32},
    {"no": 11, "key": "mrt", "ikram_cat": "stasiun_mrt", "name": "Stasiun MRT", "source": "Satu Data DKI Jakarta", "total_points": 13},
    {"no": 12, "key": "bandara", "ikram_cat": "bandara", "name": "Bandara (Soekarno-Hatta & Halim)", "source": "Koordinat Resmi", "total_points": 2},
]

POI_KEYS_12 = [item["key"] for item in POI_CATALOG_METADATA]
SHORT_TO_IKRAM_CAT = {item["key"]: item["ikram_cat"] for item in POI_CATALOG_METADATA}
IKRAM_TO_SHORT_KEY = {item["ikram_cat"]: item["key"] for item in POI_CATALOG_METADATA}

OSRM_TABLE_URL = "http://router.project-osrm.org/table/v1/driving/{coords}?sources=0&annotations=distance"
TOP_K_OSRM = 5
RADII_KM = (1, 3, 5)
K_NEIGHBORS = 10

_APP_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IKRAM_V5_DIR = os.path.join(_APP_DIR, "models", "ikram_v5")
POI_CSV_PATH = os.path.join(IKRAM_V5_DIR, "data_poi_jakarta.csv")
KNN_REF_CSV_PATH = os.path.join(IKRAM_V5_DIR, "spatial_knn_reference.csv")
META_JSON_PATH = os.path.join(IKRAM_V5_DIR, "model_metadata.json")


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2) ** 2
    )
    return r * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


class RealPOINetworkEngine:
    def __init__(self):
        self.poi_arrays = {}
        self.total_points = 0
        self._load_poi_csv()

    def _load_poi_csv(self):
        if not os.path.exists(POI_CSV_PATH):
            print(f"[RealPOINetworkEngine] WARNING: {POI_CSV_PATH} not found!")
            return
        df_poi = pd.read_csv(POI_CSV_PATH)
        self.total_points = len(df_poi)
        for cat in sorted(df_poi["kategori"].unique()):
            sub = df_poi[df_poi["kategori"] == cat].reset_index(drop=True)
            self.poi_arrays[cat] = {
                "lat": sub["latitude"].values.astype(np.float64),
                "lon": sub["longitude"].values.astype(np.float64),
                "lat_rad": np.radians(sub["latitude"].values.astype(np.float64)),
                "lon_rad": np.radians(sub["longitude"].values.astype(np.float64)),
                "nama": sub["nama"].astype(str).values,
            }
        print(f"[RealPOINetworkEngine] Loaded {self.total_points} real Jakarta POI points across {len(self.poi_arrays)} categories.")

    def compute(self, lat: float, lon: float, allow_osrm: bool = True) -> tuple[dict, dict, bool]:
        h_lat_rad = math.radians(lat)
        h_lon_rad = math.radians(lon)

        result = {}
        nearest_info = {}
        dest_coords = []
        cat_slices = {}
        fallback = {}

        for short_key in POI_KEYS_12:
            cat = SHORT_TO_IKRAM_CAT[short_key]
            arr = self.poi_arrays.get(cat)
            if arr is None or len(arr["lat"]) == 0:
                result[f"osrm_{short_key}_km"] = 5.0
                result[f"jarak_terdekat_{cat}_km"] = 5.0
                for r in RADII_KM:
                    result[f"dens_{short_key}_{r}km"] = 0
                    result[f"jumlah_{cat}_{r}km"] = 0
                nearest_info[short_key] = {"nama": "-", "jarak_km": 5.0}
                continue

            dlat = arr["lat_rad"] - h_lat_rad
            dlon = arr["lon_rad"] - h_lon_rad
            a = np.sin(dlat / 2.0) ** 2 + math.cos(h_lat_rad) * np.cos(arr["lat_rad"]) * np.sin(dlon / 2.0) ** 2
            dist_km = 2.0 * 6371.0 * np.arcsin(np.sqrt(np.clip(a, 0.0, 1.0)))

            # Exact multi-radius facility counts (1km, 3km, 5km)
            for r in RADII_KM:
                cnt = int((dist_km <= r).sum())
                result[f"dens_{short_key}_{r}km"] = cnt
                result[f"jumlah_{cat}_{r}km"] = cnt

            # Top-5 nearest candidates for real OSRM driving route distance
            k = min(TOP_K_OSRM, len(dist_km))
            top_idx = np.argpartition(dist_km, k - 1)[:k]
            top_idx = top_idx[np.argsort(dist_km[top_idx])]

            start_i = len(dest_coords) + 1
            for i in top_idx:
                dest_coords.append(f"{arr['lon'][i]},{arr['lat'][i]}")
            cat_slices[short_key] = (cat, start_i, start_i + k, top_idx)
            fallback[short_key] = (round(float(dist_km[top_idx[0]]) * 1.25, 3), str(arr["nama"][top_idx[0]]))

        osrm_used = False
        if allow_osrm and dest_coords:
            url = OSRM_TABLE_URL.format(coords=";".join([f"{lon},{lat}"] + dest_coords))
            try:
                resp = requests.get(url, timeout=6)
                if resp.status_code == 200:
                    distances = resp.json().get("distances", [[]])[0]
                    if len(distances) == len(dest_coords) + 1:
                        for short_key, (cat, s, e, top_idx) in cat_slices.items():
                            seg = distances[s:e]
                            valid = [(d, pos) for pos, d in enumerate(seg) if d is not None]
                            if valid:
                                best_m, best_pos = min(valid, key=lambda x: x[0])
                                best_km = round(best_m / 1000.0, 3)
                                best_name = str(self.poi_arrays[cat]["nama"][top_idx[best_pos]])
                            else:
                                best_km, best_name = fallback[short_key]
                            result[f"osrm_{short_key}_km"] = round(best_km, 2)
                            result[f"jarak_terdekat_{cat}_km"] = best_km
                            nearest_info[short_key] = {"nama": best_name, "jarak_km": round(best_km, 2)}
                        osrm_used = True
            except Exception as e:
                print(f"[RealPOINetworkEngine] OSRM timeout/error (using Haversine x1.25 fallback): {e}")

        if not osrm_used:
            for short_key, (cat, _, _, _) in cat_slices.items():
                best_km, best_name = fallback[short_key]
                result[f"osrm_{short_key}_km"] = round(best_km, 2)
                result[f"jarak_terdekat_{cat}_km"] = best_km
                nearest_info[short_key] = {"nama": best_name, "jarak_km": round(best_km, 2)}

        return result, nearest_info, osrm_used


poi_engine = RealPOINetworkEngine()


def compute_12_poi_distances_and_36_densities(lat: float, lon: float, allow_osrm: bool = True) -> dict:
    """Backward-compatible wrapper returning combined OSRM 12 distances + 36 radius counts + metadata."""
    result, nearest_info, osrm_used = poi_engine.compute(lat, lon, allow_osrm=allow_osrm)
    result["_nearest_info"] = nearest_info
    result["_osrm_used"] = osrm_used
    return result


class SpatialMarketReferenceEngine:
    """
    Computes Variabel 17 & 18 directly from Ikram's Percobaan ke-5 training reference:
    - Variabel 17: Median Harga per m² Kecamatan (model_metadata.json)
    - Variabel 18: Spatial KNN-10 Mean & Median Rp/m² (spatial_knn_reference.csv, 6,089 houses)
    """

    def __init__(self):
        self.knn_tree = None
        self.knn_m2_vals = None
        self.district_medians = {}
        self.district_medians_lower = {}
        self.global_median_ppm2 = 27_083_333.0
        self._load_references()

    def _load_references(self):
        if os.path.exists(META_JSON_PATH):
            try:
                with open(META_JSON_PATH, "r", encoding="utf-8") as f:
                    meta = json.load(f)
                self.district_medians = meta.get("kecamatan_median_m2", {})
                self.district_medians_lower = {k.lower(): float(v) for k, v in self.district_medians.items()}
                self.global_median_ppm2 = float(meta.get("global_median_m2", self.global_median_ppm2))
            except Exception as e:
                print(f"[SpatialMarketReferenceEngine] Warning loading model_metadata.json: {e}")

        if os.path.exists(KNN_REF_CSV_PATH):
            try:
                df_knn = pd.read_csv(KNN_REF_CSV_PATH)
                coords_rad = np.radians(df_knn[["latitude", "longitude"]].values.astype(np.float64))
                self.knn_tree = BallTree(coords_rad, metric="haversine")
                self.knn_m2_vals = df_knn["harga_per_m2"].values.astype(np.float64)
                print(f"[SpatialMarketReferenceEngine] Loaded Spatial KNN-10 BallTree with {len(df_knn)} real training houses.")
            except Exception as e:
                print(f"[SpatialMarketReferenceEngine] Warning loading spatial_knn_reference.csv: {e}")

    def query_spatial_references(
        self,
        lat: float,
        lon: float,
        district_name: str,
        exclude_external_id: str | None = None,
    ) -> dict:
        dkey = (district_name or "").strip().lower()
        dist_median = self.district_medians_lower.get(dkey)
        if dist_median is None and dkey:
            for k, v in self.district_medians_lower.items():
                if k in dkey or dkey in k:
                    dist_median = v
                    break

        if self.knn_tree is None or self.knn_m2_vals is None:
            fallback = dist_median if dist_median is not None else self.global_median_ppm2
            return {
                "district_median_ppm2": int(round(fallback)),
                "knn10_mean_ppm2": int(round(fallback)),
                "knn10_median_ppm2": int(round(fallback)),
                "knn10_avg_dist_km": 1.0,
            }

        pt_rad = np.radians([[lat, lon]])
        dists_rad, idx_nbr = self.knn_tree.query(pt_rad, k=K_NEIGHBORS)
        nbr_m2 = self.knn_m2_vals[idx_nbr[0]]
        avg_dist_km = float(np.mean(dists_rad[0]) * 6371.0)

        knn10_mean = float(np.mean(nbr_m2))
        knn10_median = float(np.median(nbr_m2))
        final_dist_median = dist_median if dist_median is not None else self.global_median_ppm2

        return {
            "district_median_ppm2": int(round(final_dist_median)),
            "knn10_mean_ppm2": int(round(knn10_mean)),
            "knn10_median_ppm2": int(round(knn10_median)),
            "knn10_avg_dist_km": round(avg_dist_km, 2),
        }


spatial_ref_engine = SpatialMarketReferenceEngine()
