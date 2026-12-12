import React, { useEffect } from 'react';
import {
  X,
  MapPin,
  Layers,
  Bookmark,
  MessageCircle,
  Home,
  Building2,
  Bed,
  Bath,
  Zap,
  Car,
  Route,
  FileCheck,
  CheckCircle2,
  Train,
  GraduationCap,
  ShieldAlert,
} from 'lucide-react';
import { formatRupiah } from './ResultDashboard';

function buildWhatsappHref(phone, item, en = false) {
  const digits = String(phone || '').replace(/\D+/g, '');
  if (!digits) return null;
  const intl = digits.startsWith('0') ? `62${digits.slice(1)}` : digits.startsWith('8') ? `62${digits}` : digits;
  const msg = en
    ? `Hello, I saw your property listing "${item.title}" in ${item.district_name} (${item.price_display || formatRupiah(item.price)}) on ValuasiProperti Jakarta. Is it still available?`
    : `Halo, saya melihat iklan rumah "${item.title}" di Kec. ${item.district_name} (${item.price_display || formatRupiah(item.price)}) di ValuasiProperti Jakarta. Apakah rumah ini masih tersedia?`;
  return `https://wa.me/${intl}?text=${encodeURIComponent(msg)}`;
}

export default function PropertyDetailModal({
  item,
  onClose,
  onSelectForSimulation,
  isSaved = false,
  onToggleSave,
  lang = 'id',
  isNight = false,
}) {
  const en = lang === 'en';

  useEffect(() => {
    if (!item) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [item, onClose]);

  if (!item) return null;

  const lt = Math.max(Number(item.land_area || 1), 1);
  const lb = Number(item.building_area || 0);
  const ppm2 = item.price_per_m2 || Math.round((item.price || 0) / lt);
  const osrm = item.geospatial?.osrm_12 || {};
  const minRailKm = Math.min(osrm.mrt ?? 99, osrm.lrt ?? 99, osrm.krl ?? 99);
  const bestRailType =
    osrm.mrt !== undefined && osrm.mrt <= (osrm.lrt ?? 99) && osrm.mrt <= (osrm.krl ?? 99)
      ? 'MRT'
      : osrm.lrt !== undefined && osrm.lrt <= (osrm.krl ?? 99)
      ? 'LRT'
      : 'KRL';

  const garageLabel =
    Number(item.garage_code) === 0
      ? en
        ? 'No Garage'
        : 'Tidak Ada'
      : Number(item.garage_code) === 1
      ? en
        ? '1 Car'
        : '1 Mobil'
      : en
      ? '2+ Cars'
      : '2+ Mobil';

  const roadLabel =
    Number(item.road_width_code) === 0
      ? en
        ? 'Motorbike Alley'
        : 'Gang Motor'
      : Number(item.road_width_code) === 1
      ? en
        ? '1 Car Width'
        : 'Pas 1 Mobil'
      : en
      ? '2 Cars Passing'
      : '2 Mobil Papasan';

  const certLabel = item.certificate_label || (Number(item.shm_code) === 1 ? 'SHM' : 'Non-SHM');
  const waHref = buildWhatsappHref(item.contact_whatsapp, item, en);
  const isUserListing = item.source === 'UserListing';

  const surfaceCls = isNight
    ? 'bg-[#0F172A] border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';
  const mutedCls = isNight ? 'text-slate-400' : 'text-slate-500';
  const boxCls = isNight ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50/80 border-slate-200/80';

  const specs = [
    { icon: Home, label: en ? 'Land Area' : 'Luas Tanah', value: `${Math.round(lt)} m²` },
    { icon: Building2, label: en ? 'Building Area' : 'Luas Bangunan', value: `${Math.round(lb)} m²` },
    { icon: Bed, label: en ? 'Bedrooms' : 'Kamar Tidur', value: `${item.bedrooms || '-'} KT` },
    { icon: Bath, label: en ? 'Bathrooms' : 'Kamar Mandi', value: `${item.bathrooms || '-'} KM` },
    { icon: Layers, label: en ? 'Floors' : 'Jumlah Lantai', value: `${item.floors || 1} Lantai` },
    { icon: Zap, label: en ? 'Electricity' : 'Daya Listrik', value: `${item.electricity_va || 2200} VA` },
    { icon: Car, label: en ? 'Garage' : 'Garasi', value: garageLabel },
    { icon: Route, label: en ? 'Road Access' : 'Akses Jalan', value: roadLabel },
  ];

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
        className={`relative w-full max-w-3xl max-h-[90vh] rounded-2xl border shadow-2xl overflow-hidden flex flex-col ${surfaceCls}`}
      >
        {/* Top Cover Photo */}
        <div className={`relative h-60 sm:h-72 shrink-0 overflow-hidden ${isNight ? 'bg-slate-900' : 'bg-slate-100'}`}>
          {item.image_url ? (
            <img src={item.image_url} alt={item.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-slate-400">
              <Home className="w-10 h-10 opacity-40" />
              <span className="text-xs">{en ? 'No property photo available' : 'Foto properti tidak tersedia'}</span>
            </div>
          )}

          <div className="absolute top-3.5 left-4 flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-slate-950/80 text-white backdrop-blur-xs">
              {certLabel}
            </span>
            {isUserListing && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-violet-700/90 text-white backdrop-blur-xs">
                <CheckCircle2 className="w-3 h-3" />
                <span>{en ? 'Verified Owner Listing' : 'Iklan Terverifikasi'}</span>
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="absolute top-3.5 right-4 p-2 rounded-lg bg-slate-950/75 hover:bg-slate-900 text-white backdrop-blur-xs transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent px-6 pb-4 pt-12">
            <div className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight tabular-nums">
              {item.price_display || formatRupiah(item.price)}
            </div>
            <div className="text-xs text-slate-200 mt-0.5 tabular-nums">
              Rp {(ppm2 / 1_000_000).toFixed(1)} Jt / m²
            </div>
          </div>
        </div>

        {/* Scrollable Detail Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Title & Location */}
          <div className="space-y-1.5">
            <div className={`inline-flex items-center gap-1.5 text-xs font-semibold ${isNight ? 'text-violet-400' : 'text-violet-700'}`}>
              <MapPin className="w-3.5 h-3.5" />
              <span>
                Kec. {item.district_name}, {item.city_name}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold leading-snug">{item.title}</h2>
            <div className={`flex items-center gap-2 text-[11px] ${mutedCls}`}>
              <FileCheck className="w-3.5 h-3.5" />
              <span>
                {en ? 'Certificate' : 'Sertifikat'}: {certLabel}
              </span>
              {item.latitude && item.longitude && (
                <>
                  <span>•</span>
                  <span className="font-mono">
                    [{Number(item.latitude).toFixed(5)}, {Number(item.longitude).toFixed(5)}]
                  </span>
                </>
              )}
            </div>
          </div>

          {/* 8-Attribute Specification Grid */}
          <div className="space-y-2.5">
            <h3 className={`text-xs font-semibold uppercase tracking-wider ${mutedCls}`}>
              {en ? 'Property Specifications' : 'Spesifikasi Bangunan'}
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {specs.map(({ icon: Icon, label, value }) => (
                <div key={label} className={`p-3 rounded-xl border ${boxCls}`}>
                  <div className={`flex items-center gap-1.5 text-[11px] ${mutedCls}`}>
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{label}</span>
                  </div>
                  <div className="text-xs sm:text-sm font-bold mt-1">{value}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <h3 className={`text-xs font-semibold uppercase tracking-wider ${mutedCls}`}>
              {en ? 'Property Description' : 'Deskripsi Properti'}
            </h3>
            <p className={`text-xs sm:text-sm leading-relaxed whitespace-pre-line ${isNight ? 'text-slate-300' : 'text-slate-600'}`}>
              {item.description ||
                (en
                  ? `Residential property located in ${item.district_name}, ${item.city_name} with ${Math.round(lt)} m² land area, ${Math.round(lb)} m² building area, ${item.bedrooms} bedrooms, ${item.bathrooms} bathrooms, and ${item.floors} floor(s).`
                  : `Hunian residensial berlokasi di kawasan Kec. ${item.district_name}, ${item.city_name} dengan luas tanah ${Math.round(lt)} m², luas bangunan ${Math.round(lb)} m², ${item.bedrooms} kamar tidur, ${item.bathrooms} kamar mandi, dan ${item.floors} lantai.`)}
            </p>
          </div>

          {/* Nearby Facilities Summary */}
          {osrm.sekolah !== undefined && (
            <div className="space-y-2.5">
              <h3 className={`text-xs font-semibold uppercase tracking-wider ${mutedCls}`}>
                {en ? 'Nearest Public Facilities' : 'Akses Fasilitas Terdekat'}
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                <div className={`p-3 rounded-xl border flex items-center justify-between ${boxCls}`}>
                  <span className={`flex items-center gap-1.5 ${mutedCls}`}>
                    <Train className="w-3.5 h-3.5" />
                    <span>{bestRailType}</span>
                  </span>
                  <span className="font-bold tabular-nums">{minRailKm < 90 ? `${minRailKm} km` : '-'}</span>
                </div>
                <div className={`p-3 rounded-xl border flex items-center justify-between ${boxCls}`}>
                  <span className={`flex items-center gap-1.5 ${mutedCls}`}>
                    <Route className="w-3.5 h-3.5" />
                    <span>{en ? 'Toll Gate' : 'Gerbang Tol'}</span>
                  </span>
                  <span className="font-bold tabular-nums">{osrm.tol} km</span>
                </div>
                <div className={`p-3 rounded-xl border flex items-center justify-between ${boxCls}`}>
                  <span className={`flex items-center gap-1.5 ${mutedCls}`}>
                    <GraduationCap className="w-3.5 h-3.5" />
                    <span>{en ? 'School' : 'Sekolah'}</span>
                  </span>
                  <span className="font-bold tabular-nums">{osrm.sekolah} km</span>
                </div>
                <div className={`p-3 rounded-xl border flex items-center justify-between ${boxCls}`}>
                  <span className={mutedCls}>{en ? 'Hospital' : 'Rumah Sakit'}</span>
                  <span className="font-bold tabular-nums">{osrm.rs} km</span>
                </div>
                <div className={`p-3 rounded-xl border flex items-center justify-between ${boxCls}`}>
                  <span className={mutedCls}>Mall / Pasar</span>
                  <span className="font-bold tabular-nums">{osrm.mall} km</span>
                </div>
                <div className={`p-3 rounded-xl border flex items-center justify-between ${boxCls}`}>
                  <span className={`flex items-center gap-1.5 ${mutedCls}`}>
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>{en ? 'Flood Point' : 'Titik Banjir'}</span>
                  </span>
                  <span className="font-bold tabular-nums">{osrm.banjir} km</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Bottom Action Bar */}
        <div
          className={`px-6 py-4 border-t flex flex-wrap items-center justify-between gap-3 ${
            isNight ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-slate-50/70'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            {onSelectForSimulation && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSelectForSimulation(item);
                }}
                className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white transition-colors cursor-pointer ${
                  isNight ? 'bg-violet-600 hover:bg-violet-500' : 'bg-slate-900 hover:bg-violet-700'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>{en ? 'Simulate in 3D Calculator' : 'Simulasikan di Kalkulator 3D'}</span>
              </button>
            )}

            {waHref && (
              <a
                href={waHref}
                target="_blank"
                rel="noreferrer"
                className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border transition-colors ${
                  isNight
                    ? 'bg-slate-900 border-slate-700 text-slate-100 hover:border-slate-500'
                    : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
                }`}
              >
                <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                <span>{en ? 'Contact Owner via WhatsApp' : 'Hubungi Pemilik (WhatsApp)'}</span>
              </a>
            )}
          </div>

          {onToggleSave && item.id && (
            <button
              type="button"
              onClick={() => onToggleSave(Number(item.id))}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                isSaved
                  ? isNight
                    ? 'bg-violet-500/20 border-violet-500/50 text-violet-300'
                    : 'bg-violet-50 border-violet-300 text-violet-700'
                  : isNight
                  ? 'border-slate-700 text-slate-300 hover:border-slate-500'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
              <span>{isSaved ? (en ? 'Saved' : 'Tersimpan') : en ? 'Save' : 'Simpan'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
