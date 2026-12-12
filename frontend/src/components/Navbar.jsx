import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Bookmark, Building2, ChevronDown, Globe, History, LogOut, Moon, Plus, Shield, Sun, User } from 'lucide-react';

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function Navbar({
  activeTab,
  setActiveTab,
  lang,
  setLang,
  isNight,
  setIsNight,
  t,
  currentUser = null,
  savedCount = 0,
  onOpenAuth,
  onOpenActivity,
  onOpenCreateListing,
  onLogout,
}) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const navItems = [
    { key: 'home', label: t.nav.home },
    { key: 'valuation', label: t.nav.valuation },
    { key: 'market', label: t.nav.market },
    { key: 'features', label: t.nav.features },
    { key: 'about', label: t.nav.about },
    { key: 'faq', label: t.nav.faq },
  ];

  const handleNavClick = (key) => {
    setActiveTab(key);
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const headerBg = scrolled
    ? isNight
      ? 'bg-[#0B1120]/65 backdrop-blur-xl border-b border-slate-800/60 shadow-sm'
      : 'bg-white/65 backdrop-blur-xl border-b border-slate-200/60 shadow-2xs'
    : isNight
    ? 'bg-[#0B1120]/90 border-b border-slate-800/40'
    : 'bg-white/90 border-b border-slate-200/60';

  const isAdmin = currentUser?.role === 'admin';
  const en = lang === 'en';

  return (
    <header className={`sticky top-0 z-50 transition-all duration-500 no-print ${headerBg}`}>
      <div className="w-full max-w-[1600px] mx-auto px-6 sm:px-10 lg:px-16 h-[72px] flex items-center justify-between gap-6">
        {/* Left: Brand Identity */}
        <div className="flex items-center gap-10">
          <button
            type="button"
            onClick={() => handleNavClick('home')}
            className="flex items-center gap-3 cursor-pointer text-left group"
          >
            <img
              src="/logo.png"
              alt="ValuasiProperti Jakarta"
              className="w-9 h-9 object-contain transition-transform group-hover:scale-105"
            />
            <div className="leading-none">
              <span
                className={`font-bold tracking-tight text-[17px] block transition-colors duration-500 ${
                  isNight ? 'text-white' : 'text-slate-900'
                }`}
              >
                Valuasi<span className={isNight ? 'text-violet-400' : 'text-violet-700'}>Properti</span>
              </span>
              <span
                className={`text-[11px] font-normal tracking-normal mt-0.5 block transition-colors duration-500 ${
                  isNight ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                DKI Jakarta
              </span>
            </div>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-7">
            {navItems.map((item) => {
              const isActive = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleNavClick(item.key)}
                  className={`relative py-6 text-[13.5px] transition-colors cursor-pointer ${
                    isActive
                      ? isNight
                        ? 'text-white font-semibold'
                        : 'text-slate-950 font-semibold'
                      : isNight
                      ? 'text-slate-400 hover:text-white font-medium'
                      : 'text-slate-600 hover:text-slate-950 font-medium'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      className={`absolute bottom-0 inset-x-0 h-[2px] rounded-full ${
                        isNight ? 'bg-violet-400' : 'bg-violet-700'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right: Language Toggle, Day/Night Toggle, Account Control & Primary CTA */}
        <div className="flex items-center gap-2.5">
          {/* 1-Button Language Toggle */}
          <button
            type="button"
            onClick={() => setLang((prev) => (prev === 'id' ? 'en' : 'id'))}
            title={lang === 'id' ? 'Switch to English' : 'Ganti ke Bahasa Indonesia'}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
              isNight
                ? 'bg-slate-900/70 border-slate-700/80 text-slate-200 hover:border-violet-400 hover:text-white'
                : 'bg-white/80 border-slate-200 text-slate-700 hover:border-violet-400 hover:text-slate-950'
            }`}
          >
            <Globe className="w-3.5 h-3.5 text-violet-500" />
            <span>{lang === 'id' ? 'ID' : 'EN'}</span>
          </button>

          {/* 1-Button Day / Night Theme Toggle */}
          <button
            type="button"
            onClick={() => setIsNight((prev) => !prev)}
            title={isNight ? 'Mode Siang' : 'Mode Malam'}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
              isNight
                ? 'bg-slate-900/70 border-slate-700/80 text-slate-200 hover:border-slate-500'
                : 'bg-white/80 border-slate-200 text-slate-700 hover:border-slate-400'
            }`}
          >
            {isNight ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">
              {isNight ? (en ? 'Night' : 'Malam') : en ? 'Day' : 'Siang'}
            </span>
          </button>

          {/* Account Menu / Sign In Button */}
          {currentUser ? (
            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className={`inline-flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                  isNight
                    ? 'bg-slate-900/80 border-slate-700/80 text-slate-100 hover:border-slate-500'
                    : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300'
                }`}
              >
                {currentUser.avatar_url ? (
                  <img
                    src={currentUser.avatar_url}
                    alt={currentUser.name}
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 rounded-full object-cover border border-slate-300/50"
                  />
                ) : (
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                      isNight ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {getInitials(currentUser.name)}
                  </span>
                )}
                <span className="hidden md:inline max-w-[110px] truncate">
                  {currentUser.name.split(' ')[0]}
                </span>
                {isAdmin && (
                  <span
                    className={`hidden sm:inline px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wide uppercase ${
                      isNight ? 'bg-violet-500/20 text-violet-300' : 'bg-slate-900 text-white'
                    }`}
                  >
                    Admin
                  </span>
                )}
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {menuOpen && (
                <div
                  className={`absolute right-0 top-full mt-2 w-60 rounded-xl border shadow-xl overflow-hidden z-50 ${
                    isNight
                      ? 'bg-[#0F172A] border-slate-800 text-slate-100'
                      : 'bg-white border-slate-200 text-slate-900'
                  }`}
                >
                  <div className={`px-4 py-3 border-b ${isNight ? 'border-slate-800' : 'border-slate-100'}`}>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold truncate">{currentUser.name}</p>
                      <span
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                          isAdmin
                            ? isNight
                              ? 'bg-violet-500/20 text-violet-300'
                              : 'bg-violet-50 text-violet-800 border border-violet-200'
                            : isNight
                            ? 'bg-slate-800 text-slate-300'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {isAdmin && <Shield className="w-2.5 h-2.5" />}
                        <span>{isAdmin ? 'Admin' : 'Member'}</span>
                      </span>
                    </div>
                    <p className={`text-[11px] truncate mt-0.5 ${isNight ? 'text-slate-400' : 'text-slate-500'}`}>
                      {currentUser.email}
                    </p>
                  </div>

                  <div className="p-1.5 space-y-0.5">
                    {isAdmin && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            handleNavClick('admin');
                          }}
                          className={`w-full px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                            isNight
                              ? 'text-violet-300 hover:bg-slate-800/80 hover:text-violet-200'
                              : 'text-violet-800 hover:bg-violet-50'
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <Shield className="w-3.5 h-3.5" />
                            <span>{en ? 'Admin Dashboard' : 'Panel Admin'}</span>
                          </span>
                        </button>
                        <div className={`my-1 border-t ${isNight ? 'border-slate-800' : 'border-slate-100'}`} />
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenActivity?.('valuations');
                      }}
                      className={`w-full px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-between transition-colors cursor-pointer ${
                        isNight
                          ? 'text-slate-200 hover:bg-slate-800/80 hover:text-white'
                          : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <History className="w-3.5 h-3.5 text-slate-400" />
                        <span>{en ? 'Valuation History' : 'Riwayat Valuasi'}</span>
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenActivity?.('saved');
                      }}
                      className={`w-full px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-between transition-colors cursor-pointer ${
                        isNight
                          ? 'text-slate-200 hover:bg-slate-800/80 hover:text-white'
                          : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Bookmark className="w-3.5 h-3.5 text-slate-400" />
                        <span>{en ? 'Saved Properties' : 'Properti Tersimpan'}</span>
                      </span>
                      {savedCount > 0 && (
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold tabular-nums ${
                            isNight ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {savedCount}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenActivity?.('listings');
                      }}
                      className={`w-full px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-between transition-colors cursor-pointer ${
                        isNight
                          ? 'text-slate-200 hover:bg-slate-800/80 hover:text-white'
                          : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Building2 className="w-3.5 h-3.5 text-slate-400" />
                        <span>{en ? 'My Property Listings' : 'Iklan Rumah Saya'}</span>
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenCreateListing?.(null);
                      }}
                      className={`w-full px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-between transition-colors cursor-pointer ${
                        isNight
                          ? 'text-violet-300 hover:bg-slate-800/80 hover:text-violet-200'
                          : 'text-violet-700 hover:bg-violet-50 hover:text-violet-900'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Plus className="w-3.5 h-3.5" />
                        <span>{en ? 'Post Free Listing' : 'Pasang Iklan Gratis'}</span>
                      </span>
                    </button>

                    <div className={`my-1 border-t ${isNight ? 'border-slate-800' : 'border-slate-100'}`} />

                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onLogout?.();
                      }}
                      className={`w-full px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-2.5 transition-colors cursor-pointer ${
                        isNight
                          ? 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                          : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                      }`}
                    >
                      <LogOut className="w-3.5 h-3.5 text-slate-400" />
                      <span>{t.nav.logout || (en ? 'Sign Out' : 'Keluar')}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth?.('login')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                isNight
                  ? 'bg-slate-900/70 border-slate-700/80 text-slate-200 hover:border-slate-500 hover:text-white'
                  : 'bg-white border-slate-300 text-slate-800 hover:border-slate-400 hover:bg-slate-50'
              }`}
            >
              <User className="w-3.5 h-3.5 text-slate-400" />
              <span>{t.nav.login || (en ? 'Sign In' : 'Masuk')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => handleNavClick('valuation')}
            className={`hidden xl:inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-[13px] font-semibold transition-colors cursor-pointer ${
              isNight
                ? 'bg-violet-600 hover:bg-violet-500 text-white'
                : 'bg-slate-900 hover:bg-violet-700 text-white'
            }`}
          >
            <span>{t.nav.cta}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Mobile Horizontal Nav */}
      <div
        className={`lg:hidden flex overflow-x-auto px-6 py-2.5 border-t gap-5 text-xs transition-colors duration-500 ${
          isNight ? 'bg-[#0B1120]/90 border-slate-800/70' : 'bg-white/90 border-slate-100'
        }`}
      >
        {navItems.map((item) => {
          const isActive = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => handleNavClick(item.key)}
              className={`whitespace-nowrap pb-1 cursor-pointer ${
                isActive
                  ? isNight
                    ? 'text-violet-400 font-bold border-b-2 border-violet-400'
                    : 'text-violet-700 font-bold border-b-2 border-violet-700'
                  : isNight
                  ? 'text-slate-400 font-medium'
                  : 'text-slate-600 font-medium'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </header>
  );
}
