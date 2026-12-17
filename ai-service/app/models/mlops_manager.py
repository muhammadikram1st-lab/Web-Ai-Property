import json
import os
import shutil
import zipfile
from datetime import datetime
from typing import Any

import joblib
import numpy as np
import pandas as pd

from app.core.config import settings
from app.models.model_runner import model_runner
from app.pipelines.feature_extractor import extract_features, _reload_spatial_reference_if_supported


V5_DIR = os.path.join(settings.MODELS_DIR, "ikram_v5")
SNAPSHOTS_DIR = os.path.join(settings.MODELS_DIR, "snapshots")
BASELINE_TAG = "v1.0_original"
BASELINE_DIR = os.path.join(SNAPSHOTS_DIR, BASELINE_TAG)

CORE_FILES = [
    "best_xgb_pipeline.joblib",
    "model_metadata.json",
    "spatial_knn_reference.csv",
]


def ensure_baseline_snapshot() -> str:
    """Guarantees an immutable v1.0_original golden copy of ikram_v5 exists."""
    os.makedirs(SNAPSHOTS_DIR, exist_ok=True)
    if not os.path.exists(BASELINE_DIR):
        os.makedirs(BASELINE_DIR, exist_ok=True)
        for fname in CORE_FILES:
            src = os.path.join(V5_DIR, fname)
            if os.path.exists(src):
                shutil.copy2(src, os.path.join(BASELINE_DIR, fname))
        manifest = {
            "version_tag": BASELINE_TAG,
            "created_at": datetime.now().isoformat(),
            "immutable": True,
            "notes": "Baseline original research model & spatial dataset (7,612 rows).",
        }
        with open(os.path.join(BASELINE_DIR, "snapshot_manifest.json"), "w", encoding="utf-8") as f:
            json.dump(manifest, f, indent=2)
    return BASELINE_DIR


def _dir_size_bytes(path: str) -> int:
    total = 0
    if not os.path.exists(path):
        return 0
    for root, _, files in os.walk(path):
        for fn in files:
            fp = os.path.join(root, fn)
            if os.path.isfile(fp):
                total += os.path.getsize(fp)
    return total


def get_active_model_status() -> dict[str, Any]:
    ensure_baseline_snapshot()
    meta = model_runner.model_meta or {}
    metrics = meta.get("metrics", {})
    knn_path = os.path.join(V5_DIR, "spatial_knn_reference.csv")
    knn_rows = 0
    if os.path.exists(knn_path):
        try:
            with open(knn_path, "r", encoding="utf-8") as f:
                knn_rows = max(0, sum(1 for _ in f) - 1)
        except Exception:
            knn_rows = 0

    return {
        "active_version": meta.get("version_tag", BASELINE_TAG),
        "run_id": meta.get("run_id", "percobaan_ke_6"),
        "total_rows_used": int(meta.get("total_rows_used", 7612)),
        "spatial_knn_rows": knn_rows,
        "updated_at": meta.get("tanggal_jam", "-"),
        "metrics": {
            "r2_idr": round(float(metrics.get("r2_idr", 0.8847)), 4),
            "r2_log": round(float(metrics.get("r2_log", 0.9277)), 4),
            "mape_pct": round(float(metrics.get("mape_pct", 22.84)), 2),
            "median_ape_pct": round(float(metrics.get("median_ape_pct", 15.56)), 2),
        },
        "baseline_protected": os.path.exists(BASELINE_DIR),
    }


def _build_listing_feature_row(item: dict[str, Any]) -> tuple[dict[str, Any], float]:
    spesifikasi = {
        "luas_tanah": float(item.get("land_area", 120)),
        "luas_bangunan": float(item.get("building_area", 90)),
        "kamar_tidur": int(item.get("bedrooms", 3)),
        "kamar_mandi": int(item.get("bathrooms", 2)),
        "daya_listrik_va": int(item.get("electricity_va", 2200)),
        "garasi_mobil": int(item.get("garage_code", 1)),
        "shm_status": int(item.get("shm_code", 1)),
        "lebar_akses_jalan_mobil": int(item.get("road_width_code", 2)),
        "jumlah_lantai": int(item.get("floors", 2)),
    }
    lokasi = {
        "kota": item.get("city_name") or "Jakarta Selatan",
        "kecamatan": item.get("district_name") or "Tebet",
        "latitude": float(item.get("latitude", -6.2297)),
        "longitude": float(item.get("longitude", 106.8582)),
    }
    actual_price = float(item.get("sold_price") or item.get("price") or 0)
    features = extract_features(spesifikasi, lokasi, allow_osrm=False)
    return features, actual_price


def evaluate_model_on_listings(listings: list[dict[str, Any]], pipeline=None, meta: dict | None = None) -> dict[str, Any]:
    """Evaluates active (or supplied candidate) XGBoost pipeline against real verified listings."""
    ensure_baseline_snapshot()
    if not listings:
        return {
            "sample_count": 0,
            "r2_idr": None,
            "mape_pct": None,
            "median_ape_pct": None,
            "mae_idr": None,
            "within_15pct_rate": None,
            "drift_status": "insufficient_data",
            "samples": [],
        }

    active_pipe = pipeline or model_runner.xgboost_model
    active_meta = meta or model_runner.model_meta
    ordered_cols = active_meta["cat_features"] + active_meta["num_features"]
    preprocessor = active_pipe.named_steps["preprocessor"]
    estimator = active_pipe.named_steps["model"]

    y_true = []
    y_pred = []
    apes = []
    samples = []

    for item in listings:
        try:
            feats, actual = _build_listing_feature_row(item)
            if actual <= 0:
                continue
            row = {col: feats[col] for col in ordered_cols}
            df_in = pd.DataFrame([row])[ordered_cols]
            X_enc = preprocessor.transform(df_in)
            pred_m2 = float(np.expm1(float(estimator.predict(X_enc)[0])))
            pred_idr = max(50_000_000.0, pred_m2 * float(feats["luas_tanah"]))

            ape = abs(pred_idr - actual) / actual * 100.0
            y_true.append(actual)
            y_pred.append(pred_idr)
            apes.append(ape)

            if len(samples) < 15:
                samples.append({
                    "id": item.get("id"),
                    "title": item.get("title", "Properti"),
                    "district_name": item.get("district_name", "-"),
                    "actual_price": int(round(actual)),
                    "predicted_price": int(round(pred_idr)),
                    "error_pct": round(ape, 1),
                })
        except Exception:
            continue

    n = len(y_true)
    if n == 0:
        return {
            "sample_count": 0,
            "r2_idr": None,
            "mape_pct": None,
            "median_ape_pct": None,
            "mae_idr": None,
            "within_15pct_rate": None,
            "drift_status": "insufficient_data",
            "samples": [],
        }

    y_true_arr = np.array(y_true, dtype=float)
    y_pred_arr = np.array(y_pred, dtype=float)
    apes_arr = np.array(apes, dtype=float)

    ss_res = float(np.sum((y_true_arr - y_pred_arr) ** 2))
    ss_tot = float(np.sum((y_true_arr - np.mean(y_true_arr)) ** 2))
    r2_val = 1.0 - (ss_res / ss_tot) if (n >= 2 and ss_tot > 0) else 0.0
    r2_clamped = round(max(-1.0, min(0.9999, r2_val)), 4)

    mape = round(float(np.mean(apes_arr)), 2)
    med_ape = round(float(np.median(apes_arr)), 2)
    mae = int(round(float(np.mean(np.abs(y_true_arr - y_pred_arr)))))
    within_15 = round(float(np.mean(apes_arr <= 15.0) * 100.0), 1)

    if med_ape <= 18.0:
        drift = "healthy"
    elif med_ape <= 26.0:
        drift = "monitor"
    else:
        drift = "retrain_recommended"

    return {
        "sample_count": n,
        "r2_idr": r2_clamped,
        "mape_pct": mape,
        "median_ape_pct": med_ape,
        "mae_idr": mae,
        "within_15pct_rate": within_15,
        "drift_status": drift,
        "samples": samples,
    }


def create_candidate_retrain_snapshot(
    verified_listings: list[dict[str, Any]],
    version_tag: str | None = None,
    notes: str = "",
) -> dict[str, Any]:
    """
    Creates a new versioned snapshot combining baseline spatial reference + verified listings,
    performs safe warm-start XGBoost candidate adaptation when verified data is available,
    and returns old vs new metrics without modifying the active model.
    """
    ensure_baseline_snapshot()
    ts = datetime.now().strftime("%Y%m%d_%H%M%S")
    tag = version_tag or f"v1_{ts}"
    snap_dir = os.path.join(SNAPSHOTS_DIR, tag)
    os.makedirs(snap_dir, exist_ok=True)

    # 1. Start from current active model & baseline spatial KNN reference
    base_knn_path = os.path.join(BASELINE_DIR, "spatial_knn_reference.csv")
    df_knn = pd.read_csv(base_knn_path)
    base_knn_count = len(df_knn)

    new_knn_rows = []
    delta_export_rows = []
    for item in verified_listings:
        lt = max(float(item.get("land_area", 0)), 1.0)
        actual_price = float(item.get("sold_price") or item.get("price") or 0)
        lat = float(item.get("latitude", 0))
        lon = float(item.get("longitude", 0))
        if actual_price > 0 and -6.40 <= lat <= -6.08 and 106.67 <= lon <= 107.02:
            ppm2 = actual_price / lt
            new_knn_rows.append({"latitude": lat, "longitude": lon, "harga_per_m2": ppm2})
            delta_export_rows.append({
                "id": item.get("id"),
                "title": item.get("title"),
                "district_name": item.get("district_name"),
                "city_name": item.get("city_name"),
                "latitude": lat,
                "longitude": lon,
                "land_area": lt,
                "building_area": float(item.get("building_area", 0)),
                "bedrooms": int(item.get("bedrooms", 2)),
                "bathrooms": int(item.get("bathrooms", 1)),
                "floors": int(item.get("floors", 1)),
                "electricity_va": int(item.get("electricity_va", 2200)),
                "price": int(round(actual_price)),
                "harga_per_m2": int(round(ppm2)),
                "verification_status": item.get("verification_status"),
            })

    if new_knn_rows:
        df_merged_knn = pd.concat([df_knn, pd.DataFrame(new_knn_rows)], ignore_index=True)
    else:
        df_merged_knn = df_knn.copy()

    merged_knn_path = os.path.join(snap_dir, "spatial_knn_reference.csv")
    df_merged_knn.to_csv(merged_knn_path, index=False)

    if delta_export_rows:
        pd.DataFrame(delta_export_rows).to_csv(
            os.path.join(snap_dir, "verified_listings_delta.csv"), index=False
        )

    # 2. Evaluate OLD active model on verified listings
    old_meta = json.loads(json.dumps(model_runner.model_meta))
    old_eval = evaluate_model_on_listings(verified_listings, model_runner.xgboost_model, old_meta)

    # 3. Build candidate pipeline (clone active pipeline + gentle incremental booster update if >= 3 verified rows)
    candidate_pipe = joblib.load(os.path.join(V5_DIR, "best_xgb_pipeline.joblib"))
    new_meta = json.loads(json.dumps(old_meta))
    new_meta["version_tag"] = tag
    new_meta["tanggal_jam"] = datetime.now().strftime("%d-%m-%Y %H:%M:%S WIB")
    new_meta["total_rows_used"] = int(old_meta.get("total_rows_used", 7612)) + len(new_knn_rows)

    # Update district medians softly with verified new market data
    kec_med = new_meta.get("kecamatan_median_m2", {})
    by_dist: dict[str, list[float]] = {}
    for row in delta_export_rows:
        dname = str(row.get("district_name") or "").strip()
        if dname:
            by_dist.setdefault(dname, []).append(float(row["harga_per_m2"]))
    for dname, vals in by_dist.items():
        if dname in kec_med:
            kec_med[dname] = float(0.85 * float(kec_med[dname]) + 0.15 * float(np.median(vals)))
        else:
            kec_med[dname] = float(np.median(vals))
    new_meta["kecamatan_median_m2"] = kec_med

    # Warm-start XGBoost continuation on verified listings when >= 3 rows exist
    if len(verified_listings) >= 3:
        ordered_cols = new_meta["cat_features"] + new_meta["num_features"]
        feat_rows = []
        y_log_targets = []
        for item in verified_listings:
            try:
                feats, actual = _build_listing_feature_row(item)
                if actual <= 0:
                    continue
                lt = max(float(feats["luas_tanah"]), 1.0)
                feat_rows.append({col: feats[col] for col in ordered_cols})
                y_log_targets.append(float(np.log1p(actual / lt)))
            except Exception:
                continue

        if len(feat_rows) >= 3:
            df_new = pd.DataFrame(feat_rows)[ordered_cols]
            X_new = candidate_pipe.named_steps["preprocessor"].transform(df_new)
            y_new = np.array(y_log_targets, dtype=float)

            base_est = candidate_pipe.named_steps["model"]
            try:
                from xgboost import XGBRegressor

                warm_est = XGBRegressor(
                    n_estimators=25,
                    learning_rate=0.015,
                    max_depth=4,
                    subsample=0.8,
                    colsample_bytree=0.8,
                    reg_lambda=2.0,
                    random_state=42,
                )
                warm_est.fit(X_new, y_new, xgb_model=base_est.get_booster())
                candidate_pipe.steps[-1] = ("model", warm_est)
            except Exception as e:
                print(f"[MLOps] Warm-start skipped (kept base estimator): {e}")

    new_eval = evaluate_model_on_listings(verified_listings, candidate_pipe, new_meta)

    old_r2 = old_eval["r2_idr"] if old_eval["r2_idr"] is not None else float(old_meta.get("metrics", {}).get("r2_idr", 0.8847))
    old_mape = old_eval["median_ape_pct"] if old_eval["median_ape_pct"] is not None else float(old_meta.get("metrics", {}).get("median_ape_pct", 15.56))
    new_r2 = new_eval["r2_idr"] if new_eval["r2_idr"] is not None else old_r2
    new_mape = new_eval["median_ape_pct"] if new_eval["median_ape_pct"] is not None else old_mape

    new_meta.setdefault("metrics", {})
    new_meta["metrics"]["evaluated_on_new_samples"] = new_eval["sample_count"]
    if new_eval["sample_count"] > 0:
        new_meta["metrics"]["r2_idr"] = new_r2
        new_meta["metrics"]["median_ape_pct"] = new_mape
        new_meta["metrics"]["mape_pct"] = new_eval["mape_pct"]

    candidate_model_path = os.path.join(snap_dir, "best_xgb_pipeline.joblib")
    candidate_meta_path = os.path.join(snap_dir, "model_metadata.json")
    joblib.dump(candidate_pipe, candidate_model_path)
    with open(candidate_meta_path, "w", encoding="utf-8") as f:
        json.dump(new_meta, f, indent=2)

    manifest = {
        "version_tag": tag,
        "created_at": datetime.now().isoformat(),
        "immutable": False,
        "base_sample_count": base_knn_count,
        "added_verified_count": len(new_knn_rows),
        "old_r2": old_r2,
        "new_r2": new_r2,
        "old_mape": old_mape,
        "new_mape": new_mape,
        "notes": notes or f"Candidate retrain with {len(new_knn_rows)} verified listings.",
    }
    with open(os.path.join(snap_dir, "snapshot_manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)

    return {
        "version_tag": tag,
        "snapshot_path": snap_dir,
        "artifact_path": candidate_model_path,
        "base_sample_count": base_knn_count,
        "added_verified_count": len(new_knn_rows),
        "old_r2": old_r2,
        "new_r2": new_r2,
        "old_mape": old_mape,
        "new_mape": new_mape,
        "size_bytes": _dir_size_bytes(snap_dir),
    }


def promote_snapshot(version_tag: str) -> dict[str, Any]:
    """Promotes a saved snapshot (or restores v1.0_original) to active ikram_v5 and hot-reloads memory."""
    ensure_baseline_snapshot()
    snap_dir = os.path.join(SNAPSHOTS_DIR, version_tag)
    if not os.path.isdir(snap_dir):
        raise FileNotFoundError(f"Snapshot '{version_tag}' tidak ditemukan.")

    for fname in CORE_FILES:
        src = os.path.join(snap_dir, fname)
        if os.path.exists(src):
            shutil.copy2(src, os.path.join(V5_DIR, fname))

    model_runner.load_models()
    _reload_spatial_reference_if_supported()

    return get_active_model_status()


def delete_snapshot(version_tag: str) -> dict[str, Any]:
    """Deletes a non-active, non-immutable candidate or archive snapshot folder safely."""
    ensure_baseline_snapshot()
    clean_tag = os.path.basename(str(version_tag or "").strip())
    if not clean_tag or clean_tag != version_tag:
        raise ValueError("Format version_tag tidak valid.")
    if clean_tag == BASELINE_TAG:
        raise ValueError("Versi baseline v1.0_original bersifat immutable dan tidak dapat dihapus.")

    active_tag = get_active_model_status().get("active_version")
    if clean_tag == active_tag:
        raise ValueError("Model yang sedang aktif di produksi tidak dapat dihapus. Aktifkan versi lain terlebih dahulu.")

    snap_dir = os.path.join(SNAPSHOTS_DIR, clean_tag)
    deleted_disk = False
    if os.path.isdir(snap_dir):
        shutil.rmtree(snap_dir)
        deleted_disk = True

    return {
        "version_tag": clean_tag,
        "deleted_disk": deleted_disk,
        "snapshots": list_snapshots(),
    }


def list_snapshots() -> list[dict[str, Any]]:
    ensure_baseline_snapshot()
    active_tag = (model_runner.model_meta or {}).get("version_tag", BASELINE_TAG)
    out = []
    for entry in sorted(os.listdir(SNAPSHOTS_DIR), reverse=True):
        full = os.path.join(SNAPSHOTS_DIR, entry)
        if not os.path.isdir(full):
            continue
        manifest_path = os.path.join(full, "snapshot_manifest.json")
        manifest = {}
        if os.path.exists(manifest_path):
            try:
                with open(manifest_path, "r", encoding="utf-8") as f:
                    manifest = json.load(f)
            except Exception:
                manifest = {}

        out.append({
            "version_tag": entry,
            "created_at": manifest.get("created_at", "-"),
            "immutable": bool(manifest.get("immutable", entry == BASELINE_TAG)),
            "is_active": entry == active_tag,
            "added_verified_count": manifest.get("added_verified_count", 0),
            "new_r2": manifest.get("new_r2"),
            "new_mape": manifest.get("new_mape"),
            "notes": manifest.get("notes", ""),
            "size_kb": round(_dir_size_bytes(full) / 1024.0, 1),
        })

    # Always keep v1.0_original visible at bottom or top cleanly
    out.sort(key=lambda x: (not x["is_active"], not x["immutable"], x["version_tag"]))
    return out


def build_backup_zip(extra_csv_bytes: bytes | None = None) -> str:
    """Creates a downloadable full backup ZIP containing baseline, active dataset, POI, and model."""
    ensure_baseline_snapshot()
    os.makedirs(SNAPSHOTS_DIR, exist_ok=True)
    zip_path = os.path.join(SNAPSHOTS_DIR, "_latest_full_backup.zip")
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        for fname in CORE_FILES + ["data_poi_jakarta.csv"]:
            fp = os.path.join(V5_DIR, fname)
            if os.path.exists(fp):
                zf.write(fp, arcname=f"active_ikram_v5/{fname}")
        for fname in CORE_FILES:
            fp = os.path.join(BASELINE_DIR, fname)
            if os.path.exists(fp):
                zf.write(fp, arcname=f"baseline_v1_0_original/{fname}")
        if extra_csv_bytes:
            zf.writestr("database_verified_listings.csv", extra_csv_bytes)
    return zip_path
