import React from 'react';
import { Cpu, Network } from 'lucide-react';

const POI_TABLE = [
  [1, 'Sekolah dan Kampus', 'OpenStreetMap (Overpass & Nominatim)', 5638],
  [2, 'Rumah Sakit, Klinik, dan Puskesmas', 'OpenStreetMap + Satu Data DKI Jakarta', 2323],
  [3, 'Sungai dan Danau (Hidrografi)', 'OpenStreetMap (Overpass & Nominatim)', 1073],
  [4, 'SPBU', 'OpenStreetMap (Overpass & Nominatim)', 734],
  [5, 'Mall dan Pasar Besar', 'OpenStreetMap (Overpass & Nominatim)', 638],
  [6, 'Gerbang Tol', 'OpenStreetMap (Overpass & Nominatim)', 306],
  [7, 'Halte TransJakarta', 'Satu Data DKI Jakarta', 269],
  [8, 'Titik Rawan Bencana Banjir', 'Satu Data DKI Jakarta', 154],
  [9, 'Stasiun KRL Commuter Line', 'OpenStreetMap', 85],
  [10, 'Stasiun LRT', 'OpenStreetMap', 32],
  [11, 'Stasiun MRT', 'Satu Data DKI Jakarta', 13],
  [12, 'Bandara (Soekarno-Hatta & Halim)', 'Koordinat Resmi', 2],
];

const VARIABLES = [
  [1, 'Target (y)', 'Harga Rumah & Harga per m²', 'Numerik (Rupiah)', 'Harga jual dan harga per m² (ditransformasi ke skala logaritma saat pelatihan)'],
  [2, 'Lokasi', 'Kota Administratif & Kecamatan', 'Kategorikal', '5 kota administratif dan seluruh kecamatan DKI Jakarta'],
  [3, 'Lokasi', 'Koordinat Lintang & Bujur', 'Numerik (Derajat)', 'Titik latitude dan longitude rumah pada peta'],
  [4, 'Fisik Bangunan', 'Luas Tanah', 'Numerik (m²)', 'Luas lahan rumah secara keseluruhan'],
  [5, 'Fisik Bangunan', 'Luas Bangunan', 'Numerik (m²)', 'Total luas bangunan rumah'],
  [6, 'Fisik Bangunan', 'Rasio Bangunan terhadap Tanah', 'Numerik (Rasio)', 'Perbandingan luas bangunan dan luas tanah'],
  [7, 'Fisik Bangunan', 'Jumlah Kamar Tidur', 'Numerik (Unit)', 'Banyaknya kamar tidur'],
  [8, 'Fisik Bangunan', 'Jumlah Kamar Mandi', 'Numerik (Unit)', 'Banyaknya kamar mandi'],
  [9, 'Fisik Bangunan', 'Total Ruangan', 'Numerik (Unit)', 'Penjumlahan kamar tidur dan kamar mandi'],
  [10, 'Fisik Bangunan', 'Daya Listrik', 'Numerik (VA)', 'Kapasitas daya listrik terpasang'],
  [11, 'Fisik Bangunan', 'Kapasitas Garasi', 'Kategorikal (0, 1, 2)', 'Tidak ada (0), 1 mobil (1), 2 mobil lebih (2)'],
  [12, 'Fisik Bangunan', 'Status Sertifikat (SHM)', 'Biner (0, 1)', 'Non-SHM/HGB/lainnya (0) atau SHM (1)'],
  [13, 'Fisik Bangunan', 'Lebar Akses Jalan', 'Kategorikal (0, 1, 2)', 'Gang motor (0), muat 1 mobil (1), 2 mobil papasan (2)'],
  [14, 'Fisik Bangunan', 'Jumlah Lantai', 'Numerik (Lantai)', 'Banyaknya tingkat lantai bangunan'],
  [15, 'Geospasial (OSRM)', 'Jarak Rute Jalan Terdekat (12 Kategori)', 'Numerik (km)', 'Jarak tempuh jalan raya ke titik terdekat tiap 12 kategori fasilitas umum'],
  [16, 'Geospasial (Radius)', 'Kepadatan Fasilitas Radius 1, 3, & 5 km (36 Fitur)', 'Numerik (Jumlah Titik)', 'Banyaknya fasilitas di dalam radius 1, 3, dan 5 km untuk 12 kategori'],
  [17, 'Referensi Spasial', 'Median Harga per m² Kecamatan', 'Numerik (Rp/m²)', 'Nilai tengah pasaran harga per m² kecamatan (dari data latih)'],
  [18, 'Referensi Spasial', 'Pasaran Harga 10 Rumah Tetangga Terdekat', 'Numerik (Rp/m²)', 'Rata-rata & median harga per m² 10 rumah terdekat (Spatial KNN-10)'],
];

export default function FeaturesTab({ isNight = false }) {
  return (
    <div className="space-y-12 py-4">
      <div className="max-w-3xl space-y-2">
        <span className={`text-xs font-semibold uppercase tracking-widest ${isNight ? 'text-violet-400' : 'text-violet-700'}`}>Metodologi Penelitian</span>
        <h1 className={`text-3xl font-extrabold tracking-tight ${isNight ? 'text-white' : 'text-slate-900'}`}>
          Cara Kerja Penilaian Harga &amp; Data Lokasi
        </h1>
        <p className={`text-sm leading-relaxed ${isNight ? 'text-slate-300' : 'text-slate-600'}`}>
          Sistem menganalisis 18 kelompok indikator (68 faktor penilaian) yang menggabungkan spesifikasi fisik bangunan, 11.267 titik fasilitas umum DKI Jakarta, serta perbandingan harga rumah riil di sekitar lokasi.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-7 border border-slate-200 space-y-3">
          <div className="w-10 h-10 rounded-lg bg-violet-50 border border-violet-100 text-violet-700 flex items-center justify-center">
            <Cpu className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">Mesin Estimasi Harga Rumah</h2>
          <p className="text-xs text-slate-500">Berbasis 7.612 data pasar rumah DKI Jakarta</p>
          <p className="text-sm text-slate-600 leading-relaxed">
            Menghitung kisaran harga wajar rumah dari 68 indikator bangunan &amp; akses lokasi, lalu merinci faktor mana saja yang menaikkan atau menurunkan harga dalam Rupiah.
          </p>
          <div className="pt-3 border-t border-slate-100 text-xs font-mono font-bold text-slate-800">
            Akurasi R² = 0.88 • Median Selisih 14.8% • 7.612 sampel bersih
          </div>
        </div>

        <div className="bg-white rounded-2xl p-7 border border-slate-200 space-y-3">
          <div className="w-10 h-10 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-700 flex items-center justify-center">
            <Network className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">Analisis Kewajaran Harga Penjual</h2>
          <p className="text-xs text-slate-500">Pembanding harga pasar lingkungan sekitar</p>
          <p className="text-sm text-slate-600 leading-relaxed">
            Membandingkan harga penawaran penjual (Harga Wajar / Di Atas Pasaran / Di Bawah Pasaran) terhadap estimasi pasar, pasaran kecamatan, dan 10 rumah terdekat.
          </p>
          <div className="pt-3 border-t border-slate-100 text-xs font-mono font-bold text-slate-800">
            Rentang Toleransi Wajar ±15% • 11.267 Titik Fasilitas
          </div>
        </div>
      </div>

      {/* Tabel 3.2 */}
      <div className="space-y-3">
        <h2 className={`text-lg font-bold ${isNight ? 'text-white' : 'text-slate-900'}`}>Rincian Sumber dan Jumlah Data Geospasial (POI) DKI Jakarta</h2>
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 font-semibold w-12">No</th>
                <th className="py-3 px-4 font-semibold">Kategori Fasilitas (POI)</th>
                <th className="py-3 px-4 font-semibold">Sumber Data</th>
                <th className="py-3 px-4 font-semibold text-right">Jumlah Titik Bersih</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {POI_TABLE.map(([no, name, src, n]) => (
                <tr key={no}>
                  <td className="py-2.5 px-4 font-mono text-slate-400">{no}</td>
                  <td className="py-2.5 px-4 font-semibold text-slate-900">{name}</td>
                  <td className="py-2.5 px-4">{src}</td>
                  <td className="py-2.5 px-4 text-right font-mono font-bold">{n.toLocaleString('id-ID')}</td>
                </tr>
              ))}
              <tr className="bg-violet-50/60 font-bold text-slate-900">
                <td colSpan={3} className="py-3 px-4">Total Keseluruhan Titik Geospasial (Gabungan Bersih Tanpa Duplikat Koordinat)</td>
                <td className="py-3 px-4 text-right font-mono text-violet-800">11.267</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Variabel */}
      <div className="space-y-3">
        <h2 className={`text-lg font-bold ${isNight ? 'text-white' : 'text-slate-900'}`}>Variabel Penelitian Valuasi Harga Rumah</h2>
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 font-semibold w-12">No</th>
                <th className="py-3 px-4 font-semibold">Kelompok</th>
                <th className="py-3 px-4 font-semibold">Nama Variabel</th>
                <th className="py-3 px-4 font-semibold">Tipe / Satuan</th>
                <th className="py-3 px-4 font-semibold">Keterangan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {VARIABLES.map(([no, grp, name, type, desc]) => (
                <tr key={no}>
                  <td className="py-2.5 px-4 font-mono text-slate-400">{no}</td>
                  <td className="py-2.5 px-4 whitespace-nowrap">
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium">{grp}</span>
                  </td>
                  <td className="py-2.5 px-4 font-semibold text-slate-900">{name}</td>
                  <td className="py-2.5 px-4 whitespace-nowrap">{type}</td>
                  <td className="py-2.5 px-4 text-slate-600">{desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
