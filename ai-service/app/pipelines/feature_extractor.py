import math
import numpy as np
from app.pipelines.poi_network import (
    POI_KEYS_12,
    SHORT_TO_IKRAM_CAT,
    compute_12_poi_distances_and_36_densities,
    spatial_ref_engine,
)

DISTRICT_TO_CITY_MAP = {
    # Jakarta Selatan
    "tebet": "Jakarta Selatan",
    "kebayoran baru": "Jakarta Selatan",
    "kebayoran lama": "Jakarta Selatan",
    "cilandak": "Jakarta Selatan",
    "mampang prapatan": "Jakarta Selatan",
    "pasar minggu": "Jakarta Selatan",
    "setiabudi": "Jakarta Selatan",
    "pancoran": "Jakarta Selatan",
    "jagakarsa": "Jakarta Selatan",
    "pesanggrahan": "Jakarta Selatan",
    # Jakarta Pusat
    "menteng": "Jakarta Pusat",
    "tanah abang": "Jakarta Pusat",
    "gambir": "Jakarta Pusat",
    "senen": "Jakarta Pusat",
    "cempaka putih": "Jakarta Pusat",
    "kemayoran": "Jakarta Pusat",
    "sawah besar": "Jakarta Pusat",
    "johar baru": "Jakarta Pusat",
    # Jakarta Barat
    "kebon jeruk": "Jakarta Barat",
    "kembangan": "Jakarta Barat",
    "palmerah": "Jakarta Barat",
    "grogol petamburan": "Jakarta Barat",
    "tambora": "Jakarta Barat",
    "taman sari": "Jakarta Barat",
    "cengkareng": "Jakarta Barat",
    "kalideres": "Jakarta Barat",
    # Jakarta Timur
    "matraman": "Jakarta Timur",
    "jatinegara": "Jakarta Timur",
    "duren sawit": "Jakarta Timur",
    "kramat jati": "Jakarta Timur",
    "makasar": "Jakarta Timur",
    "pasar rebo": "Jakarta Timur",
    "ciracas": "Jakarta Timur",
    "cipayung": "Jakarta Timur",
    "cakung": "Jakarta Timur",
    "pulo gadung": "Jakarta Timur",
    # Jakarta Utara
    "kelapa gading": "Jakarta Utara",
    "tanjung priok": "Jakarta Utara",
    "koja": "Jakarta Utara",
    "pademangan": "Jakarta Utara",
    "penjaringan": "Jakarta Utara",
    "cilincing": "Jakarta Utara",
}


def resolve_city(kecamatan: str, kota: str | None = None) -> str:
    if kota and str(kota).strip():
        return str(kota).strip()
    key = (kecamatan or "").strip().lower()
    if key in DISTRICT_TO_CITY_MAP:
        return DISTRICT_TO_CITY_MAP[key]
    for k, city in DISTRICT_TO_CITY_MAP.items():
        if k in key or key in k:
            return city
    return "Jakarta Selatan"


def _reload_spatial_reference_if_supported() -> None:
    spatial_ref_engine._load_references()


def extract_features(
    spesifikasi: dict,
    lokasi: dict,
    exclude_external_id: str | None = None,
    allow_osrm: bool = True,
) -> dict:
    """
    Extracts all 68 features required by Ikram's Percobaan ke-5 XGBoost model
    plus compatibility fields for Kia's KNN Risk Classifier and Frontend UI.
    """
    kecamatan = str(lokasi.get("kecamatan", "Tebet")).strip()
    kota = resolve_city(kecamatan, lokasi.get("kota"))
    latitude = float(lokasi.get("latitude", spesifikasi.get("latitude", -6.2297)))
    longitude = float(lokasi.get("longitude", spesifikasi.get("longitude", 106.8582)))

    # Physical attributes
    luas_tanah = max(15.0, float(spesifikasi.get("luas_tanah", 100)))
    luas_bangunan = max(10.0, float(spesifikasi.get("luas_bangunan", 80)))
    rasio_bangunan_tanah = round(luas_bangunan / max(luas_tanah, 1.0), 4)
    rasio_lb_lt = float(np.clip(luas_bangunan / max(luas_tanah, 1.0), 0.1, 5.0))
    kamar_tidur = int(spesifikasi.get("kamar_tidur", 2))
    kamar_mandi = int(spesifikasi.get("kamar_mandi", 1))
    total_ruangan = kamar_tidur + kamar_mandi
    daya_listrik = int(spesifikasi.get("daya_listrik_va", 2200))
    garasi_mobil = int(spesifikasi.get("garasi_mobil", 1))
    shm_status = int(spesifikasi.get("shm_status", 1))
    lebar_jalan = int(spesifikasi.get("lebar_akses_jalan_mobil", 2))
    jumlah_lantai = int(spesifikasi.get("jumlah_lantai", 1))

    # Real 11,267 POI + Real OSRM Driving Table + 36 Radius Densities (NO Laravel dummy override!)
    geo = compute_12_poi_distances_and_36_densities(latitude, longitude, allow_osrm=allow_osrm)
    nearest_info = geo.pop("_nearest_info", {})
    osrm_used = bool(geo.pop("_osrm_used", False))

    # Real Spatial Market References (Percobaan ke-5 metadata + 6,089 training houses BallTree)
    spatial_refs = spatial_ref_engine.query_spatial_references(
        latitude, longitude, kecamatan, exclude_external_id=exclude_external_id
    )
    median_kec_ppm2 = spatial_refs["district_median_ppm2"]

    transit_proximity_score = 1.0 / (
        1.0
        + 0.35 * geo["osrm_mrt_km"]
        + 0.25 * geo["osrm_lrt_km"]
        + 0.25 * geo["osrm_krl_km"]
        + 0.15 * geo["osrm_transjakarta_km"]
    )

    features = {
        # Categorical & location
        "kota": kota,
        "kecamatan": kecamatan,
        "latitude": latitude,
        "longitude": longitude,
        # Physical (both Kia & Ikram keys)
        "luas_tanah": luas_tanah,
        "luas_bangunan": luas_bangunan,
        "log_lt": float(math.log1p(luas_tanah)),
        "log_lb": float(math.log1p(luas_bangunan)),
        "rasio_bangunan_tanah": rasio_bangunan_tanah,
        "rasio_lb_lt": rasio_lb_lt,
        "building_coverage_ratio": rasio_bangunan_tanah,
        "kamar_tidur": kamar_tidur,
        "kamar_mandi": kamar_mandi,
        "total_ruangan": total_ruangan,
        "daya_listrik": daya_listrik,
        "garasi_mobil": garasi_mobil,
        "garage_code": garasi_mobil,
        "shm_status": shm_status,
        "shm_code": shm_status,
        "lebar_jalan": lebar_jalan,
        "lebar_jalan_code": lebar_jalan,
        "jumlah_lantai": jumlah_lantai,
        # Spatial references (both Kia & Ikram keys)
        "base_district_rate": median_kec_ppm2 / 1_000_000.0,
        "median_harga_m2_kecamatan": median_kec_ppm2,
        "median_harga_m2_kec": float(median_kec_ppm2),
        "knn10_mean_ppm2": spatial_refs["knn10_mean_ppm2"],
        "knn10_mean_harga_m2": float(spatial_refs["knn10_mean_ppm2"]),
        "knn10_median_ppm2": spatial_refs["knn10_median_ppm2"],
        "knn10_median_harga_m2": float(spatial_refs["knn10_median_ppm2"]),
        "knn10_avg_dist_km": spatial_refs["knn10_avg_dist_km"],
        "transit_proximity_score": transit_proximity_score,
        # Metadata for UI/logging
        "_nearest_info": nearest_info,
        "_osrm_used": osrm_used,
        # Backward-compat aliases
        "dist_mrt": geo["osrm_mrt_km"],
        "dist_lrt": geo["osrm_lrt_km"],
        "dist_krl": geo["osrm_krl_km"],
        "dist_transjakarta": geo["osrm_transjakarta_km"],
        "dist_tol": geo["osrm_tol_km"],
        "dist_water": geo["osrm_air_km"],
        "dist_airport": geo["osrm_bandara_km"],
        "dist_school": geo["osrm_sekolah_km"],
        "dist_hospital": geo["osrm_rs_km"],
        "dist_mall": geo["osrm_mall_km"],
        "dist_spbu": geo["osrm_spbu_km"],
        "dist_flood": geo["osrm_banjir_km"],
    }

    for k in POI_KEYS_12:
        cat = SHORT_TO_IKRAM_CAT[k]
        features[f"osrm_{k}_km"] = geo[f"osrm_{k}_km"]
        features[f"jarak_terdekat_{cat}_km"] = geo[f"jarak_terdekat_{cat}_km"]
        for r in (1, 3, 5):
            features[f"dens_{k}_{r}km"] = geo[f"dens_{k}_{r}km"]
            features[f"jumlah_{cat}_{r}km"] = geo[f"jumlah_{cat}_{r}km"]

    return features
