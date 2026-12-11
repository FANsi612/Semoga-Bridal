import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Menu,
  X,
  Lock,
  Crown,
  LogOut,
  User,
  ChevronDown,
  ClipboardList,
  Building2,
  Users
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function Header({ currentPath, onNavigate }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef(null);

  const { isAuthenticated, isGuest, isLoading, profile, role, isAdmin, isOwner, isVendor, isCustomer, signOut } = useAuth();

  // Tutup account menu saat klik di luar
  useEffect(() => {
    const handler = (e) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target)) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const publicNavItems = [
    { id: 'home', label: 'Beranda' },
    { id: 'packages', label: 'Katalog Paket' },
    { id: 'services', label: 'Layanan Acara' },
    { id: 'gallery', label: 'Inspirasi Visual' },
    { id: 'about', label: 'Tentang' },
  ];

  const handleNav = (id, params) => {
    onNavigate(id, params);
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = async () => {
    await signOut();
    handleNav('home');
  };

  // ── Right-action buttons berdasarkan role ──────────────────────────────────
  const renderDesktopActions = () => {
    if (isLoading) {
      return (
        <div className="w-7 h-7 rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
      );
    }

    // TAMU (tidak login)
    if (isGuest || !isAuthenticated) {
      return (
        <>
          <button
            onClick={() => handleNav('login')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold tracking-wide transition border ${
              currentPath === 'login'
                ? 'bg-amber-50 text-amber-900 border-amber-300'
                : 'bg-white text-slate-700 border-slate-300 hover:border-slate-400 hover:bg-slate-50'
            }`}
          >
            Masuk
          </button>
          <button
            onClick={() => handleNav('register')}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] font-bold text-xs uppercase tracking-wider hover:brightness-105 shadow-sm transition"
          >
            Daftar
          </button>
        </>
      );
    }

    // OWNER (pemilik)
    if (isOwner) {
      return (
        <>
          <button
            onClick={() => handleNav('executive')}
            className={`px-3 py-2 rounded-xl text-xs font-bold tracking-wide transition flex items-center space-x-1.5 border ${
              currentPath === 'executive'
                ? 'bg-amber-400 text-[#0B1325] border-amber-500 shadow-sm'
                : 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
            }`}
          >
            <Crown className="w-3.5 h-3.5 text-amber-700" />
            <span>Executive</span>
          </button>
          <button
            onClick={() => handleNav('admin-dashboard')}
            className={`px-3 py-2 rounded-xl text-xs font-bold tracking-wide transition flex items-center space-x-1.5 border ${
              currentPath === 'admin-dashboard'
                ? 'bg-[#0B1325] text-amber-300 border-[#0B1325]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Portal Admin</span>
          </button>
          <AccountDropdown
            profile={profile}
            accountMenuOpen={accountMenuOpen}
            setAccountMenuOpen={setAccountMenuOpen}
            accountMenuRef={accountMenuRef}
            handleLogout={handleLogout}
          />
        </>
      );
    }

    // ADMIN
    if (isAdmin) {
      return (
        <>
          <button
            onClick={() => handleNav('admin-dashboard')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold tracking-wide transition flex items-center space-x-1.5 border ${
              currentPath === 'admin-dashboard'
                ? 'bg-[#0B1325] text-amber-300 border-[#0B1325] shadow-sm'
                : 'bg-white text-slate-700 border-slate-300 hover:border-slate-400 hover:bg-slate-50'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Portal Admin</span>
          </button>
          <AccountDropdown
            profile={profile}
            accountMenuOpen={accountMenuOpen}
            setAccountMenuOpen={setAccountMenuOpen}
            accountMenuRef={accountMenuRef}
            handleLogout={handleLogout}
          />
        </>
      );
    }

    // VENDOR
    if (isVendor) {
      return (
        <>
          <button
            onClick={() => handleNav('vendor-portal')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold tracking-wide transition flex items-center space-x-1.5 border ${
              currentPath === 'vendor-portal'
                ? 'bg-[#0B1325] text-amber-300 border-[#0B1325] shadow-sm'
                : 'bg-white text-slate-700 border-slate-300 hover:border-slate-400 hover:bg-slate-50'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Portal Vendor</span>
          </button>
          <AccountDropdown
            profile={profile}
            accountMenuOpen={accountMenuOpen}
            setAccountMenuOpen={setAccountMenuOpen}
            accountMenuRef={accountMenuRef}
            handleLogout={handleLogout}
          />
        </>
      );
    }

    // CUSTOMER (pelanggan)
    return (
      <>
        <button
          onClick={() => handleNav('booking-saya')}
          className={`px-3 py-2 rounded-xl text-xs font-semibold tracking-wide transition border ${
            ['booking-saya', 'negosiasi', 'pembayaran'].includes(currentPath)
              ? 'bg-amber-100 text-amber-900 border-amber-300 font-bold shadow-sm'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <span className="flex items-center space-x-1.5">
            <ClipboardList className="w-3.5 h-3.5" />
            <span>Pesanan Saya</span>
          </span>
        </button>
        <AccountDropdown
          profile={profile}
          accountMenuOpen={accountMenuOpen}
          setAccountMenuOpen={setAccountMenuOpen}
          accountMenuRef={accountMenuRef}
          handleLogout={handleLogout}
        />
      </>
    );
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-[#EAE2D4]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20 gap-3">

          {/* Logo */}
          <div
            onClick={() => handleNav('home')}
            className="flex items-center space-x-2.5 sm:space-x-3 cursor-pointer group shrink-0"
          >
            <img
              src="/logo-semoga-bridal.jpg"
              alt="Semoga Bridal"
              className="h-10 sm:h-12 w-auto object-contain group-hover:scale-105 transition-transform duration-300 shrink-0 drop-shadow-sm"
              style={{ maxHeight: '48px' }}
            />
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center space-x-6 xl:space-x-8">
            {publicNavItems.map((item) => {
              const isActive = currentPath === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNav(item.id)}
                  className={`text-xs font-semibold tracking-wider uppercase transition-colors relative py-2 whitespace-nowrap ${
                    isActive
                      ? 'text-[#0B1325] font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber-600 rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Desktop Right Actions */}
          <div className="hidden md:flex items-center space-x-2 lg:space-x-3 shrink-0">
            {renderDesktopActions()}
          </div>

          {/* Mobile & Tablet Menu Toggle */}
          <div className="flex lg:hidden items-center space-x-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 border border-[#EAE2D4]/80 bg-white/80 transition"
              aria-label="Buka Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile & Tablet Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#EAE2D4] bg-white px-4 pt-3 pb-24 md:pb-6 space-y-3 animate-fade-in shadow-xl max-h-[calc(100vh-4rem)] overflow-y-auto">
          {/* Nav Items */}
          <nav className="flex flex-col space-y-1">
            {publicNavItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`text-left px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition ${
                  currentPath === item.id
                    ? 'bg-[#FAF8F5] text-amber-800 border-l-4 border-amber-600 font-extrabold'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Mobile Auth Actions */}
          <div className="pt-3 border-t border-[#EAE2D4] flex flex-col space-y-2">
            {isLoading ? (
              <div className="flex justify-center py-2">
                <div className="w-6 h-6 rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
              </div>
            ) : isGuest || !isAuthenticated ? (
              <>
                <button
                  onClick={() => handleNav('login')}
                  className="w-full py-2.5 px-4 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold flex items-center justify-center space-x-2"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Masuk</span>
                </button>
                <button
                  onClick={() => handleNav('register')}
                  className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] text-xs font-bold"
                >
                  Daftar Akun Calon Pengantin
                </button>
              </>
            ) : (
              <>
                {/* Info Akun */}
                <div className="px-4 py-2.5 rounded-xl bg-[#FAF8F5] border border-[#EAE2D4] text-xs text-slate-700">
                  <p className="font-bold">{profile?.full_name || 'Pengguna'}</p>
                  <p className="text-slate-500 capitalize">{role}</p>
                </div>

                {/* Aksi berdasarkan peran */}
                {isCustomer && (
                  <button
                    onClick={() => handleNav('booking-saya')}
                    className="w-full py-2.5 px-4 rounded-xl bg-amber-50 text-amber-900 border border-amber-300 text-xs font-bold flex items-center space-x-2"
                  >
                    <ClipboardList className="w-4 h-4" />
                    <span>Pesanan Saya</span>
                  </button>
                )}

                {isVendor && (
                  <button
                    onClick={() => handleNav('vendor-portal')}
                    className="w-full py-2.5 px-4 rounded-xl bg-slate-800 text-amber-300 text-xs font-bold flex items-center space-x-2"
                  >
                    <Users className="w-4 h-4" />
                    <span>Portal Vendor</span>
                  </button>
                )}

                {(isAdmin || isOwner) && (
                  <button
                    onClick={() => handleNav('admin-dashboard')}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#0B1325] text-amber-300 text-xs font-bold flex items-center space-x-2"
                  >
                    <Lock className="w-4 h-4" />
                    <span>Portal Admin</span>
                  </button>
                )}

                {isOwner && (
                  <button
                    onClick={() => handleNav('executive')}
                    className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-100 to-amber-200 text-amber-950 border border-amber-300 text-xs font-bold flex items-center space-x-2"
                  >
                    <Crown className="w-4 h-4 text-amber-700" />
                    <span>Dashboard Executive</span>
                  </button>
                )}

                {/* Keluar */}
                <button
                  onClick={handleLogout}
                  className="w-full py-2.5 px-4 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold flex items-center justify-center space-x-2"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Keluar dari Akun</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

// ── Komponen Account Dropdown Reusable ────────────────────────────────────────
function AccountDropdown({ profile, accountMenuOpen, setAccountMenuOpen, accountMenuRef, handleLogout }) {
  return (
    <div className="relative" ref={accountMenuRef}>
      <button
        onClick={() => setAccountMenuOpen(!accountMenuOpen)}
        className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 transition text-xs font-bold text-slate-700"
      >
        <div className="w-5 h-5 rounded-full bg-amber-400 text-[#0B1325] flex items-center justify-center font-extrabold text-[10px]">
          {(profile?.full_name || 'U').charAt(0).toUpperCase()}
        </div>
        <span className="hidden lg:inline max-w-[100px] truncate">
          {profile?.full_name || 'Akun'}
        </span>
        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${accountMenuOpen ? 'rotate-180' : ''}`} />
      </button>

      {accountMenuOpen && (
        <div className="absolute right-0 top-full mt-1.5 w-52 bg-white border border-[#EAE2D4] rounded-2xl shadow-xl z-50 overflow-hidden animate-fade-in">
          <div className="px-4 py-3 border-b border-[#EAE2D4]">
            <p className="text-xs font-bold text-slate-900 truncate">
              {profile?.full_name || 'Pengguna'}
            </p>
            <p className="text-[11px] text-slate-500 truncate">
              {profile?.phone || ''}
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center space-x-2 px-4 py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar dari Akun</span>
          </button>
        </div>
      )}
    </div>
  );
}
