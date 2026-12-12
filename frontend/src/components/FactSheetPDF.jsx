import React from 'react';
import { formatRupiah, POI_LABELS } from './ResultDashboard';

export default function FactSheetPDF({ result, formData }) {
  if (!result) return null;

  const {
    id = 'VAL-' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-001',
    hasil_valuasi = {},
    analisis_risiko = {},
    explainable_ai = {},
    distances = {},
    district = {},
    coordinates = {},
    comparable_listings = [],
    geospasial_osrm_12 = {},
    kepadatan_radius_36 = {},
    referensi_spasial = {},
    indikator_fisik_turunan = {},
    created_at = new Date().toISOString(),
  } = result;
  const osrm = Object.keys(geospasial_osrm_12).length ? geospasial_osrm_12 : distances.osrm_12 || {};
  const dens = Object.keys(kepadatan_radius_36).length ? kepadatan_radius_36 : distances.densities_36 || {};
  const jt = (v) => (v ? `Rp ${(v / 1_000_000).toFixed(1)} Jt/m²` : '-');

  const dateStr = new Date(created_at).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const timeStr =
    new Date(created_at).toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    }) + ' WIB';

  return (
    <div className="print-only hidden p-8 bg-white text-slate-900 font-sans max-w-[210mm] mx-auto text-xs leading-relaxed">
      {/* Formal Header with Transparent Brand Logo */}
      <div className="flex justify-between items-center border-b-2 border-violet-950 pb-4 mb-5">
        <div className="flex items-center gap-3">
          <img src="/logo.png" alt="AI Property Jakarta" className="w-14 h-14 object-contain" />
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-violet-900 uppercase">
              AI Property Jakarta
            </h1>
            <p className="text-[11px] text-slate-600 font-medium">
              Platform Valuasi Harga Rumah Interaktif &amp; Analisis Lokasi DKI Jakarta
            </p>
            <p className="text-[10px] text-slate-400">
              Laporan Estimasi Nilai Pasar Wajar Properti
            </p>
          </div>
        </div>
        <div className="text-right text-[11px] font-mono text-slate-700">
          <div>
            <span className="font-semibold">ID DOKUMEN:</span> {id.slice(0, 18)}
          </div>
          <div>
            <span className="font-semibold">Tanggal:</span> {dateStr}
          </div>
          <div>
            <span className="font-semibold">Waktu:</span> {timeStr}
          </div>
        </div>
      </div>

      <div className="text-center my-4 py-2 bg-violet-50 border border-violet-200 rounded-md font-bold uppercase tracking-wider text-sm text-violet-950">
        Ringkasan Estimasi Harga Pasar Wajar Properti (Second Opinion)
      </div>

      {/* 1. Identitas & Lokasi */}
      <section className="mb-4">
        <h2 className="font-bold text-xs uppercase tracking-wider text-violet-900 border-b border-slate-200 pb-1 mb-2">
          1. Identitas &amp; Lokasi Properti
        </h2>
        <table className="w-full text-[11px]">
          <tbody>
            <tr>
              <td className="w-36 font-semibold py-0.5 text-slate-600">Alamat / Wilayah</td>
              <td>
                : {district.name ? `${district.name}, Kota Administrasi ${district.city}` : 'DKI Jakarta'}
              </td>
            </tr>
            <tr>
              <td className="font-semibold py-0.5 text-slate-600">Titik Koordinat</td>
              <td>
                : Latitude: {coordinates.latitude?.toFixed(6)}, Longitude:{' '}
                {coordinates.longitude?.toFixed(6)}
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* 2. Spesifikasi Fisik Bangunan */}
      <section className="mb-4">
        <h2 className="font-bold text-xs uppercase tracking-wider text-violet-900 border-b border-slate-200 pb-1 mb-2">
          2. Spesifikasi Fisik Bangunan
        </h2>
        <div className="grid grid-cols-3 gap-2 border border-slate-300 rounded-md p-3 bg-slate-50 text-[11px]">
          <div>
            <span className="text-slate-500">Luas Tanah:</span> <b>{formData?.luas_tanah} m²</b>
          </div>
          <div>
            <span className="text-slate-500">Luas Bangunan:</span> <b>{formData?.luas_bangunan} m²</b>
          </div>
          <div>
            <span className="text-slate-500">Kamar Tidur / Mandi:</span>{' '}
            <b>
              {formData?.kamar_tidur} / {formData?.kamar_mandi}
            </b>
          </div>
          <div>
            <span className="text-slate-500">Daya Listrik:</span> <b>{formData?.daya_listrik_va} VA</b>
          </div>
          <div>
            <span className="text-slate-500">Jumlah Lantai:</span> <b>{formData?.jumlah_lantai} Lantai</b>
          </div>
          <div>
            <span className="text-slate-500">Garasi Mobil:</span> <b>{formData?.garasi_mobil} Mobil</b>
          </div>
          <div>
            <span className="text-slate-500">Lebar Jalan:</span>{' '}
            <b>
              {Number(formData?.lebar_akses_jalan_mobil) === 2
                ? '2 Mobil (Papasan)'
                : Number(formData?.lebar_akses_jalan_mobil) === 0
                ? 'Gang Motor'
                : 'Pas 1 Mobil'}
            </b>
          </div>
          <div>
            <span className="text-slate-500">Sertifikat:</span>{' '}
            <b>{Number(formData?.shm_status) === 1 ? 'SHM Nama Sendiri' : 'Non-SHM / HGB'}</b>
          </div>
        </div>
      </section>

      {/* 3. Hasil Estimasi Nilai Pasar */}
      <section className="mb-4">
        <h2 className="font-bold text-xs uppercase tracking-wider text-violet-900 border-b border-slate-200 pb-1 mb-2">
          3. Hasil Estimasi Nilai Pasar &amp; Kewajaran Harga
        </h2>
        <div className="border border-violet-200 rounded-md p-3 space-y-1.5 text-[11px]">
          <div className="flex justify-between items-center text-sm font-bold text-slate-900 pb-1 border-b border-slate-200">
            <span>Estimasi Nilai Pasar Wajar:</span>
            <span className="text-violet-800">{formatRupiah(hasil_valuasi.estimasi_harga_wajar)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">Rentang Harga Wajar Pasar (±15%):</span>
            <span className="font-semibold">
              {formatRupiah(hasil_valuasi.batas_bawah_wajar)} s/d{' '}
              {formatRupiah(hasil_valuasi.batas_atas_wajar)}
            </span>
          </div>
          {formData?.harga_penawaran && (
            <div className="flex justify-between">
              <span className="text-slate-600">Harga Penawaran Penjual:</span>
              <span className="font-semibold">{formatRupiah(formData.harga_penawaran)}</span>
            </div>
          )}
          <div className="flex justify-between items-center pt-1 border-t border-slate-200">
            <span className="text-slate-600">Status Kewajaran Harga:</span>
            <span className="font-bold uppercase px-2 py-0.5 rounded-sm bg-violet-50 text-violet-900">
              {analisis_risiko.status_kewajaran} ({analisis_risiko.persentase_selisih}%)
            </span>
          </div>
        </div>
      </section>

      {/* 4. Faktor Penentu Harga */}
      {explainable_ai.top_factors && (
        <section className="mb-4">
          <h2 className="font-bold text-xs uppercase tracking-wider text-violet-900 border-b border-slate-200 pb-1 mb-2">
            4. Faktor Utama Penentu Harga
          </h2>
          <div className="space-y-1 text-[11px]">
            {explainable_ai.top_factors.map((f, i) => (
              <div key={i} className="flex justify-between items-center p-1.5 bg-slate-50 rounded-sm">
                <span>{f.factor}</span>
                <span
                  className={`font-mono font-bold ${
                    f.type === 'positive' ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {f.impact}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 5. Referensi Pembanding Terdekat */}
      {comparable_listings.length > 0 && (
        <section className="mb-4">
          <h2 className="font-bold text-xs uppercase tracking-wider text-violet-900 border-b border-slate-200 pb-1 mb-2">
            5. Referensi Properti Pembanding Terdekat (Data Pasar Riil)
          </h2>
          <div className="space-y-1 text-[10px]">
            {comparable_listings.slice(0, 3).map((c, idx) => (
              <div
                key={idx}
                className="flex justify-between items-center p-1.5 border border-slate-200 rounded-sm"
              >
                <span className="truncate max-w-sm">
                  <b>{c.district_name}</b> ({c.distance_km} km) — LT {Math.round(c.land_area)}m² / LB{' '}
                  {Math.round(c.building_area)}m² ({c.bedrooms}KT)
                </span>
                <span className="font-bold text-violet-900">
                  {c.price_display || formatRupiah(c.price)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 6. Referensi Spasial & Matriks Geospasial 12 Kategori */}
      <section className="mb-5">
        <h2 className="font-bold text-xs uppercase tracking-wider text-violet-900 border-b border-slate-200 pb-1 mb-2">
          6. Referensi Spasial &amp; Aksesibilitas 12 Kategori Fasilitas Umum
        </h2>
        <div className="grid grid-cols-4 gap-2 text-[10px] mb-2">
          <div className="p-1.5 border border-slate-200 rounded-sm">Pasaran Kecamatan: <b>{jt(referensi_spasial.median_harga_m2_kecamatan)}</b></div>
          <div className="p-1.5 border border-slate-200 rounded-sm">Rata-rata 10 Tetangga: <b>{jt(referensi_spasial.knn10_mean_harga_m2)}</b></div>
          <div className="p-1.5 border border-slate-200 rounded-sm">Bangunan/Tanah: <b>{indikator_fisik_turunan.rasio_bangunan_tanah ?? '-'}x</b></div>
          <div className="p-1.5 border border-slate-200 rounded-sm">Total Kamar: <b>{indikator_fisik_turunan.total_ruangan ?? '-'}</b></div>
        </div>
        <table className="w-full text-[10px] border border-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="text-left p-1">Fasilitas</th>
              <th className="text-right p-1">Jarak Jalan (km)</th>
              <th className="text-right p-1">R 1km</th>
              <th className="text-right p-1">R 3km</th>
              <th className="text-right p-1">R 5km</th>
            </tr>
          </thead>
          <tbody>
            {POI_LABELS.map((pl) => (
              <tr key={pl.key} className="border-t border-slate-100">
                <td className="p-1">{pl.name}</td>
                <td className="p-1 text-right font-mono">{osrm[pl.key] ?? '-'}</td>
                <td className="p-1 text-right font-mono">{dens[pl.key]?.r1km ?? '-'}</td>
                <td className="p-1 text-right font-mono">{dens[pl.key]?.r3km ?? '-'}</td>
                <td className="p-1 text-right font-mono">{dens[pl.key]?.r5km ?? '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Footer */}
      <div className="pt-3 border-t border-slate-300 flex justify-between items-end text-[10px] text-slate-500">
        <div className="max-w-md">
          <p className="font-semibold text-slate-700 uppercase">Disclaimer Legalitas:</p>
          <p>
            Dokumen ini diterbitkan secara otomatis oleh sistem kecerdasan buatan sebagai opini pembanding
            (second opinion). Bukan sertifikat Kantor Jasa Penilai Publik (KJPP) atau jaminan nilai perbankan resmi.
          </p>
        </div>
        <div className="border border-violet-300 p-2 text-center rounded-sm bg-violet-50">
          <img src="/logo.png" alt="Verified" className="w-10 h-10 mx-auto object-contain" />
          <span className="text-[8px] font-mono text-violet-900 font-bold">AI-VERIFIED</span>
        </div>
      </div>
    </div>
  );
}
