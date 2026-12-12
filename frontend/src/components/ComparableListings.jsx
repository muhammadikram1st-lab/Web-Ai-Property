import React, { useState } from 'react';
import {
  MapPin,
  Layers,
  ChevronDown,
  Train,
  Route,
  GraduationCap,
  ShieldAlert,
  Bookmark,
  CheckCircle2,
  MessageCircle,
} from 'lucide-react';
import { formatRupiah } from './ResultDashboard';
import PropertyDetailModal from './PropertyDetailModal';

export default function ComparableListings({
  listings = [],
  onSelectForSimulation,
  savedIds = [],
  onToggleSave,
  title = 'Properti Pembanding di Sekitar Lokasi',
  subtitle = 'Rumah riil di sekitar lokasi untuk membantu Anda membandingkan harga.',
  hideHeader = false,
  lang = 'id',
  isNight = false,
}) {
  const [expandedMap, setExpandedMap] = useState({});
  const [detailItem, setDetailItem] = useState(null);
  const savedSet = new Set((savedIds || []).map((id) => Number(id)));

  if (!listings || listings.length === 0) return null;

  const toggleDetails = (id) => {
    setExpandedMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-5">
      {!hideHeader && (
        <div>
          <span
            className={`text-xs font-semibold uppercase tracking-widest block mb-1 ${
              isNight ? 'text-violet-400' : 'text-violet-700'
            }`}
          >
            Pembanding Pasar
          </span>
          <h3 className={`text-lg sm:text-xl font-extrabold tracking-tight ${isNight ? 'text-white' : 'text-slate-900'}`}>
            {title}
          </h3>
          <p className={`text-xs mt-0.5 ${isNight ? 'text-slate-400' : 'text-slate-500'}`}>{subtitle}</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {listings.map((item) => {
          const cardId = item.external_id || item.id;
          const lt = Math.max(Number(item.land_area || 1), 1);
          const lb = Number(item.building_area || 0);
          const ppm2 = item.price_per_m2 || Math.round((item.price || 0) / lt);
          const isOpen = !!expandedMap[cardId];

          const osrm = item.geospatial?.osrm_12 || {};
          const minRailKm = Math.min(osrm.mrt ?? 99, osrm.lrt ?? 99, osrm.krl ?? 99);
          const bestRailType =
            osrm.mrt !== undefined && osrm.mrt <= (osrm.lrt ?? 99) && osrm.mrt <= (osrm.krl ?? 99)
              ? 'MRT'
              : osrm.lrt !== undefined && osrm.lrt <= (osrm.krl ?? 99)
              ? 'LRT'
              : 'KRL';

          return (
            <div
              key={cardId}
              className={`group rounded-2xl border transition-all overflow-hidden flex flex-col ${
                isNight
                  ? 'bg-slate-900/75 border-slate-800 hover:border-violet-500/60'
                  : 'bg-white border-slate-200/90 hover:border-violet-400 shadow-2xs hover:shadow-md'
              }`}
            >
              {/* Clean Cover Photo + Price Overlay (clickable for full property detail) */}
              <div
                onClick={() => setDetailItem(item)}
                className={`relative h-48 overflow-hidden cursor-pointer ${isNight ? 'bg-slate-800' : 'bg-slate-100'}`}
              >
                {item.image_url ? (
                  <img
                    src={item.image_url}
                    alt={item.title}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                ) : null}

                <div className="absolute top-3 left-3 flex items-center gap-1.5">
                  <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-slate-950/80 text-white backdrop-blur-xs">
                    {item.certificate_label || (Number(item.shm_code) === 1 ? 'SHM' : 'Non-SHM')}
                  </span>
                  {item.source === 'UserListing' && (
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold bg-violet-700/90 text-white backdrop-blur-xs">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>{lang === 'en' ? 'Verified' : 'Terverifikasi'}</span>
                    </span>
                  )}
                </div>

                {item.distance_km !== undefined && (
                  <div className="absolute top-3 right-3 px-2.5 py-1 rounded-md text-[10px] font-bold bg-white/95 text-violet-900 shadow-2xs">
                    {item.distance_km} km
                  </div>
                )}

                <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent p-4 pt-10">
                  <div className="text-lg font-extrabold text-white leading-tight">
                    {item.price_display || formatRupiah(item.price)}
                  </div>
                  <div className="text-[11px] text-slate-200 mt-0.5">
                    Rp {(ppm2 / 1_000_000).toFixed(1)} Jt / m²
                  </div>
                </div>
              </div>

              {/* Minimal Card Body */}
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3.5">
                <div className="space-y-1.5">
                  <div
                    className={`flex items-center gap-1 text-xs font-semibold ${
                      isNight ? 'text-violet-400' : 'text-violet-700'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">
                      Kec. {item.district_name}, {item.city_name}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setDetailItem(item)}
                    className={`text-left text-sm font-bold line-clamp-2 leading-snug hover:underline cursor-pointer ${
                      isNight ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    {item.title}
                  </button>

                  {/* Single Clean Physical Spec Row */}
                  <div
                    className={`pt-1 text-xs font-medium flex flex-wrap items-center gap-x-2 gap-y-1 ${
                      isNight ? 'text-slate-400' : 'text-slate-600'
                    }`}
                  >
                    <span>LT {Math.round(lt)} m²</span>
                    <span>•</span>
                    <span>LB {Math.round(lb)} m²</span>
                    <span>•</span>
                    <span>{item.bedrooms} KT</span>
                    <span>•</span>
                    <span>{item.bathrooms} KM</span>
                    <span>•</span>
                    <span>{item.floors} Lt</span>
                  </div>
                </div>

                {/* Optional Collapsible Nearby Facilities */}
                {osrm.sekolah !== undefined && (
                  <div
                    className={`pt-2 border-t ${
                      isNight ? 'border-slate-800' : 'border-slate-100'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleDetails(cardId)}
                      className={`w-full flex items-center justify-between text-[11px] font-semibold cursor-pointer ${
                        isNight ? 'text-slate-400 hover:text-slate-200' : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <span>{isOpen ? 'Sembunyikan jarak fasilitas' : 'Lihat jarak fasilitas terdekat'}</span>
                      <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                    </button>

                    {isOpen && (
                      <div
                        className={`mt-2.5 grid grid-cols-2 gap-2 text-[11px] ${
                          isNight ? 'text-slate-300' : 'text-slate-600'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 truncate">
                          <Train className="w-3.5 h-3.5 text-violet-500 shrink-0" />
                          <span className="truncate">
                            {bestRailType} <b>{minRailKm < 90 ? `${minRailKm} km` : '-'}</b>
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 truncate">
                          <Route className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                          <span className="truncate">
                            Tol <b>{osrm.tol} km</b> • Mall <b>{osrm.mall} km</b>
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 truncate">
                          <GraduationCap className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          <span className="truncate">
                            Sekolah <b>{osrm.sekolah} km</b> • RS <b>{osrm.rs} km</b>
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 truncate">
                          <ShieldAlert className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          <span className="truncate">
                            Titik Banjir <b>{osrm.banjir} km</b>
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex items-center gap-2 pt-1">
                  {onSelectForSimulation && (
                    <button
                      type="button"
                      onClick={() => onSelectForSimulation(item)}
                      className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                        isNight
                          ? 'bg-violet-600 hover:bg-violet-500 text-white'
                          : 'bg-slate-900 hover:bg-violet-700 text-white'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>{lang === 'en' ? 'Simulate in 3D' : 'Simulasikan di Kalkulator 3D'}</span>
                    </button>
                  )}

                  {item.contact_whatsapp && (
                    <a
                      href={`https://wa.me/${String(item.contact_whatsapp).replace(/\D+/g, '')}?text=${encodeURIComponent(
                        `Halo, saya tertarik dengan iklan rumah "${item.title}" di Kec. ${item.district_name} pada ValuasiProperti Jakarta.`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      title={lang === 'en' ? 'Contact via WhatsApp' : 'Hubungi pemilik via WhatsApp'}
                      className={`p-2.5 rounded-xl border transition-colors ${
                        isNight
                          ? 'border-slate-700 text-emerald-400 hover:border-emerald-500'
                          : 'border-slate-200 text-emerald-700 hover:border-emerald-400 hover:bg-emerald-50/50'
                      }`}
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                    </a>
                  )}

                  {onToggleSave && item.id && (
                    <button
                      type="button"
                      onClick={() => onToggleSave(Number(item.id))}
                      title={
                        savedSet.has(Number(item.id))
                          ? lang === 'en'
                            ? 'Remove from saved properties'
                            : 'Hapus dari properti tersimpan'
                          : lang === 'en'
                          ? 'Save property'
                          : 'Simpan properti'
                      }
                      className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${
                        savedSet.has(Number(item.id))
                          ? isNight
                            ? 'bg-violet-500/20 border-violet-500/50 text-violet-300 hover:bg-violet-500/30'
                            : 'bg-violet-50 border-violet-300 text-violet-700 hover:bg-violet-100'
                          : isNight
                          ? 'border-slate-700 text-slate-300 hover:border-slate-500 hover:text-white'
                          : 'border-slate-200 text-slate-500 hover:border-slate-400 hover:text-slate-900'
                      }`}
                    >
                      <Bookmark
                        className={`w-3.5 h-3.5 ${savedSet.has(Number(item.id)) ? 'fill-current' : ''}`}
                      />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <PropertyDetailModal
        item={detailItem}
        onClose={() => setDetailItem(null)}
        onSelectForSimulation={onSelectForSimulation}
        isSaved={detailItem ? savedSet.has(Number(detailItem.id)) : false}
        onToggleSave={onToggleSave}
        lang={lang}
        isNight={isNight}
      />
    </div>
  );
}
