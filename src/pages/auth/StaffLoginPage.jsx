import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Shield,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Crown,
  Building2,
  Users
} from 'lucide-react';

/**
 * StaffLoginPage — Portal Staf Semoga Bridal (FR-07)
 * Halaman login khusus untuk Admin, Pemilik (Owner), dan Vendor Mitra.
 * - Tidak ada tombol Google OAuth.
 * - Tidak ada tautan pendaftaran.
 * - Validasi peran dari database: hanya 'admin', 'owner', 'vendor' yang lolos.
 * - Akun 'customer' yang mencoba masuk ditolak dengan pesan eksplisit.
 */
export default function StaffLoginPage({ onNavigate, contextMessage, initialEmail = '' }) {
  const { signInWithEmail, signInWithGoogle } = useAuth();

  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleGoogleStaffLogin = async () => {
    setErrorMsg('');
    setIsGoogleLoading(true);
    try {
      await signInWithGoogle('vendor-portal');
    } catch (err) {
      setErrorMsg(err.message || 'Gagal masuk dengan Google.');
      setIsGoogleLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!email.trim() || !password.trim()) {
      setErrorMsg('Alamat email dan kata sandi wajib diisi.');
      return;
    }

    setIsSubmitting(true);

    try {
      await signInWithEmail(email.trim(), password.trim());
      // signInWithEmail sudah await loadUserData → role sudah ter-set di AuthContext
      // Gunakan delay minimal agar React commit state sebelum navigasi
      setSuccessMsg('Verifikasi kredensial berhasil. Menyiapkan dasbor...');

      setTimeout(() => {
        if (onNavigate) {
          onNavigate('staff-redirect');
        }
      }, 400);
    } catch (err) {
      console.error('[StaffLoginPage] Error:', err);

      let userFacingMsg = err.message || 'Kredensial tidak valid.';

      // Pesan khusus jika akun ditemukan tapi peran bukan staf
      if (err.message?.includes('customer') || err.message?.includes('pelanggan')) {
        userFacingMsg =
          'Akun ini terdaftar sebagai Pelanggan, bukan Staf. Silakan masuk melalui halaman login pelanggan.';
      }

      setErrorMsg(userFacingMsg);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-[85vh] flex items-center justify-center py-10 px-4 sm:px-6">
      {/* Background — Nuansa gelap premium */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-24 left-1/4 w-96 h-96 bg-slate-700/20 rounded-full blur-3xl" />
        <div className="absolute top-1/2 right-0 w-72 h-72 bg-amber-900/15 rounded-full blur-3xl" />
        <div className="absolute -bottom-20 left-0 w-80 h-80 bg-slate-800/20 rounded-full blur-3xl" />
      </div>

      <div className="relative max-w-md w-full">
        {/* Tombol Kembali */}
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

        {/* Card */}
        <div className="bg-[#0B1325] rounded-3xl p-6 sm:p-8 shadow-2xl border border-[#2B3B5C]">
          {/* Header */}
          <div className="text-center mb-6">
            <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center">
              <Shield className="w-7 h-7 text-amber-400" />
            </div>
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-amber-900/40 text-amber-300 text-xs font-bold mb-3 border border-amber-700/50">
              <span>Portal Staf & Mitra — Khusus</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white">
              Semoga Bridal
            </h1>
            <p className="text-xs text-slate-400 mt-1.5 max-w-xs mx-auto">
              Halaman ini khusus untuk Tim Manajemen, Admin, dan Mitra Vendor terdaftar. Akun pelanggan tidak dapat masuk di sini.
            </p>
          </div>

          {/* Badge Peran */}
          <div className="grid grid-cols-3 gap-2 mb-6">
            {[
              { icon: Building2, label: 'Admin', desc: 'Portal Admin', defaultEmail: 'admin@semogabridal.com' },
              { icon: Crown, label: 'Pemilik', desc: 'Executive', defaultEmail: 'semogabridalowner@gmail.com' },
              { icon: Users, label: 'Vendor', desc: 'Portal Mitra', defaultEmail: 'hendriktonak716@gmail.com' }
            ].map(({ icon: Icon, label, desc, defaultEmail }) => (
              <button
                type="button"
                key={label}
                onClick={() => {
                  if (defaultEmail) {
                    setEmail(defaultEmail);
                    setErrorMsg('');
                  }
                }}
                className={`flex flex-col items-center p-2.5 rounded-xl border text-center transition cursor-pointer ${
                  email === defaultEmail
                    ? 'bg-amber-400/20 border-amber-400 text-amber-300 shadow-sm'
                    : 'bg-[#111E38] border-[#2B3B5C] hover:border-slate-500'
                }`}
                title={defaultEmail ? `Klik untuk mengisi email ${label}` : undefined}
              >
                <Icon className={`w-4 h-4 mb-1 ${email === defaultEmail ? 'text-amber-300' : 'text-amber-400'}`} />
                <span className="text-[11px] font-bold text-white">{label}</span>
                <span className="text-[9px] text-slate-400">{desc}</span>
              </button>
            ))}
          </div>

          {/* Context Message (misal tautan khusus mitra vendor) */}
          {contextMessage && !errorMsg && !successMsg && (
            <div className="mb-4 p-3.5 rounded-2xl bg-indigo-950/70 border border-indigo-700/60 flex items-start space-x-2 text-indigo-200 text-xs shadow-inner">
              <Users className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
              <span>{contextMessage}</span>
            </div>
          )}

          {/* Alert */}
          {errorMsg && (
            <div className="mb-4 p-3.5 rounded-2xl bg-rose-900/50 border border-rose-700/60 flex items-start space-x-2 text-rose-300 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-4 p-3.5 rounded-2xl bg-emerald-900/40 border border-emerald-700/50 flex items-start space-x-2 text-emerald-300 text-xs">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Email Staf / Mitra
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
                <input
                  type="email"
                  required
                  placeholder="admin@semogabridal.com atau hendriktonak716@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#111E38] border border-[#2B3B5C] text-white placeholder-slate-600 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#111E38] border border-[#2B3B5C] text-white placeholder-slate-600 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3 text-slate-500 hover:text-slate-300 transition"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full mt-2 py-3 px-4 rounded-xl bg-gradient-to-r from-[#D8B26E] via-[#C8A23A] to-[#B38E2C] text-[#0B1325] font-bold text-xs uppercase tracking-wider hover:brightness-105 shadow-lg transition flex items-center justify-center space-x-2 disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memverifikasi Akses Staf...</span>
                </>
              ) : (
                <>
                  <span>Masuk ke Area Staf</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Opsi Login Google untuk Mitra Vendor Resmi (hendriktonak716@gmail.com) */}
          <div className="mt-4 pt-4 border-t border-[#2B3B5C] space-y-2.5">
            <button
              type="button"
              onClick={handleGoogleStaffLogin}
              disabled={isGoogleLoading || isSubmitting}
              className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs shadow transition flex items-center justify-center space-x-2 disabled:opacity-60"
            >
              {isGoogleLoading ? (
                <Loader2 className="w-4 h-4 animate-spin text-slate-700" />
              ) : (
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
              )}
              <span>Masuk Google (Akun Vendor / Staf)</span>
            </button>
          </div>

          {/* Pemisah — link ke login pelanggan */}
          <div className="mt-6 pt-5 border-t border-[#2B3B5C] text-center">
            <p className="text-xs text-slate-500">
              Calon Pengantin?{' '}
              <button
                type="button"
                onClick={() => onNavigate ? onNavigate('login') : null}
                className="font-semibold text-amber-400 hover:text-amber-300 transition"
              >
                Masuk via Portal Pelanggan
              </button>
            </p>
          </div>
        </div>

        {/* Footer */}
        <p className="mt-5 text-center text-[11px] text-slate-500">
          Semoga Bridal — Sistem Manajemen Internal
        </p>
      </div>
    </div>
  );
}
