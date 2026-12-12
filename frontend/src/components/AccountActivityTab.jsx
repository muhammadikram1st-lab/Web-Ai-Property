import React, { useCallback, useEffect, useState } from 'react';
import {
  Bookmark,
  Clock,
  History,
  Layers,
  Loader2,
  MapPin,
  Shield,
  Trash2,
  ArrowRight,
  AlertCircle,
  Building2,
  Plus,
  CheckCircle2,
  Pencil,
  Archive,
  Home,
  X,
} from 'lucide-react';
import {
  deleteMyValuation,
  fetchMyListings,
  fetchMySavedListings,
  fetchMyValuations,
  markMyListingSold,
  withdrawMyListing,
} from '../services/api';
import ComparableListings from './ComparableListings';
import { formatRupiah } from './ResultDashboard';

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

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

export default function AccountActivityTab({
  currentUser,
  initialSubTab = 'valuations',
  refreshKey = 0,
  savedListingIds = [],
  onToggleSaveListing,
  onSyncSavedIds,
  onLoadValuationPreset,
  onSimulateListing,
  onOpenCreateListing,
  onNavigateTab,
  onOpenAuth,
  lang = 'id',
  isNight = false,
}) {
  const en = lang === 'en';
  const [subTab, setSubTab] = useState(initialSubTab);
  const [valuations, setValuations] = useState([]);
  const [savedListings, setSavedListings] = useState([]);
  const [myListings, setMyListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deletingId, setDeletingId] = useState(null);
  const [actionId, setActionId] = useState(null);

  // Compact Sold confirmation modal state
  const [soldTarget, setSoldTarget] = useState(null);
  const [soldPriceInput, setSoldPriceInput] = useState('');

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  const loadAllActivity = useCallback(async () => {
    if (!currentUser) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [valList, savedData, myListingsData] = await Promise.all([
        fetchMyValuations(),
        fetchMySavedListings(),
        fetchMyListings(),
      ]);
      setValuations(valList);
      setSavedListings(savedData.listings || []);
      setMyListings(myListingsData.listings || []);
      if (onSyncSavedIds && Array.isArray(savedData.saved_ids)) {
        onSyncSavedIds(savedData.saved_ids);
      }
    } catch (err) {
      setError(err.message || (en ? 'Failed to load account activity.' : 'Gagal memuat data aktivitas akun.'));
    } finally {
      setLoading(false);
    }
  }, [currentUser, en, onSyncSavedIds]);

  useEffect(() => {
    loadAllActivity();
  }, [loadAllActivity, refreshKey]);

  const handleDeleteValuation = async (id) => {
    setDeletingId(id);
    try {
      await deleteMyValuation(id);
      setValuations((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err.message || (en ? 'Failed to remove record.' : 'Gagal menghapus riwayat.'));
    } finally {
      setDeletingId(null);
    }
  };

  const handleToggleSaveInTab = async (listingId) => {
    await onToggleSaveListing?.(listingId);
    setSavedListings((prev) => prev.filter((item) => Number(item.id) !== Number(listingId)));
  };

  const handleConfirmSold = async (e) => {
    e.preventDefault();
    if (!soldTarget) return;
    setActionId(soldTarget.id);
    setError('');
    setNotice('');
    try {
      const parsedPrice = soldPriceInput ? parseInt(soldPriceInput, 10) : null;
      const res = await markMyListingSold(soldTarget.id, parsedPrice);
      setMyListings((prev) =>
        prev.map((item) => (item.id === soldTarget.id ? { ...item, ...res.data } : item))
      );
      setNotice(
        res.message ||
          (en
            ? 'Listing marked as Sold and removed from public view.'
            : 'Iklan telah ditandai Terjual dan dihapus dari tampilan publik.')
      );
      setSoldTarget(null);
      setSoldPriceInput('');
    } catch (err) {
      setError(err.message || 'Gagal menandai iklan sebagai terjual.');
    } finally {
      setActionId(null);
    }
  };

  const handleWithdrawListing = async (item) => {
    setActionId(item.id);
    setError('');
    setNotice('');
    try {
      const res = await withdrawMyListing(item.id);
      setMyListings((prev) =>
        prev.map((x) => (x.id === item.id ? { ...x, ...res.data } : x))
      );
      setNotice(
        res.message ||
          (en
            ? 'Listing withdrawn from public catalog.'
            : 'Iklan telah ditarik dari katalog publik.')
      );
    } catch (err) {
      setError(err.message || 'Gagal menarik iklan.');
    } finally {
      setActionId(null);
    }
  };

  const handleReopenValuation = (item) => {
    onLoadValuationPreset?.({
      luas_tanah: item.land_area,
      luas_bangunan: item.building_area,
      kamar_tidur: item.bedrooms,
      kamar_mandi: item.bathrooms,
      daya_listrik_va: item.electricity_va,
      garasi_mobil: item.garage_code,
      shm_status: item.shm_code,
      lebar_akses_jalan_mobil: item.road_width_code,
      jumlah_lantai: item.floors,
      harga_penawaran: item.offered_price || '',
      latitude: item.latitude,
      longitude: item.longitude,
      district_name: item.district_name,
      title: `Riwayat Valuasi Kec. ${item.district_name}`,
    });
  };

  const cardSurface = isNight
    ? 'bg-slate-900/75 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900 shadow-2xs';

  const mutedText = isNight ? 'text-slate-400' : 'text-slate-500';

  if (!currentUser) {
    return (
      <div className="py-12 max-w-lg mx-auto">
        <div className={`rounded-2xl border p-8 text-center space-y-4 ${cardSurface}`}>
          <div
            className={`w-12 h-12 rounded-xl border mx-auto flex items-center justify-center ${
              isNight ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            <History className="w-5 h-5" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-bold">
              {en ? 'Sign in to View Your Activity' : 'Masuk untuk Melihat Aktivitas Anda'}
            </h2>
            <p className={`text-xs leading-relaxed ${mutedText}`}>
              {en
                ? 'Save your property valuation calculations, bookmarked homes, and manage your free property listings.'
                : 'Simpan riwayat valuasi, properti tersimpan, dan kelola pendaftaran iklan rumah Anda dalam satu halaman.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenAuth?.('login')}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white transition-colors cursor-pointer ${
              isNight ? 'bg-violet-600 hover:bg-violet-500' : 'bg-slate-900 hover:bg-violet-700'
            }`}
          >
            <span>{en ? 'Sign In' : 'Masuk Sekarang'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  const isAdmin = currentUser.role === 'admin';

  const getRiskBadge = (status, deviation) => {
    if (!status) return null;
    const devText =
      deviation !== null && deviation !== undefined
        ? ` (${Number(deviation) > 0 ? `+${deviation}` : deviation}%)`
        : '';

    if (status === 'Overpriced') {
      return (
        <span
          className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold border ${
            isNight
              ? 'bg-rose-950/40 border-rose-900/60 text-rose-300'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {en ? 'Above Market' : 'Di Atas Pasaran'}
          {devText}
        </span>
      );
    }
    if (status === 'Undervalued') {
      return (
        <span
          className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold border ${
            isNight
              ? 'bg-violet-950/40 border-violet-800/60 text-violet-300'
              : 'bg-violet-50 border-violet-200 text-violet-800'
          }`}
        >
          {en ? 'Below Market' : 'Di Bawah Pasaran'}
          {devText}
        </span>
      );
    }
    return (
      <span
        className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold border ${
          isNight
            ? 'bg-emerald-950/40 border-emerald-900/60 text-emerald-300'
            : 'bg-emerald-50 border-emerald-200 text-emerald-800'
        }`}
      >
        {en ? 'Fair Price' : 'Harga Wajar'}
        {devText}
      </span>
    );
  };

  const getListingStatusBadge = (status) => {
    if (status === 'approved') {
      return (
        <span
          className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold border ${
            isNight
              ? 'bg-emerald-950/40 border-emerald-900/60 text-emerald-300'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {en ? 'Published' : 'Tayang'}
        </span>
      );
    }
    if (status === 'pending') {
      return (
        <span
          className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold border ${
            isNight
              ? 'bg-amber-950/40 border-amber-900/60 text-amber-300'
              : 'bg-amber-50 border-amber-200 text-amber-800'
          }`}
        >
          {en ? 'Pending Review' : 'Menunggu Verifikasi'}
        </span>
      );
    }
    if (status === 'rejected') {
      return (
        <span
          className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold border ${
            isNight
              ? 'bg-rose-950/40 border-rose-900/60 text-rose-300'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {en ? 'Needs Revision' : 'Perlu Revisi'}
        </span>
      );
    }
    if (status === 'sold') {
      return (
        <span
          className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold border ${
            isNight
              ? 'bg-slate-800 border-slate-700 text-slate-200'
              : 'bg-slate-900 border-slate-900 text-white'
          }`}
        >
          {en ? 'Sold' : 'Terjual'}
        </span>
      );
    }
    return (
      <span
        className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold border ${
          isNight
            ? 'bg-slate-800/70 border-slate-700 text-slate-400'
            : 'bg-slate-100 border-slate-200 text-slate-600'
        }`}
      >
        {en ? 'Withdrawn' : 'Ditarik'}
      </span>
    );
  };

  return (
    <div className="space-y-8 py-4">
      {/* Account Profile & Summary Strip */}
      <div className={`rounded-2xl border p-6 sm:p-7 ${cardSurface}`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            {currentUser.avatar_url ? (
              <img
                src={currentUser.avatar_url}
                alt={currentUser.name}
                referrerPolicy="no-referrer"
                className="w-13 h-13 rounded-full object-cover border border-slate-300/60"
              />
            ) : (
              <div
                className={`w-13 h-13 rounded-full flex items-center justify-center text-sm font-bold border ${
                  isNight
                    ? 'bg-slate-800 border-slate-700 text-slate-200'
                    : 'bg-slate-100 border-slate-200 text-slate-700'
                }`}
              >
                {getInitials(currentUser.name)}
              </div>
            )}

            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl font-bold tracking-tight">{currentUser.name}</h1>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide ${
                    isAdmin
                      ? isNight
                        ? 'bg-violet-500/20 text-violet-300'
                        : 'bg-slate-900 text-white'
                      : isNight
                      ? 'bg-slate-800 text-slate-300'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {isAdmin && <Shield className="w-2.5 h-2.5" />}
                  <span>{isAdmin ? 'Administrator' : 'Member'}</span>
                </span>
              </div>
              <p className={`text-xs mt-0.5 ${mutedText}`}>{currentUser.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              className={`px-4 py-2.5 rounded-xl border min-w-[120px] ${
                isNight ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50/80 border-slate-200/80'
              }`}
            >
              <div className={`text-[11px] font-medium ${mutedText}`}>
                {en ? 'Valuations' : 'Valuasi'}
              </div>
              <div className="text-lg font-extrabold tabular-nums">{valuations.length}</div>
            </div>
            <div
              className={`px-4 py-2.5 rounded-xl border min-w-[120px] ${
                isNight ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50/80 border-slate-200/80'
              }`}
            >
              <div className={`text-[11px] font-medium ${mutedText}`}>
                {en ? 'My Listings' : 'Iklan Saya'}
              </div>
              <div className="text-lg font-extrabold tabular-nums">{myListings.length}</div>
            </div>
            <div
              className={`px-4 py-2.5 rounded-xl border min-w-[120px] ${
                isNight ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50/80 border-slate-200/80'
              }`}
            >
              <div className={`text-[11px] font-medium ${mutedText}`}>
                {en ? 'Saved' : 'Tersimpan'}
              </div>
              <div className="text-lg font-extrabold tabular-nums">{savedListingIds.length}</div>
            </div>

            <button
              type="button"
              onClick={() => onOpenCreateListing?.(null)}
              className={`inline-flex items-center gap-2 px-4 py-3 rounded-xl text-xs font-semibold text-white transition-colors cursor-pointer ${
                isNight ? 'bg-violet-600 hover:bg-violet-500' : 'bg-slate-900 hover:bg-violet-700'
              }`}
            >
              <Plus className="w-4 h-4" />
              <span>{en ? 'Post Free Listing' : 'Pasang Iklan Rumah'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className={`flex flex-wrap items-center gap-2 border-b pb-3 ${isNight ? 'border-slate-800' : 'border-slate-200'}`}>
        {[
          { key: 'valuations', icon: History, label: en ? 'Valuation History' : 'Riwayat Valuasi', count: valuations.length },
          { key: 'listings', icon: Building2, label: en ? 'My Property Listings' : 'Iklan Rumah Saya', count: myListings.length },
          { key: 'saved', icon: Bookmark, label: en ? 'Saved Properties' : 'Properti Tersimpan', count: savedListings.length },
        ].map(({ key, icon: Icon, label, count }) => {
          const active = subTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setSubTab(key)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                active
                  ? isNight
                    ? 'bg-violet-600 border-violet-600 text-white'
                    : 'bg-slate-900 border-slate-900 text-white'
                  : isNight
                  ? 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
                  : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] tabular-nums ${
                  active
                    ? 'bg-white/20 text-white'
                    : isNight
                    ? 'bg-slate-800 text-slate-300'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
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
          className={`p-4 rounded-xl border text-xs flex items-center gap-2.5 ${
            isNight ? 'bg-rose-950/40 border-rose-900/60 text-rose-200' : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className={`rounded-2xl border p-12 flex flex-col items-center justify-center gap-3 ${cardSurface}`}>
          <Loader2 className="w-5 h-5 animate-spin text-violet-500" />
          <p className={`text-xs ${mutedText}`}>
            {en ? 'Loading your activity...' : 'Memuat data aktivitas Anda...'}
          </p>
        </div>
      ) : subTab === 'valuations' ? (
        valuations.length === 0 ? (
          <div className={`rounded-2xl border p-10 text-center space-y-4 ${cardSurface}`}>
            <div
              className={`w-11 h-11 rounded-xl border mx-auto flex items-center justify-center ${
                isNight ? 'bg-slate-800 border-slate-700 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-500'
              }`}
            >
              <History className="w-5 h-5" />
            </div>
            <div className="space-y-1 max-w-md mx-auto">
              <h3 className="text-sm font-bold">
                {en ? 'No Valuation History Yet' : 'Belum Ada Riwayat Valuasi'}
              </h3>
              <p className={`text-xs leading-relaxed ${mutedText}`}>
                {en
                  ? 'Run a property valuation while signed in and every calculation will automatically be recorded here.'
                  : 'Setiap kali Anda menghitung estimasi harga rumah dalam keadaan masuk, hasilnya otomatis tersimpan di sini.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab?.('valuation')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white transition-colors cursor-pointer ${
                isNight ? 'bg-violet-600 hover:bg-violet-500' : 'bg-slate-900 hover:bg-violet-700'
              }`}
            >
              <span>{en ? 'Open Valuation Calculator' : 'Buka Kalkulator Valuasi'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {valuations.map((item) => (
              <div
                key={item.id}
                className={`rounded-2xl border p-5 sm:p-6 transition-colors ${cardSurface}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200/70 dark:border-slate-800">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 text-sm font-bold ${
                          isNight ? 'text-white' : 'text-slate-900'
                        }`}
                      >
                        <MapPin className={`w-4 h-4 ${isNight ? 'text-violet-400' : 'text-violet-700'}`} />
                        <span>
                          Kec. {item.district_name}, {item.city_name}
                        </span>
                      </span>
                      {item.offered_price ? getRiskBadge(item.risk_status, item.deviation_pct) : null}
                    </div>
                    <div className={`flex items-center gap-2 text-[11px] ${mutedText}`}>
                      <Clock className="w-3.5 h-3.5" />
                      <span>{formatDateTime(item.created_at, en)}</span>
                      <span>•</span>
                      <span className="font-mono">
                        [{Number(item.latitude).toFixed(4)}, {Number(item.longitude).toFixed(4)}]
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleReopenValuation(item)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white transition-colors cursor-pointer ${
                        isNight ? 'bg-violet-600 hover:bg-violet-500' : 'bg-slate-900 hover:bg-violet-700'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>{en ? 'Open in 3D Calculator' : 'Buka di Kalkulator 3D'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === item.id}
                      onClick={() => handleDeleteValuation(item.id)}
                      title={en ? 'Delete record' : 'Hapus riwayat'}
                      className={`p-2 rounded-xl border transition-colors cursor-pointer disabled:opacity-50 ${
                        isNight
                          ? 'border-slate-700 text-slate-400 hover:text-rose-300 hover:border-rose-800'
                          : 'border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-200'
                      }`}
                    >
                      {deletingId === item.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-4 items-center">
                  <div className="md:col-span-4">
                    <div className={`text-[11px] font-medium ${mutedText}`}>
                      {en ? 'Estimated Fair Market Value' : 'Estimasi Nilai Pasar Wajar'}
                    </div>
                    <div
                      className={`text-xl font-extrabold mt-0.5 tabular-nums ${
                        isNight ? 'text-violet-400' : 'text-violet-700'
                      }`}
                    >
                      {formatRupiah(item.predicted_fair_price)}
                    </div>
                    <div className={`text-[11px] mt-0.5 tabular-nums ${mutedText}`}>
                      {formatRupiah(item.price_lower_bound)} – {formatRupiah(item.price_upper_bound)}
                    </div>
                  </div>

                  <div className="md:col-span-3">
                    <div className={`text-[11px] font-medium ${mutedText}`}>
                      {en ? 'Seller Asking Price' : 'Harga Penawaran Penjual'}
                    </div>
                    <div className="text-sm font-bold mt-0.5 tabular-nums">
                      {item.offered_price ? formatRupiah(item.offered_price) : '-'}
                    </div>
                  </div>

                  <div className="md:col-span-5">
                    <div className={`text-[11px] font-medium mb-1.5 ${mutedText}`}>
                      {en ? 'Building Specifications' : 'Spesifikasi Bangunan'}
                    </div>
                    <div className="flex flex-wrap gap-1.5 text-[11px] font-medium">
                      {[
                        `LT ${Math.round(item.land_area)} m²`,
                        `LB ${Math.round(item.building_area)} m²`,
                        `${item.bedrooms} KT`,
                        `${item.bathrooms} KM`,
                        `${item.floors} Lantai`,
                        `${item.electricity_va} VA`,
                        Number(item.shm_code) === 1 ? 'SHM' : 'Non-SHM',
                      ].map((chip) => (
                        <span
                          key={chip}
                          className={`px-2 py-0.5 rounded-md border ${
                            isNight
                              ? 'bg-slate-950/70 border-slate-800 text-slate-300'
                              : 'bg-slate-50 border-slate-200 text-slate-700'
                          }`}
                        >
                          {chip}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : subTab === 'listings' ? (
        myListings.length === 0 ? (
          <div className={`rounded-2xl border p-10 text-center space-y-4 ${cardSurface}`}>
            <div
              className={`w-11 h-11 rounded-xl border mx-auto flex items-center justify-center ${
                isNight ? 'bg-slate-800 border-slate-700 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-500'
              }`}
            >
              <Building2 className="w-5 h-5" />
            </div>
            <div className="space-y-1 max-w-md mx-auto">
              <h3 className="text-sm font-bold">
                {en ? 'No Property Listings Yet' : 'Belum Ada Iklan Rumah Terdaftar'}
              </h3>
              <p className={`text-xs leading-relaxed ${mutedText}`}>
                {en
                  ? 'Publish your Jakarta home for free. After Admin verification, it will appear in Market Data with your WhatsApp contact.'
                  : 'Daftarkan rumah Anda secara gratis. Setelah lolos verifikasi Admin, iklan otomatis tayang di Data Pasar lengkap dengan kontak WhatsApp Anda.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenCreateListing?.(null)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white transition-colors cursor-pointer ${
                isNight ? 'bg-violet-600 hover:bg-violet-500' : 'bg-slate-900 hover:bg-violet-700'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{en ? 'Post Your First Listing' : 'Pasang Iklan Rumah Gratis'}</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {myListings.map((item) => {
              const canManage = ['pending', 'approved', 'rejected'].includes(item.verification_status);
              const isBusy = actionId === item.id;

              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border p-5 transition-colors flex flex-col md:flex-row gap-5 ${cardSurface}`}
                >
                  {/* Thumbnail */}
                  <div
                    className={`w-full md:w-52 h-40 rounded-xl overflow-hidden shrink-0 border ${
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
                  <div className="flex-1 flex flex-col justify-between space-y-3 min-w-0">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          {getListingStatusBadge(item.verification_status)}
                          <span className={`text-[11px] ${mutedText}`}>
                            {formatDateTime(item.created_at, en)}
                          </span>
                        </div>
                        <div className="text-base font-extrabold tabular-nums">
                          {item.price_display || formatRupiah(item.price)}
                        </div>
                      </div>

                      <h3 className="text-sm sm:text-base font-bold leading-snug">{item.title}</h3>

                      <div className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-xs ${mutedText}`}>
                        <span className="inline-flex items-center gap-1 font-medium text-violet-600 dark:text-violet-400">
                          <MapPin className="w-3.5 h-3.5" />
                          Kec. {item.district_name}, {item.city_name}
                        </span>
                        <span>•</span>
                        <span>LT {Math.round(item.land_area)} m²</span>
                        <span>•</span>
                        <span>LB {Math.round(item.building_area)} m²</span>
                        <span>•</span>
                        <span>{item.bedrooms} KT</span>
                        <span>•</span>
                        <span>{item.bathrooms} KM</span>
                        <span>•</span>
                        <span>{item.floors} Lt</span>
                      </div>

                      {item.verification_status === 'rejected' && item.admin_note && (
                        <div
                          className={`p-3 rounded-xl border text-xs ${
                            isNight
                              ? 'bg-rose-950/30 border-rose-900/60 text-rose-200'
                              : 'bg-rose-50 border-rose-200 text-rose-800'
                          }`}
                        >
                          <span className="font-semibold">{en ? 'Admin Note: ' : 'Catatan Admin: '}</span>
                          <span>{item.admin_note}</span>
                        </div>
                      )}

                      {item.verification_status === 'sold' && (
                        <div className={`text-xs ${mutedText}`}>
                          {en
                            ? 'Marked as sold. Hidden from public Market Data and WhatsApp contact disabled.'
                            : 'Sudah ditandai terjual. Iklan & kontak WhatsApp telah disembunyikan dari publik.'}
                          {item.sold_price ? ` (${en ? 'Final deal' : 'Harga deal'}: ${formatRupiah(item.sold_price)})` : ''}
                        </div>
                      )}
                    </div>

                    {/* Owner Actions */}
                    {canManage && (
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onOpenCreateListing?.(item)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                            isNight
                              ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>
                            {item.verification_status === 'rejected'
                              ? en
                                ? 'Revise & Resubmit'
                                : 'Perbaiki & Ajukan Ulang'
                              : en
                              ? 'Edit Listing'
                              : 'Edit Iklan'}
                          </span>
                        </button>

                        {item.verification_status === 'approved' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              setSoldTarget(item);
                              setSoldPriceInput(String(item.price || ''));
                            }}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white transition-colors cursor-pointer ${
                              isNight ? 'bg-violet-600 hover:bg-violet-500' : 'bg-slate-900 hover:bg-violet-700'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{en ? 'Mark as Sold' : 'Tandai Sudah Terjual'}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleWithdrawListing(item)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                            isNight
                              ? 'border-slate-700 text-slate-400 hover:text-rose-300 hover:border-rose-800'
                              : 'border-slate-200 text-slate-500 hover:text-rose-600 hover:border-rose-200'
                          }`}
                        >
                          {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Archive className="w-3.5 h-3.5" />}
                          <span>{en ? 'Withdraw Listing' : 'Tarik Iklan'}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : savedListings.length === 0 ? (
        <div className={`rounded-2xl border p-10 text-center space-y-4 ${cardSurface}`}>
          <div
            className={`w-11 h-11 rounded-xl border mx-auto flex items-center justify-center ${
              isNight ? 'bg-slate-800 border-slate-700 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-500'
            }`}
          >
            <Bookmark className="w-5 h-5" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h3 className="text-sm font-bold">
              {en ? 'No Saved Properties Yet' : 'Belum Ada Properti Tersimpan'}
            </h3>
            <p className={`text-xs leading-relaxed ${mutedText}`}>
              {en
                ? 'Click the bookmark icon on any house card in Market Data to save properties you want to compare.'
                : 'Klik ikon simpan (bookmark) pada kartu rumah di halaman Data Pasar untuk menyimpan properti incaran Anda.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab?.('market')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white transition-colors cursor-pointer ${
              isNight ? 'bg-violet-600 hover:bg-violet-500' : 'bg-slate-900 hover:bg-violet-700'
            }`}
          >
            <span>{en ? 'Browse Market Data' : 'Jelajahi Data Pasar'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <ComparableListings
          listings={savedListings}
          onSelectForSimulation={onSimulateListing}
          savedIds={savedListingIds}
          onToggleSave={handleToggleSaveInTab}
          hideHeader
          lang={lang}
          isNight={isNight}
        />
      )}

      {/* Compact Confirmation Dialog for Mark as Sold */}
      {soldTarget && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSoldTarget(null);
          }}
        >
          <form
            onSubmit={handleConfirmSold}
            className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl space-y-4 ${
              isNight ? 'bg-[#0F172A] border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold">
                  {en ? 'Mark Property as Sold' : 'Tandai Rumah Sudah Terjual'}
                </h3>
                <p className={`text-xs mt-1 leading-relaxed ${mutedText}`}>
                  {en
                    ? 'Once marked as sold, this listing and your WhatsApp contact will immediately disappear from public Market Data.'
                    : 'Setelah ditandai terjual, iklan dan nomor WhatsApp Anda langsung hilang dari tampilan publik Data Pasar.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSoldTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className={`block text-xs font-medium mb-1.5 ${isNight ? 'text-slate-300' : 'text-slate-700'}`}>
                {en
                  ? 'Final Transaction Price (Optional, private for AI accuracy)'
                  : 'Harga Deal Akhir (Opsional, rahasia untuk akurasi data pasar)'}
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                  Rp
                </span>
                <input
                  type="number"
                  min={50000000}
                  value={soldPriceInput}
                  onChange={(e) => setSoldPriceInput(e.target.value)}
                  className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-sm font-semibold tabular-nums focus:outline-hidden focus:ring-2 ${
                    isNight
                      ? 'bg-slate-900 border-slate-700 text-slate-100 focus:border-violet-500'
                      : 'bg-white border-slate-300 text-slate-900 focus:border-violet-600'
                  }`}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setSoldTarget(null)}
                className={`px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                  isNight ? 'border-slate-700 text-slate-300 hover:bg-slate-800' : 'border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {en ? 'Cancel' : 'Batal'}
              </button>
              <button
                type="submit"
                disabled={actionId === soldTarget.id}
                className={`px-4 py-2 rounded-xl text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 ${
                  isNight ? 'bg-violet-600 hover:bg-violet-500' : 'bg-slate-900 hover:bg-violet-700'
                }`}
              >
                {actionId === soldTarget.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{en ? 'Confirm Sold' : 'Konfirmasi Terjual'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
