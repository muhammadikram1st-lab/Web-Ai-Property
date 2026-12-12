import React, { useEffect, useState } from 'react';
import {
  X,
  Upload,
  Loader2,
  AlertCircle,
  CheckCircle2,
  BarChart3,
  Phone,
  Image as ImageIcon,
} from 'lucide-react';
import MapPicker from './MapPicker';
import {
  checkListingPriceWithAI,
  createMyListing,
  updateMyListing,
} from '../services/api';
import { formatRupiah } from './ResultDashboard';

export default function CreateListingModal({
  isOpen,
  editingListing = null,
  currentUser = null,
  onClose,
  onSaved,
  lang = 'id',
  isNight = false,
  t,
}) {
  const en = lang === 'en';
  const isEdit = Boolean(editingListing?.id);

  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('2200000000');
  const [contactWhatsapp, setContactWhatsapp] = useState('');
  const [description, setDescription] = useState('');
  const [landArea, setLandArea] = useState('120');
  const [buildingArea, setBuildingArea] = useState('100');
  const [bedrooms, setBedrooms] = useState('3');
  const [bathrooms, setBathrooms] = useState('2');
  const [electricityVa, setElectricityVa] = useState('2200');
  const [floors, setFloors] = useState(2);
  const [garageCode, setGarageCode] = useState(1);
  const [roadWidthCode, setRoadWidthCode] = useState(2);
  const [shmCode, setShmCode] = useState(1);

  const [latitude, setLatitude] = useState(-6.2297);
  const [longitude, setLongitude] = useState(106.8582);
  const [districtName, setDistrictName] = useState('Tebet');

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');

  const [aiCheck, setAiCheck] = useState(null);
  const [aiChecking, setAiChecking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    setAiCheck(null);
    setImageFile(null);

    if (editingListing) {
      setTitle(editingListing.title || '');
      setPrice(String(editingListing.price || ''));
      setContactWhatsapp(editingListing.contact_whatsapp || currentUser?.phone_whatsapp || '');
      setDescription(editingListing.description || '');
      setLandArea(String(editingListing.land_area || 120));
      setBuildingArea(String(editingListing.building_area || 100));
      setBedrooms(String(editingListing.bedrooms || 3));
      setBathrooms(String(editingListing.bathrooms || 2));
      setElectricityVa(String(editingListing.electricity_va || 2200));
      setFloors(Number(editingListing.floors || 2));
      setGarageCode(Number(editingListing.garage_code ?? 1));
      setRoadWidthCode(Number(editingListing.road_width_code ?? 2));
      setShmCode(Number(editingListing.shm_code ?? 1));
      setLatitude(Number(editingListing.latitude || -6.2297));
      setLongitude(Number(editingListing.longitude || 106.8582));
      setDistrictName(editingListing.district_name || 'Tebet');
      setImagePreview(editingListing.image_url || '');
    } else {
      setTitle('');
      setPrice('2200000000');
      setContactWhatsapp(currentUser?.phone_whatsapp || '');
      setDescription('');
      setLandArea('120');
      setBuildingArea('100');
      setBedrooms('3');
      setBathrooms('2');
      setElectricityVa('2200');
      setFloors(2);
      setGarageCode(1);
      setRoadWidthCode(2);
      setShmCode(1);
      setLatitude(-6.2297);
      setLongitude(106.8582);
      setDistrictName('Tebet');
      setImagePreview('');
    }
  }, [isOpen, editingListing, currentUser]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg(en ? 'Maximum image size is 5 MB.' : 'Ukuran foto maksimal 5 MB.');
      return;
    }
    setErrorMsg('');
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = () => setImagePreview(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleRunAiPriceCheck = async () => {
    setErrorMsg('');
    const numPrice = parseInt(price, 10);
    if (!numPrice || numPrice < 50000000) {
      setErrorMsg(en ? 'Please enter a valid selling price (min Rp 50,000,000).' : 'Masukkan harga penawaran yang valid (minimal Rp 50.000.000).');
      return;
    }

    setAiChecking(true);
    try {
      const data = await checkListingPriceWithAI({
        luas_tanah: parseFloat(landArea) || 120,
        luas_bangunan: parseFloat(buildingArea) || 100,
        kamar_tidur: parseInt(bedrooms, 10) || 3,
        kamar_mandi: parseInt(bathrooms, 10) || 2,
        daya_listrik_va: parseInt(electricityVa, 10) || 2200,
        garasi_mobil: Number(garageCode),
        shm_status: Number(shmCode),
        lebar_akses_jalan_mobil: Number(roadWidthCode),
        jumlah_lantai: Number(floors),
        harga_penawaran: numPrice,
        latitude,
        longitude,
        district_name: districtName,
      });
      setAiCheck(data);
    } catch (err) {
      setErrorMsg(err.message || 'Gagal memeriksa kewajaran harga.');
    } finally {
      setAiChecking(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (latitude < -6.40 || latitude > -6.08 || longitude < 106.67 || longitude > 107.02) {
      setErrorMsg(
        en
          ? 'Property pin must be located within DKI Jakarta.'
          : 'Titik lokasi rumah harus berada di wilayah Provinsi DKI Jakarta.'
      );
      return;
    }

    const fd = new FormData();
    fd.append('title', title.trim());
    fd.append('price', String(parseInt(price, 10)));
    fd.append('district_name', districtName || 'Tebet');
    fd.append('latitude', String(latitude));
    fd.append('longitude', String(longitude));
    fd.append('land_area', String(parseFloat(landArea)));
    fd.append('building_area', String(parseFloat(buildingArea)));
    fd.append('bedrooms', String(parseInt(bedrooms, 10)));
    fd.append('bathrooms', String(parseInt(bathrooms, 10)));
    fd.append('electricity_va', String(parseInt(electricityVa, 10)));
    fd.append('garage_code', String(garageCode));
    fd.append('shm_code', String(shmCode));
    fd.append('road_width_code', String(roadWidthCode));
    fd.append('floors', String(floors));
    fd.append('description', description.trim());
    fd.append('contact_whatsapp', contactWhatsapp.trim());
    if (imageFile) {
      fd.append('image', imageFile);
    }

    setSubmitting(true);
    try {
      const res = isEdit
        ? await updateMyListing(editingListing.id, fd)
        : await createMyListing(fd);
      onSaved?.(res.data, res.message);
      onClose();
    } catch (err) {
      setErrorMsg(err.message || (en ? 'Failed to submit listing.' : 'Gagal menyimpan pendaftaran iklan rumah.'));
    } finally {
      setSubmitting(false);
    }
  };

  const surfaceCls = isNight
    ? 'bg-[#0F172A] border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';

  const inputCls = isNight
    ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-violet-500 focus:ring-violet-500/30'
    : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:ring-violet-500/20';

  const labelCls = `block text-xs font-medium mb-1.5 ${isNight ? 'text-slate-300' : 'text-slate-700'}`;
  const mutedCls = isNight ? 'text-slate-400' : 'text-slate-500';

  const fairVal = aiCheck?.hasil_valuasi?.estimasi_harga_wajar;
  const lowerVal = aiCheck?.hasil_valuasi?.batas_bawah_wajar;
  const upperVal = aiCheck?.hasil_valuasi?.batas_atas_wajar;
  const riskStatus = aiCheck?.analisis_risiko?.status_kewajaran;
  const devPct = aiCheck?.analisis_risiko?.persentase_selisih;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-slate-950/65 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`relative w-full max-w-5xl max-h-[92vh] rounded-2xl border shadow-2xl overflow-hidden flex flex-col ${surfaceCls}`}
      >
        {/* Header */}
        <div
          className={`px-6 py-4 border-b flex items-center justify-between gap-4 shrink-0 ${
            isNight ? 'border-slate-800' : 'border-slate-200'
          }`}
        >
          <div>
            <h2 className="text-base sm:text-lg font-bold tracking-tight">
              {isEdit
                ? en
                  ? 'Edit Property Listing'
                  : 'Perbarui Data Iklan Rumah'
                : en
                ? 'Post a Free Property Listing'
                : 'Daftarkan Iklan Rumah Gratis'}
            </h2>
            <p className={`text-xs mt-0.5 ${mutedCls}`}>
              {en
                ? 'Submitted listings are reviewed by an Administrator before appearing in Market Data.'
                : 'Iklan akan diverifikasi oleh Administrator sebelum ditayangkan pada katalog Data Pasar.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              isNight ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form id="create-listing-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {errorMsg && (
            <div
              className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
                isNight ? 'bg-rose-950/40 border-rose-900/60 text-rose-200' : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: Photo, Listing Details, Price & AI Check */}
            <div className="lg:col-span-6 space-y-4">
              {/* Photo Upload */}
              <div>
                <label className={labelCls}>
                  {en ? 'Property Photo (JPG / PNG / WebP, max 5 MB)' : 'Foto Utama Rumah (JPG / PNG / WebP, maks 5 MB)'}
                </label>
                <label
                  className={`relative flex flex-col items-center justify-center rounded-xl border border-dashed overflow-hidden cursor-pointer transition-colors ${
                    imagePreview ? 'h-48' : 'h-36'
                  } ${
                    isNight
                      ? 'border-slate-700 bg-slate-900/70 hover:border-slate-500'
                      : 'border-slate-300 bg-slate-50/70 hover:border-slate-400'
                  }`}
                >
                  {imagePreview ? (
                    <>
                      <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                      <div className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-slate-950/80 text-white text-[11px] font-medium flex items-center gap-1.5">
                        <Upload className="w-3 h-3" />
                        <span>{en ? 'Change photo' : 'Ganti foto'}</span>
                      </div>
                    </>
                  ) : (
                    <div className="text-center px-4 space-y-1.5">
                      <ImageIcon className="w-6 h-6 mx-auto text-slate-400" />
                      <div className="text-xs font-semibold">
                        {en ? 'Click to upload property photo' : 'Klik untuk unggah foto rumah'}
                      </div>
                      <div className={`text-[11px] ${mutedCls}`}>
                        {en ? 'Landscape photo recommended' : 'Disarankan foto tampak depan horizontal'}
                      </div>
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Listing Title */}
              <div>
                <label className={labelCls}>{en ? 'Listing Title' : 'Judul Iklan'}</label>
                <input
                  type="text"
                  required
                  minLength={8}
                  maxLength={200}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={en ? 'e.g. Modern 2-Story House Near MRT Blok M' : 'Contoh: Rumah Modern 2 Lantai Siap Huni Dekat Stasiun Tebet'}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-hidden focus:ring-2 ${inputCls}`}
                />
              </div>

              {/* Price & Live AI Price Check */}
              <div className="space-y-2.5">
                <label className={labelCls}>{en ? 'Asking Price (IDR)' : 'Harga Penawaran (Rupiah)'}</label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                      Rp
                    </span>
                    <input
                      type="number"
                      required
                      min={50000000}
                      value={price}
                      onChange={(e) => {
                        setPrice(e.target.value);
                        setAiCheck(null);
                      }}
                      className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-sm font-semibold tabular-nums focus:outline-hidden focus:ring-2 ${inputCls}`}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleRunAiPriceCheck}
                    disabled={aiChecking}
                    className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors cursor-pointer disabled:opacity-60 ${
                      isNight
                        ? 'bg-slate-800 border-slate-700 text-slate-100 hover:border-violet-500'
                        : 'bg-slate-50 border-slate-300 text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    {aiChecking ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <BarChart3 className="w-3.5 h-3.5 text-violet-600" />}
                    <span>{en ? 'Check Price with AI' : 'Cek Kewajaran AI'}</span>
                  </button>
                </div>

                {aiCheck && fairVal && (
                  <div
                    className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                      isNight ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className={`font-medium ${mutedCls}`}>
                        {en ? 'AI Fair Market Estimate' : 'Estimasi Harga Wajar Pasar'}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${
                          riskStatus === 'Overpriced'
                            ? isNight
                              ? 'bg-rose-950/40 border-rose-900/60 text-rose-300'
                              : 'bg-rose-50 border-rose-200 text-rose-800'
                            : riskStatus === 'Undervalued'
                            ? isNight
                              ? 'bg-violet-950/40 border-violet-800/60 text-violet-300'
                              : 'bg-violet-50 border-violet-200 text-violet-800'
                            : isNight
                            ? 'bg-emerald-950/40 border-emerald-900/60 text-emerald-300'
                            : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        }`}
                      >
                        {riskStatus === 'Overpriced'
                          ? en
                            ? 'Above Market'
                            : 'Di Atas Pasaran'
                          : riskStatus === 'Undervalued'
                          ? en
                            ? 'Below Market'
                            : 'Di Bawah Pasaran'
                          : en
                          ? 'Fair Price'
                          : 'Harga Wajar'}{' '}
                        ({devPct > 0 ? `+${devPct}%` : `${devPct}%`})
                      </span>
                    </div>
                    <div className="text-sm font-bold tabular-nums">{formatRupiah(fairVal)}</div>
                    <div className={`text-[11px] tabular-nums ${mutedCls}`}>
                      {en ? 'Fair range (±15%)' : 'Rentang wajar (±15%)'}: {formatRupiah(lowerVal)} – {formatRupiah(upperVal)}
                    </div>
                  </div>
                )}
              </div>

              {/* WhatsApp Contact */}
              <div>
                <label className={labelCls}>
                  {en ? 'Active WhatsApp Number (for buyer inquiries)' : 'Nomor WhatsApp Aktif (untuk dihubungi calon pembeli)'}
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="tel"
                    required
                    minLength={9}
                    maxLength={30}
                    value={contactWhatsapp}
                    onChange={(e) => setContactWhatsapp(e.target.value)}
                    placeholder="0812xxxxxxxx"
                    className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-sm focus:outline-hidden focus:ring-2 ${inputCls}`}
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className={labelCls}>{en ? 'Property Description' : 'Deskripsi Lengkap Rumah'}</label>
                <textarea
                  rows={4}
                  required
                  minLength={15}
                  maxLength={2500}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={
                    en
                      ? 'Describe condition, environment, nearby access, renovation history, etc.'
                      : 'Jelaskan kondisi bangunan, lingkungan sekitar, akses transportasi, status renovasi, dan keunggulan rumah...'
                  }
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm leading-relaxed focus:outline-hidden focus:ring-2 resize-y ${inputCls}`}
                />
              </div>
            </div>

            {/* Right Column: Map Location & Physical Specifications */}
            <div className="lg:col-span-6 space-y-4">
              <div>
                <label className={labelCls}>
                  {en ? 'Pin Exact House Location in DKI Jakarta' : 'Tentukan Titik Lokasi Rumah (DKI Jakarta)'}
                </label>
                <div className="p-3 rounded-xl border border-slate-200 bg-white text-slate-900">
                  <MapPicker
                    latitude={latitude}
                    longitude={longitude}
                    onChangeCoordinates={(lat, lon) => {
                      setLatitude(lat);
                      setLongitude(lon);
                      setAiCheck(null);
                    }}
                    districtName={districtName}
                    onDistrictChange={(d) => setDistrictName(d)}
                    t={t}
                  />
                </div>
              </div>

              {/* Physical Specs Compact Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className={labelCls}>{en ? 'Land (m²)' : 'Luas Tanah'}</label>
                  <input
                    type="number"
                    required
                    min={15}
                    max={5000}
                    value={landArea}
                    onChange={(e) => setLandArea(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-hidden focus:ring-2 ${inputCls}`}
                  />
                </div>
                <div>
                  <label className={labelCls}>{en ? 'Building (m²)' : 'Luas Bangunan'}</label>
                  <input
                    type="number"
                    required
                    min={10}
                    max={5000}
                    value={buildingArea}
                    onChange={(e) => setBuildingArea(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-hidden focus:ring-2 ${inputCls}`}
                  />
                </div>
                <div>
                  <label className={labelCls}>{en ? 'Bedrooms' : 'K. Tidur'}</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={20}
                    value={bedrooms}
                    onChange={(e) => setBedrooms(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-hidden focus:ring-2 ${inputCls}`}
                  />
                </div>
                <div>
                  <label className={labelCls}>{en ? 'Bathrooms' : 'K. Mandi'}</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={15}
                    value={bathrooms}
                    onChange={(e) => setBathrooms(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-hidden focus:ring-2 ${inputCls}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className={labelCls}>{en ? 'Floors' : 'Lantai'}</label>
                  <select
                    value={floors}
                    onChange={(e) => setFloors(Number(e.target.value))}
                    className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-hidden focus:ring-2 ${inputCls}`}
                  >
                    {[1, 2, 3, 4].map((f) => (
                      <option key={f} value={f}>
                        {f} Lantai
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>{en ? 'Electricity' : 'Listrik (VA)'}</label>
                  <select
                    value={electricityVa}
                    onChange={(e) => setElectricityVa(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-hidden focus:ring-2 ${inputCls}`}
                  >
                    {[900, 1300, 2200, 3500, 4400, 5500, 7700, 11000].map((v) => (
                      <option key={v} value={v}>
                        {v} VA
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>{en ? 'Garage' : 'Garasi'}</label>
                  <select
                    value={garageCode}
                    onChange={(e) => setGarageCode(Number(e.target.value))}
                    className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-hidden focus:ring-2 ${inputCls}`}
                  >
                    <option value={0}>0 Mobil</option>
                    <option value={1}>1 Mobil</option>
                    <option value={2}>2+ Mobil</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>{en ? 'Road Access' : 'Lebar Akses Jalan'}</label>
                  <select
                    value={roadWidthCode}
                    onChange={(e) => setRoadWidthCode(Number(e.target.value))}
                    className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-hidden focus:ring-2 ${inputCls}`}
                  >
                    <option value={0}>{en ? 'Motorbike Alley' : 'Gang Motor'}</option>
                    <option value={1}>{en ? '1 Car Width' : 'Akses Pas 1 Mobil'}</option>
                    <option value={2}>{en ? '2 Cars Passing' : 'Jalan Lebar (2 Mobil)'}</option>
                  </select>
                </div>

                <div>
                  <label className={labelCls}>{en ? 'Certificate' : 'Status Sertifikat'}</label>
                  <select
                    value={shmCode}
                    onChange={(e) => setShmCode(Number(e.target.value))}
                    className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-hidden focus:ring-2 ${inputCls}`}
                  >
                    <option value={1}>SHM (Hak Milik)</option>
                    <option value={0}>HGB / Non-SHM</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        </form>

        {/* Footer Action Bar */}
        <div
          className={`px-6 py-4 border-t flex flex-wrap items-center justify-between gap-3 shrink-0 ${
            isNight ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-slate-50/70'
          }`}
        >
          <span className={`text-[11px] flex items-center gap-1.5 ${mutedCls}`}>
            <CheckCircle2 className="w-3.5 h-3.5 text-slate-400" />
            <span>
              {en
                ? 'Free listing. You can mark it as Sold anytime once purchased.'
                : 'Gratis tanpa biaya. Anda dapat menandai Terjual kapan saja setelah laku.'}
            </span>
          </span>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className={`px-4 py-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                isNight
                  ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              {en ? 'Cancel' : 'Batal'}
            </button>
            <button
              type="submit"
              form="create-listing-form"
              disabled={submitting}
              className={`px-5 py-2.5 rounded-xl text-xs font-semibold text-white inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60 ${
                isNight ? 'bg-violet-600 hover:bg-violet-500' : 'bg-slate-900 hover:bg-violet-700'
              }`}
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>
                {isEdit
                  ? en
                    ? 'Save & Resubmit'
                    : 'Simpan Perubahan'
                  : en
                  ? 'Submit for Verification'
                  : 'Kirim untuk Verifikasi'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
