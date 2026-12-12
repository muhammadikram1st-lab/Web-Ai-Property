import React, { useState, useEffect } from 'react';
import MapPicker from './MapPicker';
import InteractiveHouse3D from './InteractiveHouse3D';
import ResultDashboard from './ResultDashboard';
import FactSheetPDF from './FactSheetPDF';
import {
  evaluateProperty,
  fetchAmenities,
  fetchComparableListings,
} from '../services/api';
import {
  Building2,
  Home,
  Bath,
  Bed,
  Zap,
  Car,
  FileCheck,
  Route,
  Layers,
  DollarSign,
  Loader2,
  Sparkles,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';

export default function ValuationTab({
  presetProperty,
  savedListingIds = [],
  onToggleSaveListing,
  lang = 'id',
  isNight = false,
  setIsNight,
  t,
}) {
  const [formData, setFormData] = useState({
    luas_tanah: 120,
    luas_bangunan: 90,
    kamar_tidur: 3,
    kamar_mandi: 2,
    daya_listrik_va: 2200,
    garasi_mobil: 1,
    shm_status: 1,
    lebar_akses_jalan_mobil: 2,
    jumlah_lantai: 2,
    harga_penawaran: 2150000000,
  });

  const [latitude, setLatitude] = useState(-6.2297);
  const [longitude, setLongitude] = useState(106.8582);
  const [districtName, setDistrictName] = useState('Tebet');
  const [activePresetTitle, setActivePresetTitle] = useState(null);

  const [amenities, setAmenities] = useState([]);
  const [nearbyComparables, setNearbyComparables] = useState([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  // Apply preset from Home 3D Showcase or Market Explorer
  useEffect(() => {
    if (!presetProperty) return;
    setFormData((prev) => ({
      ...prev,
      luas_tanah: presetProperty.luas_tanah ?? prev.luas_tanah,
      luas_bangunan: presetProperty.luas_bangunan ?? prev.luas_bangunan,
      kamar_tidur: presetProperty.kamar_tidur ?? prev.kamar_tidur,
      kamar_mandi: presetProperty.kamar_mandi ?? prev.kamar_mandi,
      daya_listrik_va: presetProperty.daya_listrik_va ?? prev.daya_listrik_va,
      garasi_mobil: presetProperty.garasi_mobil ?? prev.garasi_mobil,
      shm_status: presetProperty.shm_status ?? prev.shm_status,
      lebar_akses_jalan_mobil: presetProperty.lebar_akses_jalan_mobil ?? prev.lebar_akses_jalan_mobil,
      jumlah_lantai: presetProperty.jumlah_lantai ?? prev.jumlah_lantai,
      harga_penawaran: presetProperty.harga_penawaran ?? prev.harga_penawaran,
    }));
    if (presetProperty.latitude && presetProperty.longitude) {
      setLatitude(Number(presetProperty.latitude));
      setLongitude(Number(presetProperty.longitude));
    }
    if (presetProperty.district_name) {
      setDistrictName(presetProperty.district_name);
    }
    setActivePresetTitle(presetProperty.title || 'Konfigurasi Rumah 3D Kustom');
    setResult(null);
  }, [presetProperty]);

  useEffect(() => {
    fetchAmenities().then((data) => setAmenities(data));
  }, []);

  // Fetch nearby scraped comparable listings whenever coordinates change
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchComparableListings({
        latitude,
        longitude,
        luas_tanah: formData.luas_tanah || 120,
        luas_bangunan: formData.luas_bangunan || 90,
        limit: 6,
      }).then((items) => setNearbyComparables(items));
    }, 250);
    return () => clearTimeout(timer);
  }, [latitude, longitude]);

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'number' ? (value === '' ? '' : parseFloat(value)) : value,
    }));
  };

  const handleSpecUpdate = (name, val) => {
    setFormData((prev) => ({
      ...prev,
      [name]: Number(val),
    }));
  };

  const handleLoadComparableIntoStudio = (item) => {
    setFormData({
      luas_tanah: item.land_area,
      luas_bangunan: item.building_area,
      kamar_tidur: item.bedrooms,
      kamar_mandi: item.bathrooms,
      daya_listrik_va: item.electricity_va,
      garasi_mobil: item.garage_code,
      shm_status: item.shm_code,
      lebar_akses_jalan_mobil: item.road_width_code,
      jumlah_lantai: item.floors,
      harga_penawaran: item.price,
    });
    setLatitude(Number(item.latitude));
    setLongitude(Number(item.longitude));
    setDistrictName(item.district_name);
    setActivePresetTitle(item.title);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (formData.luas_tanah <= 0 || formData.luas_bangunan <= 0) {
      setError('Luas tanah dan luas bangunan harus bernilai lebih dari 0.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        ...formData,
        daya_listrik_va: parseInt(formData.daya_listrik_va, 10),
        latitude,
        longitude,
        district_name: districtName,
        harga_penawaran: formData.harga_penawaran ? parseInt(formData.harga_penawaran, 10) : null,
      };

      const res = await evaluateProperty(payload);
      setResult(res.data);
      setTimeout(() => {
        document.getElementById('valuation-result-anchor')?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
    } catch (err) {
      setError(err.message || 'Terjadi kesalahan saat memproses valuasi.');
    } finally {
      setLoading(false);
    }
  };

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <div className="space-y-10 py-6">
      {/* Hidden PDF fact sheet rendered only during print */}
      <FactSheetPDF result={result} formData={formData} t={t} />

      <div className="no-print space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <h1 className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${isNight ? 'text-white' : 'text-slate-900'}`}>
              {t.form.title}
            </h1>
            <p className={`text-sm ${isNight ? 'text-slate-300' : 'text-slate-600'}`}>
              Ubah angka formulir <b>atau klik langsung bagian rumah 3D</b> di bawah — model bangunan &amp; lalu lintas jalan akan beradaptasi secara langsung.
            </p>
          </div>

          {activePresetTitle && (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-violet-50 border border-violet-200 text-violet-900 text-xs font-semibold">
              <CheckCircle2 className="w-4 h-4 text-violet-600 shrink-0" />
              <span className="truncate max-w-xs">Simulasi: {activePresetTitle}</span>
            </div>
          )}
        </div>

        {/* Live Bidirectional 3D House Digital Twin */}
        <InteractiveHouse3D
          mode="valuation"
          specs={formData}
          onChangeSpec={handleSpecUpdate}
          lang={lang}
          isNight={isNight}
          onToggleNight={setIsNight ? () => setIsNight((n) => !n) : undefined}
        />

        {error && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-sm flex items-center gap-2">
            <AlertCircle className="w-5 h-5 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Physical Specifications Form (7 Cols) */}
            <div className="lg:col-span-7 bg-white text-slate-900 p-6 sm:p-7 rounded-3xl border border-violet-100 shadow-xs space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-violet-600" />
                  <h2 className="text-base font-bold text-slate-900">{t.form.physical_heading}</h2>
                </div>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200">
                  Live Sync 3D
                </span>
              </div>

              {/* Area Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    <Home className="w-3.5 h-3.5 text-violet-500" />
                    <span>{t.form.land_area}</span>
                  </label>
                  <input
                    type="number"
                    name="luas_tanah"
                    value={formData.luas_tanah}
                    onChange={handleChange}
                    min="15"
                    max="5000"
                    required
                    className="w-full px-3.5 py-2.5 bg-slate-50 text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-xl text-sm font-medium focus:bg-white focus:ring-2 focus:ring-violet-500 focus:outline-hidden"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-violet-500" />
                    <span>{t.form.building_area}</span>
                  </label>
                  <input
                    type="number"
                    name="luas_bangunan"
                    value={formData.luas_bangunan}
                    onChange={handleChange}
                    min="10"
                    max="5000"
                    required
                    className="w-full px-3.5 py-2.5 bg-slate-50 text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-xl text-sm font-medium focus:bg-white focus:ring-2 focus:ring-violet-500 focus:outline-hidden"
                  />
                </div>
              </div>

              {/* Rooms & Electrical */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    <Bed className="w-3.5 h-3.5 text-violet-500" />
                    <span>{t.form.bedrooms}</span>
                  </label>
                  <input
                    type="number"
                    name="kamar_tidur"
                    value={formData.kamar_tidur}
                    onChange={handleChange}
                    min="1"
                    max="20"
                    required
                    className="w-full px-3.5 py-2.5 bg-slate-50 text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-xl text-sm font-medium focus:bg-white focus:ring-2 focus:ring-violet-500 focus:outline-hidden"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    <Bath className="w-3.5 h-3.5 text-violet-500" />
                    <span>{t.form.bathrooms}</span>
                  </label>
                  <input
                    type="number"
                    name="kamar_mandi"
                    value={formData.kamar_mandi}
                    onChange={handleChange}
                    min="1"
                    max="15"
                    required
                    className="w-full px-3.5 py-2.5 bg-slate-50 text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-xl text-sm font-medium focus:bg-white focus:ring-2 focus:ring-violet-500 focus:outline-hidden"
                  />
                </div>

                <div className="space-y-1.5 col-span-2 sm:col-span-1">
                  <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-violet-500" />
                    <span>{t.form.electricity}</span>
                  </label>
                  <select
                    name="daya_listrik_va"
                    value={formData.daya_listrik_va}
                    onChange={(e) => handleSpecUpdate('daya_listrik_va', e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 text-slate-900 border border-slate-300 rounded-xl text-sm font-medium focus:bg-white focus:ring-2 focus:ring-violet-500 focus:outline-hidden"
                  >
                    <option value="900">900 VA</option>
                    <option value="1300">1300 VA</option>
                    <option value="2200">2200 VA</option>
                    <option value="3500">3500 VA (Solar 3D)</option>
                    <option value="4400">4400 VA (Solar 3D)</option>
                    <option value="5500">5500 VA (Dual Solar)</option>
                    <option value="7700">7700 VA</option>
                    <option value="11000">11000 VA</option>
                  </select>
                </div>
              </div>

              {/* Floors and Garage */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-violet-500" />
                    <span>{t.form.floors}</span>
                  </label>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4].map((fl) => (
                      <button
                        type="button"
                        key={fl}
                        onClick={() => handleSpecUpdate('jumlah_lantai', fl)}
                        className={`flex-1 py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                          Number(formData.jumlah_lantai) === fl
                            ? 'bg-violet-700 text-white border-violet-700 shadow-xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-violet-50'
                        }`}
                      >
                        {fl} Lt
                      </button>
                    ))}
                  </div>
                </div>

                {/* Garage Selector */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    <Car className="w-3.5 h-3.5 text-violet-500" />
                    <span>{t.form.garage}</span>
                  </label>
                  <div className="flex gap-2">
                    {[0, 1, 2].map((code) => (
                      <button
                        type="button"
                        key={code}
                        onClick={() => handleSpecUpdate('garasi_mobil', code)}
                        className={`flex-1 py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                          Number(formData.garasi_mobil) === code
                            ? 'bg-violet-700 text-white border-violet-700 shadow-xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-violet-50'
                        }`}
                      >
                        {code === 0 ? '0 Mobil' : code === 1 ? '1 Mobil' : '2+ Mobil'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Road Width Selector */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <Route className="w-3.5 h-3.5 text-violet-500" />
                  <span>{t.form.road_width}</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    { code: 0, label: t.form.road_0 },
                    { code: 1, label: t.form.road_1 },
                    { code: 2, label: t.form.road_2 },
                  ].map((item) => (
                    <button
                      type="button"
                      key={item.code}
                      onClick={() => handleSpecUpdate('lebar_akses_jalan_mobil', item.code)}
                      className={`p-2.5 text-left text-xs font-medium rounded-xl border transition-all cursor-pointer ${
                        Number(formData.lebar_akses_jalan_mobil) === item.code
                          ? 'bg-violet-50 text-violet-950 border-violet-500 font-bold'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* SHM Status */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <FileCheck className="w-3.5 h-3.5 text-violet-500" />
                  <span>{t.form.shm_status}</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    { code: 0, label: t.form.shm_0 },
                    { code: 1, label: t.form.shm_1 },
                  ].map((item) => (
                    <button
                      type="button"
                      key={item.code}
                      onClick={() => handleSpecUpdate('shm_status', item.code)}
                      className={`p-2.5 text-left text-xs font-medium rounded-xl border transition-all cursor-pointer ${
                        Number(formData.shm_status) === item.code
                          ? 'bg-indigo-50 text-indigo-950 border-indigo-500 font-bold'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Seller's Asking Price */}
              <div className="pt-2 border-t border-slate-100 space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <DollarSign className="w-3.5 h-3.5 text-violet-600" />
                    <span>{t.form.offered_price}</span>
                  </span>
                  <span className="text-[11px] font-normal text-slate-400">Untuk cek kemahalan / harga wajar</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-xs font-bold text-slate-400">Rp</span>
                  <input
                    type="number"
                    name="harga_penawaran"
                    value={formData.harga_penawaran}
                    onChange={handleChange}
                    placeholder={t.form.offered_placeholder}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-xl text-sm font-semibold focus:bg-white focus:ring-2 focus:ring-violet-500 focus:outline-hidden"
                  />
                </div>
              </div>
            </div>

            {/* Right Column: Leaflet Map & Nearby Scraped Pins (5 Cols) */}
            <div className="lg:col-span-5 bg-white text-slate-900 p-6 sm:p-7 rounded-3xl border border-violet-100 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Route className="w-5 h-5 text-violet-700" />
                  <h2 className="text-base font-bold text-slate-900">{t.form.spatial_heading}</h2>
                </div>
                {nearbyComparables.length > 0 && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-fuchsia-50 text-fuchsia-700 border border-fuchsia-200">
                    {nearbyComparables.length} Pembanding Sekitar
                  </span>
                )}
              </div>

              <MapPicker
                latitude={latitude}
                longitude={longitude}
                onChangeCoordinates={(lat, lon) => {
                  setLatitude(lat);
                  setLongitude(lon);
                }}
                districtName={districtName}
                onDistrictChange={(dist) => setDistrictName(dist)}
                amenities={amenities}
                comparables={nearbyComparables}
                onSelectComparable={handleLoadComparableIntoStudio}
                t={t}
              />
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex justify-center pt-2">
            <button
              type="submit"
              disabled={loading}
              className="px-9 py-4 rounded-2xl text-base font-extrabold text-white bg-gradient-to-r from-violet-700 via-purple-600 to-indigo-600 hover:from-violet-600 hover:to-indigo-500 shadow-xl shadow-violet-600/30 hover:shadow-2xl transition-all hover:scale-[1.01] flex items-center gap-2.5 cursor-pointer disabled:opacity-70"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>{t.form.calculating_btn}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  <span>{t.form.submit_btn}</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Valuation Result Dashboard Section */}
        <div id="valuation-result-anchor">
          {result && (
            <div className="pt-6">
              <ResultDashboard
                result={result}
                offeredPrice={formData.harga_penawaran ? Number(formData.harga_penawaran) : null}
                fallbackComparables={nearbyComparables}
                onSelectComparable={handleLoadComparableIntoStudio}
                savedListingIds={savedListingIds}
                onToggleSaveListing={onToggleSaveListing}
                onReset={() => {
                  setResult(null);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onPrintPdf={handlePrintPdf}
                lang={lang}
                t={t}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
