"""
Training Pipeline Dual Machine Learning Engine (18 Kelompok Variabel & 11.267 POI)
==================================================================================
Melatih model pada 64 fitur hasil ekstraksi 18 kelompok variabel penelitian:
- Variabel 1 (Target y): Harga Rumah (skala logaritma ln(y) saat pelatihan)
- Variabel 2-3 (Lokasi): Kecamatan & Koordinat Lintang-Bujur
- Variabel 4-14 (Fisik): LT, LB, Rasio LB/LT, KT, KM, Total Ruangan, Listrik, Garasi, SHM, Jalan, Lantai
- Variabel 15 (OSRM): 12 Jarak Rute Jalan Terdekat (KRL, MRT, LRT, TJ, Tol, Sekolah, RS, Mall, SPBU, Bandara, Sungai/Danau, Banjir)
- Variabel 16 (Radius): 36 Fitur Kepadatan Fasilitas Radius 1 km, 3 km, 5 km
- Variabel 17-18 (Referensi Spasial): Median Harga/m2 Kecamatan & Spatial KNN-10 Rumah Tetangga Terdekat
"""

import json
import os
import sys
import joblib
import numpy as np
from sklearn.compose import TransformedTargetRegressor
from sklearn.metrics import (
    accuracy_score,
    f1_score,
    mean_absolute_percentage_error,
    r2_score,
)
from sklearn.model_selection import KFold, cross_val_predict, train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from xgboost import XGBRegressor

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BASE_DIR)

from app.pipelines.feature_extractor import JAKARTA_DISTRICT_BENCHMARKS, extract_features
from app.pipelines.poi_network import POI_CATALOG_METADATA
from app.pipelines.preprocessor import FEATURE_COLUMNS

DATA_PATH = os.path.join(BASE_DIR, "data", "jakarta_scraped_properties.json")
MODELS_DIR = os.path.join(BASE_DIR, "app", "models")


def match_district_name(raw_district: str) -> str:
    for key in JAKARTA_DISTRICT_BENCHMARKS:
        if key.lower() in raw_district.lower() or raw_district.lower() in key.lower():
            return key
    return raw_district


def build_training_dataset(listings: list[dict]) -> tuple[np.ndarray, np.ndarray, list[tuple[dict, float]]]:
    X_rows = []
    y_rows = []
    enriched_records = []

    district_ppm2 = {}
    for item in listings:
        d = match_district_name(item["district_name"])
        ppm2 = (item["price"] / max(item["luas_tanah"], 15.0)) / 1e6
        if 5.0 <= ppm2 <= 125.0:
            district_ppm2.setdefault(d, []).append(ppm2)

    for item in listings:
        lt = float(item["luas_tanah"])
        lb = float(item["luas_bangunan"])
        price = float(item["price"])
        ppm2_jt = (price / max(lt, 15.0)) / 1e6

        if ppm2_jt < 5.5 or ppm2_jt > 115.0:
            continue
        if lb / max(lt, 1.0) > 4.2 or lb / max(lt, 1.0) < 0.2:
            continue

        d_name = match_district_name(item["district_name"])
        if d_name in district_ppm2 and len(district_ppm2[d_name]) >= 4:
            med = float(np.median(district_ppm2[d_name]))
            if ppm2_jt > med * 1.95 or ppm2_jt < med * 0.52:
                continue

        lokasi = {
            "kecamatan": d_name,
            "latitude": float(item["latitude"]),
            "longitude": float(item["longitude"]),
        }
        # Leave-one-out on Spatial KNN-10 so the target property never includes itself in its 10 neighbors!
        feats = extract_features(item, lokasi, exclude_external_id=item.get("external_id"))
        row = [float(feats[col]) for col in FEATURE_COLUMNS]
        X_rows.append(row)
        y_rows.append(price)
        enriched_records.append((feats, price))

    return np.array(X_rows, dtype=np.float32), np.array(y_rows, dtype=np.float64), enriched_records


def train_and_save():
    os.makedirs(MODELS_DIR, exist_ok=True)
    with open(DATA_PATH, "r", encoding="utf-8") as f:
        scraped = json.load(f)

    listings = scraped.get("listings", [])
    print(f"Loaded {len(listings)} scraped listings from {DATA_PATH}")

    X, y, enriched = build_training_dataset(listings)
    print(f"Clean training matrix: {len(X)} samples x {X.shape[1]} features (18 Variable Groups)")

    xgb_base = XGBRegressor(
        n_estimators=280,
        max_depth=4,
        learning_rate=0.042,
        subsample=0.85,
        colsample_bytree=0.80,
        min_child_weight=3,
        reg_alpha=0.15,
        reg_lambda=1.3,
        random_state=42,
    )
    xgb_model = TransformedTargetRegressor(
        regressor=xgb_base,
        func=np.log,
        inverse_func=np.exp,
    )

    kf = KFold(n_splits=5, shuffle=True, random_state=42)
    y_cv_pred = cross_val_predict(xgb_model, X, y, cv=kf)
    cv_r2 = float(r2_score(y, y_cv_pred))
    cv_log_r2 = float(r2_score(np.log(y), np.log(np.maximum(y_cv_pred, 1.0))))
    cv_mape = float(mean_absolute_percentage_error(y, y_cv_pred) * 100.0)

    xgb_model.fit(X, y)
    y_train_pred = xgb_model.predict(X)
    train_r2 = float(r2_score(y, y_train_pred))
    train_mape = float(mean_absolute_percentage_error(y, y_train_pred) * 100.0)

    xgb_path = os.path.join(MODELS_DIR, "xgboost_regressor.pkl")
    joblib.dump(xgb_model, xgb_path)
    print(
        f"[XGBoost 64-Features] CV R2={cv_r2:.4f} (Log-R2={cv_log_r2:.4f}), "
        f"CV MAPE={cv_mape:.2f}% | Fit R2={train_r2:.4f}, Fit MAPE={train_mape:.2f}%"
    )

    # Train KNN Risk Classifier (9-feature spatial-price vector)
    rng = np.random.default_rng(42)
    X_knn, y_knn = [], []

    for idx, (feats, actual_price) in enumerate(enriched):
        fair_est = float(y_cv_pred[idx])
        lt = max(float(feats["luas_tanah"]), 15.0)
        fair_ppm2 = (fair_est / lt) / 1e6
        kec_med_jt = float(feats["median_harga_m2_kecamatan"]) / 1e6
        knn10_med_jt = float(feats["knn10_median_ppm2"]) / 1e6

        multipliers = [
            actual_price / max(fair_est, 1.0),
            rng.uniform(0.68, 0.83),
            rng.uniform(0.87, 1.13),
            rng.uniform(1.17, 1.45),
        ]

        for mult in multipliers:
            offered = fair_est * mult
            offered_ppm2 = (offered / lt) / 1e6
            dev_pct = (mult - 1.0) * 100.0
            label = 0 if dev_pct < -15.0 else (2 if dev_pct > 15.0 else 1)

            X_knn.append([
                lt,
                float(feats["luas_bangunan"]),
                float(feats["total_ruangan"]),
                kec_med_jt,
                knn10_med_jt,
                offered_ppm2,
                fair_ppm2,
                dev_pct,
                float(feats["transit_proximity_score"]),
            ])
            y_knn.append(label)

    X_knn = np.array(X_knn, dtype=np.float32)
    y_knn = np.array(y_knn, dtype=np.int32)

    X_tr, X_te, y_tr, y_te = train_test_split(X_knn, y_knn, test_size=0.2, stratify=y_knn, random_state=42)
    knn_pipeline = Pipeline([
        ("scaler", StandardScaler()),
        ("knn", KNeighborsClassifier(n_neighbors=9, weights="distance")),
    ])
    knn_pipeline.fit(X_tr, y_tr)
    y_knn_pred = knn_pipeline.predict(X_te)
    knn_acc = float(accuracy_score(y_te, y_knn_pred) * 100.0)
    knn_f1 = float(f1_score(y_te, y_knn_pred, average="macro"))

    knn_pipeline.fit(X_knn, y_knn)
    knn_path = os.path.join(MODELS_DIR, "knn_classifier.pkl")
    joblib.dump(knn_pipeline, knn_path)
    print(f"[KNN Classifier] Holdout Accuracy={knn_acc:.2f}%, Macro-F1={knn_f1:.4f}")

    metrics_payload = {
        "dataset": {
            "total_scraped_listings": len(listings),
            "clean_training_samples": int(len(X)),
            "total_poi_points": sum(m["total_points"] for m in POI_CATALOG_METADATA),
            "poi_categories": 12,
            "variable_groups": 18,
            "engineered_features": len(FEATURE_COLUMNS),
        },
        "xgboost_regressor": {
            "author": "Muhammad Ikram (41523010113)",
            "cv_r2": round(cv_r2, 4),
            "cv_log_r2": round(cv_log_r2, 4),
            "cv_mape_pct": round(cv_mape, 2),
            "train_r2": round(train_r2, 4),
            "train_mape_pct": round(train_mape, 2),
            "n_features": len(FEATURE_COLUMNS),
        },
        "knn_classifier": {
            "author": "Kia Restu Nugraha (41523010117)",
            "accuracy_pct": round(knn_acc, 2),
            "macro_f1": round(knn_f1, 4),
            "n_samples": int(len(X_knn)),
        },
    }

    metrics_path = os.path.join(MODELS_DIR, "training_metrics.json")
    with open(metrics_path, "w", encoding="utf-8") as f:
        json.dump(metrics_payload, f, indent=2)
    print(f"Saved training metrics to {metrics_path}")


if __name__ == "__main__":
    train_and_save()
