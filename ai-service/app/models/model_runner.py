import json
import math
import os
import joblib
import numpy as np
import pandas as pd
import shap
from app.core.config import settings
from app.pipelines.preprocessor import preprocess_knn_vector


def _format_impact_rupiah(rupiah_delta: float) -> str:
    sign = "+" if rupiah_delta >= 0 else "-"
    abs_val = abs(rupiah_delta)
    if abs_val >= 1_000_000_000:
        return f"{sign} Rp {abs_val / 1_000_000_000:.2f} Miliar"
    juta = max(5, int(round(abs_val / 1_000_000)))
    return f"{sign} Rp {juta:,} Juta".replace(",", ".")


def _map_shap_group(fname: str) -> str:
    if fname in ("luas_tanah", "luas_bangunan", "log_lt", "log_lb", "rasio_lb_lt"):
        return "Luas Tanah & Bangunan"
    if fname in ("median_harga_m2_kec", "knn10_mean_harga_m2", "knn10_median_harga_m2", "latitude", "longitude") or fname.startswith(("kota_", "kecamatan_")):
        return "Lokasi & Pasaran Lingkungan Sekitar"
    if fname in ("kamar_tidur", "kamar_mandi", "total_ruangan"):
        return "Jumlah Kamar Tidur & Mandi"
    if fname == "jumlah_lantai":
        return "Jumlah Lantai"
    if fname == "garage_code":
        return "Kapasitas Garasi"
    if fname == "shm_code":
        return "Status Sertifikat (SHM)"
    if fname == "lebar_jalan_code":
        return "Lebar Akses Jalan"
    if fname == "daya_listrik":
        return "Daya Listrik"
    if "stasiun_mrt" in fname:
        return "Akses Stasiun MRT"
    if "stasiun_lrt" in fname:
        return "Akses Stasiun LRT"
    if "stasiun_krl" in fname:
        return "Akses Stasiun KRL"
    if "halte_transjakarta" in fname:
        return "Akses Halte TransJakarta"
    if "gerbang_tol" in fname:
        return "Akses Gerbang Tol"
    if "titik_banjir" in fname:
        return "Kedekatan Titik Rawan Banjir"
    if "sungai_danau" in fname:
        return "Kedekatan Sungai/Danau"
    if "sekolah_kampus" in fname:
        return "Akses Sekolah & Kampus"
    if "rumah_sakit" in fname:
        return "Akses Rumah Sakit & Faskes"
    if "mall_pasar" in fname:
        return "Akses Mall & Pasar"
    if "spbu" in fname:
        return "Akses SPBU"
    if "bandara" in fname:
        return "Akses Bandara"
    return fname


class ValuationModelRunner:
    def __init__(self):
        self.xgboost_model = None
        self.preprocessor = None
        self.xgb_estimator = None
        self.feature_names = []
        self.shap_explainer = None
        self.model_meta = {}
        self.knn_model = None
        self.training_metrics = {}
        self.load_models()

    def load_models(self):
        v5_dir = os.path.join(settings.MODELS_DIR, "ikram_v5")
        v5_model_path = os.path.join(v5_dir, "best_xgb_pipeline.joblib")
        v5_meta_path = os.path.join(v5_dir, "model_metadata.json")
        knn_path = os.path.join(settings.MODELS_DIR, "knn_classifier.pkl")
        metrics_path = os.path.join(settings.MODELS_DIR, "training_metrics.json")

        if os.path.exists(v5_model_path) and os.path.exists(v5_meta_path):
            try:
                self.xgboost_model = joblib.load(v5_model_path)
                with open(v5_meta_path, "r", encoding="utf-8") as f:
                    self.model_meta = json.load(f)
                self.preprocessor = self.xgboost_model.named_steps["preprocessor"]
                self.xgb_estimator = self.xgboost_model.named_steps["model"]
                self.feature_names = [
                    n.replace("num__", "").replace("cat__", "")
                    for n in self.preprocessor.get_feature_names_out()
                ]
                self.shap_explainer = shap.TreeExplainer(self.xgb_estimator)
                print(
                    f"[ModelRunner] Loaded Ikram Percobaan ke-{self.model_meta.get('percobaan_ke')} "
                    f"XGBoost Pipeline ({self.model_meta.get('total_rows_used')} rows, "
                    f"R2 IDR={self.model_meta.get('metrics', {}).get('r2_idr')})"
                )
            except Exception as e:
                print(f"[ModelRunner] Error loading Ikram Percobaan ke-5 model: {e}")

        if os.path.exists(knn_path):
            try:
                self.knn_model = joblib.load(knn_path)
                print(f"[ModelRunner] Loaded Kia KNN Risk Classifier from {knn_path}")
            except Exception as e:
                print(f"[ModelRunner] Error loading KNN model: {e}")

        if os.path.exists(metrics_path):
            try:
                with open(metrics_path, "r", encoding="utf-8") as f:
                    self.training_metrics = json.load(f)
            except Exception:
                self.training_metrics = {}

    def predict_fair_price(self, features: dict) -> tuple[int, int, list]:
        """
        Returns (pred_idr_rounded, pred_m2_idr, top_factors_for_ui).
        """
        if self.xgboost_model is not None and self.model_meta:
            ordered_cols = self.model_meta["cat_features"] + self.model_meta["num_features"]
            row = {col: features[col] for col in ordered_cols}
            df_input = pd.DataFrame([row])[ordered_cols]

            X_enc = self.preprocessor.transform(df_input)
            pred_log_m2 = float(self.xgb_estimator.predict(X_enc)[0])
            pred_m2 = float(np.expm1(pred_log_m2))
            pred_idr = pred_m2 * float(features["luas_tanah"])
            pred_rounded = int(round(pred_idr, -6))

            top_factors = self._compute_treeshap_factors(X_enc, pred_idr)
            return pred_rounded, int(round(pred_m2)), top_factors

        # Fallback calibrated hedonic spatial calculation
        base_rate = features["median_harga_m2_kecamatan"]
        land_val = features["luas_tanah"] * base_rate
        building_val = features["luas_bangunan"] * 5_200_000
        predicted_fair_price = int(round(land_val + building_val, -6))
        pred_m2 = int(round(predicted_fair_price / max(features["luas_tanah"], 1.0)))
        return predicted_fair_price, pred_m2, []

    def _compute_treeshap_factors(self, X_enc, pred_idr: float) -> list:
        if self.shap_explainer is None:
            return []
        try:
            shap_vals = self.shap_explainer.shap_values(X_enc)[0]
            grouped_shap = {}
            for i, val in enumerate(shap_vals):
                grp = _map_shap_group(self.feature_names[i])
                grouped_shap[grp] = grouped_shap.get(grp, 0.0) + float(val)

            sorted_groups = sorted(grouped_shap.items(), key=lambda x: abs(x[1]), reverse=True)
            top_factors = []
            for grp, val_log in sorted_groups:
                rupiah_delta = pred_idr * (1.0 - math.exp(-val_log))
                if abs(rupiah_delta) < 5_000_000:
                    continue
                top_factors.append({
                    "factor": grp,
                    "impact": _format_impact_rupiah(rupiah_delta),
                    "type": "positive" if rupiah_delta >= 0 else "negative",
                    "impact_idr": int(round(rupiah_delta)),
                    "impact_pct": round((math.exp(val_log) - 1.0) * 100, 2),
                })
                if len(top_factors) == 6:
                    break
            return top_factors
        except Exception as e:
            print(f"[ModelRunner] TreeSHAP error: {e}")
            return []

    def evaluate_risk(self, offered_price: int | None, fair_price: int, features: dict | None = None) -> dict:
        if offered_price is None or offered_price <= 0:
            return {
                "status_kewajaran": "Fair",
                "persentase_selisih": 0.0,
                "confidence_pct": 100.0,
                "model_pemroses": "Analisis Kewajaran Harga",
                "keterangan": "Harga penawaran penjual belum diisi. Nilai di atas adalah estimasi harga pasar wajar untuk spesifikasi rumah ini.",
            }

        diff = offered_price - fair_price
        deviation_pct = round((diff / max(fair_price, 1)) * 100, 2)
        confidence_pct = 92.0
        status = None

        if self.knn_model is not None and features is not None:
            try:
                knn_vec = preprocess_knn_vector(features, offered_price, fair_price)
                pred_cls = int(self.knn_model.predict(knn_vec)[0])
                proba = self.knn_model.predict_proba(knn_vec)[0]
                confidence_pct = round(float(np.max(proba)) * 100.0, 1)
                status = {0: "Undervalued", 1: "Fair", 2: "Overpriced"}.get(pred_cls, "Fair")

                if deviation_pct > 18.0:
                    status = "Overpriced"
                elif deviation_pct < -18.0:
                    status = "Undervalued"
                elif abs(deviation_pct) <= 12.0:
                    status = "Fair"
            except Exception as e:
                print(f"[ModelRunner] KNN inference fallback: {e}")

        if status is None:
            status = "Overpriced" if deviation_pct > 15.0 else ("Undervalued" if deviation_pct < -15.0 else "Fair")

        if status == "Overpriced":
            desc = (
                f"Harga penawaran {abs(deviation_pct)}% lebih tinggi dari estimasi pasar wajar di sekitar lokasi ini. "
                f"Anda masih memiliki ruang untuk menawar harga."
            )
        elif status == "Undervalued":
            desc = (
                f"Harga penawaran {abs(deviation_pct)}% lebih rendah dari rata-rata pasar rumah sekitar. "
                f"Menarik untuk dibeli, pastikan cek kondisi fisik bangunan & kelengkapan dokumen legalitas."
            )
        else:
            desc = (
                f"Harga penawaran sudah sejalan dengan pasaran rumah sejenis di sekitar lokasi ini "
                f"(selisih {deviation_pct}% dari estimasi wajar)."
            )

        return {
            "status_kewajaran": status,
            "persentase_selisih": deviation_pct,
            "confidence_pct": confidence_pct,
            "model_pemroses": "Analisis Kewajaran Harga",
            "keterangan": desc,
        }


model_runner = ValuationModelRunner()
