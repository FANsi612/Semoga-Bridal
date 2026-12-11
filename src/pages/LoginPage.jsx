import React, { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { catalogService } from '../services/catalogService';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Heart,
  ShieldCheck
} from 'lucide-react';

export default function LoginPage({ onLoginSuccess, onNavigate, redirectPath = 'admin-dashboard' }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Loading states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  // Alert states
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Periksa apakah Supabase aktif
  const isDbConfigured = isSupabaseConfigured();

  // Redirect handler terpadu
  const handleRedirect = () => {
    if (onLoginSuccess) {
      onLoginSuccess();
    } else if (onNavigate) {
      onNavigate(redirectPath);
    } else {
      window.location.href = '/';
    }
  };

  // 1. Cek sesi yang sudah aktif saat komponen dimuat & dengarkan event OAuth
  useEffect(() => {
    let authListener = null;

    const checkExistingSession = async () => {
      // Cek sesi lokal admin terlebih dahulu
      const localAdmin = catalogService.getCurrentAdminSession();
      if (localAdmin) {
        setSuccessMsg('Sesi login terdeteksi. Mengalihkan ke dashboard...');
        const timer = setTimeout(() => handleRedirect(), 800);
        return () => clearTimeout(timer);
      }

      // Cek sesi Supabase jika terkonfigurasi
      if (isDbConfigured && supabase) {
        try {
          const { data: { session } } = await supabase.auth.getSession();
          if (session?.user) {
            setSuccessMsg('Berhasil masuk! Mengalihkan ke dashboard...');
            localStorage.setItem('sb_catalog_admin_session_v1', JSON.stringify(session));
            const timer = setTimeout(() => handleRedirect(), 800);
            return () => clearTimeout(timer);
          }
        } catch (err) {
          console.warn('[LoginPage] Gagal memeriksa sesi aktif:', err.message);
        }

        // Langganan pembaruan autentikasi (misal setelah redirect dari Google OAuth)
        const { data } = supabase.auth.onAuthStateChange(async (event, session) => {
          if ((event === 'SIGNED_IN' || event === 'USER_UPDATED') && session?.user) {
            setSuccessMsg('Autentikasi Google berhasil! Mengalihkan...');
            localStorage.setItem('sb_catalog_admin_session_v1', JSON.stringify(session));
            setTimeout(() => handleRedirect(), 1000);
          }
        });
        authListener = data?.subscription;
      }
    };

    checkExistingSession();

    return () => {
      if (authListener?.unsubscribe) {
        authListener.unsubscribe();
      }
    };
  }, [isDbConfigured]);

  // 2. Handler Login via Google (signInWithOAuth)
  const handleGoogleLogin = async () => {
    setErrorMsg('');
    setSuccessMsg('');

    if (!isDbConfigured || !supabase) {
      setErrorMsg('Koneksi Supabase belum aktif. Pastikan variabel lingkungan VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY telah diatur.');
      return;
    }

    setIsGoogleLoading(true);
    try {
      // Panggil signInWithOAuth Supabase dengan provider Google
      const redirectUrl = typeof window !== 'undefined' ? window.location.origin : undefined;
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUrl,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent'
          }
        }
      });

      if (error) throw error;
      // Browser otomatis akan dialihkan ke halaman persetujuan Google oleh Supabase
    } catch (err) {
      console.error('[LoginPage] Google OAuth Error:', err);
      if (err.message?.toLowerCase().includes('provider is not enabled')) {
        setErrorMsg('Provider Google belum diaktifkan di Dashboard Supabase. Masuk ke Authentication > Providers > Google untuk mengaktifkannya.');
      } else {
        setErrorMsg(err.message || 'Gagal memulai login dengan Google. Silakan coba lagi.');
      }
      setIsGoogleLoading(false);
    }
  };

  // 3. Handler Login Manual (Email & Password)
  const handleManualLogin = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const trimmedEmail = email.trim();
    const trimmedPassword = password.trim();

    if (!trimmedEmail || !trimmedPassword) {
      setErrorMsg('Harap masukkan alamat email dan kata sandi.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (isDbConfigured && supabase) {
        // Autentikasi langsung ke Supabase Auth
        const { data, error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password: trimmedPassword
        });

        if (error) {
          // Tangani pesan error umum Supabase agar lebih ramah pengguna
          if (error.message.includes('Invalid login credentials')) {
            throw new Error('Email atau kata sandi tidak cocok. Silakan periksa kembali.');
          } else if (error.message.includes('Email not confirmed')) {
            throw new Error('Email akun ini belum dikonfirmasi. Periksa kotak masuk email Anda.');
          }
          throw error;
        }

        // Simpan sesi ke storage — DIHAPUS: gunakan AuthContext
        setSuccessMsg('Login berhasil! Menyiapkan dashboard...');
        setTimeout(() => handleRedirect(), 800);
      } else {
        // Fallback offline / mock login via catalogService
        await catalogService.loginAdmin(trimmedEmail, trimmedPassword);
        setSuccessMsg('Login berhasil (Mode Demo Lokal)!');
        setTimeout(() => handleRedirect(), 800);
      }
    } catch (err) {
      console.error('[LoginPage] Manual Login Error:', err);
      setErrorMsg(err.message || 'Kredensial login tidak valid. Silakan coba kembali.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-[82vh] flex items-center justify-center py-10 px-4 sm:px-6">
      
      {/* Background Wedding Ambient Glow (Pastel & Warm Champagne) */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-rose-100/60 rounded-full blur-3xl opacity-70" />
        <div className="absolute top-1/2 -right-24 w-96 h-96 bg-amber-100/60 rounded-full blur-3xl opacity-60" />
        <div className="absolute -bottom-24 left-1/3 w-80 h-80 bg-orange-50/70 rounded-full blur-3xl opacity-80" />
      </div>

      <div className="relative max-w-md w-full">
        
        {/* Tombol Kembali ke Beranda */}
        {onNavigate && (
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="mb-4 inline-flex items-center text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors group"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1.5 transition-transform group-hover:-translate-x-1" />
            Kembali ke Beranda
          </button>
        )}

        {/* Card Utama Login (Nuansa Luxury Wedding Atelier) */}
        <div className="bg-white/95 backdrop-blur-xl rounded-3xl p-8 sm:p-10 border border-[#EAE2D4] shadow-2xl shadow-stone-900/10 space-y-6">
          
          {/* Header Brand & Judul */}
          <div className="text-center space-y-3">
            <div className="inline-flex items-center justify-center">
              <img
                src="/logo-semoga-bridal.jpg"
                alt="Semoga Bridal"
                className="h-20 w-auto object-contain drop-shadow-sm"
              />
            </div>

            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200/60 text-[11px] font-semibold text-amber-900 tracking-wide mb-1">
                <Heart className="w-3 h-3 text-rose-500 fill-rose-500" />
                Semoga Bridal Kupang
              </div>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-[#0B1325]">
                Selamat Datang
              </h1>
              <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                Masuk untuk mengakses reservasi, konsultasi acara, atau portal pengelola Semoga Bridal.
              </p>
            </div>
          </div>

          {/* Alert Penanganan Error */}
          {errorMsg && (
            <div className="p-3.5 bg-rose-50 border border-rose-200/90 rounded-2xl flex items-start space-x-2.5 text-rose-900 text-xs font-medium animate-fadeIn">
              <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">{errorMsg}</div>
            </div>
          )}

          {/* Alert Notifikasi Sukses */}
          {successMsg && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center space-x-2.5 text-emerald-900 text-xs font-semibold animate-fadeIn">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* 1. TOMBOL UTAMA: CONTINUE WITH GOOGLE (Supabase signInWithOAuth) */}
          <div className="space-y-3">
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isGoogleLoading || isSubmitting}
              className="w-full flex items-center justify-center py-3 px-4 rounded-2xl border border-slate-300/80 bg-white hover:bg-slate-50/90 text-slate-700 font-semibold text-xs sm:text-sm shadow-sm hover:shadow transition-all duration-200 active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed group relative"
            >
              {isGoogleLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2.5 animate-spin text-amber-600" />
                  <span>Menghubungkan ke Google...</span>
                </>
              ) : (
                <>
                  {/* Google SVG Official Logo */}
                  <svg className="w-4 h-4 sm:w-5 sm:h-5 mr-3 flex-shrink-0" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </>
              )}
            </button>

            {/* Garis Pemisah (Divider) */}
            <div className="relative flex py-2 items-center">
              <div className="flex-grow border-t border-slate-200/90" />
              <span className="flex-shrink mx-3 text-[11px] font-medium text-slate-400 uppercase tracking-wider">
                atau masuk dengan email
              </span>
              <div className="flex-grow border-t border-slate-200/90" />
            </div>
          </div>

          {/* 2. FORM LOGIN MANUAL (EMAIL & PASSWORD) */}
          <form onSubmit={handleManualLogin} className="space-y-4 text-xs">
            
            {/* Input Email */}
            <div>
              <label className="block font-bold text-slate-700 mb-1.5">
                Alamat Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-400/80 focus:border-amber-400 font-medium transition"
                  placeholder="admin@semogabridal.com"
                  required
                  disabled={isSubmitting || isGoogleLoading}
                />
              </div>
            </div>

            {/* Input Kata Sandi */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="font-bold text-slate-700">
                  Kata Sandi
                </label>
                <button
                  type="button"
                  onClick={() => setErrorMsg('Fitur reset kata sandi dapat dilakukan melalui email yang terdaftar di Supabase Auth.')}
                  className="text-[11px] text-amber-700 hover:text-amber-900 font-semibold transition"
                >
                  Lupa sandi?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-300 text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-400/80 focus:border-amber-400 font-medium transition"
                  placeholder="••••••••"
                  required
                  disabled={isSubmitting || isGoogleLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                  aria-label="Lihat kata sandi"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember Me Checkbox */}
            <div className="flex items-center pt-1">
              <label className="flex items-center space-x-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-slate-300 text-amber-600 focus:ring-amber-400 w-3.5 h-3.5"
                />
                <span className="text-[11px] text-slate-600 font-medium">Ingat sesi saya</span>
              </label>
            </div>

            {/* Tombol Submit Login */}
            <button
              type="submit"
              disabled={isSubmitting || isGoogleLoading}
              className="w-full mt-2 py-3 px-4 rounded-2xl bg-gradient-to-r from-[#0B1325] via-[#162A45] to-[#0B1325] hover:from-[#162A45] hover:to-[#223F68] text-amber-200 font-bold text-xs sm:text-sm tracking-wide shadow-lg shadow-slate-900/15 border border-amber-300/25 transition-all duration-200 active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-amber-300" />
                  <span>Memverifikasi Akses...</span>
                </>
              ) : (
                <>
                  <span>Masuk ke Akun</span>
                  <ArrowRight className="w-4 h-4 text-amber-300" />
                </>
              )}
            </button>
          </form>

          {/* Footer Card: Status Database & Info Keamanan */}
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
            <div className="flex items-center space-x-1.5">
              <span
                className={`w-2 h-2 rounded-full ${
                  isDbConfigured ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'
                }`}
              />
              <span>{isDbConfigured ? 'Supabase Live' : 'Mode Offline'}</span>
            </div>

            <div className="flex items-center space-x-1 text-slate-500">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
              <span>TLS / RLS Protected</span>
            </div>
          </div>

        </div>

        {/* Footer Luar: Bantuan / Konsultasi */}
        <p className="text-center text-xs text-slate-500 mt-6">
          Butuh bantuan pendaftaran atau konsultasi paket pernikahan?{' '}
          <a
            href="https://wa.me/6282147767118?text=Halo%20Semoga%20Bridal,%20saya%20butuh%20bantuan%20terkait%20akun%20dan%20katalog."
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-[#0B1325] hover:text-amber-700 underline underline-offset-2 transition"
          >
            Hubungi WhatsApp Admin
          </a>
        </p>

      </div>
    </div>
  );
}
