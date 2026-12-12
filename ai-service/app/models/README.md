# AI Models Directory

Tempat penyimpanan bobot model machine learning:
1. `xgboost_regressor.pkl` -> Model 1: Valuasi Harga Wajar Properti (PIC: Muhammad Ikram)
2. `knn_classifier.pkl`     -> Model 2: Deteksi Status Kewajaran / Risiko Penawaran (PIC: Kia Restu Nugraha)

Jika file `.pkl` belum dimasukkan, engine secara otomatis menjalankan inferensi komparasi empiris (*calibrated hedonic spatial regression*) berbasis NJOP & data pasar properti DKI Jakarta serta threshold KNN (+/- 15%). Begitu file model `.pkl` ditaruh di folder ini, engine akan otomatis memuat dan menggunakannya.
