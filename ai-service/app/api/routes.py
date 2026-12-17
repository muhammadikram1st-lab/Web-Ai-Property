from typing import Any, Optional
from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
from app.pipelines.feature_extractor import extract_features
from app.pipelines.poi_network import POI_CATALOG_METADATA, POI_KEYS_12
from app.models.model_runner import model_runner
from app.models import mlops_manager

router = APIRouter()


class SpesifikasiRumah(BaseModel):
    luas_tanah: float = Field(..., ge=15, le=5000)
    luas_bangunan: float = Field(..., ge=10, le=5000)
    kamar_tidur: int = Field(..., ge=1, le=20)
    kamar_mandi: int = Field(..., ge=1, le=15)
    daya_listrik_va: int = Field(..., ge=450, le=66000)
    garasi_mobil: int = Field(..., ge=0, le=2)
    shm_status: int = Field(..., ge=0, le=1)
    lebar_akses_jalan_mobil: int = Field(..., ge=0, le=2)
    jumlah_lantai: int = Field(..., ge=1, le=5)


class LokasiGeospasial(BaseModel):
    kota: Optional[str] = Field(default=None, description="Kota Administrasi di DKI Jakarta")
    kecamatan: str = Field(..., description="Nama kecamatan di DKI Jakarta")
    latitude: float = Field(default=-6.2297)
    longitude: float = Field(default=106.8582)
    jarak_mrt_km: Optional[float] = None
    jarak_lrt_km: Optional[float] = None
    jarak_krl_km: Optional[float] = None
    jarak_transjakarta_km: Optional[float] = None
    jarak_tol_terdekat_km: Optional[float] = None
    jarak_hidrografi_sungai_danau_km: Optional[float] = None
    jarak_bandara_km: Optional[float] = None
    jarak_sekolah_kampus_km: Optional[float] = None
    jarak_faskes_rs_km: Optional[float] = None
    jarak_mall_pasar_besar_km: Optional[float] = None
    jarak_spbu_km: Optional[float] = None
    jarak_titik_banjir_km: Optional[float] = None


class ValuationRequest(BaseModel):
    spesifikasi_rumah: SpesifikasiRumah
    lokasi_geospasial: LokasiGeospasial
    harga_penawaran_penjual: Optional[int] = Field(default=None)


@router.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "ValuasiProperti DKI Jakarta - Percobaan ke-5 Spatial ML Engine",
        "poi_catalog": {
            "total_points": sum(m["total_points"] for m in POI_CATALOG_METADATA),
            "categories": POI_CATALOG_METADATA,
        },
        "models": {
            "xgboost_loaded": model_runner.xgboost_model is not None,
            "xgboost_run": model_runner.model_meta.get("run_id"),
            "knn_loaded": model_runner.knn_model is not None,
            "metrics": model_runner.training_metrics,
        },
    }


@router.post("/property/evaluate")
def evaluate_property(payload: ValuationRequest):
    try:
        spesifikasi_dict = payload.spesifikasi_rumah.model_dump()
        lokasi_dict = payload.lokasi_geospasial.model_dump()

        # 1. Extract all 68 features (Real 11,267 POI + Real OSRM + 36 Radius + Spatial KNN-10)
        features = extract_features(spesifikasi_dict, lokasi_dict)
        nearest_info = features.get("_nearest_info", {})
        osrm_used = bool(features.get("_osrm_used", False))

        # 2. XGBoost Percobaan ke-5 Fair Price Estimation + Native TreeSHAP
        fair_price, fair_price_per_m2, top_factors = model_runner.predict_fair_price(features)

        # 3. Fair Tolerance Band (-15% to +15%, aligned with Percobaan ke-5 MdAPE 14.82%)
        lower_bound = int(round(fair_price * 0.85, -6))
        upper_bound = int(round(fair_price * 1.15, -6))

        # 4. KNN Risk Classifier (Kia)
        risk_result = model_runner.evaluate_risk(payload.harga_penawaran_penjual, fair_price, features)

        # 5. Package 12-Category OSRM Distances, 36 Radius Densities & Spatial References
        osrm_distances = {k: features[f"osrm_{k}_km"] for k in POI_KEYS_12}
        radius_densities = {
            k: {
                "r1km": features[f"dens_{k}_1km"],
                "r3km": features[f"dens_{k}_3km"],
                "r5km": features[f"dens_{k}_5km"],
            }
            for k in POI_KEYS_12
        }

        return {
            "status": "success",
            "data": {
                "hasil_valuasi": {
                    "estimasi_harga_wajar": fair_price,
                    "estimasi_harga_per_m2": fair_price_per_m2,
                    "batas_bawah_wajar": lower_bound,
                    "batas_atas_wajar": upper_bound,
                    "model_pemroses": "Mesin Valuasi Harga Rumah",
                },
                "indikator_fisik_turunan": {
                    "rasio_bangunan_tanah": features["rasio_bangunan_tanah"],
                    "total_ruangan": features["total_ruangan"],
                },
                "referensi_spasial": {
                    "median_harga_m2_kecamatan": features["median_harga_m2_kecamatan"],
                    "knn10_mean_harga_m2": features["knn10_mean_ppm2"],
                    "knn10_median_harga_m2": features["knn10_median_ppm2"],
                    "knn10_rata_jarak_km": features["knn10_avg_dist_km"],
                },
                "geospasial_osrm_12": osrm_distances,
                "kepadatan_radius_36": radius_densities,
                "fasilitas_terdekat": nearest_info,
                "osrm_aktif": osrm_used,
                "analisis_risiko": risk_result,
                "explainable_ai": {
                    "top_factors": top_factors,
                },
            },
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Inference error: {str(e)}")


# ===== MLOPS LITE & DATASET BACKUP VAULT ENDPOINTS =====

class ListingsBatchRequest(BaseModel):
    listings: list[dict[str, Any]] = Field(default_factory=list)
    version_tag: Optional[str] = None
    notes: Optional[str] = ""


class PromoteModelRequest(BaseModel):
    version_tag: str


@router.get("/model/status")
def model_status():
    return {
        "status": "success",
        "data": {
            "active_model": mlops_manager.get_active_model_status(),
            "snapshots": mlops_manager.list_snapshots(),
        },
    }


@router.post("/model/evaluate-new-data")
def evaluate_new_data(payload: ListingsBatchRequest):
    try:
        report = mlops_manager.evaluate_model_on_listings(payload.listings)
        return {
            "status": "success",
            "data": report,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Evaluation error: {str(e)}")


@router.post("/model/retrain")
def retrain_candidate(payload: ListingsBatchRequest):
    try:
        result = mlops_manager.create_candidate_retrain_snapshot(
            verified_listings=payload.listings,
            version_tag=payload.version_tag,
            notes=payload.notes or "",
        )
        return {
            "status": "success",
            "data": result,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Retrain error: {str(e)}")


@router.post("/model/promote")
def promote_version(payload: PromoteModelRequest):
    try:
        updated = mlops_manager.promote_snapshot(payload.version_tag)
        return {
            "status": "success",
            "data": {
                "active_model": updated,
                "snapshots": mlops_manager.list_snapshots(),
            },
        }
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Promote error: {str(e)}")


@router.delete("/model/versions/{version_tag}")
def delete_version(version_tag: str):
    try:
        result = mlops_manager.delete_snapshot(version_tag)
        return {
            "status": "success",
            "data": result,
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Delete error: {str(e)}")


@router.get("/datasets/download")
def download_dataset(type: str = "baseline"):
    mlops_manager.ensure_baseline_snapshot()
    if type == "baseline":
        path = f"{mlops_manager.BASELINE_DIR}/spatial_knn_reference.csv"
        return FileResponse(path, media_type="text/csv", filename="dataset_baseline_v1_0_spatial.csv")
    if type == "poi":
        path = f"{mlops_manager.V5_DIR}/data_poi_jakarta.csv"
        return FileResponse(path, media_type="text/csv", filename="data_poi_jakarta_11267.csv")
    if type == "merged":
        path = f"{mlops_manager.V5_DIR}/spatial_knn_reference.csv"
        return FileResponse(path, media_type="text/csv", filename="dataset_active_merged_spatial.csv")
    if type == "full_zip":
        zip_path = mlops_manager.build_backup_zip()
        return FileResponse(zip_path, media_type="application/zip", filename="valuasiproperti_full_backup.zip")
    raise HTTPException(status_code=400, detail="Unsupported export type.")
