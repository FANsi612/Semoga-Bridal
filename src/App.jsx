import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { useBridal } from './context/BridalContext';
import { catalogService } from './services/catalogService';
import Header from './components/layout/Header';
import Footer from './components/layout/Footer';
import MobileBottomNav from './components/layout/MobileBottomNav';
import { RequireAuth, RequireRole } from './components/auth/AuthGuards';

// Public Pages
import HomePage from './pages/HomePage';
import PackagesPage from './pages/PackagesPage';
import ServicesPage from './pages/ServicesPage';
import GalleryPage from './pages/GalleryPage';
import AboutPage from './pages/AboutPage';
import NotFoundPage from './pages/NotFoundPage';

// Auth Pages
import CustomerLoginPage from './pages/auth/CustomerLoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import StaffLoginPage from './pages/auth/StaffLoginPage';

// Admin
import AdminDashboardPage from './pages/admin/AdminDashboardPage';

// Pelanggan Views
import BookingKustomisasi from './views/Pelanggan/BookingKustomisasi';
import BookingSaya from './views/Pelanggan/BookingSaya';
import NegosiasiPelanggan from './views/Pelanggan/NegosiasiPelanggan';
import PembayaranPelanggan from './views/Pelanggan/PembayaranPelanggan';

// Public Catalog Modal
import PaketDetailPublicModal from './views/KatalogPublik/PaketDetailPublicModal';

// Pemilik / Owner
import LaporanKeuangan from './views/Pemilik/LaporanKeuangan';

// Vendor
import VendorPortalPage from './pages/vendor/VendorPortalPage';
import VendorMagicDashboard from './views/Vendor/VendorMagicDashboard';

/**
 * AppInner — komponen utama yang sudah dalam AuthProvider context.
 * Semua logika routing dan state navigasi ada di sini.
 */
function AppInner() {
  const { user, customer, isAuthenticated, isLoading, role, isAdmin, isOwner, isVendor, isCustomer, signOut } = useAuth();
  const { refreshBookings } = useBridal();

  // ── Routing State ──────────────────────────────────────────────────────────
  const [currentPath, setCurrentPath] = useState('home');
  const [routeParams, setRouteParams] = useState({});

  // Preselected package untuk booking form
  const [selectedBookingPackageId, setSelectedBookingPackageId] = useState('gold');

  // Package detail modal (public)
  const [activeModalPackage, setActiveModalPackage] = useState(null);

  // ── Admin auth state (untuk backwards compat dengan AdminDashboardPage) ────
  // Peran sebenarnya dari AuthContext; flag ini hanya untuk menghindari
  // refactor besar di AdminDashboardPage yang sudah berjalan
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);

  useEffect(() => {
    if (!isLoading) {
      setIsAdminAuthenticated(isAdmin || isOwner);
    }
  }, [isAdmin, isOwner, isLoading]);

  // PRD UC-05: Handle portal=vendor, token, and returnTo from URL on initial load
  const initialParamsRef = React.useRef(
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null
  );

  useEffect(() => {
    if (isLoading || !initialParamsRef.current) return;

    const params = initialParamsRef.current;
    const portal = params.get('portal');
    const token = params.get('token');
    const returnTo = params.get('returnTo');
    const vendorAkses = params.get('vendor-akses');

    // PRD UC-08: Handle Vendor Magic Link (?vendor-akses=1&token=xxx atau ?portal=vendor&token=xxx) - TANPA LOGIN
    if (vendorAkses === '1' || params.has('vendor-akses') || (portal === 'vendor' && token)) {
      initialParamsRef.current = null;
      setCurrentPath('vendor-magic');
      setRouteParams({ token });
      return;
    }

    if (portal === 'vendor' || token) {
      initialParamsRef.current = null;
      if (typeof window !== 'undefined') {
        window.history.replaceState({}, document.title, window.location.pathname);
      }
      if (isAuthenticated && (isVendor || isAdmin || isOwner)) {
        setCurrentPath('vendor-portal');
        setRouteParams({ token });
      } else if (token) {
        setCurrentPath('vendor-magic');
        setRouteParams({ token });
      } else {
        setCurrentPath('staff-login');
        setRouteParams({
          message: 'Tautan Akses Khusus Mitra Vendor: Silakan masuk menggunakan kredensial akun vendor Anda.',
          token,
          portal: 'vendor'
        });
      }
      return;
    }

    if (returnTo) {
      initialParamsRef.current = null;
      if (typeof window !== 'undefined') {
        window.history.replaceState({}, document.title, window.location.pathname);
      }
      if (isVendor && (returnTo === 'home' || returnTo === 'booking-saya' || returnTo === 'vendor-portal')) {
        setCurrentPath('vendor-portal');
      } else if (isOwner && (returnTo === 'home' || returnTo === 'executive')) {
        setCurrentPath('executive');
      } else if (isAdmin && (returnTo === 'home' || returnTo === 'admin-dashboard')) {
        setCurrentPath('admin-dashboard');
      } else if (returnTo !== 'home' && returnTo !== 'booking-saya') {
        handleNavigate(returnTo);
      } else {
        setCurrentPath('home');
      }
    }
  }, [isLoading, isAuthenticated, isVendor, isAdmin, isOwner]);

  // Auto-arahkan pengguna Vendor yang baru login (Google OAuth / Email) dari halaman login/home langsung ke Portal Vendor
  useEffect(() => {
    if (!isLoading && isAuthenticated && isVendor && (currentPath === 'login' || currentPath === 'staff-login')) {
      setCurrentPath('vendor-portal');
      setRouteParams({});
    }
  }, [isLoading, isAuthenticated, isVendor, currentPath]);

  // PRD 3.B.1: Refresh bookings saat status autentikasi berubah agar tidak terjadi kebocoran data
  useEffect(() => {
    if (!isLoading && refreshBookings) {
      refreshBookings();
    }
  }, [user?.id, customer?.id, role, isLoading]);

  // ── Navigasi ───────────────────────────────────────────────────────────────
  const handleNavigate = (path, params = {}) => {
    if (params?.packageId) {
      setSelectedBookingPackageId(params.packageId);
    }

    // staff-redirect: setelah login, arahkan berdasarkan peran
    // - Owner   → Executive Dashboard
    // - Admin   → Admin Dashboard
    // - Vendor  → Vendor Portal
    // - Customer→ returnTo (dari params) atau 'home'
    if (path === 'staff-redirect') {
      if (isOwner) {
        setCurrentPath('executive');
      } else if (isAdmin) {
        setCurrentPath('admin-dashboard');
      } else if (isVendor) {
        setCurrentPath('vendor-portal');
      } else {
        // Customer: hormati returnTo yang dikirim dari CustomerLoginPage
        setCurrentPath(params?.returnTo || 'home');
      }
      setRouteParams({});
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setCurrentPath(path);
    setRouteParams(params);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = async () => {
    await signOut();
    setIsAdminAuthenticated(false);
    setCurrentPath('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ── Render View ────────────────────────────────────────────────────────────
  const renderCurrentView = () => {
    switch (currentPath) {

      // ── HALAMAN PUBLIK ──────────────────────────────────────────────────
      case 'home':
        return (
          <HomePage
            onNavigate={handleNavigate}
            onSelectPackage={(pkg) => setActiveModalPackage(pkg)}
          />
        );

      case 'packages':
        return (
          <PackagesPage
            onNavigate={handleNavigate}
            onSelectPackage={(pkg) => setActiveModalPackage(pkg)}
          />
        );

      case 'services':
        return <ServicesPage />;

      case 'gallery':
        return <GalleryPage />;

      case 'about':
        return <AboutPage onNavigate={handleNavigate} />;

      case 'contact':
        // Redundant contact page removed per PRD: redirect to home
        return (
          <HomePage
            onNavigate={handleNavigate}
            onSelectPackage={handleSelectPackageFromHome}
          />
        );

      // ── AUTENTIKASI ─────────────────────────────────────────────────────
      case 'login':
        return (
          <CustomerLoginPage
            onNavigate={handleNavigate}
            returnTo={routeParams?.returnTo || 'home'}
            bookingPackageName={routeParams?.bookingPackageName}
            contextMessage={routeParams?.message}
          />
        );

      case 'register':
        return (
          <RegisterPage
            onNavigate={handleNavigate}
            returnTo={routeParams?.returnTo || 'home'}
          />
        );

      case 'staff-login':
      case 'admin-login':
        return (
          <StaffLoginPage
            onNavigate={handleNavigate}
            contextMessage={routeParams?.message}
            initialEmail={routeParams?.email}
          />
        );

      // ── BOOKING (wajib login sebagai customer) ──────────────────────────
      case 'booking':
        return (
          <RequireAuth
            returnTo="booking"
            message={`Silakan masuk untuk melanjutkan booking${selectedBookingPackageId ? ` Paket ${selectedBookingPackageId}` : ''}. Data pesanan Anda akan tersimpan aman di sistem.`}
            onNavigate={handleNavigate}
          >
            <BookingKustomisasi
              onNavigate={handleNavigate}
              initialPackageId={selectedBookingPackageId}
            />
          </RequireAuth>
        );

      case 'booking-saya':
        return (
          <RequireAuth
            returnTo="booking-saya"
            message="Masuk untuk memantau progres dan timeline persiapan pernikahan Anda."
            onNavigate={handleNavigate}
          >
            <BookingSaya
              onNavigateTab={(tab) => handleNavigate(tab)}
            />
          </RequireAuth>
        );

      case 'negosiasi':
        return (
          <RequireAuth
            returnTo="negosiasi"
            message="Masuk untuk mengakses ruang negosiasi dan chat dengan Admin Semoga Bridal."
            onNavigate={handleNavigate}
          >
            <NegosiasiPelanggan
              onNavigateTab={(tab) => handleNavigate(tab)}
            />
          </RequireAuth>
        );

      case 'pembayaran':
        return (
          <RequireAuth
            returnTo="pembayaran"
            message="Masuk untuk mengelola pembayaran dan mengunggah bukti transfer."
            onNavigate={handleNavigate}
          >
            <PembayaranPelanggan
              onNavigateTab={(tab) => handleNavigate(tab)}
            />
          </RequireAuth>
        );

      // ── PORTAL ADMIN ────────────────────────────────────────────────────
      case 'admin-dashboard':
        return (
          <RequireRole allowedRoles={['admin', 'owner']} onNavigate={handleNavigate}>
            <AdminDashboardPage
              onLogout={handleLogout}
              onNavigate={handleNavigate}
            />
          </RequireRole>
        );

      // ── DASHBOARD EXECUTIVE / LAPORAN KEUANGAN (hanya owner) ───────────
      case 'executive':
      case 'laporan-keuangan':
      case 'pemilik':
        return (
          <RequireRole allowedRoles={['owner']} onNavigate={handleNavigate}>
            <LaporanKeuangan onNavigate={handleNavigate} />
          </RequireRole>
        );

      // ── PORTAL VENDOR (AKUN TERDAFTAR DENGAN KREDENSIAL) ────────────────
      case 'vendor-portal':
        return (
          <RequireRole allowedRoles={['vendor', 'admin', 'owner']} onNavigate={handleNavigate}>
            <VendorPortalPage onNavigate={handleNavigate} />
          </RequireRole>
        );

      // ── DASHBOARD VENDOR VIA MAGIC LINK (PRD UC-08 - TANPA LOGIN) ───────
      case 'vendor-magic':
      case 'vendor-dashboard':
        return (
          <VendorMagicDashboard
            onNavigate={handleNavigate}
            token={routeParams?.token}
          />
        );

      // ── DEFAULT ─────────────────────────────────────────────────────────
      default:
        return <NotFoundPage onNavigate={handleNavigate} />;
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#0B1325] flex flex-col selection:bg-amber-200 selection:text-slate-900 font-sans antialiased overflow-x-hidden">
      {/* Header (Role-aware) */}
      <Header currentPath={currentPath} onNavigate={handleNavigate} />

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-8">
        {renderCurrentView()}
      </main>

      {/* Footer (dengan link Portal Staf) */}
      <Footer onNavigate={handleNavigate} />

      {/* Navigasi Bawah Khusus Smartphone (Jakob's Law) */}
      <MobileBottomNav currentPath={currentPath} onNavigate={handleNavigate} />

      {/* Global Package Detail Modal (public) */}
      <PaketDetailPublicModal
        paket={activeModalPackage}
        isOpen={Boolean(activeModalPackage)}
        onClose={() => setActiveModalPackage(null)}
        onNavigateBooking={(pkgId) => {
          setActiveModalPackage(null);
          // FR-10: Cek login sebelum navigasi ke booking
          if (!isAuthenticated) {
            handleNavigate('login', {
              returnTo: 'booking',
              bookingPackageName: pkgId,
              message: `Masuk terlebih dahulu untuk melanjutkan booking Paket ${pkgId}.`
            });
          } else {
            handleNavigate('booking', { packageId: pkgId });
          }
        }}
      />
    </div>
  );
}

/**
 * App — Root component dengan AuthProvider sebagai wrapper terluar.
 */
export default function App() {
  return (
    <AuthProvider>
      <AppInner />
    </AuthProvider>
  );
}
