import React, { useState, useEffect } from 'react';
import { catalogService } from '../../services/catalogService';
import { isSupabaseConfigured } from '../../lib/supabaseClient';
import { bridalSupabaseService } from '../../lib/bridalSupabaseService';
import { useBridal } from '../../context/BridalContext';
import JadwalTimeline from '../../views/Admin/JadwalTimeline';
import VerifikasiPembayaran from '../../views/Admin/VerifikasiPembayaran';
import NegosiasiKonfirmasi from '../../views/Admin/NegosiasiKonfirmasi';
import AlokasiVendor from '../../views/Admin/AlokasiVendor';
import KelolaKatalogPaket from '../../views/Admin/KelolaKatalogPaket';
import KelolaPengeluaran from '../../views/Admin/KelolaPengeluaran';
import LaporanKeuangan from '../../views/Pemilik/LaporanKeuangan';
import {
  Receipt,
  TrendingUp,
  Layers,
  Edit2,
  Plus,
  CheckCircle2,
  XCircle,
  Building,
  Bell,
  CreditCard,
  LogOut,
  Sparkles,
  ArrowLeft,
  Image as ImageIcon,
  Upload,
  AlertCircle,
  AlertTriangle,
  Database,
  Check,
  ShieldCheck,
  RefreshCw,
  ExternalLink,
  Calendar,
  MessageSquare,
  Users,
  UserPlus,
  Package,
  Wrench,
  X,
  Send
} from 'lucide-react';
import {
  getBookingProgressStage,
  isBookingFullyPaid,
  getSisaTagihan,
  checkH3Warning
} from '../../utils/bookingProgress';

export default function AdminDashboardPage({ onLogout, onNavigate }) {
  // Bridal Context
  const {
    bookings = [],
    vendors = [],
    nonWeddingPackages = [],
    katalogLayanan = [],
    updatePackagePrice: ctxUpdatePackagePrice,
    updateNonWeddingPackagePrice: ctxUpdateNonWeddingPrice,
    updateCatalogItemPrice: ctxUpdateCatalogItemPrice,
    addCatalogItem: ctxAddCatalogItem
  } = useBridal();
  const waitingNegotiationCount = bookings.filter((b) => b.statusAlur === 'Menunggu Negosiasi' || b.status === 'submitted').length;

  // PRD v1.1 FR-A4: Pesanan jatuh tempo H-3 yang belum lunas
  const h3OutstandingBookings = bookings.filter((b) => {
    const stage = getBookingProgressStage(b);
    if (stage === -1 || stage >= 7) return false;
    const sisa = getSisaTagihan(b);
    if (sisa <= 0) return false;
    const h3 = checkH3Warning(b.tanggalAcara, false);
    return h3.show;
  });

  // Data state
  const [weddingPackages, setWeddingPackages] = useState([]);
  const [components, setComponents] = useState([]);
  const [services, setServices] = useState([]);
  const [galleryItems, setGalleryItems] = useState([]);
  const [loading, setLoading] = useState(true);

  // Live Notifications state (Prioritas 3)
  const [notifications, setNotifications] = useState([]);
  const [showNotifDrawer, setShowNotifDrawer] = useState(false);

  // ── Live Booking Notifications (Sinkronisasi otomatis dengan context bookings) ──
  // Setiap pengajuan booking baru dari HP otomatis muncul sebagai notifikasi Admin secara real-time
  const [readBookingNotifIds, setReadBookingNotifIds] = useState(() => {
    try {
      const saved = localStorage.getItem('sb_read_booking_notifs');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const bookingNotifications = bookings.map((b) => {
    const bId = b.id || b.booking_code;
    const isRead = readBookingNotifIds.includes(bId) || (b.status !== 'submitted' && b.statusAlur !== 'Menunggu Negosiasi');
    return {
      id: `notif-bk-${bId}`,
      bookingId: bId,
      title: `Pengajuan Booking Baru: #${b.booking_code || b.id}`,
      message: `${b.customer?.full_name || b.namaKlien || 'Pelanggan'} mengajukan booking ${b.event_type || b.jenisAcara || 'Pernikahan'} untuk tanggal ${b.event_date || b.tanggalAcara}. Total: Rp ${Number(b.agreed_total || b.totalBiaya || 0).toLocaleString('id-ID')}. Status: ${b.statusAlur || 'Menunggu Negosiasi'}.`,
      time: b.created_at ? new Date(b.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : (b.tanggalBooking || 'Baru saja'),
      type: 'booking',
      is_read: isRead,
    };
  });

  // Gabungkan notifikasi booking real-time dengan notifikasi tersimpan di Supabase
  const allNotifications = [
    ...bookingNotifications,
    ...notifications.filter((n) => !bookingNotifications.some((bn) => bn.id === n.id || bn.title === n.title))
  ];

  const unreadNotifsCount = allNotifications.filter((n) => !n.is_read).length;

  // Active tab: 'paket' | 'layanan' | 'galeri' | 'inventaris' | 'timeline' | 'pembayaran' | 'negosiasi' | 'vendor' | 'entitas' | 'kelola'
  const [activeTab, setActiveTab] = useState('paket');
  const [kelolaObjek, setKelolaObjek] = useState(null);

  // Double-submission protection states
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Toast feedback state
  const [toast, setToast] = useState(null); // { message, type: 'success' | 'error' | 'info' }

  // Modal Edit Harga Paket (Wedding / Non-Wedding / Komponen)
  const [editingPackage, setEditingPackage] = useState(null);
  const [editingType, setEditingType] = useState('wedding'); // 'wedding' | 'non-wedding' | 'component'
  const [editPriceInput, setEditPriceInput] = useState('');

  // Form Tambah Komponen Baru
  const [namaKomponen, setNamaKomponen] = useState('');
  const [kategoriKomponen, setKategoriKomponen] = useState('Dekorasi');
  const [hargaKomponen, setHargaKomponen] = useState('');
  const [satuanKomponen, setSatuanKomponen] = useState('1 Unit');

  // Form Tambah Galeri Baru
  const [galleryTitle, setGalleryTitle] = useState('');
  const [galleryCategory, setGalleryCategory] = useState('Dekorasi');
  const [galleryFile, setGalleryFile] = useState(null);
  const [galleryPreviewUrl, setGalleryPreviewUrl] = useState('');

  // Show Toast helper
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  // Load all data & notifications
  const loadNotificationsData = async () => {
    try {
      const notifs = await bridalSupabaseService.getNotifications();
      setNotifications(notifs || []);
    } catch (err) {
      console.warn('Gagal memuat notifikasi:', err);
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [pkgs, comps, servs, gals] = await Promise.all([
        catalogService.getPackages(),
        catalogService.getComponents(),
        catalogService.getServices(),
        catalogService.getGalleryItems()
      ]);
      setWeddingPackages(pkgs);
      setComponents(comps);
      setServices(servs);
      setGalleryItems(gals);
    } catch (err) {
      showToast(`Gagal memuat data katalog: ${err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    loadNotificationsData();

    // Auto-polling notifikasi tiap 4 detik agar sinkron multi-device
    const notifPoll = setInterval(() => {
      loadNotificationsData();
    }, 4000);

    return () => clearInterval(notifPoll);
  }, []);

  const handleMarkNotifRead = async (id, bookingId) => {
    if (bookingId) {
      setReadBookingNotifIds((prev) => {
        const next = [...new Set([...prev, bookingId])];
        try { localStorage.setItem('sb_read_booking_notifs', JSON.stringify(next)); } catch { /* ignore */ }
        return next;
      });
      setActiveTab('negosiasi');
      setShowNotifDrawer(false);
      return;
    }
    const updated = await bridalSupabaseService.markNotificationRead(id);
    setNotifications(updated);
  };

  const handleMarkAllNotifsRead = async () => {
    const allBookingIds = bookings.map(b => b.id || b.booking_code).filter(Boolean);
    setReadBookingNotifIds(allBookingIds);
    try { localStorage.setItem('sb_read_booking_notifs', JSON.stringify(allBookingIds)); } catch { /* ignore */ }
    const updated = await bridalSupabaseService.markAllNotificationsRead();
    setNotifications(updated);
    showToast('Semua notifikasi ditandai telah dibaca.', 'info');
  };

  const handleBroadcastTimelineNotification = async () => {
    try {
      const updated = await bridalSupabaseService.sendTimelineNotification('SB-2026-001');
      setNotifications(updated);
      showToast('Notifikasi timeline jadwal disiarkan ke pelanggan & vendor mitra!', 'success');
    } catch (err) {
      showToast(`Gagal menyiarkan notifikasi: ${err.message}`, 'error');
    }
  };

  // Update Harga Paket / Layanan / Komponen Handler
  const handleOpenEditPrice = (item, type = 'wedding') => {
    setEditingPackage(item);
    setEditingType(type);
    const currentPrice = type === 'component' ? (item.hargaSatuan || 0) : (item.hargaDasar || 0);
    setEditPriceInput(String(currentPrice));
  };

  const handleSavePrice = async (e) => {
    e.preventDefault();
    if (!editingPackage) return;

    const parsed = parseInt(editPriceInput, 10);
    if (isNaN(parsed) || parsed <= 0) {
      showToast('Harga acuan harus berupa bilangan bulat positif (integer Rupiah).', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingType === 'wedding') {
        const updated = await catalogService.updatePackagePrice(editingPackage.id, parsed);
        setWeddingPackages(updated);
        if (ctxUpdatePackagePrice) await ctxUpdatePackagePrice(editingPackage.id, parsed);
      } else if (editingType === 'non-wedding') {
        const updated = await catalogService.updateServicePrice(editingPackage.id, parsed);
        setServices(updated);
        if (ctxUpdateNonWeddingPrice) await ctxUpdateNonWeddingPrice(editingPackage.id, parsed);
      } else if (editingType === 'component') {
        const updated = await catalogService.updateComponentPrice(editingPackage.id, parsed);
        setComponents(updated);
        if (ctxUpdateCatalogItemPrice) await ctxUpdateCatalogItemPrice(editingPackage.id, parsed);
      }
      showToast(`Harga ${editingPackage.nama} berhasil diperbarui menjadi Rp ${parsed.toLocaleString('id-ID')}`, 'success');
      setEditingPackage(null);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle Status Paket
  const handleTogglePackage = async (pkgId) => {
    try {
      const updated = await catalogService.togglePackageStatus(pkgId);
      setWeddingPackages(updated);
      showToast('Status ketersediaan paket berhasil diubah.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Tambah Komponen Baru Handler
  const handleAddComponent = async (e) => {
    e.preventDefault();
    if (!namaKomponen.trim()) {
      showToast('Nama komponen tidak boleh kosong.', 'error');
      return;
    }

    const price = parseInt(hargaKomponen, 10);
    if (isNaN(price) || price <= 0) {
      showToast('Harga satuan harus berupa angka bulat positif.', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const updated = await catalogService.createComponent({
        nama: namaKomponen,
        kategori: kategoriKomponen,
        hargaSatuan: price,
        satuan: satuanKomponen
      });
      setComponents(updated);
      if (ctxAddCatalogItem) {
        await ctxAddCatalogItem({
          nama: namaKomponen,
          kategori: kategoriKomponen,
          hargaSatuan: price,
          satuan: satuanKomponen
        });
      }
      setNamaKomponen('');
      setHargaKomponen('');
      showToast(`Komponen "${namaKomponen}" berhasil ditambahkan ke katalog.`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Pilih Berkas Gambar Galeri
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      showToast('Format berkas tidak valid. Harap gunakan format JPEG, PNG, atau WEBP.', 'error');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showToast('Ukuran berkas melebihi batas maksimal 5 MB.', 'error');
      return;
    }

    setGalleryFile(file);
    setGalleryPreviewUrl(URL.createObjectURL(file));
  };

  // Handle Tambah Portofolio Galeri
  const handleAddGalleryItem = async (e) => {
    e.preventDefault();
    if (!galleryTitle.trim()) {
      showToast('Judul foto wajib diisi.', 'error');
      return;
    }
    if (!galleryFile) {
      showToast('Harap pilih berkas foto yang akan diunggah.', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      // Unggah berkas gambar melalui service
      const uploadedUrl = await catalogService.uploadImage(galleryFile);

      // Simpan item galeri
      const updated = await catalogService.createGalleryItem({
        title: galleryTitle,
        category: galleryCategory,
        url: uploadedUrl,
        isDemo: false
      });

      setGalleryItems(updated);
      setGalleryTitle('');
      setGalleryFile(null);
      setGalleryPreviewUrl('');
      showToast('Foto portofolio/konsep berhasil ditambahkan ke galeri.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const jenisAcaraList = catalogService.getJenisAcaraList();
  const pembayaranVendorList = catalogService.getPembayaranVendorList();
  const notifikasiList = catalogService.getNotifikasiList();
  const dbConnected = isSupabaseConfigured();

  return (
    <div className="space-y-8 pb-20 relative">
      
      {/* Toast Feedback */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-bounce-in max-w-md">
          <div className={`flex items-start space-x-3 p-4 rounded-2xl border shadow-2xl backdrop-blur-md text-xs font-semibold ${
            toast.type === 'success' ? 'border-emerald-500/40 bg-emerald-950/90 text-emerald-100' :
            toast.type === 'error' ? 'border-rose-500/40 bg-rose-950/90 text-rose-100' :
            'border-amber-500/40 bg-[#0B1325]/95 text-amber-200'
          }`}>
            {toast.type === 'success' ? <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" /> :
             toast.type === 'error' ? <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" /> :
             <Sparkles className="w-5 h-5 text-amber-400 shrink-0" />}
            <div className="leading-relaxed">{toast.message}</div>
          </div>
        </div>
      )}

      {/* Admin Top Header Banner */}
      <div className="bg-gradient-to-r from-[#0B1325] via-[#162A45] to-[#1B2D50] text-white p-5 sm:p-8 rounded-2xl sm:rounded-3xl shadow-xl border border-[#2B3B5C] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-3 mb-2">
            <img
              src="/logo-semoga-bridal.jpg"
              alt="Semoga Bridal"
              className="h-14 w-auto object-contain drop-shadow-sm"
            />
          </div>
          <div className="flex items-center space-x-2 text-amber-300 text-xs uppercase font-bold tracking-widest mb-1">
            <span>Panel Manajemen Operasional • Admin Katalog</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-4xl font-bold">
            Pengelolaan Data Katalog
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
            Atur spesifikasi paket pernikahan (Silver, Gold, Platinum, Diamond), paket non-wedding, add-ons, dan galeri konsep.
          </p>
          <div className="mt-3 inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px]">
            <Database className="w-3.5 h-3.5 text-amber-300" />
            <span>Koneksi Database: </span>
            <span className={`font-bold ${dbConnected ? 'text-emerald-400' : 'text-amber-300'}`}>
              {dbConnected ? 'Supabase PostgreSQL Terhubung' : 'Local Storage Cache (Siap Migrasi)'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <button
            onClick={() => setShowNotifDrawer(true)}
            className="relative px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs transition flex items-center space-x-2 border border-white/20 shadow-sm"
            title="Pusat Notifikasi Sistem"
          >
            <Bell className="w-4 h-4 text-amber-300" />
            <span>Notifikasi</span>
            {unreadNotifsCount > 0 && (
              <span className="bg-rose-500 text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded-full animate-pulse">
                {unreadNotifsCount}
              </span>
            )}
          </button>
          <button
            onClick={() => onNavigate('home')}
            className="px-4 py-2.5 rounded-xl bg-white/10 text-white font-bold text-xs hover:bg-white/20 transition flex items-center space-x-2 border border-white/20"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Katalog Publik</span>
          </button>
          <button
            onClick={onLogout}
            className="px-4 py-2.5 rounded-xl bg-rose-600/80 hover:bg-rose-600 text-white font-bold text-xs transition flex items-center space-x-2"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar</span>
          </button>
        </div>
      </div>

      {/* Peringatan Jatuh Tempo H-3 (PRD v1.1 FR-A4) */}
      {h3OutstandingBookings.length > 0 && (
        <div className="p-4 sm:p-5 rounded-2xl bg-amber-500/10 border-2 border-amber-400 text-amber-950 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm animate-fade-in">
          <div className="flex items-start space-x-3.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center font-extrabold shrink-0 shadow">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-[10px] uppercase font-black bg-rose-600 text-white px-2 py-0.5 rounded-full">
                  PERINGATAN JATUH TEMPO H-3
                </span>
                <span className="text-xs font-bold text-amber-900">
                  {h3OutstandingBookings.length} Pesanan Memerlukan Pelunasan
                </span>
              </div>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                Terdapat pesanan dengan jadwal pelaksanaan $\le$ 3 hari ke depan yang masih memiliki sisa tagihan belum lunas. Sesuai kebijakan Semoga Bridal, pelunasan wajib tuntas sebelum Hari H.
              </p>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {h3OutstandingBookings.map((bk) => (
                  <span
                    key={bk.id}
                    className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-xl bg-white border border-amber-300 text-xs font-bold text-slate-800 shadow-xs"
                  >
                    <span>{bk.namaKlien}</span>
                    <span className="text-rose-700 font-extrabold">• Sisa Rp {getSisaTagihan(bk).toLocaleString('id-ID')}</span>
                    <span className="text-slate-500 text-[11px]">({bk.tanggalAcara})</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
          <button
            onClick={() => setActiveTab('negosiasi')}
            className="self-start md:self-auto px-4 py-2.5 rounded-xl bg-[#0B1325] hover:bg-[#162A45] text-amber-300 font-bold text-xs shrink-0 shadow transition flex items-center space-x-2"
          >
            <span>Buka Tab Negosiasi</span>
            <ArrowLeft className="w-4 h-4 rotate-180" />
          </button>
        </div>
      )}

      {/* Metrics Highlights (4 Cards Responsive) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => {
            setKelolaObjek('paket');
            setActiveTab('kelola');
          }}
          className="p-4 sm:p-5 rounded-2xl bg-white border border-[#EAE2D4] hover:border-amber-400 shadow-sm hover:shadow-md transition-all text-left group cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Paket Pernikahan</span>
          </div>
          <div className="font-serif text-xl sm:text-2xl font-bold text-[#0B1325] mt-1 flex items-center justify-between">
            <span className="group-hover:text-amber-700 transition-colors">{weddingPackages.length} Paket</span>
            <Package className="w-5 h-5 text-amber-600 group-hover:scale-110 transition-transform" />
          </div>
          <span className="text-[10px] text-amber-700 font-semibold mt-1 block">Kelola Paket →</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setKelolaObjek('layanan');
            setActiveTab('kelola');
          }}
          className="p-4 sm:p-5 rounded-2xl bg-white border border-[#EAE2D4] hover:border-amber-400 shadow-sm hover:shadow-md transition-all text-left group cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Layanan & Komponen</span>
          </div>
          <div className="font-serif text-xl sm:text-2xl font-bold text-[#0B1325] mt-1 flex items-center justify-between">
            <span className="group-hover:text-amber-700 transition-colors">{components.length + services.length} Item</span>
            <Wrench className="w-5 h-5 text-slate-600 group-hover:scale-110 transition-transform" />
          </div>
          <span className="text-[10px] text-amber-700 font-semibold mt-1 block">Kelola Layanan →</span>
        </button>

        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#EAE2D4] shadow-sm">
          <span className="text-[10px] uppercase font-bold text-slate-400 block">Aturan Kapasitas</span>
          <div className="font-serif text-xl sm:text-2xl font-bold text-[#0B1325] mt-1">
            1 Acara / Hari
          </div>
          <span className="text-[10px] text-slate-500 font-semibold mt-1 block">Cegah bentrok jadwal</span>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('vendor-accounts')}
          className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-emerald-50 via-white to-teal-50 border-2 border-emerald-300 hover:border-emerald-500 shadow-sm hover:shadow-md transition-all text-left group cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold text-emerald-800 block">Kemitraan & Mitra Vendor</span>
          </div>
          <div className="font-serif text-lg sm:text-xl font-bold text-[#0B1325] mt-1 flex items-center justify-between">
            <span className="group-hover:text-emerald-700 transition-colors">Kelola Akun Mitra</span>
            <UserPlus className="w-5 h-5 text-emerald-600 group-hover:translate-x-1 transition-transform" />
          </div>
          <span className="text-[10px] text-emerald-700 font-semibold mt-1 block">
            {vendors.length || 8} Studio Terdaftar • Tautan Login →
          </span>
        </button>
      </div>

      {/* Navigation Tabs (Smooth Horizontal Scroll for Mobile) */}
      <div className="flex border-b border-[#EAE2D4] space-x-1 sm:space-x-2 overflow-x-auto pb-1 scrollbar-thin scrollbar-thumb-slate-200">
        <button
          onClick={() => setActiveTab('paket')}
          className={`py-3 px-4 text-xs font-bold border-b-2 whitespace-nowrap transition flex items-center space-x-1.5 ${
            activeTab === 'paket'
              ? 'border-[#0B1325] text-[#0B1325]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Paket Pernikahan</span>
        </button>

        {/* Tab Utama: Kelola Katalog & Paket */}
        <button
          onClick={() => {
            setKelolaObjek(null);
            setActiveTab('kelola');
          }}
          className={`py-3 px-4 text-xs font-bold border-b-2 whitespace-nowrap transition flex items-center space-x-1.5 ${
            activeTab === 'kelola'
              ? 'border-amber-500 text-amber-900 bg-amber-50/80 rounded-t-xl font-extrabold shadow-xs'
              : 'border-transparent text-slate-700 hover:text-amber-800 hover:bg-amber-50/40'
          }`}
        >
          <Package className="w-3.5 h-3.5 text-amber-600" />
          <span className="font-bold">Kelola Katalog</span>
        </button>

        {/* Tab Utama: Kelola Akun Mitra Vendor */}
        <button
          onClick={() => setActiveTab('vendor-accounts')}
          className={`py-3 px-4 text-xs font-bold border-b-2 whitespace-nowrap transition flex items-center space-x-1.5 ${
            activeTab === 'vendor-accounts'
              ? 'border-emerald-600 text-emerald-950 bg-emerald-50/80 rounded-t-xl font-extrabold shadow-xs'
              : 'border-transparent text-slate-700 hover:text-emerald-800 hover:bg-emerald-50/40'
          }`}
        >
          <UserPlus className="w-3.5 h-3.5 text-emerald-600" />
          <span className="font-bold">Kelola Akun Mitra</span>
        </button>

        {/* Alokasi Kemitraan */}
        <button
          onClick={() => setActiveTab('vendor')}
          className={`py-3 px-4 text-xs font-bold border-b-2 whitespace-nowrap transition flex items-center space-x-1.5 ${
            activeTab === 'vendor'
              ? 'border-[#0B1325] text-[#0B1325] bg-purple-50/70 rounded-t-xl'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Users className="w-3.5 h-3.5 text-purple-600" />
          <span>Alokasi Vendor</span>
        </button>

        <button
          onClick={() => setActiveTab('layanan')}
          className={`py-3 px-4 text-xs font-bold border-b-2 whitespace-nowrap transition flex items-center space-x-1.5 ${
            activeTab === 'layanan'
              ? 'border-[#0B1325] text-[#0B1325]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Building className="w-3.5 h-3.5" />
          <span>Komponen & Add-Ons</span>
        </button>

        <button
          onClick={() => setActiveTab('galeri')}
          className={`py-3 px-4 text-xs font-bold border-b-2 whitespace-nowrap transition flex items-center space-x-1.5 ${
            activeTab === 'galeri'
              ? 'border-[#0B1325] text-[#0B1325]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ImageIcon className="w-3.5 h-3.5" />
          <span>Galeri Konsep</span>
        </button>

        {/* Priority 2: Verifikasi Pembayaran */}
        <button
          onClick={() => setActiveTab('pembayaran')}
          className={`py-3 px-4 text-xs font-bold border-b-2 whitespace-nowrap transition flex items-center space-x-1.5 ${
            activeTab === 'pembayaran'
              ? 'border-[#0B1325] text-[#0B1325] bg-emerald-50/70 rounded-t-xl'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <CreditCard className="w-3.5 h-3.5 text-emerald-600" />
          <span>Verifikasi Bayar</span>
        </button>

        {/* Priority 2: Negosiasi Booking */}
        <button
          onClick={() => setActiveTab('negosiasi')}
          className={`py-3 px-4 text-xs font-bold border-b-2 whitespace-nowrap transition flex items-center space-x-1.5 ${
            activeTab === 'negosiasi'
              ? 'border-[#0B1325] text-[#0B1325] bg-indigo-50/70 rounded-t-xl'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5 text-indigo-600" />
          <span>Negosiasi Booking</span>
          {waitingNegotiationCount > 0 && (
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-extrabold bg-amber-400 text-slate-950 animate-pulse">
              {waitingNegotiationCount}
            </span>
          )}
          {h3OutstandingBookings.length > 0 && (
            <span
              className="px-1.5 py-0.2 rounded-full text-[10px] font-extrabold bg-rose-500 text-white animate-pulse"
              title="Pesanan mendekati H-3 belum lunas"
            >
              H-3: {h3OutstandingBookings.length}
            </span>
          )}
        </button>

        {/* Priority 3: Jadwal & Timeline */}
        <button
          onClick={() => setActiveTab('timeline')}
          className={`py-3 px-4 text-xs font-bold border-b-2 whitespace-nowrap transition flex items-center space-x-1.5 ${
            activeTab === 'timeline'
              ? 'border-[#0B1325] text-[#0B1325] bg-sky-50/70 rounded-t-xl'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Calendar className="w-3.5 h-3.5 text-sky-600" />
          <span className="font-extrabold text-sky-900">Jadwal & Timeline</span>
        </button>

        <button
          onClick={() => setActiveTab('entitas')}
          className={`py-3 px-4 text-xs font-bold border-b-2 whitespace-nowrap transition flex items-center space-x-1.5 ${
            activeTab === 'entitas'
              ? 'border-[#0B1325] text-[#0B1325]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5 text-slate-600" />
          <span>Data Referensi</span>
        </button>

        {/* Pencatatan Kas Keluar (HPP & OpEx) */}
        <button
          onClick={() => setActiveTab('pengeluaran')}
          className={`py-3 px-4 text-xs font-bold border-b-2 whitespace-nowrap transition flex items-center space-x-1.5 ${
            activeTab === 'pengeluaran'
              ? 'border-rose-600 text-rose-900 bg-rose-50/70 rounded-t-xl'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Receipt className="w-3.5 h-3.5 text-rose-600" />
          <span className="font-extrabold">Kas Keluar (BKK)</span>
        </button>

        {/* Laporan Keuangan (Executive) */}
        <button
          onClick={() => setActiveTab('laporan')}
          className={`py-3 px-4 text-xs font-bold border-b-2 whitespace-nowrap transition flex items-center space-x-1.5 ${
            activeTab === 'laporan'
              ? 'border-emerald-600 text-emerald-800 bg-emerald-50/70 rounded-t-xl'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
          <span className="font-extrabold text-emerald-950">Laporan Keuangan</span>
        </button>
      </div>

      {/* TAB 1: PAKET PERNIKAHAN */}
      {activeTab === 'paket' && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EAE2D4] shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
            <div>
              <h3 className="font-serif text-lg font-bold text-slate-900">
                Daftar Paket Pernikahan Standar
              </h3>
              <p className="text-xs text-slate-500">
                Nilai harga acuan tersimpan sebagai integer murni (Rupiah). Tidak menggunakan floating point.
              </p>
            </div>
            <div className="flex items-center space-x-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => {
                  setKelolaObjek('paket');
                  setActiveTab('kelola');
                }}
                className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] hover:brightness-105 text-xs font-bold flex items-center space-x-1.5 shadow-sm transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Kelola / Tambah Paket</span>
              </button>
              <button
                onClick={loadData}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-bold flex items-center space-x-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Muat Ulang</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#EAE2D4] text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-[#FAF8F5]">
                  <th className="py-3 px-4 rounded-l-xl">Nama Paket</th>
                  <th className="py-3 px-4">Tagline / Deskripsi</th>
                  <th className="py-3 px-4">Harga Dasar Acuan</th>
                  <th className="py-3 px-4 text-center">Status Ketersediaan</th>
                  <th className="py-3 px-4 rounded-r-xl text-center">Aksi Pengelolaan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE2D4]">
                {weddingPackages.map((pkg) => (
                  <tr key={pkg.id} className="text-slate-800 hover:bg-[#FCF8EE]/60 transition">
                    <td className="py-4 px-4 font-bold text-slate-900">
                      <div className="flex items-center space-x-2">
                        <span>{pkg.nama}</span>
                        {pkg.id === 'silver' && <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-600">Esensial</span>}
                        {pkg.id === 'gold' && <span className="text-[10px] px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold">Populer</span>}
                        {pkg.id === 'platinum' && <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 font-semibold">Signature</span>}
                      </div>
                    </td>
                    <td className="py-4 px-4 text-slate-600 max-w-xs truncate">
                      {pkg.tagline}
                    </td>
                    <td className="py-4 px-4 font-serif font-extrabold text-[#0B1325] text-sm">
                      Rp {pkg.hargaDasar.toLocaleString('id-ID')}
                    </td>
                    <td className="py-4 px-4 text-center">
                      <span className={`px-3 py-1 rounded-full text-[10px] font-bold ${
                        pkg.statusAktif !== false ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                      }`}>
                        {pkg.statusAktif !== false ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-center">
                      <div className="flex items-center justify-center space-x-2">
                        <button
                          type="button"
                          onClick={() => handleOpenEditPrice(pkg, 'wedding')}
                          className="px-3 py-1.5 rounded-xl bg-amber-100 text-amber-900 font-bold hover:bg-amber-200 transition flex items-center space-x-1"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          <span>Ubah Harga</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTogglePackage(pkg.id)}
                          className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200 transition"
                        >
                          {pkg.statusAktif !== false ? 'Nonaktifkan' : 'Aktifkan'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Daftar Paket Acara Non-Wedding (Wisuda, Syukuran, Duka, Make Up) */}
          <div className="pt-6 border-t border-[#EAE2D4] space-y-4">
            <div>
              <h4 className="font-serif text-base font-bold text-slate-900">
                Daftar Paket Acara Non-Wedding
              </h4>
              <p className="text-xs text-slate-500">
                Kelola harga dasar untuk paket dekorasi wisuda, syukuran, acara duka, dan layanan make up reguler.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#EAE2D4] text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-[#FAF8F5]">
                    <th className="py-3 px-4 rounded-l-xl">Nama Layanan / Paket</th>
                    <th className="py-3 px-4">Deskripsi</th>
                    <th className="py-3 px-4">Harga Dasar Acuan</th>
                    <th className="py-3 px-4 rounded-r-xl text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE2D4]">
                  {(nonWeddingPackages.length > 0 ? nonWeddingPackages : services).map((srv) => (
                    <tr key={srv.id} className="text-slate-800 hover:bg-[#FCF8EE]/60 transition">
                      <td className="py-3.5 px-4 font-bold text-slate-900">{srv.nama}</td>
                      <td className="py-3.5 px-4 text-slate-600 max-w-xs truncate">{srv.deskripsi}</td>
                      <td className="py-3.5 px-4 font-serif font-extrabold text-[#0B1325] text-sm">
                        Rp {Number(srv.hargaDasar || 0).toLocaleString('id-ID')}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => handleOpenEditPrice(srv, 'non-wedding')}
                          className="px-3 py-1.5 rounded-xl bg-amber-100 text-amber-900 font-bold hover:bg-amber-200 transition inline-flex items-center space-x-1"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          <span>Ubah Harga</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL EDIT HARGA PAKET */}
      {editingPackage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full border border-[#EAE2D4] shadow-2xl space-y-5 animate-scale-up">
            <div>
              <div className="flex items-center space-x-2 text-amber-800 text-xs uppercase font-bold tracking-wider mb-1">
                <Edit2 className="w-4 h-4" />
                <span>Ubah Harga Dasar Acuan</span>
              </div>
              <h3 className="font-serif text-2xl font-bold text-slate-900">
                {editingPackage.nama}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Masukkan nilai bilangan bulat (integer Rupiah murni). Format visual ribuan akan diperbarui secara otomatis.
              </p>
            </div>

            <form onSubmit={handleSavePrice} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Harga Baru (Integer Positif) *
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-400">Rp</span>
                  <input
                    type="number"
                    value={editPriceInput}
                    onChange={(e) => setEditPriceInput(e.target.value)}
                    className="w-full pl-12 pr-4 py-2.5 rounded-xl border border-slate-300 text-slate-900 font-bold text-sm focus:ring-2 focus:ring-amber-400"
                    placeholder="Contoh: 7000000"
                    required
                  />
                </div>
                {editPriceInput && !isNaN(parseInt(editPriceInput, 10)) && (
                  <div className="text-[11px] text-amber-800 font-medium mt-1">
                    Pratinjau Tampilan: <strong>Rp {parseInt(editPriceInput, 10).toLocaleString('id-ID')}</strong>
                  </div>
                )}
              </div>

              <div className="pt-2 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setEditingPackage(null)}
                  disabled={isSubmitting}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-[#0B1325] text-amber-300 font-bold hover:bg-[#162A45] shadow-lg transition flex items-center space-x-2 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Simpan Perubahan</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TAB 2: KOMPONEN LAYANAN ACARA */}
      {activeTab === 'layanan' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Form Tambah Item Baru (4 cols) */}
          <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-[#EAE2D4] shadow-sm space-y-4 h-fit">
            <h3 className="font-serif text-base font-bold text-slate-900 border-b border-[#EAE2D4] pb-2 flex items-center space-x-2">
              <Plus className="w-4 h-4 text-amber-600" />
              <span>Tambah Komponen Layanan</span>
            </h3>

            <form onSubmit={handleAddComponent} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Nama Layanan / Komponen *</label>
                <input
                  type="text"
                  value={namaKomponen}
                  onChange={(e) => setNamaKomponen(e.target.value)}
                  placeholder="Contoh: Tambahan MUA Keluarga (2 Orang)"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-800 focus:ring-2 focus:ring-amber-400"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Kategori Komponen Layanan</label>
                <select
                  value={kategoriKomponen}
                  onChange={(e) => setKategoriKomponen(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-800 bg-white"
                >
                  <option value="Dekorasi">Dekorasi Acara</option>
                  <option value="MUA">MUA / Tata Rias</option>
                  <option value="Gaun">Gaun Pengantin</option>
                  <option value="Jas">Jas Pria</option>
                  <option value="Dokumentasi">Dokumentasi Foto/Video</option>
                  <option value="MC">MC Profesional</option>
                  <option value="Catering">Catering Prasmanan</option>
                  <option value="Hiburan">Sound System & Live Band</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Harga Satuan (Integer Rp) *</label>
                <input
                  type="number"
                  value={hargaKomponen}
                  onChange={(e) => setHargaKomponen(e.target.value)}
                  placeholder="Contoh: 1500000"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-800"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Keterangan Satuan</label>
                <input
                  type="text"
                  value={satuanKomponen}
                  onChange={(e) => setSatuanKomponen(e.target.value)}
                  placeholder="Contoh: 1 Sesi Acara / 100 Porsi"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-800"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 rounded-xl bg-[#0B1325] text-amber-300 font-bold text-xs hover:bg-[#162A45] transition flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" />
                    <span>Simpan ke Katalog</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Tabel Komponen (8 cols) */}
          <div className="lg:col-span-8 bg-white rounded-3xl p-6 border border-[#EAE2D4] shadow-sm space-y-4">
            <h3 className="font-serif text-base font-bold text-slate-900">
              Daftar Komponen Layanan Acara
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#EAE2D4] text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-[#FAF8F5]">
                    <th className="py-2.5 px-3 rounded-l-xl">Nama Komponen</th>
                    <th className="py-2.5 px-3">Kategori</th>
                    <th className="py-2.5 px-3">Satuan</th>
                    <th className="py-2.5 px-3 text-right">Harga Satuan</th>
                    <th className="py-2.5 px-3 text-center rounded-r-xl">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE2D4]">
                  {(katalogLayanan.length > 0 ? katalogLayanan : components).map((c) => (
                    <tr key={c.id} className="text-slate-800 hover:bg-[#FAF8F5]">
                      <td className="py-3 px-3 font-semibold text-slate-900">{c.nama}</td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-700">
                          {c.kategori || 'Layanan'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-500">{c.satuan || '1 Unit'}</td>
                      <td className="py-3 px-3 text-right font-serif font-extrabold text-[#0B1325]">
                        Rp {Number(c.hargaSatuan || 0).toLocaleString('id-ID')}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleOpenEditPrice(c, 'component')}
                          className="px-3 py-1 rounded-xl bg-amber-100 text-amber-900 font-bold hover:bg-amber-200 transition inline-flex items-center space-x-1"
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>Ubah Harga</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: GALERI & PORTOFOLIO INSPIRASI */}
      {activeTab === 'galeri' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Form Upload Galeri (5 cols) */}
          <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-[#EAE2D4] shadow-sm space-y-4 h-fit">
            <h3 className="font-serif text-base font-bold text-slate-900 border-b border-[#EAE2D4] pb-2 flex items-center space-x-2">
              <Upload className="w-4 h-4 text-amber-600" />
              <span>Unggah Foto Inspirasi / Portofolio</span>
            </h3>

            <form onSubmit={handleAddGalleryItem} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Judul Foto / Konsep *</label>
                <input
                  type="text"
                  value={galleryTitle}
                  onChange={(e) => setGalleryTitle(e.target.value)}
                  placeholder="Contoh: Dekorasi Pelaminan Adat NTT"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-800 focus:ring-2 focus:ring-amber-400"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Kategori Portofolio</label>
                <select
                  value={galleryCategory}
                  onChange={(e) => setGalleryCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-800 bg-white"
                >
                  <option value="Dekorasi">Dekorasi</option>
                  <option value="Tata Rias">Tata Rias</option>
                  <option value="Busana">Busana</option>
                  <option value="Resepsi">Resepsi</option>
                  <option value="Acara Lain">Acara Lain</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Pilih Berkas Foto (Maks 5MB: JPEG, PNG, WEBP) *
                </label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="w-full text-slate-600 text-xs file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200 cursor-pointer"
                  required
                />
              </div>

              {galleryPreviewUrl && (
                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-slate-600">Pratinjau Berkas:</span>
                  <div className="relative aspect-video rounded-xl overflow-hidden border border-slate-200">
                    <img src={galleryPreviewUrl} alt="Preview" className="w-full h-full object-cover" />
                  </div>
                </div>
              )}



              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 rounded-xl bg-[#0B1325] text-amber-300 font-bold text-xs hover:bg-[#162A45] transition flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Mengunggah...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-3.5 h-3.5" />
                    <span>Unggah ke Galeri</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Grid Galeri yang Ada (7 cols) */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-[#EAE2D4] shadow-sm space-y-4">
            <h3 className="font-serif text-base font-bold text-slate-900">
              Koleksi Galeri Terpublikasi ({galleryItems.length} Foto)
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[600px] overflow-y-auto pr-1">
              {galleryItems.map((item) => (
                <div key={item.id} className="group relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 aspect-square">
                  <img
                    src={item.url}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent p-2.5 flex flex-col justify-end">
                    <div>
                      <span className="text-[10px] text-amber-200 block">{item.category}</span>
                      <p className="text-white font-bold text-xs line-clamp-1">{item.title}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: ENTITAS MODEL SISTEM (Poin 5 Keputusan) */}
      {activeTab === 'entitas' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Entitas JenisAcara */}
            <div className="bg-white rounded-3xl p-6 border border-[#EAE2D4] shadow-sm space-y-3">
              <div className="flex items-center space-x-2 text-amber-700 font-bold text-xs uppercase">
                <Building className="w-4 h-4" />
                <span>Entitas: JenisAcara</span>
              </div>
              <p className="text-[11px] text-slate-500">
                Pembeda jenis hajatan yang dilayani Semoga Bridal.
              </p>
              <ul className="space-y-2 text-xs divide-y divide-slate-100">
                {jenisAcaraList.map((ja) => (
                  <div key={ja.id} className="pt-2">
                    <span className="font-bold text-slate-900 block">{ja.nama}</span>
                    <span className="text-[11px] text-slate-500">{ja.deskripsi}</span>
                  </div>
                ))}
              </ul>
            </div>

            {/* Entitas PembayaranVendor */}
            <div className="bg-white rounded-3xl p-6 border border-[#EAE2D4] shadow-sm space-y-3">
              <div className="flex items-center space-x-2 text-emerald-700 font-bold text-xs uppercase">
                <CreditCard className="w-4 h-4" />
                <span>Entitas: PembayaranVendor</span>
              </div>
              <p className="text-[11px] text-slate-500">
                Pencatatan honorarium vendor terhubung per pesanan/booking.
              </p>
              <ul className="space-y-2 text-xs divide-y divide-slate-100">
                {pembayaranVendorList.map((pv) => (
                  <div key={pv.id_pembayaran_vendor} className="pt-2">
                    <div className="flex justify-between font-bold text-slate-900">
                      <span>{pv.nama_vendor} ({pv.jenis_layanan})</span>
                      <span className="text-emerald-700">Rp {pv.nominal_bayar.toLocaleString('id-ID')}</span>
                    </div>
                    <span className="text-[11px] text-slate-500 block">{pv.catatan}</span>
                    <span className="text-[10px] text-emerald-800 font-semibold">Status: Lunas • {pv.tanggal_bayar}</span>
                  </div>
                ))}
              </ul>
            </div>

            {/* Entitas Notifikasi */}
            <div className="bg-white rounded-3xl p-6 border border-[#EAE2D4] shadow-sm space-y-3">
              <div className="flex items-center space-x-2 text-sky-700 font-bold text-xs uppercase">
                <Bell className="w-4 h-4" />
                <span>Notifikasi Sistem</span>
              </div>
              <p className="text-[11px] text-slate-500">
                Notifikasi tahapan persiapan bagi pelanggan dan vendor.
              </p>
              <ul className="space-y-2 text-xs divide-y divide-slate-100">
                {(allNotifications.length > 0 ? allNotifications.slice(0, 5) : notifikasiList).map((n) => (
                  <div key={n.id} className="pt-2">
                    <div className="flex justify-between text-[11px] font-bold text-slate-700">
                      <span>{n.title || `Kepada: ${n.penerima}`}</span>
                      <span className="text-slate-400">{n.time || n.tanggal}</span>
                    </div>
                    <p className="text-slate-900 text-xs mt-0.5 leading-tight">{n.message || n.pesan}</p>
                    <span className="text-[10px] text-sky-700 font-bold uppercase">{n.type || n.jenis}</span>
                  </div>
                ))}
              </ul>
            </div>

          </div>
        </div>
      )}

      {/* TAB 5: JADWAL & TIMELINE (PRIORITAS 3) */}
      {activeTab === 'timeline' && (
        <div className="animate-fade-in">
          <JadwalTimeline />
        </div>
      )}

      {/* TAB 7: VERIFIKASI PEMBAYARAN (PRIORITAS 2) */}
      {activeTab === 'pembayaran' && (
        <div className="animate-fade-in">
          <VerifikasiPembayaran
            onNavigateTab={(tab) => {
              if (tab === 'admin-negosiasi') setActiveTab('negosiasi');
              else if (tab === 'admin-jadwal') setActiveTab('timeline');
            }}
          />
        </div>
      )}

      {/* TAB 8: NEGOSIASI BOOKING (PRIORITAS 2) */}
      {activeTab === 'negosiasi' && (
        <div className="animate-fade-in">
          <NegosiasiKonfirmasi
            onNavigateTab={(tab) => {
              if (tab === 'admin-pembayaran' || tab === 'pembayaran') setActiveTab('pembayaran');
              else if (tab === 'admin-jadwal' || tab === 'timeline') setActiveTab('timeline');
            }}
          />
        </div>
      )}

      {/* TAB 9: ALOKASI VENDOR (PRIORITAS 2) */}
      {activeTab === 'vendor' && (
        <div className="animate-fade-in">
          <AlokasiVendor initialViewMode="allocation" />
        </div>
      )}

      {/* TAB 9B: KELOLA AKUN MITRA VENDOR (UC-05) */}
      {activeTab === 'vendor-accounts' && (
        <div className="animate-fade-in">
          <AlokasiVendor initialViewMode="accounts" />
        </div>
      )}

      {/* TAB 10: KELOLA KATALOG & PAKET (UC-06) */}
      {activeTab === 'kelola' && (
        <div className="animate-fade-in">
          <KelolaKatalogPaket initialObjek={kelolaObjek} />
        </div>
      )}

      {/* TAB 10B: KAS KELUAR & PENGELUARAN OPERASIONAL (PRD v1.5) */}
      {activeTab === 'pengeluaran' && (
        <div className="animate-fade-in">
          <KelolaPengeluaran />
        </div>
      )}

      {/* TAB 11: LAPORAN KEUANGAN & TRANSAKSI (UC-07) */}
      {activeTab === 'laporan' && (
        <div className="animate-fade-in">
          <LaporanKeuangan onNavigate={onNavigate} />
        </div>
      )}

      {/* NOTIFICATION DRAWER / MODAL (PRIORITAS 3) */}
      {showNotifDrawer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full border border-[#EAE2D4] shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
            {/* Drawer Header */}
            <div className="p-5 bg-gradient-to-r from-[#0B1325] via-[#162A45] to-[#1B2D50] text-white flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 rounded-xl bg-amber-400/20 text-amber-300 flex items-center justify-center shadow-inner">
                  <Bell className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-base">Pusat Notifikasi Sistem</h3>
                  <span className="text-[11px] text-slate-300">
                    {unreadNotifsCount} pemberitahuan belum dibaca
                  </span>
                </div>
              </div>
              <button
                onClick={() => setShowNotifDrawer(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-300 hover:text-white transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Actions Bar */}
            <div className="p-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
              <button
                onClick={handleMarkAllNotifsRead}
                className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 font-semibold text-slate-700 transition shadow-sm"
              >
                Tandai Semua Dibaca
              </button>
              <button
                onClick={handleBroadcastTimelineNotification}
                className="px-3 py-1.5 rounded-xl bg-[#0B1325] text-amber-300 hover:bg-[#162A45] font-bold transition flex items-center space-x-1.5 shadow-sm"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Tes Siar Notifikasi Timeline</span>
              </button>
            </div>

            {/* Notification Items List */}
            <div className="p-4 space-y-3 overflow-y-auto divide-y divide-slate-100 flex-1">
              {allNotifications.length === 0 ? (
                <div className="text-center py-10 text-slate-400 text-xs">
                  Belum ada notifikasi sistem yang tercatat.
                </div>
              ) : (
                allNotifications.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => handleMarkNotifRead(n.id, n.bookingId)}
                    className={`pt-3 first:pt-0 p-3 rounded-2xl cursor-pointer transition ${
                      !n.is_read ? 'bg-amber-50/70 border border-amber-200/80 shadow-sm' : 'hover:bg-slate-50 border border-transparent'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center space-x-2">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${!n.is_read ? 'bg-amber-500 animate-ping' : 'bg-slate-300'}`} />
                        <h4 className="text-xs font-bold text-slate-900">{n.title}</h4>
                      </div>
                      <span className="text-[10px] text-slate-400 shrink-0">{n.time}</span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1 leading-relaxed pl-4">
                      {n.message}
                    </p>
                    <div className="flex items-center justify-between mt-2 pl-4">
                      <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                        {n.type}
                      </span>
                      {!n.is_read && (
                        <span className="text-[10px] text-amber-800 font-semibold flex items-center space-x-1">
                          {n.bookingId ? 'Klik untuk buka antrean pesanan →' : 'Klik untuk tandai dibaca'}
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer Status */}
            <div className="p-3 bg-slate-50 border-t border-slate-200 text-center">
              <span className="text-[10px] text-slate-500 font-medium">
                Tersinkronisasi otomatis dengan tabel <code className="text-amber-700 font-mono">sb_notifications</code> di Supabase PostgreSQL
              </span>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
