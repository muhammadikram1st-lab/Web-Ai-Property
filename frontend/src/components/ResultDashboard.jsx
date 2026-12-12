import React, { useState } from 'react';
import {
  Building,
  CheckCircle,
  AlertTriangle,
  TrendingDown,
  FileDown,
  RotateCcw,
  Layers,
  Milestone,
  MapPin,
} from 'lucide-react';
import ComparableListings from './ComparableListings';

export function formatRupiah(num) {
  if (!num) return 'Rp 0';
  return 'Rp ' + Math.round(num).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export const POI_LABELS = [
  { key: 'krl', name: 'Stasiun KRL' },
  { key: 'mrt', name: 'Stasiun MRT' },
  { key: 'lrt', name: 'Stasiun LRT' },
  { key: 'transjakarta', name: 'Halte TransJakarta' },
  { key: 'tol', name: 'Gerbang Tol' },
  { key: 'sekolah', name: 'Sekolah & Kampus' },
  { key: 'rs', name: 'RS, Klinik & Puskesmas' },
  { key: 'mall', name: 'Mall & Pasar Besar' },
  { key: 'spbu', name: 'SPBU' },
  { key: 'bandara', name: 'Bandara' },
  { key: 'air', name: 'Sungai & Danau' },
  { key: 'banjir', name: 'Titik Rawan Banjir' },
];

const jt = (v) => (v ? `Rp ${(v / 1_000_000).toFixed(1)} Jt/m²` : '-');

export default function ResultDashboard({
  result,
  offeredPrice = null,
  fallbackComparables = [],
  onSelectComparable,
  savedListingIds = [],
  onToggleSaveListing,
  onReset,
  onPrintPdf,
  lang = 'id',
  t,
}) {
  const [radius, setRadius] = useState('r1km');
  if (!result) return null;

  const {
    hasil_valuasi = {},
    analisis_risiko = {},
    explainable_ai = {},
    distances = {},
    district = {},
    coordinates = {},
    comparable_listings = [],
    geospasial_osrm_12 = {},
    kepadatan_radius_36 = {},
    indikator_fisik_turunan = {},
    referensi_spasial = {},
  } = result;

  const osrm = Object.keys(geospasial_osrm_12).length ? geospasial_osrm_12 : distances.osrm_12 || {};
  const dens = Object.keys(kepadatan_radius_36).length ? kepadatan_radius_36 : distances.densities_36 || {};

  const comparables = comparable_listings.length > 0 ? comparable_listings : fallbackComparables;
  const fairPrice = hasil_valuasi.estimasi_harga_wajar || 0;
  const fairPpm2 = hasil_valuasi.estimasi_harga_per_m2 || 0;
  const lowerBound = hasil_valuasi.batas_bawah_wajar || 0;
  const upperBound = hasil_valuasi.batas_atas_wajar || 0;
  const riskStatus = analisis_risiko.status_kewajaran || 'Fair';
  const deviation = analisis_risiko.persentase_selisih || 0;
  const confidence = analisis_risiko.confidence_pct;
  const topFactors = explainable_ai.top_factors || [];

  let statusBadgeStyle = 'bg-emerald-50 text-emerald-800 border-emerald-300';
  let StatusIcon = CheckCircle;
  let statusLabel = t.result.status_fair;
  if (riskStatus === 'Overpriced') {
    statusBadgeStyle = 'bg-rose-50 text-rose-800 border-rose-300';
    StatusIcon = AlertTriangle;
    statusLabel = t.result.status_overpriced;
  } else if (riskStatus === 'Undervalued') {
    statusBadgeStyle = 'bg-violet-50 text-violet-800 border-violet-300';
    StatusIcon = TrendingDown;
    statusLabel = t.result.status_undervalued;
  }

  const ppm2Delta = (ref) =>
    ref && fairPpm2 ? Math.round(((fairPpm2 - ref) / ref) * 1000) / 10 : null;

  return (
    <div className="space-y-8 text-slate-900">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-white rounded-2xl border border-slate-200 no-print">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">{t.result.title}</h2>
          <p className="text-xs text-slate-500">
            {district.name ? `Kec. ${district.name}, ${district.city}` : 'DKI Jakarta'} • {coordinates.latitude?.toFixed(5)}, {coordinates.longitude?.toFixed(5)}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={onReset}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t.result.new_calc_btn}</span>
          </button>
          <button
            onClick={onPrintPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-slate-900 hover:bg-violet-700 cursor-pointer"
          >
            <FileDown className="w-4 h-4" />
            <span>{t.result.download_pdf}</span>
          </button>
        </div>
      </div>

      {/* Main Valuation Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-100">
          <div className="text-xs text-slate-500">
            <b className="text-slate-800">Analisis Valuasi Cerdas</b> • Berdasarkan spesifikasi rumah, harga pasar sekitar &amp; akses 12 fasilitas kota
          </div>
          <div className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-bold ${statusBadgeStyle}`}>
            <StatusIcon className="w-4 h-4" />
            <span>
              {statusLabel} ({deviation > 0 ? `+${deviation}%` : `${deviation}%`})
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-violet-700 flex items-center gap-1.5">
              <Building className="w-4 h-4" />
              <span>{t.result.fair_price_title}</span>
            </div>
            <div className="text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight">
              {formatRupiah(fairPrice)}
            </div>
            <div className="text-sm font-semibold text-slate-600">≈ {jt(fairPpm2)} tanah</div>
            <p className="text-xs text-slate-500 leading-relaxed">{analisis_risiko.keterangan}</p>
          </div>

          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-3">
            <div className="text-xs font-bold text-slate-800">{t.result.tolerance_band}</div>
            <div className="text-lg font-extrabold text-slate-800">
              {formatRupiah(lowerBound)} <span className="text-slate-400 font-normal">s/d</span> {formatRupiah(upperBound)}
            </div>
            <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
              <div className="bg-violet-600 h-full w-full" />
            </div>
            <div className="flex justify-between text-[11px] text-slate-500 font-mono">
              <span>Batas Bawah (-15%)</span>
              <span>Batas Atas (+15%)</span>
            </div>
            {offeredPrice > 0 && (
              <div className="pt-3 mt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <div className="text-slate-500">{t.result.offered_label}</div>
                  <div className="text-sm font-extrabold text-slate-900">{formatRupiah(offeredPrice)}</div>
                </div>
                <div className="text-right">
                  <div className="text-slate-500">Selisih dari Estimasi</div>
                  <div
                    className={`text-sm font-bold ${
                      offeredPrice > fairPrice
                        ? 'text-rose-700'
                        : offeredPrice < fairPrice
                        ? 'text-emerald-700'
                        : 'text-slate-700'
                    }`}
                  >
                    {offeredPrice > fairPrice
                      ? `Lebih mahal ${formatRupiah(offeredPrice - fairPrice)}`
                      : offeredPrice < fairPrice
                      ? `Lebih murah ${formatRupiah(fairPrice - offeredPrice)}`
                      : 'Sama persis dengan estimasi'}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Referensi Harga Pasar Sekitar & Proporsi Rumah */}
        <div className="pt-6 border-t border-slate-100 grid grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          {[
            {
              label: 'Pasaran Wilayah (Kecamatan)',
              value: jt(referensi_spasial.median_harga_m2_kecamatan),
              delta: ppm2Delta(referensi_spasial.median_harga_m2_kecamatan),
            },
            {
              label: 'Rata-rata 10 Rumah Sekitar',
              value: jt(referensi_spasial.knn10_mean_harga_m2),
              delta: ppm2Delta(referensi_spasial.knn10_mean_harga_m2),
            },
            {
              label: 'Harga Tengah 10 Rumah Sekitar',
              value: jt(referensi_spasial.knn10_median_harga_m2),
              sub: referensi_spasial.knn10_rata_jarak_km
                ? `Jarak rata-rata ${referensi_spasial.knn10_rata_jarak_km} km`
                : null,
            },
            {
              label: 'Perbandingan Bangunan & Tanah',
              value: indikator_fisik_turunan.rasio_bangunan_tanah
                ? `${Number(indikator_fisik_turunan.rasio_bangunan_tanah).toFixed(2)}x`
                : '-',
            },
            {
              label: 'Total Kamar (Tidur & Mandi)',
              value: indikator_fisik_turunan.total_ruangan ? `${indikator_fisik_turunan.total_ruangan} Kamar` : '-',
            },
          ].map((c) => (
            <div key={c.label} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-slate-500">{c.label}</div>
              <div className="text-sm font-bold text-slate-900 mt-1">{c.value}</div>
              {c.delta !== null && c.delta !== undefined && (
                <div className={`text-[11px] mt-0.5 font-semibold ${c.delta > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                  {Math.abs(c.delta)}% lebih {c.delta > 0 ? 'tinggi' : 'rendah'} dari pasaran
                </div>
              )}
              {c.sub && <div className="text-[11px] mt-0.5 text-slate-500">{c.sub}</div>}
            </div>
          ))}
        </div>

        {topFactors.length > 0 && (
          <div className="pt-6 border-t border-slate-100 space-y-3">
            <div className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-violet-600" />
              <span>{t.result.explainable_title}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {topFactors.map((item, idx) => (
                <div
                  key={idx}
                  className={`p-3.5 rounded-xl border text-xs flex flex-col justify-between ${
                    item.type === 'positive' ? 'bg-emerald-50/60 border-emerald-200' : 'bg-rose-50/60 border-rose-200'
                  }`}
                >
                  <div className="font-semibold text-slate-800">{item.factor}</div>
                  <div className={`mt-2 font-mono font-bold ${item.type === 'positive' ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {item.impact}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Geospatial Matrix: 12 OSRM + 36 Radius */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
            <Milestone className="w-4 h-4 text-violet-700" />
            <span>{t.result.spatial_title}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-slate-500 mr-1">Kepadatan radius:</span>
            {['r1km', 'r3km', 'r5km'].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRadius(r)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${
                  radius === r ? 'bg-violet-700 border-violet-700 text-white' : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                {r.replace('r', '').replace('km', ' km')}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Kategori Fasilitas</th>
                <th className="py-2.5 px-4 font-semibold text-right">Jarak Tempuh Jalan</th>
                <th className="py-2.5 px-4 font-semibold text-right">Jumlah Fasilitas (Radius {radius.replace('r', '').replace('km', ' km')})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {POI_LABELS.map((p) => (
                <tr key={p.key} className="hover:bg-slate-50/60">
                  <td className="py-2 px-4 font-medium text-slate-800 flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {p.name}
                  </td>
                  <td className="py-2 px-4 text-right font-mono font-bold text-slate-900">
                    {osrm[p.key] !== undefined ? `${osrm[p.key]} km` : '-'}
                  </td>
                  <td className="py-2 px-4 text-right font-mono font-bold text-violet-700">
                    {dens[p.key]?.[radius] ?? '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="text-[11px] text-slate-400 italic">* {t.result.disclaimer}</p>
      </div>

      {comparables.length > 0 && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 no-print">
          <ComparableListings
            listings={comparables}
            onSelectForSimulation={onSelectComparable}
            savedIds={savedListingIds}
            onToggleSave={onToggleSaveListing}
            title={t.result.comparables_title}
            subtitle="Rumah aktual terdekat dengan ukuran tanah & bangunan paling mirip, lengkap dengan indikator fasilitas umumnya."
            lang={lang}
          />
        </div>
      )}
    </div>
  );
}
