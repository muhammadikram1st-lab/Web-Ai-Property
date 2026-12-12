import React, { useCallback, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Search, MapPin, Loader2, AlertCircle, Navigation, Route, Building2, X } from 'lucide-react';

// Fix default leaflet marker icon issue in bundlers
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom Violet House Icon matching new Logo
const houseIcon = L.divIcon({
  className: 'custom-house-pin',
  html: `<div style="background: linear-gradient(135deg, #7C3AED, #4F46E5); width: 38px; height: 38px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); display: flex; align-items: center; justify-content: center; box-shadow: 0 6px 14px rgba(109,40,217,0.45); border: 2.5px solid white;">
          <div style="transform: rotate(45deg); color: white; font-size: 17px;">🏠</div>
        </div>`,
  iconSize: [38, 38],
  iconAnchor: [19, 38],
});

// Comparable Scraped Property Pin
const comparableIcon = (priceShort) =>
  L.divIcon({
    className: 'comparable-pin',
    html: `<div style="background: #581C87; color: #FAF5FF; padding: 2px 7px; border-radius: 999px; font-size: 10px; font-weight: 800; white-space: nowrap; box-shadow: 0 3px 8px rgba(88,28,135,0.35); border: 1.5px solid #E9D5FF;">
            ${priceShort}
          </div>`,
    iconSize: [64, 22],
    iconAnchor: [32, 11],
  });

// Custom Transit / Amenity Icon
const amenityIcon = (color, emoji) =>
  L.divIcon({
    className: 'amenity-pin',
    html: `<div style="background: ${color}; width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 6px rgba(0,0,0,0.25); border: 2px solid white; font-size: 11px;">
            ${emoji}
          </div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });

function shortRupiahLabel(price) {
  if (!price) return 'Rp -';
  if (price >= 1_000_000_000) return `${(price / 1_000_000_000).toFixed(1)} M`;
  return `${Math.round(price / 1_000_000)} Jt`;
}

function normalizeAddressQuery(raw) {
  return raw
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/^(jl\.?|jln\.?)\s+/i, 'Jalan ')
    .replace(/^(gg\.?)\s+/i, 'Gang ');
}

function dedupeSubtitleParts(parts, titleToExclude = '') {
  const seen = new Set();
  if (titleToExclude) seen.add(titleToExclude.trim().toLowerCase());
  const out = [];
  for (const part of parts) {
    if (!part) continue;
    const clean = String(part).trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out.join(', ');
}

function isLikelyInJakarta({ lat, lon, city, state, district }) {
  const combined = [city, state, district].filter(Boolean).join(' ');
  if (/tangerang|bekasi|depok|bogor|banten|jawa barat/i.test(combined)) {
    return false;
  }
  if (/jakarta/i.test(combined)) {
    return true;
  }
  return lat >= -6.38 && lat <= -6.09 && lon >= 106.68 && lon <= 106.98;
}

async function fetchLocationSuggestions(rawQuery, amenities = [], signal) {
  const normalized = normalizeAddressQuery(rawQuery);
  if (normalized.length < 2) return [];

  const qLower = normalized.toLowerCase();
  const localMatches = [];

  for (const a of amenities) {
    if (!a?.name || !a?.latitude || !a?.longitude) continue;
    if (a.name.toLowerCase().includes(qLower)) {
      localMatches.push({
        id: `local-${a.id || a.name}-${a.latitude}`,
        title: a.name,
        subtitle: `Fasilitas ${(a.category || 'umum').toUpperCase()} • DKI Jakarta`,
        district: null,
        lat: Number(a.latitude),
        lon: Number(a.longitude),
        kind: 'transit',
        inJakarta: true,
      });
      if (localMatches.length >= 2) break;
    }
  }

  let remoteMatches = [];

  // Primary: Photon OSM Autocomplete (supports prefix & typo-fuzzy matching like chairul -> Chairil)
  try {
    const photonParams = new URLSearchParams({
      q: normalized,
      lat: '-6.2088',
      lon: '106.8456',
      limit: '12',
      bbox: '106.55,-6.48,107.12,-6.06',
    });
    const res = await fetch(`https://photon.komoot.io/api/?${photonParams.toString()}`, { signal });
    if (res.ok) {
      const data = await res.json();
      remoteMatches = (data.features || [])
        .map((f, idx) => {
          const coords = f?.geometry?.coordinates;
          if (!Array.isArray(coords) || coords.length < 2) return null;
          const lon = Number(coords[0]);
          const lat = Number(coords[1]);
          const p = f.properties || {};

          const streetWithNo = p.street
            ? p.housenumber
              ? `${p.street} No. ${p.housenumber}`
              : p.street
            : null;
          const title = p.name || streetWithNo || p.locality || p.district || p.city;
          if (!title) return null;

          const stateClean = p.state && !/^jawa$/i.test(p.state.trim()) ? p.state : null;
          const subtitle = dedupeSubtitleParts(
            [streetWithNo, p.locality, p.district, p.city, stateClean, p.postcode],
            title
          );

          let kind = 'place';
          if (p.osm_key === 'highway' || p.type === 'street') kind = 'street';
          else if (p.osm_key === 'railway' || p.osm_key === 'aeroway') kind = 'transit';
          else if (['building', 'amenity', 'shop', 'office', 'tourism'].includes(p.osm_key)) kind = 'building';

          const inJakarta = isLikelyInJakarta({
            lat,
            lon,
            city: p.city,
            state: p.state,
            district: p.district,
          });

          return {
            id: `photon-${p.osm_type || 'X'}-${p.osm_id || idx}-${lat.toFixed(5)}`,
            title,
            subtitle: subtitle || 'Jabodetabek, Indonesia',
            district: inJakarta ? p.district || p.locality || null : null,
            lat,
            lon,
            kind,
            inJakarta,
          };
        })
        .filter(Boolean);
    }
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    console.warn('Photon autocomplete fallback to Nominatim:', err);
  }

  // Fallback: Nominatim search if Photon returned nothing
  if (remoteMatches.length === 0) {
    try {
      const nomParams = new URLSearchParams({
        format: 'json',
        addressdetails: '1',
        countrycodes: 'id',
        viewbox: '106.55,-6.06,107.12,-6.48',
        bounded: '1',
        limit: '7',
        q: normalized,
      });
      const res = await fetch(`https://nominatim.openstreetmap.org/search?${nomParams.toString()}`, { signal });
      if (res.ok) {
        const data = await res.json();
        remoteMatches = (data || []).map((item, idx) => {
          const lat = parseFloat(item.lat);
          const lon = parseFloat(item.lon);
          const addr = item.address || {};
          const parts = (item.display_name || '').split(',').map((s) => s.trim());
          const title = item.name || addr.road || parts[0] || normalized;
          const subtitle = dedupeSubtitleParts(
            [addr.road, addr.neighbourhood, addr.suburb, addr.city_district, addr.city || addr.town, addr.state, addr.postcode],
            title
          ) || parts.slice(1, 5).join(', ');
          const inJakarta = isLikelyInJakarta({
            lat,
            lon,
            city: addr.city || addr.city_district,
            state: addr.state,
            district: addr.suburb,
          });

          return {
            id: `nom-${item.place_id || idx}`,
            title,
            subtitle,
            district: inJakarta ? addr.suburb || addr.city_district || null : null,
            lat,
            lon,
            kind: item.class === 'highway' ? 'street' : 'place',
            inJakarta,
          };
        });
      }
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
      console.warn('Nominatim search error:', err);
    }
  }

  // Combine, deduplicate identical street segments, and prioritize DKI Jakarta
  const combined = [...localMatches, ...remoteMatches];
  const deduped = [];
  const seenKeys = new Set();

  for (const item of combined) {
    const key = `${item.title.toLowerCase()}|${(item.subtitle || '').toLowerCase().split(',').slice(0, 2).join(',')}`;
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);
    deduped.push(item);
  }

  deduped.sort((a, b) => Number(b.inJakarta) - Number(a.inJakarta));
  return deduped.slice(0, 7);
}

export default function MapPicker({
  latitude,
  longitude,
  onChangeCoordinates,
  districtName,
  onDistrictChange,
  amenities = [],
  comparables = [],
  t,
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);
  const amenitiesLayerRef = useRef(null);
  const comparablesLayerRef = useRef(null);
  const searchWrapperRef = useRef(null);
  const searchInputRef = useRef(null);
  const skipNextSuggestRef = useRef(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [hasSearchedOnce, setHasSearchedOnce] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isOutsideJakarta, setIsOutsideJakarta] = useState(false);

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const initialLat = latitude || -6.2297;
    const initialLon = longitude || 106.8582;

    const map = L.map(mapContainerRef.current, {
      center: [initialLat, initialLon],
      zoom: 14,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const marker = L.marker([initialLat, initialLon], {
      icon: houseIcon,
      draggable: true,
      zIndexOffset: 1000,
    }).addTo(map);

    marker.on('dragend', (e) => {
      const pos = e.target.getLatLng();
      handlePositionUpdate(pos.lat, pos.lng);
    });

    map.on('click', (e) => {
      marker.setLatLng(e.latlng);
      handlePositionUpdate(e.latlng.lat, e.latlng.lng);
    });

    amenitiesLayerRef.current = L.layerGroup().addTo(map);
    comparablesLayerRef.current = L.layerGroup().addTo(map);

    mapInstanceRef.current = map;
    markerRef.current = marker;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Update marker when coords change from props
  useEffect(() => {
    if (markerRef.current && mapInstanceRef.current) {
      const cur = markerRef.current.getLatLng();
      if (Math.abs(cur.lat - latitude) > 0.0001 || Math.abs(cur.lng - longitude) > 0.0001) {
        markerRef.current.setLatLng([latitude, longitude]);
        mapInstanceRef.current.panTo([latitude, longitude]);
      }
    }
  }, [latitude, longitude]);

  // Render amenities on map
  useEffect(() => {
    if (!amenitiesLayerRef.current) return;
    amenitiesLayerRef.current.clearLayers();

    amenities.forEach((a) => {
      let iconColor = '#6D28D9';
      let emoji = '🚉';
      if (a.category === 'mrt') {
        iconColor = '#7C3AED';
        emoji = '🚇';
      } else if (a.category === 'krl') {
        iconColor = '#BE123C';
        emoji = '🚆';
      } else if (a.category === 'toll') {
        iconColor = '#D97706';
        emoji = '🛣️';
      } else if (a.category === 'airport') {
        iconColor = '#4338CA';
        emoji = '✈️';
      }

      const icon = amenityIcon(iconColor, emoji);
      const m = L.marker([a.latitude, a.longitude], { icon }).bindPopup(
        `<b>${a.name}</b><br><span style="text-transform:uppercase; font-size:11px; color:#64748B;">${a.category}</span>`
      );
      amenitiesLayerRef.current.addLayer(m);
    });
  }, [amenities]);

  // Render nearby scraped comparable property pins on map
  useEffect(() => {
    if (!comparablesLayerRef.current) return;
    comparablesLayerRef.current.clearLayers();

    comparables.forEach((c) => {
      if (!c.latitude || !c.longitude) return;
      const icon = comparableIcon(shortRupiahLabel(c.price));
      const popupHtml = `
        <div style="min-width:190px; font-family:Inter,sans-serif;">
          <div style="font-size:10px; font-weight:700; color:#7C3AED; text-transform:uppercase;">${c.source || 'Rumah123'} • ${c.district_name}</div>
          <div style="font-size:12px; font-weight:700; color:#0F172A; margin:2px 0;">${c.title}</div>
          <div style="font-size:13px; font-weight:800; color:#6D28D9;">${c.price_display || shortRupiahLabel(c.price)}</div>
          <div style="font-size:11px; color:#475569; margin-top:3px;">LT ${Math.round(c.land_area)}m² • LB ${Math.round(c.building_area)}m² • ${c.bedrooms}KT • ${c.floors}Lt</div>
        </div>
      `;
      const m = L.marker([c.latitude, c.longitude], { icon }).bindPopup(popupHtml);
      comparablesLayerRef.current.addLayer(m);
    });
  }, [comparables]);

  const handlePositionUpdate = async (lat, lon) => {
    const outside = lat < -6.40 || lat > -6.08 || lon < 106.67 || lon > 107.02;
    setIsOutsideJakarta(outside);

    onChangeCoordinates(lat, lon);

    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=14&addressdetails=1`
      );
      if (res.ok) {
        const data = await res.json();
        const addr = data.address || {};
        const nonJakarta =
          /tangerang|bekasi|depok|bogor|banten|jawa barat/i.test(
            [addr.city, addr.town, addr.county, addr.state].filter(Boolean).join(' ')
          ) && !/jakarta/i.test([addr.city, addr.state].filter(Boolean).join(' '));
        setIsOutsideJakarta(outside || nonJakarta);

        const detected =
          addr.suburb ||
          addr.city_district ||
          addr.municipality ||
          addr.city ||
          'Tebet';
        onDistrictChange(detected);
      }
    } catch (e) {
      console.warn('Reverse geocoding error:', e);
    }
  };

  // Close autocomplete dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchWrapperRef.current && !searchWrapperRef.current.contains(e.target)) {
        setShowDropdown(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounced live autocomplete as user types (like Google Maps / Gojek)
  useEffect(() => {
    if (skipNextSuggestRef.current) {
      skipNextSuggestRef.current = false;
      return;
    }

    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setShowDropdown(false);
      setHasSearchedOnce(false);
      setActiveIndex(-1);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const items = await fetchLocationSuggestions(trimmed, amenities, controller.signal);
        setSuggestions(items);
        setHasSearchedOnce(true);
        setShowDropdown(true);
        setActiveIndex(-1);
      } catch (err) {
        if (err?.name !== 'AbortError') {
          console.error('Autocomplete error:', err);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    }, 260);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery, amenities]);

  const handleSelectSuggestion = useCallback(
    (item) => {
      if (!item) return;
      skipNextSuggestRef.current = true;
      setSearchQuery(item.title);
      setShowDropdown(false);
      setActiveIndex(-1);

      if (item.district) {
        onDistrictChange(item.district);
      }

      if (mapInstanceRef.current && markerRef.current) {
        mapInstanceRef.current.setView([item.lat, item.lon], 16, { animate: true });
        markerRef.current.setLatLng([item.lat, item.lon]);
      }
      handlePositionUpdate(item.lat, item.lon);
    },
    [onDistrictChange]
  );

  const handleManualSearch = async (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const trimmed = searchQuery.trim();
    if (!trimmed) return;

    // If user highlighted an option with arrow keys, pick it
    if (showDropdown && activeIndex >= 0 && suggestions[activeIndex]) {
      handleSelectSuggestion(suggestions[activeIndex]);
      return;
    }

    // If suggestions are already loaded for current input, pick top suggestion immediately
    if (suggestions.length > 0 && hasSearchedOnce) {
      handleSelectSuggestion(suggestions[0]);
      return;
    }

    setIsSearching(true);
    try {
      const items = await fetchLocationSuggestions(trimmed, amenities);
      setSuggestions(items);
      setHasSearchedOnce(true);
      if (items.length > 0) {
        handleSelectSuggestion(items[0]);
      } else {
        setShowDropdown(true);
      }
    } catch (err) {
      console.error('Search failed:', err);
    } finally {
      setIsSearching(false);
    }
  };

  const handleInputKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!showDropdown && suggestions.length > 0) {
        setShowDropdown(true);
        setActiveIndex(0);
      } else if (suggestions.length > 0) {
        setActiveIndex((prev) => (prev + 1) % suggestions.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (suggestions.length > 0) {
        setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
      }
    } else if (e.key === 'Enter') {
      // Prevent submitting parent ValuationTab <form>!
      e.preventDefault();
      e.stopPropagation();
      handleManualSearch();
    } else if (e.key === 'Escape') {
      setShowDropdown(false);
      setActiveIndex(-1);
    }
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    setSuggestions([]);
    setShowDropdown(false);
    setHasSearchedOnce(false);
    setActiveIndex(-1);
    searchInputRef.current?.focus();
  };

  const renderSuggestionIcon = (kind, inJakarta) => {
    const base = inJakarta
      ? 'bg-violet-100 text-violet-700 border-violet-200'
      : 'bg-slate-100 text-slate-600 border-slate-200';
    if (kind === 'street') {
      return (
        <div className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 ${base}`}>
          <Route className="w-4 h-4" />
        </div>
      );
    }
    if (kind === 'transit') {
      return (
        <div className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 ${base}`}>
          <Navigation className="w-4 h-4" />
        </div>
      );
    }
    if (kind === 'building') {
      return (
        <div className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 ${base}`}>
          <Building2 className="w-4 h-4" />
        </div>
      );
    }
    return (
      <div className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 ${base}`}>
        <MapPin className="w-4 h-4" />
      </div>
    );
  };

  return (
    <div className="space-y-3">
      {/* Search Input Bar + Live Autocomplete Dropdown (div instead of nested <form>) */}
      <div ref={searchWrapperRef} className="relative z-30">
        <div className="relative flex items-center">
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setHasSearchedOnce(false);
              setSearchQuery(e.target.value);
            }}
            onFocus={() => {
              if (suggestions.length > 0 || (hasSearchedOnce && searchQuery.trim().length >= 2)) {
                setShowDropdown(true);
              }
            }}
            onKeyDown={handleInputKeyDown}
            autoComplete="off"
            placeholder={t.form.search_address}
            className="w-full pl-10 pr-28 py-2.5 bg-white text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-xl text-sm focus:outline-hidden focus:ring-2 focus:ring-violet-500 focus:border-violet-500 shadow-2xs"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />

          {searchQuery && (
            <button
              type="button"
              onClick={handleClearSearch}
              title="Hapus pencarian"
              className="absolute right-16 p-1 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={handleManualSearch}
            disabled={isSearching}
            className="absolute right-1.5 px-3 py-1.5 bg-violet-700 hover:bg-violet-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
          >
            {isSearching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Cari'}
          </button>
        </div>

        {/* Autocomplete Suggestions Dropdown */}
        {showDropdown && (
          <div className="absolute left-0 right-0 top-full mt-1.5 bg-white rounded-2xl border border-violet-200 shadow-xl shadow-slate-900/10 overflow-hidden z-50 max-h-72 overflow-y-auto">
            {suggestions.length > 0 ? (
              <ul className="divide-y divide-slate-100 py-1">
                {suggestions.map((item, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => handleSelectSuggestion(item)}
                        className={`w-full px-3.5 py-2.5 text-left flex items-start gap-3 transition-colors cursor-pointer ${
                          isActive ? 'bg-violet-50/90' : 'hover:bg-slate-50'
                        }`}
                      >
                        {renderSuggestionIcon(item.kind, item.inJakarta)}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                              {item.title}
                            </span>
                            <span
                              className={`shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${
                                item.inJakarta
                                  ? 'bg-violet-100 text-violet-800'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}
                            >
                              {item.inJakarta ? 'DKI Jakarta' : 'Sekitar Jakarta'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">{item.subtitle}</p>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              hasSearchedOnce &&
              !isSearching && (
                <div className="px-4 py-3.5 text-xs text-slate-500 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>Lokasi tidak ditemukan. Coba ketik nama jalan, kelurahan, atau kecamatan lain.</span>
                </div>
              )
            )}
          </div>
        )}
      </div>

      {/* Out of bounds alert */}
      {isOutsideJakarta && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
          <span>
            Titik lokasi berada di luar jangkauan model. Layanan saat ini terbatas pada wilayah Provinsi DKI Jakarta.
          </span>
        </div>
      )}

      {/* Map Container */}
      <div className="relative z-0 isolate rounded-2xl overflow-hidden border border-violet-200 shadow-inner">
        <div ref={mapContainerRef} className="w-full h-80 sm:h-96 z-0" />
        <div className="absolute bottom-2 left-2 right-2 z-10 bg-white/90 backdrop-blur-xs px-3 py-1.5 rounded-lg text-[11px] font-medium text-slate-600 shadow-xs border border-slate-200 pointer-events-none">
          {t.form.drag_hint}
        </div>
      </div>

      {/* Coordinate & District Status */}
      <div className="flex flex-wrap items-center justify-between p-3 bg-violet-50/50 border border-violet-200/80 rounded-xl text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-violet-600" />
          <span className="font-semibold text-slate-800">{t.form.detected_district}:</span>
          <span className="px-2 py-0.5 rounded-md bg-violet-100 text-violet-900 font-bold">
            {districtName || 'Tebet, Jakarta Selatan'}
          </span>
        </div>
        <div className="font-mono text-[11px] text-slate-500">
          [{latitude.toFixed(5)}, {longitude.toFixed(5)}]
        </div>
      </div>
    </div>
  );
}
