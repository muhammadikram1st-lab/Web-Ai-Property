import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Archive,
  BarChart3,
  CheckCircle2,
  Cpu,
  Database,
  Download,
  Loader2,
  Play,
  RotateCcw,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import {
  createAdminDatasetSnapshot,
  deleteAdminModelVersion,
  downloadAdminDataset,
  fetchAdminMlStatus,
  promoteAdminModel,
  runAdminMlEvaluation,
  runAdminMlRetrain,
} from '../services/api';
import { formatRupiah } from './ResultDashboard';

function formatDateTime(iso, en = false) {
  if (!iso || iso === '-') return '-';
  try {
    return new Intl.DateTimeFormat(en ? 'en-GB' : 'id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function SpeedometerGauge({ label, valueText, subText, ratio, accent = '#7C3AED', badge, isNight }) {
  const clamped = Math.max(0, Math.min(1, ratio));
  const r = 64;
  const cx = 86;
  const cy = 78;
  const halfCirc = Math.PI * r;
  const dashOffset = halfCirc * (1 - clamped);
  const trackColor = isNight ? '#1E293B' : '#E2E8F0';
  const tickColor = isNight ? '#475569' : '#94A3B8';

  return (
    <div
      className={`rounded-xl border p-4 flex flex-col items-center text-center transition-colors ${
        isNight ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50/80 border-slate-200/80'
      }`}
    >
      <span className={`text-[11px] font-semibold uppercase tracking-wider mb-1 ${isNight ? 'text-slate-400' : 'text-slate-500'}`}>
        {label}
      </span>
      <svg viewBox="0 0 172 96" className="w-44 h-24 overflow-visible">
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke={trackColor}
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke={accent}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={halfCirc}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 700ms ease-out' }}
        />
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const ang = Math.PI * (1 - t);
          const x1 = cx + (r - 10) * Math.cos(ang);
          const y1 = cy - (r - 10) * Math.sin(ang);
          const x2 = cx + (r - 15) * Math.cos(ang);
          const y2 = cy - (r - 15) * Math.sin(ang);
          return <line key={t} x1={x1} y1={y1} x2={x2} y2={y2} stroke={tickColor} strokeWidth="1.4" />;
        })}
        <text
          x={cx}
          y={cy - 14}
          textAnchor="middle"
          className="font-mono font-extrabold"
          fontSize="22"
          fill={isNight ? '#F8FAFC' : '#0F172A'}
        >
          {valueText}
        </text>
        <text
          x={cx}
          y={cy + 6}
          textAnchor="middle"
          fontSize="10"
          fontWeight="600"
          fill={accent}
        >
          {badge}
        </text>
      </svg>
      <span className={`text-[11px] mt-1 ${isNight ? 'text-slate-400' : 'text-slate-500'}`}>{subText}</span>
    </div>
  );
}

export default function AdminMlopsPanel({
  mode = 'mlops', // 'mlops' | 'datasets'
  lang = 'id',
  isNight = false,
}) {
  const en = lang === 'en';
  const [statusData, setStatusData] = useState(null);
  const [evalReport, setEvalReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState('');
  const [retrainNote, setRetrainNote] = useState('');
  const [snapshotNote, setSnapshotNote] = useState('');
  const [selectedRunTag, setSelectedRunTag] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadStatus = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAdminMlStatus();
      setStatusData(data);
    } catch (err) {
      setError(err.message || 'Gagal memuat status MLOps.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const handleEvaluate = async (scope) => {
    setBusyAction(`eval_${scope}`);
    setError('');
    setNotice('');
    try {
      const report = await runAdminMlEvaluation(scope);
      setEvalReport(report);
      setNotice(
        en
          ? `Model evaluation completed across ${report.sample_count} verified properties.`
          : `Evaluasi akurasi model selesai pada ${report.sample_count} properti terverifikasi.`
      );
    } catch (err) {
      setError(err.message || 'Gagal menjalankan evaluasi model.');
    } finally {
      setBusyAction('');
    }
  };

  const handleRetrain = async (e) => {
    e.preventDefault();
    setBusyAction('retrain');
    setError('');
    setNotice('');
    try {
      const res = await runAdminMlRetrain(retrainNote);
      setRetrainNote('');
      const createdTag = res?.data?.run?.version_tag || res?.data?.metrics?.version_tag || '';
      if (createdTag) setSelectedRunTag(createdTag);
      setNotice(res.message || 'Kandidat model baru selesai dilatih.');
      await loadStatus();
    } catch (err) {
      setError(err.message || 'Gagal menjalankan retraining.');
    } finally {
      setBusyAction('');
    }
  };

  const handlePromote = async (versionTag) => {
    setBusyAction(`promote_${versionTag}`);
    setError('');
    setNotice('');
    try {
      const res = await promoteAdminModel(versionTag);
      setNotice(res.message || `Versi ${versionTag} berhasil diaktifkan.`);
      await loadStatus();
    } catch (err) {
      setError(err.message || 'Gagal mengaktifkan versi model.');
    } finally {
      setBusyAction('');
    }
  };

  const handleDeleteVersion = async (versionTag) => {
    const confirmed = window.confirm(
      en
        ? `Delete model version "${versionTag}" permanently from history and storage?`
        : `Hapus versi model "${versionTag}" secara permanen dari riwayat dan penyimpanan?`
    );
    if (!confirmed) return;

    setBusyAction(`delete_${versionTag}`);
    setError('');
    setNotice('');
    try {
      const res = await deleteAdminModelVersion(versionTag);
      if (selectedRunTag === versionTag) setSelectedRunTag('');
      setNotice(res.message || `Versi ${versionTag} berhasil dihapus.`);
      await loadStatus();
    } catch (err) {
      setError(err.message || 'Gagal menghapus versi model.');
    } finally {
      setBusyAction('');
    }
  };

  const handleManualSnapshot = async (e) => {
    e.preventDefault();
    setBusyAction('snapshot');
    setError('');
    setNotice('');
    try {
      const res = await createAdminDatasetSnapshot(snapshotNote);
      setSnapshotNote('');
      setNotice(res.message || 'Snapshot backup dataset berhasil dibuat.');
      await loadStatus();
    } catch (err) {
      setError(err.message || 'Gagal membuat snapshot backup.');
    } finally {
      setBusyAction('');
    }
  };

  const handleDownload = async (type) => {
    setBusyAction(`dl_${type}`);
    setError('');
    setNotice('');
    try {
      const fname = await downloadAdminDataset(type);
      setNotice(en ? `Downloaded ${fname}.` : `File backup ${fname} berhasil diunduh.`);
    } catch (err) {
      setError(err.message || 'Gagal mengunduh dataset.');
    } finally {
      setBusyAction('');
    }
  };

  const cardSurface = isNight
    ? 'bg-[#0F172A] border-slate-800 text-slate-100'
    : 'bg-white border-slate-200/90 text-slate-900 shadow-2xs';
  const mutedText = isNight ? 'text-slate-400' : 'text-slate-500';
  const boxCls = isNight ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200/80';
  const inputCls = isNight
    ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-violet-500'
    : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-violet-600';

  if (loading && !statusData) {
    return (
      <div className={`rounded-xl border p-12 flex flex-col items-center justify-center gap-3 ${cardSurface}`}>
        <Loader2 className="w-5 h-5 animate-spin text-violet-500" />
        <span className={`text-xs ${mutedText}`}>
          {en ? 'Connecting to AI Service & Dataset Vault...' : 'Memuat status AI Service & Dataset Vault...'}
        </span>
      </div>
    );
  }

  const aiOnline = Boolean(statusData?.ai_online);
  const activeModel = statusData?.active_model || {};
  const metrics = activeModel.metrics || {};
  const pool = statusData?.pool || {};
  const snapshots = statusData?.snapshots || [];
  const runs = statusData?.training_runs || [];

  return (
    <div className="space-y-6">
      {!aiOnline && (
        <div
          className={`p-4 rounded-xl border text-xs flex items-start gap-2.5 ${
            isNight ? 'bg-amber-950/35 border-amber-900/60 text-amber-200' : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
          <span>
            {en
              ? 'Python AI Service (port 8001) is currently offline. Start ai-service to run live drift evaluation, retraining, or ZIP exports.'
              : 'Layanan AI Python (port 8001) belum aktif. Jalankan ai-service agar fitur evaluasi model, retraining, dan download ZIP berjalan.'}
          </span>
        </div>
      )}

      {notice && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center justify-between gap-2.5 ${
            isNight
              ? 'bg-emerald-950/30 border-emerald-900/60 text-emerald-200'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{notice}</span>
          </span>
          <button type="button" onClick={() => setNotice('')} className="cursor-pointer opacity-70 hover:opacity-100">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {error && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center gap-2.5 ${
            isNight ? 'bg-rose-950/40 border-rose-900/60 text-rose-200' : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
          <span>{error}</span>
        </div>
      )}

      {/* ===== MODE 1: MODEL EVALUATION & RETRAINING ===== */}
      {mode === 'mlops' && (
        <div className="space-y-6">
          {/* Active Model Summary KPIs */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
            <div className={`rounded-xl border p-5 space-y-1.5 ${cardSurface}`}>
              <div className="flex items-center justify-between">
                <span className={`text-xs font-medium ${mutedText}`}>{en ? 'Active Model Version' : 'Versi Model Aktif'}</span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                    aiOnline
                      ? isNight
                        ? 'bg-emerald-950/50 text-emerald-300 border border-emerald-800'
                        : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}
                >
                  {aiOnline ? 'Online' : 'Offline'}
                </span>
              </div>
              <div className="text-base font-extrabold font-mono truncate">
                {activeModel.active_version || 'v1.0_original'}
              </div>
              <div className={`text-[11px] ${mutedText}`}>
                {activeModel.total_rows_used || 7612} {en ? 'training rows' : 'sampel latih'}
              </div>
            </div>

            <div className={`rounded-xl border p-5 space-y-1.5 ${cardSurface}`}>
              <span className={`text-xs font-medium ${mutedText}`}>Akurasi Model (R² IDR)</span>
              <div className="text-2xl font-extrabold font-mono tabular-nums">
                {metrics.r2_idr ?? '0.8847'}
              </div>
              <div className={`text-[11px] ${mutedText}`}>R² Log: {metrics.r2_log ?? '0.9277'}</div>
            </div>

            <div className={`rounded-xl border p-5 space-y-1.5 ${cardSurface}`}>
              <span className={`text-xs font-medium ${mutedText}`}>Median Error (MdAPE)</span>
              <div className="text-2xl font-extrabold font-mono tabular-nums">
                {metrics.median_ape_pct ?? '15.56'}%
              </div>
              <div className={`text-[11px] ${mutedText}`}>MAPE: {metrics.mape_pct ?? '22.84'}%</div>
            </div>

            <div className={`rounded-xl border p-5 space-y-1.5 ${cardSurface}`}>
              <span className={`text-xs font-medium ${mutedText}`}>
                {en ? 'Verified Member Pool' : 'Data Iklan Terverifikasi'}
              </span>
              <div className="text-2xl font-extrabold font-mono tabular-nums">
                {pool.verified_member_listings ?? 0}
              </div>
              <div className={`text-[11px] ${mutedText}`}>
                {pool.untrained_member_listings ?? 0} {en ? 'new since last promote' : 'belum masuk training'}
              </div>
            </div>
          </div>

          {/* 1. Model Drift / Live Accuracy Check */}
          <div className={`rounded-xl border p-6 space-y-5 ${cardSurface}`}>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-bold flex items-center gap-2">
                  <Activity className="w-4 h-4 text-violet-600" />
                  <span>{en ? 'Live Accuracy & Market Drift Check' : 'Uji Akurasi Model terhadap Data Pasar Terbaru'}</span>
                </h2>
                <p className={`text-xs mt-1 ${mutedText}`}>
                  {en
                    ? 'Test the active XGBoost pipeline against verified member listings or a random sample of active Jakarta listings.'
                    : 'Uji apakah model aktif masih akurat memprediksi harga pada data iklan terverifikasi terbaru (anti-data poisoning).'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={!aiOnline || Boolean(busyAction)}
                  onClick={() => handleEvaluate('member')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer disabled:opacity-50 ${
                    isNight ? 'bg-violet-600 hover:bg-violet-500' : 'bg-slate-900 hover:bg-violet-700'
                  }`}
                >
                  {busyAction === 'eval_member' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{en ? 'Evaluate Verified Listings' : 'Cek Akurasi Data Baru'}</span>
                </button>
                <button
                  type="button"
                  disabled={!aiOnline || Boolean(busyAction)}
                  onClick={() => handleEvaluate('benchmark')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer disabled:opacity-50 ${
                    isNight ? 'border-slate-700 text-slate-200 hover:bg-slate-800' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {busyAction === 'eval_benchmark' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Activity className="w-3.5 h-3.5" />}
                  <span>{en ? 'Run 30-Sample Benchmark' : 'Uji 30 Sampel Pasar'}</span>
                </button>
              </div>
            </div>

            {evalReport && (() => {
              const r2Num = Number(evalReport.r2_idr ?? 0);
              const mdapeNum = Number(evalReport.median_ape_pct ?? 0);
              const within15Num = Number(evalReport.within_15pct_rate ?? 0);
              const driftLabel =
                evalReport.drift_status === 'healthy'
                  ? 'Akurat (Sehat)'
                  : evalReport.drift_status === 'monitor'
                  ? 'Perlu Pantau'
                  : 'Disarankan Retrain';
              const driftAccent =
                evalReport.drift_status === 'healthy'
                  ? '#10B981'
                  : evalReport.drift_status === 'monitor'
                  ? '#F59E0B'
                  : '#EF4444';
              const sampleList = evalReport.samples || [];
              const lowErr = sampleList.filter((s) => Number(s.error_pct) <= 15).length;
              const midErr = sampleList.filter((s) => Number(s.error_pct) > 15 && Number(s.error_pct) <= 30).length;
              const highErr = sampleList.filter((s) => Number(s.error_pct) > 30).length;
              const totalS = Math.max(sampleList.length, 1);

              return (
                <div className="space-y-5 pt-4 border-t border-slate-200/70 dark:border-slate-800">
                  {/* Live Speedometer Gauges for Accuracy Test */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <SpeedometerGauge
                      label={en ? 'Live Test R² (IDR)' : 'Skor R² Uji (Live)'}
                      valueText={evalReport.r2_idr !== null && evalReport.r2_idr !== undefined ? String(evalReport.r2_idr) : '-'}
                      badge={driftLabel}
                      subText={`Sampel diuji: ${evalReport.sample_count} rumah`}
                      ratio={Math.max(0, Math.min(1, r2Num))}
                      accent="#7C3AED"
                      isNight={isNight}
                    />
                    <SpeedometerGauge
                      label={en ? 'Live Median Error (MdAPE)' : 'Median Error Uji (MdAPE)'}
                      valueText={`${evalReport.median_ape_pct ?? '-'}%`}
                      badge={`MAPE: ${evalReport.mape_pct ?? '-'}%`}
                      subText="Batas sehat pasar ≤ 20%"
                      ratio={Math.max(0.1, Math.min(1, 1 - mdapeNum / 50))}
                      accent="#0EA5E9"
                      isNight={isNight}
                    />
                    <SpeedometerGauge
                      label={en ? 'Within ±15% Fair Band' : 'Ketepatan Rentang ±15%'}
                      valueText={`${evalReport.within_15pct_rate ?? '-'}%`}
                      badge={`Status: ${driftLabel}`}
                      subText={`${lowErr} dari ${sampleList.length} sampel presisi`}
                      ratio={Math.max(0, Math.min(1, within15Num / 100))}
                      accent={driftAccent}
                      isNight={isNight}
                    />
                  </div>

                  {/* Live Error Distribution Bar */}
                  {sampleList.length > 0 && (
                    <div className={`rounded-xl border p-4 space-y-2.5 ${boxCls}`}>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-bold flex items-center gap-1.5">
                          <BarChart3 className="w-3.5 h-3.5 text-violet-500" />
                          <span>{en ? 'Live Sample Error Distribution' : 'Distribusi Selisih Prediksi Sampel Uji'}</span>
                        </span>
                        <div className="flex flex-wrap items-center gap-3 text-[11px]">
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                            <span>≤ 15% Wajar: <b>{lowErr}</b></span>
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                            <span>15–30% Moderat: <b>{midErr}</b></span>
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                            <span>&gt; 30% Tinggi: <b>{highErr}</b></span>
                          </span>
                        </div>
                      </div>
                      <div className={`w-full h-3 rounded-full overflow-hidden flex ${isNight ? 'bg-slate-800' : 'bg-slate-200'}`}>
                        <div className="bg-emerald-500 h-full transition-all duration-500" style={{ width: `${(lowErr / totalS) * 100}%` }} />
                        <div className="bg-amber-500 h-full transition-all duration-500" style={{ width: `${(midErr / totalS) * 100}%` }} />
                        <div className="bg-rose-500 h-full transition-all duration-500" style={{ width: `${(highErr / totalS) * 100}%` }} />
                      </div>
                    </div>
                  )}

                  {sampleList.length > 0 && (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className={`border-b ${isNight ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                          <tr>
                            <th className="py-2 pr-3 font-semibold">Properti</th>
                            <th className="py-2 px-3 font-semibold">Kecamatan</th>
                            <th className="py-2 px-3 font-semibold text-right">Harga Aktual</th>
                            <th className="py-2 px-3 font-semibold text-right">Prediksi AI</th>
                            <th className="py-2 pl-3 font-semibold text-right">Selisih</th>
                          </tr>
                        </thead>
                        <tbody className={`divide-y ${isNight ? 'divide-slate-800/80' : 'divide-slate-100'}`}>
                          {sampleList.slice(0, 8).map((s, idx) => (
                            <tr key={`${s.id || idx}`}>
                              <td className="py-2 pr-3 font-medium max-w-[260px] truncate">{s.title}</td>
                              <td className={`py-2 px-3 ${mutedText}`}>{s.district_name}</td>
                              <td className="py-2 px-3 text-right font-mono tabular-nums">{formatRupiah(s.actual_price)}</td>
                              <td className="py-2 px-3 text-right font-mono tabular-nums">{formatRupiah(s.predicted_price)}</td>
                              <td className="py-2 pl-3 text-right font-mono font-bold tabular-nums">{s.error_pct}%</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>

          {/* 2. Candidate Retraining & Compare/Promote Table */}
          <div className={`rounded-xl border p-6 space-y-5 ${cardSurface}`}>
            <div>
              <h2 className="text-sm font-bold flex items-center gap-2">
                <Cpu className="w-4 h-4 text-violet-600" />
                <span>{en ? 'Candidate Model Retraining (Compare Before Swap)' : 'Jalankan Training Kandidat Model Baru'}</span>
              </h2>
              <p className={`text-xs mt-1 ${mutedText}`}>
                {en
                  ? 'Builds a new candidate model + automatic dataset snapshot without overwriting the active production model. Compare R² and Error before activating.'
                  : 'Melatih kandidat model baru dari gabungan dataset asli + iklan terverifikasi sekaligus membuat auto-snapshot tanpa menimpa model aktif.'}
              </p>
            </div>

            <form onSubmit={handleRetrain} className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={retrainNote}
                onChange={(e) => setRetrainNote(e.target.value)}
                placeholder={
                  en
                    ? 'Optional training note (e.g. Q4 Jakarta South verified batch)'
                    : 'Catatan opsional versi training (misal: Batch iklan terverifikasi Des 2026)'
                }
                className={`flex-1 px-3.5 py-2.5 rounded-lg border text-xs focus:outline-hidden focus:ring-2 focus:ring-violet-500/20 ${inputCls}`}
              />
              <button
                type="submit"
                disabled={!aiOnline || Boolean(busyAction)}
                className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold text-white cursor-pointer disabled:opacity-50 shrink-0 ${
                  isNight ? 'bg-violet-600 hover:bg-violet-500' : 'bg-slate-900 hover:bg-violet-700'
                }`}
              >
                {busyAction === 'retrain' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Cpu className="w-3.5 h-3.5" />}
                <span>{en ? 'Run Candidate Retraining' : 'Jalankan Training Kandidat'}</span>
              </button>
            </form>

            {/* Visual Retraining Candidate Diagnostics (appears after retraining or clicking Bandingkan) */}
            {(() => {
              const selectedRun = runs.find((r) => r.version_tag === selectedRunTag);
              if (!selectedRun) return null;
              const isSelectedActive = activeModel.active_version === selectedRun.version_tag;
              const oldR2 = Number(selectedRun.old_r2 ?? 0);
              const newR2 = Number(selectedRun.new_r2 ?? 0);
              const diffR2 = newR2 - oldR2;
              const oldErr = Number(selectedRun.old_mape ?? 0);
              const newErr = Number(selectedRun.new_mape ?? 0);
              const diffErr = newErr - oldErr;

              return (
                <div className={`rounded-xl border p-4 space-y-4 ${boxCls}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold flex items-center gap-2">
                        <BarChart3 className="w-4 h-4 text-violet-500" />
                        <span>
                          {en ? 'Candidate Diagnostics:' : 'Diagnostik Hasil Retraining:'}{' '}
                          <span className="font-mono text-violet-500">{selectedRun.version_tag}</span>
                        </span>
                      </div>
                      <p className={`text-[11px] mt-0.5 ${mutedText}`}>
                        Dataset: {selectedRun.base_sample_count} dasar + {selectedRun.added_verified_count} iklan terverifikasi baru
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedRunTag('')}
                      className={`p-1 rounded-lg cursor-pointer ${isNight ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-200 text-slate-500'}`}
                      title="Tutup pratinjau"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                    <SpeedometerGauge
                      label="Akurasi R² Kandidat"
                      valueText={newR2.toFixed(4)}
                      badge={`${diffR2 >= 0 ? '▲ +' : '▼ '}${diffR2.toFixed(4)} vs Lama`}
                      subText={`Model Lama: ${oldR2.toFixed(4)}`}
                      ratio={Math.max(0, Math.min(1, newR2))}
                      accent={diffR2 >= 0 ? '#7C3AED' : '#F59E0B'}
                      isNight={isNight}
                    />
                    <SpeedometerGauge
                      label="Median Error Kandidat"
                      valueText={`${newErr.toFixed(2)}%`}
                      badge={`${diffErr <= 0 ? '▼ ' : '▲ +'}${diffErr.toFixed(2)}% vs Lama`}
                      subText={`Model Lama: ${oldErr.toFixed(2)}%`}
                      ratio={Math.max(0.1, Math.min(1, 1 - newErr / 50))}
                      accent={diffErr <= 0 ? '#10B981' : '#EF4444'}
                      isNight={isNight}
                    />
                    <div className={`rounded-xl border p-4 space-y-3 ${cardSurface}`}>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-violet-500">
                        Perbandingan Lama vs Baru
                      </div>
                      <div className="space-y-2 text-xs">
                        <div className="space-y-1">
                          <div className="flex justify-between font-mono text-[11px]">
                            <span className={mutedText}>R² Lama</span>
                            <span>{oldR2.toFixed(4)}</span>
                          </div>
                          <div className={`w-full h-2 rounded-full overflow-hidden ${isNight ? 'bg-slate-800' : 'bg-slate-200'}`}>
                            <div className="h-full bg-slate-400 rounded-full" style={{ width: `${Math.max(5, Math.min(100, oldR2 * 100))}%` }} />
                          </div>
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between font-mono text-[11px]">
                            <span className="font-semibold text-violet-500">R² Kandidat</span>
                            <b>{newR2.toFixed(4)}</b>
                          </div>
                          <div className={`w-full h-2 rounded-full overflow-hidden ${isNight ? 'bg-slate-800' : 'bg-slate-200'}`}>
                            <div className="h-full bg-violet-600 rounded-full" style={{ width: `${Math.max(5, Math.min(100, newR2 * 100))}%` }} />
                          </div>
                        </div>
                      </div>
                      {!isSelectedActive && (
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            disabled={!aiOnline || Boolean(busyAction)}
                            onClick={() => handlePromote(selectedRun.version_tag)}
                            className={`flex-1 py-1.5 px-3 rounded-lg text-[11px] font-semibold text-white cursor-pointer disabled:opacity-50 ${
                              isNight ? 'bg-violet-600 hover:bg-violet-500' : 'bg-slate-900 hover:bg-violet-700'
                            }`}
                          >
                            {busyAction === `promote_${selectedRun.version_tag}` ? '...' : 'Aktifkan'}
                          </button>
                          <button
                            type="button"
                            disabled={!aiOnline || Boolean(busyAction)}
                            onClick={() => handleDeleteVersion(selectedRun.version_tag)}
                            className={`py-1.5 px-2.5 rounded-lg border text-[11px] font-semibold cursor-pointer disabled:opacity-50 inline-flex items-center gap-1 ${
                              isNight
                                ? 'border-rose-900/70 text-rose-300 hover:bg-rose-950/50'
                                : 'border-rose-200 text-rose-600 hover:bg-rose-50'
                            }`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Hapus</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Training Runs Comparison Table */}
            <div className="overflow-x-auto pt-2">
              <table className="w-full text-left text-xs">
                <thead className={`border-b ${isNight ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                  <tr>
                    <th className="py-2.5 pr-3 font-semibold">Versi</th>
                    <th className="py-2.5 px-3 font-semibold">Waktu</th>
                    <th className="py-2.5 px-3 font-semibold text-right">+Data Baru</th>
                    <th className="py-2.5 px-3 font-semibold text-right">R² (Lama → Baru)</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Error (Lama → Baru)</th>
                    <th className="py-2.5 px-3 font-semibold">Status</th>
                    <th className="py-2.5 pl-3 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${isNight ? 'divide-slate-800/80' : 'divide-slate-100'}`}>
                  {runs.length === 0 ? (
                    <tr>
                      <td colSpan={7} className={`py-6 text-center ${mutedText}`}>
                        {en
                          ? 'No candidate retraining runs yet. Active model is v1.0_original.'
                          : 'Belum ada riwayat retraining dari web. Model aktif saat ini adalah v1.0_original.'}
                      </td>
                    </tr>
                  ) : (
                    runs.map((r) => {
                      const isActive = activeModel.active_version === r.version_tag;
                      const isSelected = selectedRunTag === r.version_tag;
                      return (
                        <tr key={r.id} className={isSelected ? (isNight ? 'bg-violet-950/20' : 'bg-violet-50/50') : ''}>
                          <td className="py-2.5 pr-3 font-mono font-semibold">{r.version_tag}</td>
                          <td className={`py-2.5 px-3 whitespace-nowrap ${mutedText}`}>{formatDateTime(r.created_at, en)}</td>
                          <td className="py-2.5 px-3 text-right font-mono">+{r.added_verified_count}</td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                            {r.old_r2 ?? '-'} → <b>{r.new_r2 ?? '-'}</b>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                            {r.old_mape ?? '-'}% → <b>{r.new_mape ?? '-'}%</b>
                          </td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                                isActive
                                  ? isNight
                                    ? 'bg-emerald-950/40 border-emerald-800 text-emerald-300'
                                    : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                  : boxCls
                              }`}
                            >
                              {isActive ? 'Aktif' : r.status}
                            </span>
                          </td>
                          <td className="py-2.5 pl-3 text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setSelectedRunTag(isSelected ? '' : r.version_tag)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                                  isSelected
                                    ? 'border-violet-500 bg-violet-600 text-white'
                                    : isNight
                                    ? 'border-slate-700 text-slate-200 hover:border-violet-500'
                                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                                }`}
                              >
                                <BarChart3 className="w-3 h-3" />
                                <span>{isSelected ? 'Tutup' : 'Grafik'}</span>
                              </button>
                              {!isActive && (
                                <button
                                  type="button"
                                  disabled={!aiOnline || Boolean(busyAction)}
                                  onClick={() => handlePromote(r.version_tag)}
                                  className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold text-white cursor-pointer disabled:opacity-50 ${
                                    isNight ? 'bg-violet-600 hover:bg-violet-500' : 'bg-slate-900 hover:bg-violet-700'
                                  }`}
                                >
                                  {busyAction === `promote_${r.version_tag}` ? '...' : en ? 'Activate' : 'Aktifkan'}
                                </button>
                              )}
                              {!isActive && r.version_tag !== 'v1.0_original' && (
                                <button
                                  type="button"
                                  disabled={!aiOnline || Boolean(busyAction)}
                                  onClick={() => handleDeleteVersion(r.version_tag)}
                                  title={en ? 'Delete model version' : 'Hapus versi model'}
                                  className={`p-1.5 rounded-lg border cursor-pointer disabled:opacity-50 ${
                                    isNight
                                      ? 'border-rose-900/70 text-rose-300 hover:bg-rose-950/50'
                                      : 'border-rose-200 text-rose-600 hover:bg-rose-50'
                                  }`}
                                >
                                  {busyAction === `delete_${r.version_tag}` ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <Trash2 className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ===== MODE 2: DATASET BACKUP VAULT ===== */}
      {mode === 'datasets' && (
        <div className="space-y-6">
          {/* 1-Click Direct Download Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {[
              {
                type: 'baseline',
                title: en ? 'Original Baseline (v1.0)' : 'Dataset Asli (v1.0 Baseline)',
                desc: en
                  ? 'Immutable read-only spatial reference CSV from original research (6,089 rows).'
                  : 'Dataset referensi spasial asli penelitian (read-only, tidak pernah ditimpa).',
                ext: '.CSV',
                requiresAi: true,
              },
              {
                type: 'verified_db',
                title: en ? 'Verified DB Listings' : 'Iklan Terverifikasi Database',
                desc: en
                  ? 'All approved & sold Jakarta properties from database ready for Excel/Colab.'
                  : 'Seluruh rumah berstatus Approved & Sold dari database (siap buka di Excel/Colab).',
                ext: '.CSV',
                requiresAi: false,
              },
              {
                type: 'merged',
                title: en ? 'Active Merged Spatial CSV' : 'Dataset Gabungan Aktif',
                desc: en
                  ? 'Currently active merged spatial reference dataset used by the live AI engine.'
                  : 'Dataset referensi gabungan yang sedang aktif dipakai mesin prediksi saat ini.',
                ext: '.CSV',
                requiresAi: true,
              },
              {
                type: 'full_zip',
                title: en ? 'Full Backup Bundle' : 'Full Backup Bundle Lengkap',
                desc: en
                  ? 'Complete archive containing active model, baseline v1.0, spatial CSV, and 11,267 POIs.'
                  : 'Paket arsip lengkap berisi file model, baseline v1.0, dataset spasial, & 11.267 POI.',
                ext: '.ZIP',
                requiresAi: true,
              },
            ].map((card) => {
              const disabled = (card.requiresAi && !aiOnline) || Boolean(busyAction);
              const isDl = busyAction === `dl_${card.type}`;
              return (
                <div key={card.type} className={`rounded-xl border p-5 flex flex-col justify-between gap-4 ${cardSurface}`}>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Database className="w-4 h-4 text-violet-600" />
                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${boxCls}`}>
                        {card.ext}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold pt-1">{card.title}</h3>
                    <p className={`text-xs leading-relaxed ${mutedText}`}>{card.desc}</p>
                  </div>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => handleDownload(card.type)}
                    className={`w-full py-2 px-3 rounded-lg border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 ${
                      isNight
                        ? 'border-slate-700 bg-slate-900 text-slate-200 hover:border-violet-500'
                        : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    {isDl ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                    <span>{en ? 'Download Backup' : 'Unduh Backup'}</span>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Snapshot Versioning & Time-Machine Restore */}
          <div className={`rounded-xl border p-6 space-y-5 ${cardSurface}`}>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-bold flex items-center gap-2">
                  <Archive className="w-4 h-4 text-violet-600" />
                  <span>{en ? 'Dataset & Model Snapshot Vault' : 'Riwayat Snapshot & Restore Dataset'}</span>
                </h2>
                <p className={`text-xs mt-1 ${mutedText}`}>
                  {en
                    ? 'Every snapshot pairs dataset CSV + trained model artifact 1:1. Restore v1.0_original anytime in one click.'
                    : 'Setiap snapshot menyimpan pasangan dataset + file model 1:1. Anda dapat mengembalikan ke v1.0_original kapan saja dalam 1 klik.'}
                </p>
              </div>
            </div>

            <form onSubmit={handleManualSnapshot} className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={snapshotNote}
                onChange={(e) => setSnapshotNote(e.target.value)}
                placeholder={
                  en
                    ? 'Manual backup note (e.g. Pre-demo backup snapshot)'
                    : 'Catatan snapshot manual (misal: Backup aman sebelum demo sidang)'
                }
                className={`flex-1 px-3.5 py-2.5 rounded-lg border text-xs focus:outline-hidden focus:ring-2 focus:ring-violet-500/20 ${inputCls}`}
              />
              <button
                type="submit"
                disabled={!aiOnline || Boolean(busyAction)}
                className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold text-white cursor-pointer disabled:opacity-50 shrink-0 ${
                  isNight ? 'bg-violet-600 hover:bg-violet-500' : 'bg-slate-900 hover:bg-violet-700'
                }`}
              >
                {busyAction === 'snapshot' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Archive className="w-3.5 h-3.5" />}
                <span>{en ? 'Create Manual Snapshot' : 'Buat Snapshot Manual'}</span>
              </button>
            </form>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className={`border-b ${isNight ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                  <tr>
                    <th className="py-2.5 pr-3 font-semibold">Versi Snapshot</th>
                    <th className="py-2.5 px-3 font-semibold">Dibuat</th>
                    <th className="py-2.5 px-3 font-semibold">Catatan</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Ukuran</th>
                    <th className="py-2.5 px-3 font-semibold">Status</th>
                    <th className="py-2.5 pl-3 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${isNight ? 'divide-slate-800/80' : 'divide-slate-100'}`}>
                  {snapshots.map((snap) => (
                    <tr key={snap.version_tag}>
                      <td className="py-2.5 pr-3 font-mono font-semibold whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          {snap.immutable && <Shield className="w-3.5 h-3.5 text-violet-600" />}
                          <span>{snap.version_tag}</span>
                        </span>
                      </td>
                      <td className={`py-2.5 px-3 whitespace-nowrap ${mutedText}`}>
                        {formatDateTime(snap.created_at, en)}
                      </td>
                      <td className={`py-2.5 px-3 max-w-xs truncate ${mutedText}`}>{snap.notes || '-'}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        {(snap.size_kb / 1024).toFixed(2)} MB
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                            snap.is_active
                              ? isNight
                                ? 'bg-emerald-950/40 border-emerald-800 text-emerald-300'
                                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                              : snap.immutable
                              ? isNight
                                ? 'bg-violet-950/40 border-violet-800 text-violet-300'
                                : 'bg-violet-50 border-violet-200 text-violet-800'
                              : boxCls
                          }`}
                        >
                          {snap.is_active ? 'Aktif' : snap.immutable ? 'Immutable' : 'Arsip'}
                        </span>
                      </td>
                      <td className="py-2.5 pl-3 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {!snap.is_active && (
                            <button
                              type="button"
                              disabled={!aiOnline || Boolean(busyAction)}
                              onClick={() => handlePromote(snap.version_tag)}
                              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer disabled:opacity-50 ${
                                isNight
                                  ? 'border-slate-700 text-slate-200 hover:border-violet-500'
                                  : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                              }`}
                            >
                              {busyAction === `promote_${snap.version_tag}` ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <RotateCcw className="w-3 h-3" />
                              )}
                              <span>{snap.immutable ? 'Restore v1.0' : 'Restore'}</span>
                            </button>
                          )}
                          {!snap.is_active && !snap.immutable && (
                            <button
                              type="button"
                              disabled={!aiOnline || Boolean(busyAction)}
                              onClick={() => handleDeleteVersion(snap.version_tag)}
                              title={en ? 'Delete snapshot' : 'Hapus snapshot'}
                              className={`p-1.5 rounded-lg border cursor-pointer disabled:opacity-50 ${
                                isNight
                                  ? 'border-rose-900/70 text-rose-300 hover:bg-rose-950/50'
                                  : 'border-rose-200 text-rose-600 hover:bg-rose-50'
                              }`}
                            >
                              {busyAction === `delete_${snap.version_tag}` ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Trash2 className="w-3.5 h-3.5" />
                              )}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
