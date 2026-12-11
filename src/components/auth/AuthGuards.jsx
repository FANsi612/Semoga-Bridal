import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { ShieldAlert, Lock, ArrowRight, Loader2, Home, UserCheck, Shield } from 'lucide-react';

/**
 * RequireAuth Guard
 * Melindungi rute yang wajib login (misal: booking, pesanan saya, negosiasi, pembayaran).
 * Menampilkan loading animasi bertema wedding selama pengecekan sesi.
 * Mengarahkan tamu ke halaman login dengan returnTo dan pesan kontekstual.
 */
export function RequireAuth({ children, returnTo, message, onNavigate }) {
  const { isAuthenticated, isLoading, isGuest } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-[55vh] flex flex-col items-center justify-center p-8 text-center animate-fade-in">
        <div className="relative mb-4">
          <div className="w-14 h-14 rounded-full border-4 border-amber-200 border-t-amber-600 animate-spin" />
          <div className="absolute inset-0 flex items-center justify-center">
            <Lock className="w-5 h-5 text-amber-600/70" />
          </div>
        </div>
        <h3 className="text-lg font-serif font-bold text-slate-800">
          Memeriksa Sesi Semoga Bridal
        </h3>
        <p className="text-xs text-slate-500 mt-1 max-w-sm">
          Menyiapkan data keamanan dan memvalidasi kredensial Anda...
        </p>
      </div>
    );
  }

  if (isGuest || !isAuthenticated) {
    return (
      <div className="max-w-md mx-auto my-12 p-8 bg-white border border-[#EAE2D4] rounded-3xl shadow-xl text-center space-y-6 animate-fade-in">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-200/60 shadow-sm">
          <Lock className="w-8 h-8" />
        </div>
        
        <div className="space-y-2">
          <span className="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold tracking-wider uppercase">
            Autentikasi Diperlukan
          </span>
          <h2 className="text-xl font-serif font-bold text-slate-900">
            Masuk untuk Melanjutkan
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            {message || 'Halaman ini memerlukan akun Semoga Bridal aktif. Silakan masuk atau daftar terlebih dahulu agar data pesanan Anda tersimpan aman.'}
          </p>
        </div>

        <div className="space-y-3 pt-2">
          <button
            onClick={() => {
              if (onNavigate) {
                onNavigate('login', { returnTo, message });
              } else {
                window.location.href = `/?returnTo=${encodeURIComponent(returnTo || 'home')}`;
              }
            }}
            className="w-full py-3 px-5 rounded-2xl bg-gradient-to-r from-[#D8B26E] via-[#C8A23A] to-[#B38E2C] text-[#0B1325] font-bold text-xs uppercase tracking-wider hover:brightness-105 shadow-md transition flex items-center justify-center space-x-2"
          >
            <span>Masuk Sekarang</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            onClick={() => onNavigate ? onNavigate('register', { returnTo }) : null}
            className="w-full py-2.5 px-4 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 font-bold text-xs transition"
          >
            Belum Punya Akun? Daftar Disini
          </button>
        </div>
      </div>
    );
  }

  return children;
}

/**
 * RequireRole Guard
 * Melindungi rute berdasarkan peran spesifik (admin, owner, vendor).
 * Menolak pengguna yang tidak memiliki peran yang diizinkan (403 Akses Dibatasi).
 */
export function RequireRole({ allowedRoles = [], children, onNavigate }) {
  const { role, isAuthenticated, isLoading, isGuest } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-[55vh] flex flex-col items-center justify-center p-8 text-center animate-fade-in">
        <div className="w-12 h-12 rounded-full border-4 border-amber-200 border-t-amber-600 animate-spin mb-4" />
        <h3 className="text-base font-serif font-bold text-slate-800">
          Memvalidasi Hak Akses...
        </h3>
      </div>
    );
  }

  if (isGuest || !isAuthenticated) {
    // Rute staf membutuhkan Staff Login
    const isStaffRoute = allowedRoles.some((r) => ['admin', 'owner', 'vendor'].includes(r));
    return (
      <div className="max-w-md mx-auto my-12 p-8 bg-white border border-rose-200 rounded-3xl shadow-xl text-center space-y-6 animate-fade-in">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-200 shadow-sm">
          <Shield className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <span className="inline-block px-3 py-1 rounded-full bg-rose-100 text-rose-800 text-[11px] font-bold uppercase tracking-wider">
            Area Terbatas
          </span>
          <h2 className="text-xl font-serif font-bold text-slate-900">
            Akses Memerlukan Kredensial Staf
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Halaman ini khusus untuk manajemen Semoga Bridal ({allowedRoles.join(', ')}). Silakan masuk melalui Portal Staf resmi.
          </p>
        </div>
        <button
          onClick={() => onNavigate ? onNavigate(isStaffRoute ? 'staff-login' : 'login') : null}
          className="w-full py-3 px-5 rounded-2xl bg-[#0B1325] text-amber-300 hover:bg-[#162A45] font-bold text-xs uppercase tracking-wider shadow-md transition"
        >
          Masuk ke Portal Staf
        </button>
      </div>
    );
  }

  if (!allowedRoles.includes(role)) {
    return (
      <div className="max-w-lg mx-auto my-14 p-8 sm:p-10 bg-white border border-rose-200 rounded-3xl shadow-xl text-center space-y-6 animate-fade-in">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-200">
          <ShieldAlert className="w-9 h-9" />
        </div>
        
        <div className="space-y-2">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-rose-100 text-rose-800 text-xs font-bold">
            <span>Akses Ditolak (403 Forbidden)</span>
          </div>
          <h2 className="text-2xl font-serif font-bold text-slate-900">
            Anda Tidak Memiliki Izin
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Akun Anda terdaftar dengan peran <strong className="font-bold uppercase text-slate-900">[{role || 'Customer'}]</strong>. Halaman ini hanya dapat diakses oleh pengguna dengan hak akses: <strong className="text-rose-700">{allowedRoles.join(', ')}</strong>.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#EAE2D4] text-xs text-slate-600 text-left">
          <div className="flex items-center space-x-2 text-slate-800 font-bold mb-1">
            <UserCheck className="w-4 h-4 text-emerald-600" />
            <span>Pemberitahuan Keamanan:</span>
          </div>
          <p className="text-[11px] text-slate-500">
            Perubahan hak akses sistem hanya dapat dilakukan oleh Pemilik Semoga Bridal melalui database terpusat.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            onClick={() => onNavigate ? onNavigate('home') : null}
            className="flex-1 py-2.5 px-4 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 font-bold text-xs transition flex items-center justify-center space-x-2"
          >
            <Home className="w-4 h-4" />
            <span>Kembali ke Beranda</span>
          </button>

          {role === 'customer' && (
            <button
              onClick={() => onNavigate ? onNavigate('booking-saya') : null}
              className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] font-bold text-xs hover:brightness-105 transition"
            >
              Lihat Pesanan Saya
            </button>
          )}

          {role === 'admin' && (
            <button
              onClick={() => onNavigate ? onNavigate('admin-dashboard') : null}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#0B1325] text-amber-300 hover:bg-[#162A45] font-bold text-xs transition"
            >
              Portal Admin
            </button>
          )}

          {role === 'owner' && (
            <button
              onClick={() => onNavigate ? onNavigate('executive') : null}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#0B1325] text-amber-300 hover:bg-[#162A45] font-bold text-xs transition"
            >
              Dashboard Executive
            </button>
          )}

          {role === 'vendor' && (
            <button
              onClick={() => onNavigate ? onNavigate('vendor-portal') : null}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#0B1325] text-amber-300 hover:bg-[#162A45] font-bold text-xs transition"
            >
              Portal Vendor
            </button>
          )}
        </div>
      </div>
    );
  }

  return children;
}
