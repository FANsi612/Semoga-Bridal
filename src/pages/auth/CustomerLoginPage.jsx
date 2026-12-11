import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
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
  CalendarCheck,
  ShieldCheck
} from 'lucide-react';

export default function CustomerLoginPage({
  onNavigate,
  returnTo = 'home',
  bookingPackageName,
  contextMessage
}) {
  const { signInWithEmail, signInWithGoogle, resetPassword, role } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Reset password modal state
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetStatus, setResetStatus] = useState({ loading: false, msg: '', isError: false });

  // Form states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!email.trim() || !password.trim()) {
      setErrorMsg('Alamat email dan kata sandi wajib diisi.');
      return;
    }

    setIsSubmitting(true);

    try {
      const data = await signInWithEmail(email.trim(), password.trim());
      // signInWithEmail sudah await loadUserData di dalamnya, jadi role sudah ter-set
      // Ambil role dari data user atau gunakan sedikit delay agar React state propagate
      setSuccessMsg('Berhasil masuk! Menyiapkan sesi Anda...');

      setTimeout(() => {
        if (onNavigate) {
          // Gunakan staff-redirect untuk semua peran:
          // - App.jsx akan routing admin/owner/vendor ke dashboard mereka
          // - Customer akan diarahkan ke returnTo (via kondisi customer di staff-redirect)
          onNavigate('staff-redirect', { returnTo: returnTo || 'home' });
        } else {
          window.location.href = `/?returnTo=${encodeURIComponent(returnTo || 'home')}`;
        }
      }, 500);
    } catch (err) {
      console.error('[CustomerLoginPage] Error:', err);
      setErrorMsg(err.message || 'Kredensial tidak valid. Silakan periksa kembali email dan sandi Anda.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMsg('');
    setIsGoogleLoading(true);

    try {
      await signInWithGoogle(returnTo);
    } catch (err) {
      console.error('[CustomerLoginPage] Google Login Error:', err);
      setErrorMsg(err.message || 'Gagal masuk via Google. Silakan masuk dengan email dan kata sandi.');
      setIsGoogleLoading(false);
    }
  };

  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    if (!resetEmail.trim()) {
      setResetStatus({ loading: false, msg: 'Masukkan alamat email Anda.', isError: true });
      return;
    }

    setResetStatus({ loading: true, msg: '', isError: false });
    try {
      await resetPassword(resetEmail.trim());
      setResetStatus({
        loading: false,
        msg: 'Tautan reset kata sandi telah dikirim ke email Anda. Silakan periksa kotak masuk atau folder spam.',
        isError: false
      });
    } catch (err) {
      setResetStatus({
        loading: false,
        msg: err.message || 'Gagal mengirim email reset kata sandi.',
        isError: true
      });
    }
  };

  return (
    <div className="relative min-h-[85vh] flex items-center justify-center py-10 px-4 sm:px-6">
      {/* Background Wedding Ambient Glow */}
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
            <ArrowLeft className="w-3.5 h-3.5 mr-1.5 transition-transform group-hover:-translate-x-0.5" />
            Kembali ke Beranda
          </button>
        )}

        {/* Card Login */}
        <div className="bg-white/95 backdrop-blur-md rounded-3xl p-6 sm:p-8 shadow-xl border border-[#EAE2D4]">
          {/* Booking Context Banner (FR-05 & FR-10) */}
          {(bookingPackageName || contextMessage || returnTo === 'booking') && (
            <div className="mb-6 p-4 rounded-2xl bg-amber-50/90 border border-amber-200/80 text-amber-900 flex items-start space-x-3">
              <CalendarCheck className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div className="text-xs">
                <span className="font-bold block text-amber-950">
                  Lanjutkan Pengajuan Booking
                </span>
                <p className="text-amber-800/90 mt-0.5">
                  {contextMessage || `Silakan masuk untuk melanjutkan booking ${bookingPackageName ? `Paket ${bookingPackageName}` : 'paket pilihan Anda'}. Data pesanan akan otomatis terhubung ke akun Anda.`}
                </p>
              </div>
            </div>
          )}

          {/* Header */}
          <div className="text-center mb-6">
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold mb-3">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>Portal Calon Pengantin</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900">
              Selamat Datang
            </h1>
            <p className="text-xs text-slate-500 mt-1.5">
              Masuk ke akun Anda untuk memantau progres persiapan dan negosiasi pernikahan.
            </p>
          </div>

          {/* Alert Error / Success */}
          {errorMsg && (
            <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex items-start space-x-2 text-rose-800 text-xs animate-shake">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-4 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start space-x-2 text-emerald-800 text-xs">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Tombol Google OAuth */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={isGoogleLoading || isSubmitting}
            className="w-full mb-4 py-2.5 px-4 rounded-xl border border-slate-300 hover:border-slate-400 bg-white text-slate-700 font-semibold text-xs transition-all flex items-center justify-center space-x-2 hover:bg-slate-50 disabled:opacity-60 shadow-sm"
          >
            {isGoogleLoading ? (
              <Loader2 className="w-4 h-4 animate-spin text-slate-600" />
            ) : (
              <svg className="w-4 h-4" viewBox="0 0 24 24">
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
            )}
            <span>Masuk dengan Google</span>
          </button>

          {/* Pembatas Atau */}
          <div className="relative my-4 flex items-center justify-center">
            <div className="border-t border-[#EAE2D4] w-full" />
            <span className="bg-white px-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider relative">
              atau gunakan email
            </span>
          </div>

          {/* Form Login Email & Password */}
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Alamat Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                <input
                  type="email"
                  required
                  placeholder="nama@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-400 text-xs transition"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Kata Sandi
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setResetEmail(email);
                    setShowForgotPassword(true);
                  }}
                  className="text-[11px] font-medium text-amber-700 hover:underline"
                >
                  Lupa sandi?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="Masukkan kata sandi"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-400 text-xs transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-600 transition"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || isGoogleLoading}
              className="w-full mt-2 py-3 px-4 rounded-xl bg-gradient-to-r from-[#D8B26E] via-[#C8A23A] to-[#B38E2C] text-[#0B1325] font-bold text-xs uppercase tracking-wider hover:brightness-105 shadow-md hover:shadow-lg transition flex items-center justify-center space-x-2 disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#0B1325]" />
                  <span>Memverifikasi...</span>
                </>
              ) : (
                <>
                  <span>Masuk ke Akun</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Tautan Daftar */}
          <div className="mt-5 text-center text-xs text-slate-500">
            Belum memiliki akun calon pengantin?{' '}
            <button
              type="button"
              onClick={() => onNavigate ? onNavigate('register', { returnTo }) : null}
              className="font-bold text-amber-700 hover:underline"
            >
              Daftar Sekarang
            </button>
          </div>

          {/* Tautan Khusus Staf */}
          <div className="mt-6 pt-4 border-t border-[#EAE2D4] text-center">
            <span className="text-[11px] text-slate-400 block mb-1">
              Bukan Calon Pengantin?
            </span>
            <button
              type="button"
              onClick={() => onNavigate ? onNavigate('staff-login') : null}
              className="inline-flex items-center space-x-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 transition"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
              <span>Masuk via Portal Staf & Kemitraan</span>
            </button>
          </div>
        </div>

        {/* Modal Reset Password */}
        {showForgotPassword && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-fade-in">
            <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-sm w-full shadow-2xl border border-[#EAE2D4] space-y-4">
              <h3 className="text-lg font-serif font-bold text-slate-900">
                Atur Ulang Kata Sandi
              </h3>
              <p className="text-xs text-slate-500">
                Masukkan email akun Anda. Kami akan mengirimkan tautan untuk mengatur ulang kata sandi ke kotak masuk Anda.
              </p>

              {resetStatus.msg && (
                <div
                  className={`p-3 rounded-xl text-xs flex items-start space-x-2 ${
                    resetStatus.isError
                      ? 'bg-rose-50 border border-rose-200 text-rose-800'
                      : 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                  }`}
                >
                  {resetStatus.isError ? (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                  )}
                  <span>{resetStatus.msg}</span>
                </div>
              )}

              <form onSubmit={handleResetPasswordSubmit} className="space-y-3">
                <input
                  type="email"
                  required
                  placeholder="nama@email.com"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-amber-400"
                />

                <div className="flex space-x-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowForgotPassword(false);
                      setResetStatus({ loading: false, msg: '', isError: false });
                    }}
                    className="flex-1 py-2 px-3 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={resetStatus.loading}
                    className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] text-xs font-bold hover:brightness-105 transition disabled:opacity-60 flex items-center justify-center space-x-1"
                  >
                    {resetStatus.loading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <span>Kirim Tautan</span>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Footer Brand */}
        <p className="mt-6 text-center text-[11px] text-slate-400 flex items-center justify-center space-x-1">
          <span>Semoga Bridal • Kupang, Nusa Tenggara Timur</span>
          <Heart className="w-3 h-3 text-rose-400 fill-rose-400 inline" />
        </p>
      </div>
    </div>
  );
}
