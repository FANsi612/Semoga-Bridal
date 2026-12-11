import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  User,
  Mail,
  Lock,
  Phone,
  Eye,
  EyeOff,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Heart
} from 'lucide-react';

export default function RegisterPage({ onNavigate, returnTo = 'home' }) {
  const { signUpWithEmail, signInWithGoogle } = useAuth();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Validasi nomor telepon / WhatsApp (hanya angka)
  const validatePhone = (phoneNumber) => {
    const cleaned = phoneNumber.replace(/\D/g, '');
    const phoneRegex = /^(08|628)[0-9]{7,13}$/;
    return phoneRegex.test(cleaned);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!fullName.trim()) {
      setErrorMsg('Nama lengkap / nama pasangan wajib diisi.');
      return;
    }

    if (!phone.trim()) {
      setErrorMsg('Nomor WhatsApp wajib diisi untuk koordinasi pernikahan.');
      return;
    }

    if (!validatePhone(phone)) {
      setErrorMsg('Nomor WhatsApp tidak valid. Gunakan hanya angka, format: 08xxxxxxxxxx atau 628xxxxxxxxxx.');
      return;
    }

    if (!email.trim()) {
      setErrorMsg('Alamat email aktif wajib diisi.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Kata sandi minimal 6 karakter demi keamanan akun.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    setIsSubmitting(true);

    try {
      await signUpWithEmail({
        fullName: fullName.trim(),
        email: email.trim(),
        password: password.trim(),
        phone: phone.trim()
      });

      setSuccessMsg(
        'Pendaftaran berhasil! Akun Anda telah dibuat. Silakan periksa kotak masuk email Anda jika verifikasi diaktifkan, atau masuk langsung.'
      );

      setTimeout(() => {
        if (onNavigate) {
          const target = (returnTo === 'booking-saya') ? 'home' : (returnTo || 'home');
          onNavigate('login', { returnTo: target, message: 'Pendaftaran berhasil! Silakan masuk dengan akun baru Anda.' });
        }
      }, 1500);
    } catch (err) {
      console.error('[RegisterPage] Error:', err);
      setErrorMsg(err.message || 'Terjadi kesalahan saat pendaftaran. Silakan coba kembali.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignup = async () => {
    setErrorMsg('');
    setIsGoogleLoading(true);
    try {
      const target = (returnTo === 'booking-saya') ? 'home' : (returnTo || 'home');
      await signInWithGoogle(target);
    } catch (err) {
      console.error('[RegisterPage] Google OAuth Error:', err);
      setErrorMsg(err.message || 'Gagal mendaftar via Google. Silakan gunakan pendaftaran email.');
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="relative min-h-[85vh] flex items-center justify-center py-10 px-4 sm:px-6">
      {/* Background Ambient Glow */}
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

        {/* Card Pendaftaran */}
        <div className="bg-white/95 backdrop-blur-md rounded-3xl p-6 sm:p-8 shadow-xl border border-[#EAE2D4]">
          {/* Header */}
          <div className="text-center mb-6">
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold mb-3">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>Daftar Akun Calon Pengantin</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900">
              Mulai Perjalanan Anda
            </h1>
            <p className="text-xs text-slate-500 mt-1.5">
              Simpan paket impian, pantau negosiasi, dan kelola booking pernikahan Anda bersama Semoga Bridal Kupang.
            </p>
          </div>

          {/* Notifikasi Alert */}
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
            onClick={handleGoogleSignup}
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
            <span>Daftar Cepat dengan Google</span>
          </button>

          {/* Pembatas Atau */}
          <div className="relative my-4 flex items-center justify-center">
            <div className="border-t border-[#EAE2D4] w-full" />
            <span className="bg-white px-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider relative">
              atau via formulir
            </span>
          </div>

          {/* Formulir Pendaftaran */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {/* Nama Lengkap */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Lengkap / Nama Pasangan <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                <input
                  type="text"
                  required
                  placeholder="Misal: Abraham & Misel"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-400 text-xs transition"
                />
              </div>
            </div>

            {/* Nomor WhatsApp */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nomor WhatsApp <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                <input
                  type="tel"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  required
                  placeholder="081234567890"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-400 text-xs transition"
                />
              </div>
              <p className="text-[10px] text-slate-400 mt-1">
                Hanya angka. Digunakan untuk konfirmasi jadwal fitting, negosiasi, dan notifikasi booking.
              </p>
            </div>

            {/* Email */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Alamat Email <span className="text-rose-500">*</span>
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

            {/* Password */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kata Sandi <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="Minimal 6 karakter"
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

            {/* Konfirmasi Password */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Konfirmasi Kata Sandi <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="Ulangi kata sandi"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-400 text-xs transition"
                />
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting || isGoogleLoading}
              className="w-full mt-2 py-3 px-4 rounded-xl bg-gradient-to-r from-[#D8B26E] via-[#C8A23A] to-[#B38E2C] text-[#0B1325] font-bold text-xs uppercase tracking-wider hover:brightness-105 shadow-md hover:shadow-lg transition flex items-center justify-center space-x-2 disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#0B1325]" />
                  <span>Membuat Akun...</span>
                </>
              ) : (
                <>
                  <span>Daftar Akun Sekarang</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Tautan Masuk */}
          <div className="mt-5 text-center text-xs text-slate-500">
            Sudah memiliki akun?{' '}
            <button
              type="button"
              onClick={() => onNavigate ? onNavigate('login', { returnTo }) : null}
              className="font-bold text-amber-700 hover:underline"
            >
              Masuk Disini
            </button>
          </div>
        </div>

        {/* Footer Brand */}
        <p className="mt-6 text-center text-[11px] text-slate-400 flex items-center justify-center space-x-1">
          <span>Semoga Bridal • Kupang, Nusa Tenggara Timur</span>
          <Heart className="w-3 h-3 text-rose-400 fill-rose-400 inline" />
        </p>
      </div>
    </div>
  );
}
