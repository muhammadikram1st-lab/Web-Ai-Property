import React, { useEffect, useState } from 'react';
import {
  MapPin,
  Train,
  GraduationCap,
  Fuel,
  Waves,
  ShieldAlert,
  Plane,
  Route,
  ShoppingBag,
  Hospital,
  Bus,
  ChevronDown,
  Compass,
  Plus,
} from 'lucide-react';
import { fetchMarketAnalytics } from '../services/api';
import ComparableListings from './ComparableListings';
import { formatRupiah } from './ResultDashboard';

const CITY_TABS = [
  { label: 'Semua Jakarta', value: '' },
  { label: 'Jaksel', value: 'Jakarta Selatan' },
  { label: 'Jakpus', value: 'Jakarta Pusat' },
  { label: 'Jakbar', value: 'Jakarta Barat' },
  { label: 'Jaktim', value: 'Jakarta Timur' },
  { label: 'Jakut', value: 'Jakarta Utara' },
];

const POI_ICONS = {
  sekolah: GraduationCap,
  rs: Hospital,
  air: Waves,
  spbu: Fuel,
  mall: ShoppingBag,
  tol: Route,
  transjakarta: Bus,
  banjir: ShieldAlert,
  krl: Train,
  lrt: Train,
  mrt: Train,
  bandara: Plane,
};

export default function MarketDataSection({
  onSimulateListing,
  savedListingIds = [],
  onToggleSaveListing,
  onOpenCreateListing,
  isStandalone = false,
  lang = 'id',
  isNight = false,
}) {
  const [selectedCity, setSelectedCity] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [selectedRadius, setSelectedRadius] = useState('r3km');
  const [showFacilities, setShowFacilities] = useState(false);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetchMarketAnalytics({
      city: selectedCity,
      district: selectedDistrict,
      limit: isStandalone ? 12 : 6,
    }).then((data) => {
      if (data) setAnalytics(data);
      setLoading(false);
    });
  }, [selectedCity, selectedDistrict, isStandalone]);

  const handleCityChange = (cityVal) => {
    setSelectedCity(cityVal);
    setSelectedDistrict('');
  };

  if (!analytics && loading) {
    return (
      <section
        id="market-section"
        className={`w-full py-16 transition-colors duration-700 ${
          isNight ? 'bg-[#0B1120] text-slate-400' : 'bg-slate-50/60 text-slate-500'
        }`}
      >
        <div className="w-full max-w-[1600px] mx-auto px-6 sm:px-10 lg:px-16 text-sm">
          Memuat data pasaran rumah DKI Jakarta...
        </div>
      </section>
    );
  }

  if (!analytics) return null;

  const {
    scope = {},
    price_benchmarks = {},
    criteria_averages = {},
    regional_geospatial = {},
    poi_catalog_table_3_2 = {},
    district_rankings = [],
    listings = [],
  } = analytics;

  const osrm12 = regional_geospatial.osrm_12 || {};
  const densities36 = regional_geospatial.densities_36 || {};
  const poiCategories = poi_catalog_table_3_2.categories || [];
  const radiusLabel =
    selectedRadius === 'r1km' ? '1 km' : selectedRadius === 'r3km' ? '3 km' : '5 km';

  const cardSurface = isNight
    ? 'bg-slate-900/70 border-slate-800 text-white'
    : 'bg-white border-slate-200/80 text-slate-900';

  return (
    <section
      id="market-section"
      className={`w-full py-10 lg:py-14 transition-colors duration-700 ${
        isNight ? 'bg-[#0B1120] text-slate-100' : 'bg-slate-50/60 text-slate-900'
      }`}
    >
      <div className="w-full max-w-[1600px] mx-auto px-6 sm:px-10 lg:px-16 space-y-8">
        {/* Clean Header + 1-Row Filter Bar */}
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-5">
          <div className="space-y-1.5 max-w-2xl">
            <span
              className={`text-xs font-semibold uppercase tracking-[0.18em] block ${
                isNight ? 'text-violet-400' : 'text-violet-700'
              }`}
            >
              {lang === 'en' ? 'JAKARTA MARKET DATA' : 'DATA PASAR DKI JAKARTA'}
            </span>
            <h1
              className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${
                isNight ? 'text-white' : 'text-slate-900'
              }`}
            >
              {lang === 'en'
                ? 'Jakarta House Prices by Area'
                : 'Pasaran Harga Rumah per Wilayah'}
            </h1>
            <p className={`text-sm ${isNight ? 'text-slate-400' : 'text-slate-600'}`}>
              {lang === 'en'
                ? 'Select a city or district to compare typical prices and explore real homes.'
                : 'Pilih wilayah atau kecamatan untuk melihat kisaran harga pasar dan daftar rumah riil.'}
            </p>
          </div>

          {/* Compact Filter Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {CITY_TABS.map((ct) => {
              const active = selectedCity === ct.value;
              return (
                <button
                  key={ct.label}
                  type="button"
                  onClick={() => handleCityChange(ct.value)}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? isNight
                        ? 'bg-violet-600 text-white'
                        : 'bg-slate-900 text-white'
                      : isNight
                      ? 'bg-slate-900/70 text-slate-300 border border-slate-800 hover:border-slate-700'
                      : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900'
                  }`}
                >
                  {ct.label}
                </button>
              );
            })}

            <select
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              className={`px-3.5 py-2 rounded-lg border text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-violet-500 ${
                isNight
                  ? 'bg-slate-900 border-slate-700 text-slate-100'
                  : 'bg-white border-slate-300 text-slate-800'
              }`}
            >
              <option value="">Semua Kecamatan ({district_rankings.length})</option>
              {district_rankings.map((d) => (
                <option key={d.district_name} value={d.district_name}>
                  Kec. {d.district_name} (Rp {(d.median_price_per_m2 / 1_000_000).toFixed(1)} Jt/m²)
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 3 Clean Summary Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className={`p-5 rounded-2xl border ${cardSurface}`}>
            <div className={`text-xs font-medium ${isNight ? 'text-slate-400' : 'text-slate-500'}`}>
              Pasaran Harga / m²
            </div>
            <div className="text-2xl font-extrabold mt-1">
              Rp {(price_benchmarks.median_price_per_m2 / 1_000_000).toFixed(1)} Juta
              <span className={`text-sm font-medium ${isNight ? 'text-slate-400' : 'text-slate-500'}`}> / m²</span>
            </div>
            <div className={`text-xs mt-1 ${isNight ? 'text-slate-400' : 'text-slate-500'}`}>
              {scope.district} ({scope.city})
            </div>
          </div>

          <div className={`p-5 rounded-2xl border ${cardSurface}`}>
            <div className={`text-xs font-medium ${isNight ? 'text-slate-400' : 'text-slate-500'}`}>
              Harga Tengah Rumah
            </div>
            <div
              className={`text-2xl font-extrabold mt-1 ${
                isNight ? 'text-violet-400' : 'text-violet-700'
              }`}
            >
              {formatRupiah(price_benchmarks.median_house_price)}
            </div>
            <div className={`text-xs mt-1 ${isNight ? 'text-slate-400' : 'text-slate-500'}`}>
              Berdasarkan {scope.sample_count} rumah terdata di wilayah ini
            </div>
          </div>

          <div className={`p-5 rounded-2xl border ${cardSurface}`}>
            <div className={`text-xs font-medium ${isNight ? 'text-slate-400' : 'text-slate-500'}`}>
              Rata-rata Spesifikasi Rumah
            </div>
            <div className="text-lg font-extrabold mt-1.5">
              LT {Math.round(criteria_averages.avg_land_area)} m² • LB {Math.round(criteria_averages.avg_building_area)} m²
            </div>
            <div className={`text-xs mt-1 ${isNight ? 'text-slate-400' : 'text-slate-500'}`}>
              Rata-rata {criteria_averages.avg_floors} Lantai • {criteria_averages.shm_percentage}% SHM • {criteria_averages.wide_road_percentage}% Jalan 2 Mobil
            </div>
          </div>
        </div>

        {/* Collapsible 12 Facilities Drawer (Closed by Default!) */}
        <div className={`rounded-2xl border transition-colors ${cardSurface}`}>
          <button
            type="button"
            onClick={() => setShowFacilities((s) => !s)}
            className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                  isNight ? 'bg-violet-500/15 text-violet-400' : 'bg-violet-50 text-violet-700'
                }`}
              >
                <Compass className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-bold">
                  Akses 12 Fasilitas Umum di Kawasan Ini
                </div>
                <div className={`text-xs ${isNight ? 'text-slate-400' : 'text-slate-500'}`}>
                  Klik untuk melihat jarak tempuh jalan ke stasiun, sekolah, rumah sakit, mall, tol, dan lainnya
                </div>
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-600 dark:text-violet-400 shrink-0">
              <span>{showFacilities ? 'Tutup' : 'Lihat Detail'}</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-200 ${showFacilities ? 'rotate-180' : ''}`}
              />
            </div>
          </button>

          {showFacilities && (
            <div
              className={`px-5 pb-5 pt-4 border-t space-y-4 ${
                isNight ? 'border-slate-800' : 'border-slate-100'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className={`text-xs ${isNight ? 'text-slate-400' : 'text-slate-500'}`}>
                  Menampilkan jarak jalan terdekat &amp; jumlah fasilitas dalam radius terpilih:
                </span>
                <div className="flex items-center gap-1.5">
                  {[
                    { key: 'r1km', label: 'Radius 1 km' },
                    { key: 'r3km', label: 'Radius 3 km' },
                    { key: 'r5km', label: 'Radius 5 km' },
                  ].map((r) => (
                    <button
                      key={r.key}
                      type="button"
                      onClick={() => setSelectedRadius(r.key)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        selectedRadius === r.key
                          ? 'bg-violet-600 border-violet-600 text-white'
                          : isNight
                          ? 'bg-slate-800 border-slate-700 text-slate-300'
                          : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
                {poiCategories.map((cat) => {
                  const Icon = POI_ICONS[cat.key] || MapPin;
                  const distKm = osrm12[cat.key] ?? '-';
                  const countInRad = densities36[cat.key]?.[selectedRadius] ?? 0;

                  return (
                    <div
                      key={cat.key}
                      className={`p-3.5 rounded-xl border flex flex-col justify-between space-y-2.5 ${
                        isNight
                          ? 'bg-slate-950/60 border-slate-800'
                          : 'bg-slate-50/70 border-slate-200/70'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-bold leading-snug line-clamp-2">
                          {cat.name}
                        </span>
                        <Icon
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            isNight ? 'text-violet-400' : 'text-violet-700'
                          }`}
                        />
                      </div>

                      <div
                        className={`space-y-1 pt-1.5 border-t text-[11px] ${
                          isNight ? 'border-slate-800' : 'border-slate-200/70'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">Terdekat</span>
                          <span className="font-bold">{distKm} km</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">Radius {radiusLabel}</span>
                          <span
                            className={`font-bold ${
                              isNight ? 'text-violet-400' : 'text-violet-700'
                            }`}
                          >
                            {countInRad} titik
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Clean Property Listings Grid */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold">
                Daftar Rumah di {scope.district !== 'Semua Kecamatan' ? `Kec. ${scope.district}` : scope.city}
              </h2>
              <span className={`text-xs ${isNight ? 'text-slate-400' : 'text-slate-500'}`}>
                Menampilkan {listings.length} dari {scope.sample_count} rumah • Klik foto atau judul untuk melihat detail lengkap
              </span>
            </div>
            {onOpenCreateListing && (
              <button
                type="button"
                onClick={() => onOpenCreateListing(null)}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-white transition-colors cursor-pointer ${
                  isNight ? 'bg-violet-600 hover:bg-violet-500' : 'bg-slate-900 hover:bg-violet-700'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{lang === 'en' ? 'Post Free Listing' : 'Pasang Iklan Rumah Gratis'}</span>
              </button>
            )}
          </div>

          <ComparableListings
            listings={listings}
            onSelectForSimulation={onSimulateListing}
            savedIds={savedListingIds}
            onToggleSave={onToggleSaveListing}
            hideHeader
            lang={lang}
            isNight={isNight}
          />
        </div>
      </div>
    </section>
  );
}
