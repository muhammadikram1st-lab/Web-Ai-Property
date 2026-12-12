import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowDown, CheckCircle2, Compass } from 'lucide-react';
import InteractiveHouse3D from './InteractiveHouse3D';

// Urutan adegan: 0 Hero, 1 Interlude JAKARTA, 2-5 Fitur (geser horizontal), 6 Penutup
const FEATURE_START = 2;
const FEATURE_COUNT = 4;
const LAST_STEP = FEATURE_START + FEATURE_COUNT; // 6
const LOCK_MS = 950;

export default function HomeTab({ setActiveTab, lang = 'id', isNight = false, t }) {
  const [step, setStep] = useState(0);
  const lockRef = useRef(false);
  const touchY = useRef(null);

  const goTo = useCallback((next) => {
    const target = Math.max(0, Math.min(LAST_STEP, next));
    if (lockRef.current) return;
    setStep((cur) => {
      if (cur === target) return cur;
      lockRef.current = true;
      setTimeout(() => (lockRef.current = false), LOCK_MS);
      return target;
    });
  }, []);

  // Kunci scroll halaman saat di Beranda, ganti dengan navigasi adegan
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.scrollTo({ top: 0 });

    const onWheel = (e) => {
      e.preventDefault();
      if (Math.abs(e.deltaY) < 25) return;
      setStep((cur) => {
        if (lockRef.current) return cur;
        const next = Math.max(0, Math.min(LAST_STEP, cur + (e.deltaY > 0 ? 1 : -1)));
        if (next !== cur) {
          lockRef.current = true;
          setTimeout(() => (lockRef.current = false), LOCK_MS);
        }
        return next;
      });
    };
    const onKey = (e) => {
      if (['ArrowDown', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); setStep((c) => stepBy(c, 1)); }
      if (['ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); setStep((c) => stepBy(c, -1)); }
    };
    const stepBy = (c, d) => {
      if (lockRef.current) return c;
      const n = Math.max(0, Math.min(LAST_STEP, c + d));
      if (n !== c) { lockRef.current = true; setTimeout(() => (lockRef.current = false), LOCK_MS); }
      return n;
    };
    const onTouchStart = (e) => (touchY.current = e.touches[0].clientY);
    const onTouchEnd = (e) => {
      if (touchY.current === null) return;
      const dy = touchY.current - e.changedTouches[0].clientY;
      if (Math.abs(dy) > 50) setStep((c) => stepBy(c, dy > 0 ? 1 : -1));
      touchY.current = null;
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKey);
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, []);

  const goToTab = (tab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0 });
  };

  const en = lang === 'en';
  const chapters = [
    {
      num: '01', tab: 'valuation',
      tag: en ? 'INTERACTIVE 3D' : 'SIMULASI 3D',
      title: en ? 'Shape Your Home Visually' : 'Atur Bentuk Rumah Secara Visual',
      desc: en ? 'Adjust floors, land, garage, and street width on a live 3D model.' : 'Sesuaikan jumlah lantai, luas tanah, garasi, hingga lebar jalan langsung pada model rumah 3D.',
      points: en ? ['Live 3D preview', 'Instant floor & garage change', 'Day & night mode'] : ['Tampilan rumah 3D interaktif', 'Ubah lantai & garasi seketika', 'Suasana siang & malam'],
      cta: en ? 'Open 3D Calculator' : 'Buka Kalkulator 3D',
    },
    {
      num: '02', tab: 'valuation',
      tag: en ? 'SMART LOCATION' : 'PETA & LOKASI',
      title: en ? 'Pin Any Spot in Jakarta' : 'Analisis Lingkungan Sekitar',
      desc: en ? 'Pick a point on the map to measure road distance to stations, schools, hospitals, malls and toll gates.' : 'Pilih titik di peta untuk mengukur jarak tempuh ke stasiun, sekolah, rumah sakit, pusat belanja, dan gerbang tol.',
      points: en ? ['Real road distance', '12 facility categories', 'All 5 Jakarta regions'] : ['Jarak tempuh rute jalan riil', '12 kategori fasilitas kota', 'Mencakup 5 wilayah Jakarta'],
      cta: en ? 'Try Location Map' : 'Coba Peta Lokasi',
    },
    {
      num: '03', tab: 'valuation',
      tag: en ? 'TRANSPARENT VALUE' : 'ESTIMASI TRANSPARAN',
      title: en ? 'Fair Price & Clear Reasons' : 'Kisaran Harga Wajar & Alasannya',
      desc: en ? 'Get a fair price range and a Rupiah breakdown of what raises or lowers the value.' : 'Dapatkan estimasi harga, rentang wajar (±15%), dan rincian faktor yang menaikkan atau menurunkan nilai rumah.',
      points: en ? ['Fair range ±15%', 'Clear price drivers', 'Seller price check'] : ['Rentang harga wajar ±15%', 'Rincian faktor penentu harga', 'Cek kewajaran harga penjual'],
      cta: en ? 'Estimate Price' : 'Hitung Harga Rumah',
    },
    {
      num: '04', tab: 'market',
      tag: en ? 'MARKET DATA' : 'DATA PASAR & PDF',
      title: en ? 'Compare Real Homes & Export PDF' : 'Bandingkan Rumah Riil & Cetak Laporan',
      desc: en ? 'See prices by district, compare nearby listings, and print a PDF summary.' : 'Lihat pasaran harga per kecamatan, bandingkan dengan rumah dijual di sekitar, dan cetak laporan PDF.',
      points: en ? ['District benchmarks', 'Real comparable homes', 'One-click PDF'] : ['Pasaran harga per kecamatan', 'Pembanding rumah riil', 'Unduh laporan PDF'],
      cta: en ? 'Explore Market Data' : 'Jelajahi Data Pasar',
    },
  ];

  // scene index: 0 hero, 1 interlude, 2 features (covers step 2..5), 3 closing
  const scene = step <= 1 ? step : step <= LAST_STEP - 1 ? 2 : 3;
  const featIdx = Math.min(FEATURE_COUNT - 1, Math.max(0, step - FEATURE_START));

  const sceneStyle = (i) => {
    if (i === scene) return 'opacity-100 translate-y-0 scale-100 pointer-events-auto';
    if (i < scene) return 'opacity-0 -translate-y-16 scale-[0.97] pointer-events-none';
    return 'opacity-0 translate-y-16 scale-[0.97] pointer-events-none';
  };
  const baseScene = 'absolute inset-0 transition-all duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)]';

  const txt = isNight ? 'text-white' : 'text-slate-900';
  const sub = isNight ? 'text-slate-400' : 'text-slate-600';
  const accent = isNight ? 'text-violet-400' : 'text-violet-700';

  return (
    <div
      className={`relative w-full h-[calc(100vh-72px)] overflow-hidden transition-colors duration-700 ${
        isNight ? 'bg-[#0B1120]' : 'bg-gradient-to-b from-white via-slate-50 to-white'
      }`}
    >
      {/* Ambient glow ikut bergeser tiap adegan */}
      <div
        className={`absolute w-[700px] h-[700px] rounded-full blur-[140px] pointer-events-none transition-all duration-[1200ms] ${
          isNight ? 'bg-violet-600/20' : 'bg-violet-300/30'
        }`}
        style={{ top: '-15%', left: `${[55, 25, 60, 30][scene]}%` }}
      />

      {/* ===== ADEGAN 0: HERO ===== */}
      <section className={`${baseScene} ${sceneStyle(0)} flex items-center`}>
        <div className="w-full max-w-[1600px] mx-auto px-6 sm:px-10 lg:px-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-6">
            <div className={`text-xs font-semibold uppercase tracking-[0.2em] ${accent}`}>{t.hero.eyebrow}</div>
            <h1 className={`text-3xl sm:text-5xl xl:text-[52px] font-extrabold tracking-tight leading-[1.1] ${txt}`}>
              {en ? 'Explore & Predict ' : 'Eksplorasi & Prediksi '}
              <span className={accent}>{en ? 'Fair House Values' : 'Harga Wajar Rumah'}</span>
              {en ? ' in Jakarta' : ' di Jakarta'}
            </h1>
            <p className={`text-sm sm:text-base leading-relaxed max-w-lg ${sub}`}>{t.hero.subtitle}</p>
            <div className="flex flex-wrap gap-3.5 pt-2">
              <button type="button" onClick={() => goToTab('valuation')} className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl font-semibold text-sm bg-violet-600 hover:bg-violet-500 text-white cursor-pointer">
                <span>{t.hero.cta_start}</span><ArrowRight className="w-4 h-4" />
              </button>
              <button type="button" onClick={() => goToTab('market')} className={`px-5 py-3.5 rounded-xl font-semibold text-sm border cursor-pointer ${isNight ? 'bg-slate-900/60 text-slate-200 border-slate-700' : 'bg-white text-slate-700 border-slate-300'}`}>
                {t.hero.cta_learn}
              </button>
            </div>
          </div>
          <div className="lg:col-span-7">
            <InteractiveHouse3D mode="hero" lang={lang} isNight={isNight} />
          </div>
        </div>
      </section>

      {/* ===== ADEGAN 1: INTERLUDE JAKARTA ===== */}
      <section className={`${baseScene} ${sceneStyle(1)} flex items-center justify-center px-6`}>
        <span
          aria-hidden="true"
          className={`absolute font-black italic tracking-tighter uppercase leading-none whitespace-nowrap select-none transition-transform duration-[1400ms] ${scene === 1 ? 'scale-100' : 'scale-90'}`}
          style={{
            fontSize: 'clamp(6rem, 21vw, 22rem)',
            color: 'transparent',
            WebkitTextStroke: isNight ? '1.5px rgba(255,255,255,0.12)' : '1.5px rgba(109,40,217,0.15)',
          }}
        >
          JAKARTA
        </span>
        <div className="relative z-10 text-center max-w-3xl space-y-6">
          <div className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-[11px] font-semibold tracking-[0.22em] uppercase ${isNight ? 'border-white/15 bg-white/5 text-violet-300' : 'border-violet-200 bg-white/80 text-violet-700'}`}>
            <Compass className="w-3.5 h-3.5" />
            <span>{en ? 'DATA DRIVEN VALUATION' : 'VALUASI BERBASIS DATA NYATA'}</span>
          </div>
          <h2 className={`text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.12] ${txt}`}>
            {en ? 'Fair House Prices, Clear & Transparent.' : 'Harga Wajar Rumah, Jelas & Transparan.'}
          </h2>
          <p className={`text-sm sm:text-base max-w-xl mx-auto leading-relaxed ${sub}`}>
            {en
              ? 'No more guessing when buying or selling a home in Jakarta. Every estimate is backed by neighborhood prices and city accessibility.'
              : 'Tidak perlu lagi menebak harga saat membeli atau menjual rumah di Jakarta. Setiap estimasi disusun dari pasaran lingkungan dan akses fasilitas kota.'}
          </p>
        </div>
      </section>

      {/* ===== ADEGAN 2: FITUR GESER HORIZONTAL + FULL-LEFT PARALLAX BACKDROP ===== */}
      <section className={`${baseScene} ${sceneStyle(2)} flex flex-col justify-center overflow-hidden`}>
        {/* Gambar utama tetap di sisi kiri halaman dengan efek parallax halus & pinggiran kanan transparan */}
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-0 w-full lg:w-[65%] z-0 pointer-events-none select-none overflow-hidden"
          style={{
            WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 7%, black 83%, transparent 100%)',
            maskImage: 'linear-gradient(to bottom, transparent 0%, black 7%, black 83%, transparent 100%)',
          }}
        >
          <div
            className="w-full h-full"
            style={{
              WebkitMaskImage:
                'linear-gradient(to right, rgba(0,0,0,1) 0%, rgba(0,0,0,0.95) 34%, rgba(0,0,0,0.48) 62%, rgba(0,0,0,0.12) 82%, transparent 100%)',
              maskImage:
                'linear-gradient(to right, rgba(0,0,0,1) 0%, rgba(0,0,0,0.95) 34%, rgba(0,0,0,0.48) 62%, rgba(0,0,0,0.12) 82%, transparent 100%)',
            }}
          >
            <img
              src="/cara-kerja-jakarta.jpg"
              alt=""
              className={`w-[114%] h-full max-w-none object-cover object-left transition-all duration-[1100ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isNight ? 'brightness-[0.84] contrast-[1.06]' : 'brightness-[1.03]'
              }`}
              style={{ transform: `translate3d(-${featIdx * 2.8}%, 0, 0) scale(1.04)` }}
            />
          </div>
          {/* Lapisan pelindung keterbacaan khusus layar HP/tablet saat teks menumpuk penuh */}
          <div className={`absolute inset-0 lg:hidden ${isNight ? 'bg-[#0B1120]/80' : 'bg-white/82'}`} />
        </div>

        {/* Konten teks di sisi kanan yang menimpa area transparan kanan gambar */}
        <div className="relative z-10 w-full max-w-[1600px] mx-auto px-6 sm:px-10 lg:px-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
            <div className="lg:col-start-6 lg:col-span-7">
              <div className="mb-6 lg:pl-3">
                <span className={`text-xs font-semibold uppercase tracking-[0.22em] ${accent}`}>
                  {en ? 'HOW IT WORKS' : 'CARA KERJA PLATFORM'}
                </span>
                <h2 className={`text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight mt-2 ${txt}`}>
                  {en ? 'Four Simple Steps to Know Your Home Value.' : 'Empat Langkah Mudah Cek Harga Rumah.'}
                </h2>
              </div>

              <div
                className="relative w-full overflow-hidden"
                style={{
                  WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 2.5%, black 98%, transparent 100%)',
                  maskImage: 'linear-gradient(to right, transparent 0%, black 2.5%, black 98%, transparent 100%)',
                }}
              >
                <div
                  className="flex transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{ transform: `translateX(-${featIdx * 100}%)` }}
                >
                  {chapters.map((ch, i) => {
                    const active = i === featIdx;
                    return (
                      <div key={ch.num} className="w-full shrink-0 lg:px-3 py-1">
                        <div className={`space-y-5 transition-all duration-700 delay-75 ${active ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-8'}`}>
                          <h3 className={`text-3xl lg:text-5xl font-extrabold tracking-tight leading-tight ${txt}`}>
                            {ch.title}
                          </h3>
                          <p className={`text-base leading-relaxed max-w-xl ${isNight ? 'text-slate-300' : 'text-slate-700'}`}>
                            {ch.desc}
                          </p>
                          <ul className="space-y-2.5">
                            {ch.points.map((p) => (
                              <li key={p} className={`flex items-center gap-2.5 text-sm font-medium ${isNight ? 'text-slate-200' : 'text-slate-800'}`}>
                                <CheckCircle2 className={`w-4 h-4 shrink-0 ${accent}`} />
                                <span>{p}</span>
                              </li>
                            ))}
                          </ul>
                          <div className="pt-1">
                            <button
                              type="button"
                              onClick={() => goToTab(ch.tab)}
                              className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold shadow-md cursor-pointer transition-colors ${
                                isNight
                                  ? 'bg-white text-slate-950 hover:bg-violet-400 hover:text-white'
                                  : 'bg-slate-900 text-white hover:bg-violet-700'
                              }`}
                            >
                              <span>{ch.cta}</span>
                              <ArrowRight className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Ruler progres fitur */}
        <div className="relative z-10 w-full max-w-[1600px] mx-auto px-6 sm:px-10 lg:px-16 mt-10">
          <div className={`flex justify-between text-[11px] font-mono mb-2 ${isNight ? 'text-slate-400' : 'text-slate-500'}`}>
            {chapters.map((c, i) => (
              <button
                key={c.num}
                type="button"
                onClick={() => goTo(FEATURE_START + i)}
                className={`cursor-pointer transition-colors ${
                  i === featIdx ? (isNight ? 'text-white font-bold' : 'text-violet-700 font-bold') : ''
                }`}
              >
                {c.num} {c.tag}
              </button>
            ))}
          </div>
          <div className={`h-1 rounded-full overflow-hidden ${isNight ? 'bg-white/15' : 'bg-slate-200'}`}>
            <div
              className="h-full bg-gradient-to-r from-violet-600 to-cyan-500 transition-all duration-[900ms]"
              style={{ width: `${((featIdx + 1) / FEATURE_COUNT) * 100}%` }}
            />
          </div>
        </div>
      </section>

      {/* ===== ADEGAN 3: PENUTUP ===== */}
      <section className={`${baseScene} ${sceneStyle(3)} flex items-center justify-center px-6`}>
        <div className="text-center max-w-3xl space-y-6">
          <h2 className={`text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight ${txt}`}>
            {en ? 'Check Your Dream Home Value Now.' : 'Cek Kisaran Harga Rumah Impian Anda Sekarang.'}
          </h2>
          <p className={`text-sm sm:text-base max-w-xl mx-auto ${sub}`}>
            {en ? 'Use the top menu or jump straight into a feature below.' : 'Gunakan menu di atas atau langsung pilih fitur di bawah ini.'}
          </p>
          <div className="flex flex-wrap justify-center gap-4 pt-2">
            <button type="button" onClick={() => goToTab('valuation')} className="inline-flex items-center gap-2 px-7 py-4 rounded-xl font-semibold text-sm bg-violet-600 hover:bg-violet-500 text-white cursor-pointer">
              <span>{t.hero.cta_start}</span><ArrowRight className="w-4 h-4" />
            </button>
            <button type="button" onClick={() => goToTab('market')} className={`px-6 py-4 rounded-xl font-semibold text-sm border cursor-pointer ${isNight ? 'bg-slate-900 text-slate-200 border-slate-700' : 'bg-white text-slate-800 border-slate-300'}`}>
              {t.hero.cta_learn}
            </button>
          </div>
          <p className={`pt-8 text-xs ${isNight ? 'text-slate-600' : 'text-slate-400'}`}>© 2026 ValuasiProperti DKI Jakarta • Referensi estimasi pasar, bukan dokumen appraisal resmi KJPP.</p>
        </div>
      </section>

      {/* Petunjuk scroll di adegan pertama */}
      <div className={`absolute bottom-6 inset-x-0 flex justify-center transition-opacity duration-500 ${step === 0 ? 'opacity-100' : 'opacity-0'}`}>
        <div className="inline-flex items-center gap-2 text-xs font-medium tracking-wider uppercase animate-bounce text-slate-400">
          <span>{en ? 'Scroll to explore' : 'Gulir untuk lihat cara kerja'}</span>
          <ArrowDown className="w-3.5 h-3.5" />
        </div>
      </div>
    </div>
  );
}
