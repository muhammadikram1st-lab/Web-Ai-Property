import React, { useCallback, useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import AuthModal from './components/AuthModal';
import CreateListingModal from './components/CreateListingModal';
import HomeTab from './components/HomeTab';
import ValuationTab from './components/ValuationTab';
import MarketDataSection from './components/MarketDataSection';
import AccountActivityTab from './components/AccountActivityTab';
import AdminDashboardTab from './components/AdminDashboardTab';
import FeaturesTab from './components/FeaturesTab';
import AboutTab from './components/AboutTab';
import FaqTab from './components/FaqTab';
import {
  authFetchMe,
  authLogout,
  fetchMySavedListings,
  toggleSavedListing,
} from './services/api';

import idLocale from './locales/id.json';
import enLocale from './locales/en.json';

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [lang, setLang] = useState('id');
  const [isNight, setIsNight] = useState(false);
  const [presetProperty, setPresetProperty] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [savedListingIds, setSavedListingIds] = useState([]);
  const [activitySubTab, setActivitySubTab] = useState('valuations');
  const [activityRefreshKey, setActivityRefreshKey] = useState(0);
  const [listingModalOpen, setListingModalOpen] = useState(false);
  const [editingListing, setEditingListing] = useState(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState('login');

  const t = lang === 'en' ? enLocale : idLocale;

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isNight);
  }, [isNight]);

  useEffect(() => {
    authFetchMe().then((user) => {
      if (user) {
        setCurrentUser(user);
        if (user.role === 'admin') {
          setActiveTab('admin');
        }
      }
    });
  }, []);

  useEffect(() => {
    if (!currentUser) {
      setSavedListingIds([]);
      return;
    }
    fetchMySavedListings()
      .then((data) => {
        if (Array.isArray(data?.saved_ids)) {
          setSavedListingIds(data.saved_ids);
        }
      })
      .catch(() => {});
  }, [currentUser]);

  const handleOpenAuth = (mode = 'login') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  const handleOpenActivity = (sub = 'valuations') => {
    setActivitySubTab(sub);
    setActiveTab('activity');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenCreateListing = (listingToEdit = null) => {
    if (!currentUser) {
      handleOpenAuth('login');
      return;
    }
    setEditingListing(listingToEdit);
    setListingModalOpen(true);
  };

  const handleLogout = async () => {
    await authLogout();
    setCurrentUser(null);
    setSavedListingIds([]);
    if (activeTab === 'activity' || activeTab === 'admin') {
      setActiveTab('home');
    }
  };

  const handleToggleSaveListing = useCallback(
    async (listingId) => {
      if (!currentUser) {
        handleOpenAuth('login');
        return;
      }
      const idNum = Number(listingId);
      setSavedListingIds((prev) =>
        prev.includes(idNum) ? prev.filter((x) => x !== idNum) : [...prev, idNum]
      );
      try {
        const data = await toggleSavedListing(idNum);
        if (Array.isArray(data?.saved_ids)) {
          setSavedListingIds(data.saved_ids);
        }
      } catch (err) {
        console.error('Failed to toggle saved listing:', err);
      }
    },
    [currentUser]
  );

  const handleLaunchWithPreset = (preset) => {
    setPresetProperty({ ...preset, _ts: Date.now() });
    setActiveTab('valuation');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSimulateListing = (listing) => {
    handleLaunchWithPreset({
      luas_tanah: listing.land_area,
      luas_bangunan: listing.building_area,
      kamar_tidur: listing.bedrooms,
      kamar_mandi: listing.bathrooms,
      daya_listrik_va: listing.electricity_va,
      garasi_mobil: listing.garage_code,
      shm_status: listing.shm_code,
      lebar_akses_jalan_mobil: listing.road_width_code,
      jumlah_lantai: listing.floors,
      harga_penawaran: listing.price,
      latitude: listing.latitude,
      longitude: listing.longitude,
      district_name: listing.district_name,
      title: listing.title,
    });
  };

  if (activeTab === 'admin' && currentUser?.role === 'admin') {
    return (
      <AdminDashboardTab
        currentUser={currentUser}
        onExitToPublic={() => {
          setActiveTab('home');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onLogout={handleLogout}
        lang={lang}
        setLang={setLang}
        isNight={isNight}
        setIsNight={setIsNight}
      />
    );
  }

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors duration-700 selection:bg-violet-500/20 selection:text-violet-700 ${
        isNight ? 'bg-[#0B1120] text-slate-100' : 'bg-slate-50/60 text-slate-900'
      }`}
    >
      {/* Sticky Transparent Glassmorphism Header */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        lang={lang}
        setLang={setLang}
        isNight={isNight}
        setIsNight={setIsNight}
        t={t}
        currentUser={currentUser}
        savedCount={savedListingIds.length}
        onOpenAuth={handleOpenAuth}
        onOpenActivity={handleOpenActivity}
        onOpenCreateListing={handleOpenCreateListing}
        onLogout={handleLogout}
      />

      {/* Authentication Modal */}
      <AuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={(user) => {
          setCurrentUser(user);
          if (user?.role === 'admin') {
            setActiveTab('admin');
            window.scrollTo({ top: 0 });
          }
        }}
        lang={lang}
        isNight={isNight}
      />

      {/* Create / Edit Free Property Listing Modal */}
      <CreateListingModal
        isOpen={listingModalOpen}
        editingListing={editingListing}
        currentUser={currentUser}
        onClose={() => {
          setListingModalOpen(false);
          setEditingListing(null);
        }}
        onSaved={() => {
          setActivityRefreshKey((k) => k + 1);
          setActivitySubTab('listings');
          setActiveTab('activity');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        lang={lang}
        isNight={isNight}
        t={t}
      />

      {/* Main Content Area */}
      {activeTab === 'home' ? (
        <main className="flex-1 w-full">
          <HomeTab
            setActiveTab={setActiveTab}
            onLaunchPreset={handleLaunchWithPreset}
            lang={lang}
            isNight={isNight}
            setIsNight={setIsNight}
            t={t}
          />
        </main>
      ) : activeTab === 'market' ? (
        <main className="flex-1 w-full">
          <MarketDataSection
            isStandalone
            onSimulateListing={handleSimulateListing}
            savedListingIds={savedListingIds}
            onToggleSaveListing={handleToggleSaveListing}
            onOpenCreateListing={handleOpenCreateListing}
            lang={lang}
            isNight={isNight}
          />
        </main>
      ) : (
        <main className="flex-1 w-full max-w-[1600px] mx-auto px-6 sm:px-10 lg:px-16 py-6 sm:py-10">
          {activeTab === 'valuation' && (
            <ValuationTab
              presetProperty={presetProperty}
              savedListingIds={savedListingIds}
              onToggleSaveListing={handleToggleSaveListing}
              lang={lang}
              isNight={isNight}
              setIsNight={setIsNight}
              t={t}
            />
          )}
          {activeTab === 'activity' && (
            <AccountActivityTab
              currentUser={currentUser}
              initialSubTab={activitySubTab}
              refreshKey={activityRefreshKey}
              savedListingIds={savedListingIds}
              onToggleSaveListing={handleToggleSaveListing}
              onSyncSavedIds={setSavedListingIds}
              onLoadValuationPreset={handleLaunchWithPreset}
              onSimulateListing={handleSimulateListing}
              onOpenCreateListing={handleOpenCreateListing}
              onNavigateTab={(tab) => {
                setActiveTab(tab);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenAuth={handleOpenAuth}
              lang={lang}
              isNight={isNight}
            />
          )}
          {activeTab === 'admin' && (
            <AdminDashboardTab
              currentUser={currentUser}
              lang={lang}
              isNight={isNight}
            />
          )}
          {activeTab === 'features' && <FeaturesTab t={t} isNight={isNight} />}
          {activeTab === 'about' && <AboutTab t={t} isNight={isNight} />}
          {activeTab === 'faq' && <FaqTab t={t} isNight={isNight} />}
        </main>
      )}

      {/* Clean Adaptive Footer (no personal names outside About tab) */}
      <footer
        className={`border-t no-print mt-auto transition-colors duration-700 ${
          isNight
            ? 'bg-[#070B16] border-slate-800/80 text-slate-300'
            : 'bg-white border-slate-200 text-slate-600'
        }`}
      >
        <div className="w-full max-w-[1600px] mx-auto px-6 sm:px-10 lg:px-16 py-12 lg:py-14">
          <div
            className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 pb-10 border-b ${
              isNight ? 'border-slate-800/80' : 'border-slate-200/80'
            }`}
          >
            {/* Col 1: Brand & Overview */}
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-center gap-3">
                <img src="/logo.png" alt="ValuasiProperti Jakarta" className="w-9 h-9 object-contain" />
                <div>
                  <span
                    className={`font-bold text-base block leading-none ${
                      isNight ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    Valuasi<span className={isNight ? 'text-violet-400' : 'text-violet-700'}>Properti</span>
                  </span>
                  <span className="text-[11px] text-slate-500 mt-0.5 block">
                    Platform Estimasi Nilai Hunian DKI Jakarta
                  </span>
                </div>
              </div>
              <p className={`text-xs leading-relaxed max-w-sm ${isNight ? 'text-slate-400' : 'text-slate-500'}`}>
                Layanan estimasi kisaran harga wajar rumah di DKI Jakarta dengan visualisasi 3D interaktif, analisis jarak fasilitas kota, serta perbandingan harga pasar sekitar.
              </p>
            </div>

            {/* Col 2: Menu & Navigasi */}
            <div className="lg:col-span-3 space-y-3">
              <h4
                className={`text-xs font-bold uppercase tracking-wider ${
                  isNight ? 'text-slate-200' : 'text-slate-900'
                }`}
              >
                Navigasi
              </h4>
              <ul className="space-y-2 text-xs">
                {[
                  { key: 'home', label: 'Beranda Utama' },
                  { key: 'valuation', label: 'Kalkulator Valuasi' },
                  { key: 'market', label: 'Data Pasar Jakarta' },
                  { key: 'features', label: 'Metodologi' },
                ].map((link) => (
                  <li key={link.key}>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab(link.key);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className={`cursor-pointer transition-colors ${
                        isNight ? 'text-slate-400 hover:text-violet-400' : 'text-slate-600 hover:text-violet-700'
                      }`}
                    >
                      {link.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Col 3: Informasi & Wilayah */}
            <div className="lg:col-span-4 space-y-3">
              <h4
                className={`text-xs font-bold uppercase tracking-wider ${
                  isNight ? 'text-slate-200' : 'text-slate-900'
                }`}
              >
                Informasi &amp; Wilayah
              </h4>
              <ul className="space-y-2 text-xs">
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('about');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`cursor-pointer transition-colors ${
                      isNight ? 'text-slate-400 hover:text-violet-400' : 'text-slate-600 hover:text-violet-700'
                    }`}
                  >
                    Tentang Kami
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('faq');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`cursor-pointer transition-colors ${
                      isNight ? 'text-slate-400 hover:text-violet-400' : 'text-slate-600 hover:text-violet-700'
                    }`}
                  >
                    Pertanyaan Umum (FAQ)
                  </button>
                </li>
                <li className="text-slate-500 pt-1">
                  Cakupan: Jakarta Selatan, Pusat, Barat, Timur, &amp; Utara (44 Kecamatan)
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Legal & Copyright Strip */}
          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
            <div>
              &copy; 2026{' '}
              <span className={`font-semibold ${isNight ? 'text-slate-300' : 'text-slate-700'}`}>
                ValuasiProperti DKI Jakarta
              </span>
              . All rights reserved.
            </div>
            <div>
              Referensi estimasi pasar objektif (second opinion) • Bukan dokumen appraisal resmi KJPP.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
