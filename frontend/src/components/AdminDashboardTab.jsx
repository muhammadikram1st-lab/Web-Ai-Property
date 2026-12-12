import React, { useCallback, useEffect, useState } from 'react';
import {
  Shield,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  LayoutDashboard,
  ClipboardCheck,
  RefreshCw,
  Loader2,
  MapPin,
  Phone,
  Home,
  Archive,
  X,
  Users,
  Activity,
  Building2,
  Clock,
  Globe,
  Moon,
  Sun,
  LogOut,
  ArrowUpRight,
  Cpu,
  Database,
  Menu,
} from 'lucide-react';
import {
  fetchAdminListings,
  fetchAdminOverview,
  verifyAdminListing,
} from '../services/api';
import { formatRupiah } from './ResultDashboard';
import AdminMlopsPanel from './AdminMlopsPanel';

function formatDateTime(iso, en = false) {
  if (!iso) return '-';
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

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function AdminDashboardTab({
  currentUser,
  onExitToPublic,
  onLogout,
  lang = 'id',
  setLang,
  isNight = false,
  setIsNight,
}) {
  const en = lang === 'en';
  const [section, setSection] = useState('overview'); // overview | moderation | catalog | mlops
  const [statusFilter, setStatusFilter] = useState('pending');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [overview, setOverview] = useState(null);
  const [listings, setListings] = useState([]);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Reject note modal
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectNote, setRejectNote] = useState('');

  const loadData = useCallback(async () => {
    if (!currentUser || currentUser.role !== 'admin') {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const sourceParam = section === 'catalog' ? 'all' : 'user';
      const statusParam = section === 'catalog' ? 'approved' : statusFilter;
      const [ov, ls] = await Promise.all([
        fetchAdminOverview(),
        fetchAdminListings({ status: statusParam, source: sourceParam }),
      ]);
      setOverview(ov);
      setListings(ls.listings || []);
      setCounts(ls.counts || {});
    } catch (err) {
      setError(err.message || (en ? 'Failed to load PMS dashboard.' : 'Gagal memuat data PMS Admin.'));
    } finally {
      setLoading(false);
    }
  }, [currentUser, section, statusFilter, en]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAction = async (item, action, adminNote = '') => {
    setBusyId(item.id);
    setError('');
    setNotice('');
    try {
      const res = await verifyAdminListing(item.id, { action, admin_note: adminNote });
      setNotice(res.message || 'Status iklan berhasil diperbarui.');
      setRejectTarget(null);
      setRejectNote('');
      await loadData();
    } catch (err) {
      setError(err.message || 'Gagal memperbarui status iklan.');
    } finally {
      setBusyId(null);
    }
  };

  const bgMain = isNight ? 'bg-[#090E1A] text-slate-100' : 'bg-[#F4F6FA] text-slate-900';
  const sidebarCls = isNight
    ? 'bg-[#0D1424] border-slate-800/90 text-slate-200'
    : 'bg-white border-slate-200 text-slate-800';
  const topbarCls = isNight
    ? 'bg-[#0D1424]/95 border-slate-800/90 text-slate-100'
    : 'bg-white/95 border-slate-200 text-slate-900';
  const cardSurface = isNight
    ? 'bg-[#0F172A] border-slate-800 text-slate-100'
    : 'bg-white border-slate-200/90 text-slate-900 shadow-2xs';
  const mutedText = isNight ? 'text-slate-400' : 'text-slate-500';
  const boxCls = isNight ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200/80';

  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <div className={`min-h-screen flex items-center justify-center p-6 ${bgMain}`}>
        <div className={`max-w-md w-full rounded-2xl border p-8 text-center space-y-4 ${cardSurface}`}>
          <div className={`w-12 h-12 rounded-xl border mx-auto flex items-center justify-center ${boxCls}`}>
            <Shield className="w-5 h-5 text-slate-500" />
          </div>
          <h2 className="text-lg font-bold">
            {en ? 'Administrator Access Required' : 'Akses Khusus Administrator'}
          </h2>
          <p className={`text-xs leading-relaxed ${mutedText}`}>
            {en
              ? 'This PMS Console is restricted to system administrators.'
              : 'Halaman PMS Console ini hanya dapat diakses oleh akun Administrator.'}
          </p>
          <button
            type="button"
            onClick={onExitToPublic}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-violet-700 cursor-pointer"
          >
            {en ? 'Back to Public Website' : 'Kembali ke Website Utama'}
          </button>
        </div>
      </div>
    );
  }

  const kpis = overview?.kpis || {};
  const risk = overview?.risk_distribution || {};
  const topDistricts = overview?.top_districts || [];
  const recentValuations = overview?.recent_valuations || [];

  const navGroups = [
    {
      heading: en ? 'OPERATIONS' : 'OPERASIONAL',
      items: [
        {
          key: 'overview',
          icon: LayoutDashboard,
          label: en ? 'Overview & Analytics' : 'Ringkasan & Monitoring',
        },
        {
          key: 'moderation',
          icon: ClipboardCheck,
          label: en ? 'Listing Verification' : 'Verifikasi Iklan',
          badge: kpis.pending_listings ?? 0,
        },
        {
          key: 'catalog',
          icon: Building2,
          label: en ? 'Property Inventory' : 'Inventaris Properti',
          count: kpis.total_active_listings ?? 0,
        },
      ],
    },
    {
      heading: en ? 'AI & DATASET' : 'MODEL AI & DATASET',
      items: [
        {
          key: 'mlops',
          icon: Cpu,
          label: en ? 'Model Training & Drift' : 'Evaluasi & Retraining AI',
        },
        {
          key: 'datasets',
          icon: Database,
          label: en ? 'Dataset Backup Vault' : 'Backup Dataset Utama',
        },
      ],
    },
  ];

  const sectionMeta = {
    overview: {
      title: en ? 'Overview & Website Monitoring' : 'Ringkasan & Monitoring Website',
      subtitle: en
        ? 'Real-time summary of Jakarta property valuations, listings, and market activity.'
        : 'Ringkasan aktivitas valuasi harga rumah, pengguna terdaftar, dan sebaran wilayah DKI Jakarta.',
    },
    moderation: {
      title: en ? 'Property Listing Verification Queue' : 'Antrean Verifikasi Iklan Rumah',
      subtitle: en
        ? 'Review owner submissions with automated AI price anomaly screening before publishing.'
        : 'Tinjau pendaftaran rumah dari member dilengkapi deteksi anomali harga AI sebelum tayang publik.',
    },
    catalog: {
      title: en ? 'Active Property Inventory' : 'Inventaris Properti Aktif',
      subtitle: en
        ? 'Manage published properties currently visible across Market Data and comparables map.'
        : 'Daftar properti aktif yang tampil di katalog Data Pasar dan peta pembanding.',
    },
    mlops: {
      title: en ? 'AI Model Health & Retraining' : 'Kesehatan Model AI & Retraining',
      subtitle: en
        ? 'Evaluate model accuracy against newly verified listings and manage candidate retraining (Step 5).'
        : 'Modul evaluasi akurasi pasar terbaru dan training ulang kandidat model dari web (disiapkan pada Step 5).',
    },
    datasets: {
      title: en ? 'Main Dataset Backup Vault' : 'Backup & Snapshot Dataset Utama',
      subtitle: en
        ? 'Manage immutable v1.0 baseline backups, merged CSV exports, and snapshot restore (Step 5).'
        : 'Kelola arsip dataset penelitian v1.0 Original, unduh CSV/ZIP gabungan, dan restore snapshot (Step 5).',
    },
  };

  const currentMeta = sectionMeta[section] || sectionMeta.overview;

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* PMS Brand Header */}
      <div className={`h-16 px-5 border-b flex items-center justify-between shrink-0 ${isNight ? 'border-slate-800/90' : 'border-slate-200'}`}>
        <div className="flex items-center gap-2.5">
          <img src="/logo.png" alt="ValuasiProperti" className="w-8 h-8 object-contain" />
          <div className="leading-none">
            <span className="font-bold text-sm tracking-tight block">
              Valuasi<span className={isNight ? 'text-violet-400' : 'text-violet-700'}>Properti</span>
            </span>
            <span className={`text-[10px] font-semibold uppercase tracking-widest mt-0.5 block ${mutedText}`}>
              PMS Console
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Groups */}
      <div className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        {navGroups.map((group) => (
          <div key={group.heading} className="space-y-1">
            <div className={`px-3 text-[10px] font-bold tracking-widest uppercase mb-2 ${mutedText}`}>
              {group.heading}
            </div>
            {group.items.map(({ key, icon: Icon, label, badge, count }) => {
              const active = section === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setSection(key);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full px-3 py-2.5 rounded-lg text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    active
                      ? isNight
                        ? 'bg-violet-600/15 text-violet-300 border border-violet-500/30'
                        : 'bg-slate-900 text-white'
                      : isNight
                      ? 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border border-transparent'
                      : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100 border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{label}</span>
                  </span>
                  {badge > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold tabular-nums ${
                        active ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                  {badge === undefined && count !== undefined && (
                    <span className={`text-[10px] font-mono tabular-nums ${active ? 'opacity-80' : mutedText}`}>
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Sidebar Bottom: Back to Public Website & Admin Account */}
      <div className={`p-3 border-t space-y-2 shrink-0 ${isNight ? 'border-slate-800/90' : 'border-slate-200'}`}>
        <button
          type="button"
          onClick={onExitToPublic}
          className={`w-full px-3 py-2 rounded-lg border text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
            isNight
              ? 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-600 hover:text-white'
              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
          }`}
        >
          <span className="flex items-center gap-2">
            <Globe className="w-3.5 h-3.5 text-slate-400" />
            <span>{en ? 'View Public Site' : 'Lihat Website Publik'}</span>
          </span>
          <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
        </button>

        <div className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${boxCls}`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center text-[11px] font-bold shrink-0 ${
                isNight ? 'bg-slate-800 text-slate-200' : 'bg-slate-900 text-white'
              }`}
            >
              {getInitials(currentUser.name)}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold truncate">{currentUser.name}</div>
              <div className={`text-[10px] truncate ${mutedText}`}>{currentUser.email}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            title={en ? 'Sign Out' : 'Keluar'}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
              isNight ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-400 hover:text-slate-900 hover:bg-slate-200/70'
            }`}
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className={`min-h-screen flex ${bgMain} transition-colors duration-500`}>
      {/* Desktop Fixed Left Sidebar */}
      <aside className={`hidden lg:block w-64 shrink-0 border-r sticky top-0 h-screen ${sidebarCls}`}>
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-slate-950/60 backdrop-blur-xs flex"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <aside className={`w-64 h-full border-r ${sidebarCls}`}>{renderSidebarContent()}</aside>
        </div>
      )}

      {/* Main PMS Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Slim PMS Top Bar */}
        <header className={`h-16 px-5 sm:px-8 border-b sticky top-0 z-30 backdrop-blur-md flex items-center justify-between gap-4 ${topbarCls}`}>
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-300/60 text-slate-500 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-xs truncate">
              <span className={`font-medium ${mutedText}`}>PMS Console</span>
              <span className={mutedText}>/</span>
              <span className="font-bold truncate">{currentMeta.title}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {setLang && (
              <button
                type="button"
                onClick={() => setLang((prev) => (prev === 'id' ? 'en' : 'id'))}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  isNight ? 'border-slate-700 bg-slate-900 text-slate-200' : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                <Globe className="w-3.5 h-3.5 text-slate-400" />
                <span>{lang.toUpperCase()}</span>
              </button>
            )}

            {setIsNight && (
              <button
                type="button"
                onClick={() => setIsNight((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  isNight ? 'border-slate-700 bg-slate-900 text-slate-200' : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                {isNight ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{isNight ? (en ? 'Night' : 'Malam') : en ? 'Day' : 'Siang'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer disabled:opacity-50 ${
                isNight
                  ? 'border-slate-700 bg-slate-900 text-slate-200 hover:border-slate-500'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">{en ? 'Refresh' : 'Muat Ulang'}</span>
            </button>
          </div>
        </header>

        {/* Main Workspace Content */}
        <main className="flex-1 p-5 sm:p-8 max-w-[1440px] w-full mx-auto space-y-6">
          {/* Page Title */}
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">{currentMeta.title}</h1>
            <p className={`text-xs sm:text-sm mt-1 ${mutedText}`}>{currentMeta.subtitle}</p>
          </div>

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

          {/* SECTION 1: OVERVIEW & MONITORING */}
          {section === 'overview' && (
            <div className="space-y-6">
              {/* 4 Compact PMS KPI Cards */}
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
                {[
                  {
                    icon: ClipboardCheck,
                    label: en ? 'Pending Verification' : 'Menunggu Verifikasi',
                    value: kpis.pending_listings ?? 0,
                    sub: en ? 'Listings awaiting review' : 'Iklan menunggu persetujuan',
                    onClick: () => {
                      setStatusFilter('pending');
                      setSection('moderation');
                    },
                  },
                  {
                    icon: Building2,
                    label: en ? 'Active Listings' : 'Properti Aktif',
                    value: kpis.total_active_listings ?? 0,
                    sub: `${kpis.approved_user_listings ?? 0} ${en ? 'member' : 'member'} • ${kpis.sold_listings ?? 0} ${en ? 'sold' : 'terjual'}`,
                    onClick: () => setSection('catalog'),
                  },
                  {
                    icon: Activity,
                    label: en ? 'Total AI Valuations' : 'Total Valuasi AI',
                    value: kpis.total_valuations ?? 0,
                    sub: `${kpis.valuations_last_7_days ?? 0} ${en ? 'in last 7 days' : '7 hari terakhir'}`,
                  },
                  {
                    icon: Users,
                    label: en ? 'Registered Accounts' : 'Akun Terdaftar',
                    value: kpis.total_users ?? 0,
                    sub: `${kpis.total_members ?? 0} ${en ? 'member accounts' : 'akun member'}`,
                  },
                ].map(({ icon: Icon, label, value, sub, onClick }) => (
                  <div
                    key={label}
                    onClick={onClick}
                    className={`rounded-xl border p-5 space-y-2 transition-colors ${cardSurface} ${
                      onClick ? 'cursor-pointer hover:border-violet-400/70' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-medium ${mutedText}`}>{label}</span>
                      <Icon className="w-4 h-4 text-slate-400" />
                    </div>
                    <div className="text-2xl font-extrabold tabular-nums">{value}</div>
                    <div className={`text-[11px] ${mutedText}`}>{sub}</div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                {/* Fairness Distribution */}
                <div className={`xl:col-span-5 rounded-xl border p-5 space-y-5 ${cardSurface}`}>
                  <div>
                    <h2 className="text-sm font-bold">
                      {en ? 'Price Fairness Distribution' : 'Distribusi Kewajaran Harga'}
                    </h2>
                    <p className={`text-xs mt-0.5 ${mutedText}`}>
                      {en ? 'Aggregated from all recorded valuations.' : 'Akumulasi seluruh perhitungan valuasi di sistem.'}
                    </p>
                  </div>

                  <div className="space-y-4">
                    {[
                      { label: en ? 'Fair Price (±15%)' : 'Harga Wajar (±15%)', count: risk.fair ?? 0, pct: risk.fair_pct ?? 0, bar: 'bg-emerald-600' },
                      { label: en ? 'Above Market' : 'Di Atas Pasaran', count: risk.overpriced ?? 0, pct: risk.overpriced_pct ?? 0, bar: 'bg-rose-600' },
                      { label: en ? 'Below Market' : 'Di Bawah Pasaran', count: risk.undervalued ?? 0, pct: risk.undervalued_pct ?? 0, bar: 'bg-violet-600' },
                    ].map((row) => (
                      <div key={row.label} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium">{row.label}</span>
                          <span className="font-mono font-bold tabular-nums">
                            {row.count} ({row.pct}%)
                          </span>
                        </div>
                        <div className={`h-2 rounded-full overflow-hidden ${isNight ? 'bg-slate-800' : 'bg-slate-100'}`}>
                          <div className={`h-full rounded-full ${row.bar}`} style={{ width: `${row.pct}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Top Districts Table */}
                <div className={`xl:col-span-7 rounded-xl border p-5 space-y-4 ${cardSurface}`}>
                  <div>
                    <h2 className="text-sm font-bold">
                      {en ? 'Most Evaluated Districts' : 'Kecamatan Paling Sering Dievaluasi'}
                    </h2>
                    <p className={`text-xs mt-0.5 ${mutedText}`}>
                      {en ? 'Top Jakarta locations checked by users.' : 'Wilayah dengan permintaan analisis harga tertinggi.'}
                    </p>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className={`border-b ${isNight ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                        <tr>
                          <th className="py-2 pr-4 font-semibold">Kecamatan</th>
                          <th className="py-2 px-3 font-semibold">Kota</th>
                          <th className="py-2 px-3 font-semibold text-right">Cek</th>
                          <th className="py-2 pl-3 font-semibold text-right">Rata-rata Estimasi</th>
                        </tr>
                      </thead>
                      <tbody className={`divide-y ${isNight ? 'divide-slate-800/80' : 'divide-slate-100'}`}>
                        {topDistricts.map((d) => (
                          <tr key={`${d.district_name}-${d.city_name}`}>
                            <td className="py-2.5 pr-4 font-semibold">{d.district_name}</td>
                            <td className={`py-2.5 px-3 ${mutedText}`}>{d.city_name}</td>
                            <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums">{d.valuation_count}</td>
                            <td className="py-2.5 pl-3 text-right font-mono tabular-nums">
                              {formatRupiah(d.avg_predicted_price)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Recent Valuations Table */}
              <div className={`rounded-xl border p-5 space-y-4 ${cardSurface}`}>
                <h2 className="text-sm font-bold">{en ? 'Recent Valuation Logs' : 'Log Aktivitas Valuasi Terbaru'}</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className={`border-b ${isNight ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                      <tr>
                        <th className="py-2 pr-4 font-semibold">Waktu</th>
                        <th className="py-2 px-3 font-semibold">Pengguna</th>
                        <th className="py-2 px-3 font-semibold">Lokasi</th>
                        <th className="py-2 px-3 font-semibold">Spek</th>
                        <th className="py-2 px-3 font-semibold text-right">Estimasi Wajar</th>
                        <th className="py-2 pl-3 font-semibold text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${isNight ? 'divide-slate-800/80' : 'divide-slate-100'}`}>
                      {recentValuations.map((v) => (
                        <tr key={v.id}>
                          <td className={`py-2.5 pr-4 whitespace-nowrap ${mutedText}`}>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {formatDateTime(v.created_at, en)}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-medium">{v.user_label}</td>
                          <td className="py-2.5 px-3">Kec. {v.district_name}</td>
                          <td className={`py-2.5 px-3 whitespace-nowrap ${mutedText}`}>
                            LT {Math.round(v.land_area)} / LB {Math.round(v.building_area)} m²
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums">
                            {formatRupiah(v.predicted_fair_price)}
                          </td>
                          <td className="py-2.5 pl-3 text-right font-semibold">{v.risk_status || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 2: MODERATION QUEUE & SECTION 3: PROPERTY INVENTORY */}
          {(section === 'moderation' || section === 'catalog') && (
            <div className="space-y-4">
              {section === 'moderation' && (
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { key: 'pending', label: en ? 'Pending' : 'Menunggu Verifikasi' },
                    { key: 'approved', label: en ? 'Published' : 'Tayang' },
                    { key: 'rejected', label: en ? 'Needs Revision' : 'Perlu Revisi' },
                    { key: 'sold', label: en ? 'Sold' : 'Terjual' },
                    { key: 'all', label: en ? 'All Submissions' : 'Semua Pengajuan' },
                  ].map((f) => {
                    const active = statusFilter === f.key;
                    return (
                      <button
                        key={f.key}
                        type="button"
                        onClick={() => setStatusFilter(f.key)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                          active
                            ? isNight
                              ? 'bg-violet-600 border-violet-600 text-white'
                              : 'bg-slate-900 border-slate-900 text-white'
                            : isNight
                            ? 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                            : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {f.label} ({counts[f.key] ?? 0})
                      </button>
                    );
                  })}
                </div>
              )}

              {loading ? (
                <div className={`rounded-xl border p-12 flex flex-col items-center justify-center gap-3 ${cardSurface}`}>
                  <Loader2 className="w-5 h-5 animate-spin text-violet-500" />
                  <span className={`text-xs ${mutedText}`}>{en ? 'Loading data...' : 'Memuat data properti...'}</span>
                </div>
              ) : listings.length === 0 ? (
                <div className={`rounded-xl border p-10 text-center space-y-2 ${cardSurface}`}>
                  <ClipboardCheck className="w-6 h-6 mx-auto text-slate-400" />
                  <h3 className="text-sm font-bold">
                    {en ? 'No Listings Found' : 'Belum Ada Data Iklan pada Kategori Ini'}
                  </h3>
                  <p className={`text-xs ${mutedText}`}>
                    {en
                      ? 'Property listings submitted by members will appear here for review.'
                      : 'Iklan rumah yang didaftarkan member akan muncul di sini untuk diverifikasi.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {listings.map((item) => {
                    const anomaly = item.anomaly_check || { severity: 'normal', warnings: [] };
                    const isBusy = busyId === item.id;

                    return (
                      <div
                        key={item.id}
                        className={`rounded-xl border p-4 sm:p-5 flex flex-col lg:flex-row gap-5 ${cardSurface}`}
                      >
                        {/* Thumbnail */}
                        <div
                          className={`w-full lg:w-56 h-40 rounded-lg overflow-hidden shrink-0 border ${
                            isNight ? 'bg-slate-800 border-slate-700' : 'bg-slate-100 border-slate-200'
                          }`}
                        >
                          {item.image_url ? (
                            <img src={item.image_url} alt={item.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-400">
                              <Home className="w-7 h-7 opacity-40" />
                            </div>
                          )}
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0 space-y-2.5">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                <span
                                  className={`px-2 py-0.5 rounded font-bold uppercase tracking-wide border ${
                                    item.verification_status === 'approved'
                                      ? isNight
                                        ? 'bg-emerald-950/40 border-emerald-900 text-emerald-300'
                                        : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                      : item.verification_status === 'pending'
                                      ? isNight
                                        ? 'bg-amber-950/40 border-amber-900 text-amber-300'
                                        : 'bg-amber-50 border-amber-200 text-amber-800'
                                      : item.verification_status === 'rejected'
                                      ? isNight
                                        ? 'bg-rose-950/40 border-rose-900 text-rose-300'
                                        : 'bg-rose-50 border-rose-200 text-rose-800'
                                      : isNight
                                      ? 'bg-slate-800 border-slate-700 text-slate-300'
                                      : 'bg-slate-100 border-slate-200 text-slate-700'
                                  }`}
                                >
                                  {item.verification_status}
                                </span>
                                <span className={mutedText}>{formatDateTime(item.created_at, en)}</span>
                                <span className={mutedText}>•</span>
                                <span className="font-medium">
                                  {item.owner_name} {item.owner_email ? `(${item.owner_email})` : ''}
                                </span>
                              </div>
                              <h3 className="text-sm sm:text-base font-bold mt-1">{item.title}</h3>
                            </div>

                            <div className="text-right">
                              <div className="text-base font-extrabold tabular-nums">
                                {item.price_display || formatRupiah(item.price)}
                              </div>
                              <div className={`text-[11px] tabular-nums ${mutedText}`}>
                                Rp {(item.price_per_m2 / 1_000_000).toFixed(1)} Jt / m²
                              </div>
                            </div>
                          </div>

                          <div className={`flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs ${mutedText}`}>
                            <span className={`inline-flex items-center gap-1 font-semibold ${isNight ? 'text-violet-400' : 'text-violet-700'}`}>
                              <MapPin className="w-3.5 h-3.5" />
                              Kec. {item.district_name}, {item.city_name}
                            </span>
                            <span className="font-mono text-[11px]">
                              [{Number(item.latitude).toFixed(5)}, {Number(item.longitude).toFixed(5)}]
                            </span>
                            {item.contact_whatsapp && (
                              <span className="inline-flex items-center gap-1">
                                <Phone className="w-3 h-3" />
                                <span>+{item.contact_whatsapp}</span>
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap gap-1.5 text-[11px] font-medium">
                            {[
                              `LT ${Math.round(item.land_area)} m²`,
                              `LB ${Math.round(item.building_area)} m²`,
                              `${item.bedrooms} KT`,
                              `${item.bathrooms} KM`,
                              `${item.floors} Lantai`,
                              `${item.electricity_va} VA`,
                              item.certificate_label || (Number(item.shm_code) === 1 ? 'SHM' : 'Non-SHM'),
                            ].map((chip) => (
                              <span key={chip} className={`px-2 py-0.5 rounded border ${boxCls}`}>
                                {chip}
                              </span>
                            ))}
                          </div>

                          {item.description && (
                            <p className={`text-xs leading-relaxed line-clamp-2 ${isNight ? 'text-slate-300' : 'text-slate-600'}`}>
                              {item.description}
                            </p>
                          )}

                          {/* AI Anomaly Check Strip */}
                          <div
                            className={`px-3 py-2.5 rounded-lg border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                              anomaly.severity === 'high'
                                ? isNight
                                  ? 'bg-rose-950/35 border-rose-900/60 text-rose-200'
                                  : 'bg-rose-50 border-rose-200 text-rose-900'
                                : anomaly.severity === 'warning'
                                ? isNight
                                  ? 'bg-amber-950/35 border-amber-900/60 text-amber-200'
                                  : 'bg-amber-50 border-amber-200 text-amber-900'
                                : boxCls
                            }`}
                          >
                            <div>
                              <span className="font-semibold inline-flex items-center gap-1.5">
                                {anomaly.severity === 'normal' ? (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                ) : (
                                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                                )}
                                <span>
                                  {anomaly.severity === 'normal'
                                    ? en
                                      ? 'AI Check: Normal Market Range'
                                      : 'Pemeriksaan AI: Harga & Data Wajar'
                                    : en
                                    ? 'AI Anomaly Detected'
                                    : 'Peringatan Anomali AI'}
                                </span>
                              </span>
                              {anomaly.warnings?.length > 0 && (
                                <ul className="list-disc pl-5 mt-1 text-[11px]">
                                  {anomaly.warnings.map((w) => (
                                    <li key={w}>{w}</li>
                                  ))}
                                </ul>
                              )}
                            </div>
                            <span className="text-[11px] font-mono shrink-0">
                              Median Kec: Rp {(anomaly.district_median_ppm2 / 1_000_000).toFixed(1)} Jt/m² (
                              {anomaly.vs_district_pct > 0 ? `+${anomaly.vs_district_pct}%` : `${anomaly.vs_district_pct}%`})
                            </span>
                          </div>

                          {/* Action Bar */}
                          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                            {item.verification_status !== 'approved' && item.verification_status !== 'sold' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleAction(item, 'approve')}
                                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer disabled:opacity-60 ${
                                  isNight ? 'bg-violet-600 hover:bg-violet-500' : 'bg-slate-900 hover:bg-violet-700'
                                }`}
                              >
                                {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                                <span>{en ? 'Approve & Publish' : 'Setujui & Tayangkan'}</span>
                              </button>
                            )}

                            {item.verification_status === 'pending' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  setRejectTarget(item);
                                  setRejectNote(item.admin_note || '');
                                }}
                                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                                  isNight
                                    ? 'border-slate-700 text-rose-300 hover:border-rose-700'
                                    : 'border-slate-300 bg-white text-rose-700 hover:bg-rose-50'
                                }`}
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>{en ? 'Reject / Revise' : 'Tolak / Minta Revisi'}</span>
                              </button>
                            )}

                            {item.verification_status === 'approved' && (
                              <>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleAction(item, 'mark_sold')}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                                    isNight ? 'border-slate-700 text-slate-200 hover:bg-slate-800' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                                  }`}
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>{en ? 'Mark Sold' : 'Tandai Terjual'}</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleAction(item, 'withdraw', 'Ditarik oleh Administrator')}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                                    isNight ? 'border-slate-700 text-slate-400 hover:text-rose-300' : 'border-slate-200 text-slate-500 hover:text-rose-600'
                                  }`}
                                >
                                  <Archive className="w-3.5 h-3.5" />
                                  <span>{en ? 'Take Down' : 'Tarik Iklan'}</span>
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* SECTION 4 & 5: MLOPS RETRAINING & DATASET BACKUP VAULT */}
          {(section === 'mlops' || section === 'datasets') && (
            <AdminMlopsPanel mode={section} lang={lang} isNight={isNight} />
          )}
        </main>
      </div>

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setRejectTarget(null);
          }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAction(rejectTarget, 'reject', rejectNote);
            }}
            className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl space-y-4 ${
              isNight ? 'bg-[#0F172A] border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold">
                  {en ? 'Reject / Request Revision' : 'Tolak & Minta Revisi Iklan'}
                </h3>
                <p className={`text-xs mt-1 ${mutedText}`}>{rejectTarget.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className={`block text-xs font-medium mb-1.5 ${isNight ? 'text-slate-300' : 'text-slate-700'}`}>
                {en ? 'Revision note for owner' : 'Catatan alasan penolakan / revisi untuk pemilik'}
              </label>
              <textarea
                rows={3}
                required
                minLength={5}
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                placeholder={
                  en
                    ? 'e.g. Location pin does not match the stated district.'
                    : 'Contoh: Titik peta belum sesuai kecamatan, atau foto rumah kurang jelas.'
                }
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-hidden focus:ring-2 ${
                  isNight
                    ? 'bg-slate-900 border-slate-700 text-slate-100 focus:border-violet-500'
                    : 'bg-white border-slate-300 text-slate-900 focus:border-violet-600'
                }`}
              />
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className={`px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                  isNight ? 'border-slate-700 text-slate-300 hover:bg-slate-800' : 'border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {en ? 'Cancel' : 'Batal'}
              </button>
              <button
                type="submit"
                disabled={busyId === rejectTarget.id}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-rose-700 hover:bg-rose-600 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {busyId === rejectTarget.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{en ? 'Send Revision Note' : 'Kirim Catatan Revisi'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
