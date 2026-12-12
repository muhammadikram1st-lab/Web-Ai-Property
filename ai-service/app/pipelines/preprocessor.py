import numpy as np
from app.pipelines.poi_network import POI_KEYS_12

# Full Research Feature Vector (64 Features spanning all 18 Variable Groups):
# - Location Coordinates (2): latitude, longitude
# - Physical Building (11): luas_tanah, luas_bangunan, rasio_bangunan_tanah, kamar_tidur,
#   kamar_mandi, total_ruangan, daya_listrik, garasi_mobil, shm_status, lebar_jalan, jumlah_lantai
# - Geospatial OSRM Nearest Road Distance (12): osrm_{12_categories}_km
# - Geospatial Facility Density 1km, 3km, 5km (36): dens_{12_categories}_{1|3|5}km
# - Spatial Market References (3): median_harga_m2_kecamatan, knn10_mean_ppm2, knn10_median_ppm2
FEATURE_COLUMNS = (
    [
        "latitude",
        "longitude",
        "luas_tanah",
        "luas_bangunan",
        "rasio_bangunan_tanah",
        "kamar_tidur",
        "kamar_mandi",
        "total_ruangan",
        "daya_listrik",
        "garasi_mobil",
        "shm_status",
        "lebar_jalan",
        "jumlah_lantai",
    ]
    + [f"osrm_{k}_km" for k in POI_KEYS_12]
    + [f"dens_{k}_{r}km" for k in POI_KEYS_12 for r in (1, 3, 5)]
    + [
        "median_harga_m2_kecamatan",
        "knn10_mean_ppm2",
        "knn10_median_ppm2",
    ]
)


def preprocess_features_to_vector(features: dict) -> np.ndarray:
    """
    Transforms feature dictionary into 2D numpy array (1 x 64) for XGBoost model input.
    """
    vector = [float(features.get(col, 0.0)) for col in FEATURE_COLUMNS]
    return np.array([vector], dtype=np.float32)


def preprocess_knn_vector(features: dict, offered_price: int, fair_price: int) -> np.ndarray:
    """
    Transforms physical + spatial KNN-10 references + asking price into 2D numpy array for KNN Risk Classifier.
    """
    luas_tanah = max(float(features.get("luas_tanah", 100.0)), 15.0)
    offered_per_m2_jt = (offered_price / luas_tanah) / 1_000_000.0
    fair_per_m2_jt = (fair_price / luas_tanah) / 1_000_000.0
    kec_med_jt = float(features.get("median_harga_m2_kecamatan", 22_000_000)) / 1_000_000.0
    knn10_med_jt = float(features.get("knn10_median_ppm2", 22_000_000)) / 1_000_000.0
    deviation_pct = ((offered_price - fair_price) / max(fair_price, 1)) * 100.0

    row = [
        luas_tanah,
        float(features.get("luas_bangunan", 80.0)),
        float(features.get("total_ruangan", 4.0)),
        kec_med_jt,
        knn10_med_jt,
        offered_per_m2_jt,
        fair_per_m2_jt,
        deviation_pct,
        float(features.get("transit_proximity_score", 0.5)),
    ]
    return np.array([row], dtype=np.float32)
