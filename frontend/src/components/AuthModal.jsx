import React, { useEffect, useRef, useState } from 'react';
import { X, Mail, Lock, User, Phone, Eye, EyeOff, Loader2, AlertCircle } from 'lucide-react';
import { authGoogleLogin, authLogin, authRegister } from '../services/api';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

function GoogleMarkSvg() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v2.98h3.88c2.27-2.09 3.54-5.17 3.54-8.8z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-2.98c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.31c-.24-.72-.38-1.49-.38-2.31s.14-1.59.38-2.31V6.6H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.4l3.99-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.6l3.99 3.09c.95-2.85 3.6-4.94 6.72-4.94z"
      />
    </svg>
  );
}

export default function AuthModal({
  isOpen,
  initialMode = 'login',
  onClose,
  onAuthSuccess,
  lang = 'id',
  isNight = false,
}) {
  const en = lang === 'en';
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneWhatsapp, setPhoneWhatsapp] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const googleBtnContainerRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setErrorMsg('');
    }
  }, [isOpen, initialMode]);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  // Initialize official Google Identity Services button when VITE_GOOGLE_CLIENT_ID is set
  useEffect(() => {
    if (!isOpen || !GOOGLE_CLIENT_ID) return;

    let cancelled = false;

    const renderGoogleBtn = () => {
      if (cancelled || !window.google?.accounts?.id || !googleBtnContainerRef.current) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async (response) => {
          if (!response?.credential) return;
          setErrorMsg('');
          setLoading(true);
          try {
            const data = await authGoogleLogin(response.credential);
            onAuthSuccess(data.user);
            onClose();
          } catch (err) {
            setErrorMsg(err.message || 'Gagal masuk dengan Google.');
          } finally {
            setLoading(false);
          }
        },
      });

      googleBtnContainerRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnContainerRef.current, {
        theme: isNight ? 'filled_black' : 'outline',
        size: 'large',
        width: 368,
        text: 'continue_with',
        shape: 'rectangular',
        locale: en ? 'en' : 'id',
      });
    };

    const existingScript = document.getElementById('google-gsi-client');
    if (existingScript) {
      if (window.google?.accounts?.id) {
        renderGoogleBtn();
      } else {
        existingScript.addEventListener('load', renderGoogleBtn, { once: true });
      }
    } else {
      const script = document.createElement('script');
      script.id = 'google-gsi-client';
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = renderGoogleBtn;
      document.head.appendChild(script);
    }

    return () => {
      cancelled = true;
    };
  }, [isOpen, isNight, en, onAuthSuccess, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      let data;
      if (mode === 'register') {
        data = await authRegister({
          name,
          email,
          password,
          phone_whatsapp: phoneWhatsapp || null,
        });
      } else {
        data = await authLogin({ email, password });
      }
      onAuthSuccess(data.user);
      onClose();
    } catch (err) {
      setErrorMsg(err.message || (en ? 'Authentication failed.' : 'Gagal memproses autentikasi.'));
    } finally {
      setLoading(false);
    }
  };

  const handleUnconfiguredGoogleClick = () => {
    setErrorMsg(
      en
        ? 'Google Sign-In requires VITE_GOOGLE_CLIENT_ID in the .env configuration. Please sign in with email for now.'
        : 'Integrasi Google memerlukan VITE_GOOGLE_CLIENT_ID pada konfigurasi .env. Silakan masuk menggunakan email untuk saat ini.'
    );
  };

  const surfaceCls = isNight
    ? 'bg-[#0F172A] border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';

  const inputCls = isNight
    ? 'bg-slate-900/90 border-slate-700/90 text-slate-100 placeholder:text-slate-500 focus:border-violet-500 focus:ring-violet-500/30'
    : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:ring-violet-500/20';

  const labelCls = isNight ? 'text-slate-300' : 'text-slate-700';

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`relative w-full max-w-[420px] rounded-2xl border shadow-2xl p-6 sm:p-7 transition-colors ${surfaceCls}`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h2 className="text-lg font-bold tracking-tight">
              {mode === 'login'
                ? en
                  ? 'Sign in to ValuasiProperti'
                  : 'Masuk ke ValuasiProperti'
                : en
                ? 'Create an Account'
                : 'Buat Akun Baru'}
            </h2>
            <p className={`text-xs mt-1 leading-relaxed ${isNight ? 'text-slate-400' : 'text-slate-500'}`}>
              {mode === 'login'
                ? en
                  ? 'Access your valuation history, saved properties, and property listings.'
                  : 'Simpan riwayat valuasi, properti favorit, dan kelola pendaftaran rumah.'
                : en
                ? 'Register to save valuations and publish verified Jakarta property listings.'
                : 'Daftar untuk menyimpan riwayat valuasi dan memasang iklan rumah gratis.'}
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

        {/* Mode Segmented Switcher */}
        <div
          className={`grid grid-cols-2 p-1 rounded-xl border mb-5 text-xs font-semibold ${
            isNight ? 'bg-slate-900 border-slate-800' : 'bg-slate-100/80 border-slate-200/70'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMsg('');
            }}
            className={`py-2 rounded-lg transition-all cursor-pointer ${
              mode === 'login'
                ? isNight
                  ? 'bg-slate-800 text-white shadow-2xs'
                  : 'bg-white text-slate-900 shadow-2xs'
                : isNight
                ? 'text-slate-400 hover:text-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {en ? 'Sign In' : 'Masuk'}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setErrorMsg('');
            }}
            className={`py-2 rounded-lg transition-all cursor-pointer ${
              mode === 'register'
                ? isNight
                  ? 'bg-slate-800 text-white shadow-2xs'
                  : 'bg-white text-slate-900 shadow-2xs'
                : isNight
                ? 'text-slate-400 hover:text-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {en ? 'Create Account' : 'Daftar Akun'}
          </button>
        </div>

        {/* Google 1-Click Sign In */}
        <div className="mb-5">
          {GOOGLE_CLIENT_ID ? (
            <div ref={googleBtnContainerRef} className="w-full flex justify-center min-h-[40px]" />
          ) : (
            <button
              type="button"
              onClick={handleUnconfiguredGoogleClick}
              disabled={loading}
              className={`w-full py-2.5 px-4 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2.5 transition-colors cursor-pointer ${
                isNight
                  ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <GoogleMarkSvg />
              <span>{en ? 'Continue with Google' : 'Lanjutkan dengan Google'}</span>
            </button>
          )}
        </div>

        {/* Clean Divider */}
        <div className="relative flex items-center justify-center mb-5">
          <div className={`w-full border-t ${isNight ? 'border-slate-800' : 'border-slate-200'}`} />
          <span
            className={`px-3 text-[11px] font-medium uppercase tracking-wider whitespace-nowrap ${
              isNight ? 'bg-[#0F172A] text-slate-500' : 'bg-white text-slate-400'
            }`}
          >
            {en ? 'or with email' : 'atau dengan email'}
          </span>
          <div className={`w-full border-t ${isNight ? 'border-slate-800' : 'border-slate-200'}`} />
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div
            className={`mb-4 p-3 rounded-xl border text-xs flex items-start gap-2.5 ${
              isNight
                ? 'bg-rose-950/40 border-rose-900/60 text-rose-200'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
            <span className="leading-relaxed">{errorMsg}</span>
          </div>
        )}

        {/* Email / Password Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'register' && (
            <div className="space-y-1.5">
              <label className={`block text-xs font-medium ${labelCls}`}>
                {en ? 'Full Name' : 'Nama Lengkap'}
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={en ? 'Enter your full name' : 'Masukkan nama lengkap'}
                  className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-sm focus:outline-hidden focus:ring-2 transition-colors ${inputCls}`}
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label className={`block text-xs font-medium ${labelCls}`}>Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-sm focus:outline-hidden focus:ring-2 transition-colors ${inputCls}`}
              />
            </div>
          </div>

          {mode === 'register' && (
            <div className="space-y-1.5">
              <label className={`block text-xs font-medium ${labelCls}`}>
                {en ? 'WhatsApp Number (Optional)' : 'Nomor WhatsApp (Opsional)'}
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="tel"
                  value={phoneWhatsapp}
                  onChange={(e) => setPhoneWhatsapp(e.target.value)}
                  placeholder="0812xxxxxxxx"
                  className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-sm focus:outline-hidden focus:ring-2 transition-colors ${inputCls}`}
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label className={`block text-xs font-medium ${labelCls}`}>
              {en ? 'Password' : 'Kata Sandi'}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={mode === 'register' ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'register' ? (en ? 'Minimum 8 characters' : 'Minimal 8 karakter') : '••••••••'}
                className={`w-full pl-10 pr-10 py-2.5 rounded-xl border text-sm focus:outline-hidden focus:ring-2 transition-colors ${inputCls}`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                tabIndex={-1}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className={`w-full py-2.5 px-4 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 ${
                isNight ? 'bg-violet-600 hover:bg-violet-500' : 'bg-slate-900 hover:bg-violet-700'
              }`}
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {mode === 'login'
                  ? en
                    ? 'Sign In'
                    : 'Masuk'
                  : en
                  ? 'Create Account'
                  : 'Daftar Sekarang'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
