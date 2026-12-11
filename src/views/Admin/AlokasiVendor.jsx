import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useBridal } from '../../context/BridalContext';
import AddVendorModal from '../../components/Vendor/AddVendorModal';
import {
  Users,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  FileCheck,
  ArrowLeft,
  DollarSign,
  Building,
  Sparkles,
  Calendar,
  Lock,
  Search,
  Bell,
  Check,
  X,
  AlertTriangle,
  UserCheck,
  RefreshCw,
  Phone,
  UserPlus,
  Link as LinkIcon,
  Copy,
  ExternalLink,
  ShieldCheck,
  Mail,
  Key,
  Power,
  Clock,
  Zap
} from 'lucide-react';
import StatusBadge from '../../components/Shared/StatusBadge';
import {
  generateMagicLink,
  regenerateMagicLink,
  toggleLinkStatus,
  buildMagicLinkUrl,
  getLinkDisplayStatus,
  getLinkRecord,
  getAllVendorLinks,
  getPublicBaseUrl,
  setPublicBaseUrl,
  isLocalOriginUrl,
} from '../../utils/vendorMagicLink';

export default function AlokasiVendor({ initialViewMode = 'allocation' }) {
  const {
    bookings,
    vendors,
    vendorAvailability,
    assignVendorToEvent,
    payVendor,
    createVendorAccount,
    showToast
  } = useBridal();

  // Mode: 'allocation' (Gambar 2.25), 'payment' (Gambar 2.26), or 'accounts' (PRD GAP-01 / UC-05)
  const [viewMode, setViewMode] = useState(initialViewMode);

  useEffect(() => {
    if (initialViewMode) {
      setViewMode(initialViewMode);
    }
  }, [initialViewMode]);

  // State Manajemen Akun Mitra Vendor
  const [showAddVendorModal, setShowAddVendorModal] = useState(false);
  const [vendorCategoryFilter, setVendorCategoryFilter] = useState('all');
  const [vendorSearchTerm, setVendorSearchTerm] = useState('');
  const [copiedVendorId, setCopiedVendorId] = useState(null);
  const [publicDomainInput, setPublicDomainInput] = useState(() => getPublicBaseUrl());
  const [domainVersion, setDomainVersion] = useState(0);

  // Daftar kategori dinamis (gabungan kategori inti + kategori kustom dari daftar vendor)
  const vendorCategories = useMemo(() => {
    const seen = new Map();
    ['MUA', 'Dokumentasi', 'Catering', 'MC'].forEach((c) => seen.set(c.toLowerCase(), c));
    (vendors || []).forEach((v) => {
      const cat = v?.jenisLayanan?.trim();
      if (cat && !seen.has(cat.toLowerCase())) {
        seen.set(cat.toLowerCase(), cat);
      }
    });
    return Array.from(seen.values());
  }, [vendors]);

  // ── Magic Link State ────────────────────────────────────────────────────
  // { vendorId: { rawToken, linkRecord } } – rawToken HANYA tersimpan sementara untuk ditampilkan sekali
  const [generatedLinks, setGeneratedLinks] = useState({});
  // { vendorId: true } – sedang loading generate/regenerate
  const [linkLoading, setLinkLoading] = useState({});
  // Trigger refresh tabel link
  const [linkRefreshKey, setLinkRefreshKey] = useState(0);
  // Confirm dialog sebelum regenerate
  const [confirmRegenerate, setConfirmRegenerate] = useState(null); // vendorId | null

  const refreshLinks = useCallback(() => setLinkRefreshKey((k) => k + 1), []);

  const handleGenerateMagicLink = useCallback(async (vendorId, vendorNama, isRegen = false) => {
    setLinkLoading((prev) => ({ ...prev, [vendorId]: true }));
    try {
      const result = isRegen
        ? await regenerateMagicLink(vendorId, 'admin')
        : await generateMagicLink(vendorId, 'admin');

      setGeneratedLinks((prev) => ({ ...prev, [vendorId]: result }));
      refreshLinks();
      showToast(
        isRegen
          ? `Link lama ${vendorNama} dinonaktifkan. Link baru berhasil dibuat!`
          : `Magic Link ${vendorNama} berhasil dibuat!`,
        'success'
      );
    } catch (err) {
      showToast('Gagal membuat magic link. Coba lagi.', 'error');
    } finally {
      setLinkLoading((prev) => ({ ...prev, [vendorId]: false }));
      setConfirmRegenerate(null);
    }
  }, [refreshLinks, showToast]);

  const handleToggleLinkStatus = useCallback((linkId, vendorNama, currentStatus) => {
    toggleLinkStatus(linkId);
    refreshLinks();
    showToast(
      currentStatus === 'aktif'
        ? `Link ${vendorNama} dinonaktifkan.`
        : `Link ${vendorNama} diaktifkan kembali.`,
      'info'
    );
  }, [refreshLinks, showToast]);

  // Filter: 'confirmed_only' (UC-05) or 'all'
  const [bookingFilter, setBookingFilter] = useState('confirmed_only');

  // Selected Booking for Detail Allocation Flow
  const confirmedBookings = bookings.filter(b => 
    b.status === 'approved' || 
    b.status === 'confirmed' || 
    b.statusAlur === 'Alokasi Vendor' || 
    b.statusAlur === 'Persiapan' || 
    (b.statusTahapNum && b.statusTahapNum >= 3)
  );

  const displayedBookings = bookingFilter === 'confirmed_only' && confirmedBookings.length > 0
    ? confirmedBookings
    : bookings;

  const [selectedBookingId, setSelectedBookingId] = useState(
    displayedBookings[0]?.id || bookings[0]?.id || 'SB-2026-001'
  );

  const activeBooking = bookings.find(b => b.id === selectedBookingId) || displayedBookings[0] || bookings[0];
  const targetDate = activeBooking?.tanggalAcara || '2026-07-17';

  // Modal / Drawer state for Replacement Vendor Search (Branch [Tidak])
  const [replacementModal, setReplacementModal] = useState(null); // { roleKey: 'mua' | 'dokumentasi' | 'catering' | 'mc', roleLabel: 'MUA' }
  const [searchQuery, setSearchQuery] = useState('');

  // Proof modal
  const [viewingProof, setViewingProof] = useState(null);

  // Helper to get status of a vendor on targetDate
  const getVendorStatusOnDate = (vendorId, dateStr) => {
    return vendorAvailability[vendorId]?.[dateStr] || 'Tersedia';
  };

  // Helper to check if any vendor in role is available on targetDate
  const checkRoleAvailability = (roleKey, categoryName = null) => {
    const roleNormalized = roleKey.toLowerCase();
    const categoryNormalized = (categoryName || roleKey).toLowerCase();
    const roleVendors = vendors.filter((v) => {
      const cat = v.jenisLayanan?.trim().toLowerCase() || '';
      const catSlug = cat.replace(/[^a-z0-9]+/g, '_');
      return cat === categoryNormalized || cat === roleNormalized || catSlug === roleNormalized;
    });
    const primaryRoleVendors = roleVendors.filter(v => !v.isReplacement);
    
    // Check available vendors
    const availablePrimary = primaryRoleVendors.filter(v => 
      getVendorStatusOnDate(v.id, targetDate) === 'Tersedia'
    );
    const availableAll = roleVendors.filter(v => 
      getVendorStatusOnDate(v.id, targetDate) === 'Tersedia'
    );

    return {
      hasAvailablePrimary: availablePrimary.length > 0,
      availablePrimary,
      availableAll,
      roleVendors,
      primaryRoleVendors
    };
  };

  const roles = useMemo(() => {
    const core = [
      { key: 'mua', categoryName: 'MUA', label: 'Make Up Artist (MUA)', defaultFee: 1000000 },
      { key: 'dokumentasi', categoryName: 'Dokumentasi', label: 'Dokumentasi Foto & Video', defaultFee: 2000000 },
      { key: 'catering', categoryName: 'Catering', label: 'Catering Prasmanan', defaultFee: 3000000 },
      { key: 'mc', categoryName: 'MC', label: 'Master of Ceremony (MC)', defaultFee: 1500000 },
    ];
    const coreSet = new Set(core.map((c) => c.categoryName.toLowerCase()));
    const extras = vendorCategories
      .filter((cat) => !coreSet.has(cat.toLowerCase()))
      .map((cat) => ({
        key: cat.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
        categoryName: cat,
        label: cat,
        defaultFee: 1000000,
      }));
    return [...core, ...extras];
  }, [vendorCategories]);

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-[#0B1325] via-[#162A45] to-[#1B2D50] text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-[#2B3B5C] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-amber-300 text-xs uppercase font-bold tracking-widest mb-1">
            <Sparkles className="w-4 h-4" />
            <span>Kelola Vendor & Ketersediaan</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white">
            {viewMode === 'allocation'
              ? 'Alokasi & Ketersediaan Vendor'
              : viewMode === 'payment'
              ? 'Pembayaran Vendor'
              : 'Manajemen Akun Mitra Vendor'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            {viewMode === 'allocation'
              ? 'Admin • Semoga Bridal Kupang — Verifikasi kalender ketersediaan mitra, alokasikan vendor utama/pengganti, dan kunci penugasan resmi acara.'
              : viewMode === 'payment'
              ? 'Admin • Semoga Bridal Kupang — Catat dan verifikasi pencairan honorarium vendor mitra terkonfirmasi.'
              : 'Admin • Semoga Bridal Kupang — Buat kredensial login mitra, tetapkan peran (MUA/Dokumentasi/Catering/MC), dan bagikan tautan khusus vendor.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setViewMode('allocation')}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs transition flex items-center space-x-1.5 ${
              viewMode === 'allocation'
                ? 'bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] shadow-lg'
                : 'bg-[#15233E] border border-[#2B3B5C] text-slate-300 hover:text-white hover:bg-[#1c2e50]'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Alokasi Kemitraan</span>
          </button>

          <button
            onClick={() => setViewMode('payment')}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs transition flex items-center space-x-1.5 ${
              viewMode === 'payment'
                ? 'bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] shadow-lg'
                : 'bg-[#15233E] border border-[#2B3B5C] text-slate-300 hover:text-white hover:bg-[#1c2e50]'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>Pembayaran Honor</span>
          </button>

          <button
            onClick={() => setViewMode('accounts')}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs transition flex items-center space-x-1.5 ${
              viewMode === 'accounts'
                ? 'bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] shadow-lg'
                : 'bg-[#15233E] border border-[#2B3B5C] text-slate-300 hover:text-white hover:bg-[#1c2e50]'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Kelola Akun Mitra</span>
          </button>

          <button
            onClick={() => setShowAddVendorModal(true)}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition flex items-center space-x-1.5"
          >
            <UserPlus className="w-4 h-4" />
            <span>+ Akun Vendor Baru</span>
          </button>
        </div>
      </div>

      {/* VIEW 1: ALOKASI VENDOR BERDASARKAN DIAGRAM UC-05 */}
      {viewMode === 'allocation' && (
        <div className="space-y-6">

          {/* STEP 1: MEMBUKA MENU ALOKASI VENDOR UNTUK PESANAN YANG DIKONFIRMASI */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EAE2D4] shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#EAE2D4] pb-4">
              <div>
                <div className="flex items-center space-x-2 text-xs font-bold text-amber-700 uppercase tracking-wider">
                  <span className="w-2 h-2 rounded-full bg-amber-600 animate-ping" />
                  <span>Menu Alokasi Vendor untuk Pesanan yang Dikonfirmasi</span>
                </div>
                <h2 className="text-lg font-serif font-bold text-slate-900 mt-1">
                  Pilih Pesanan Acara yang Telah Dikonfirmasi
                </h2>
                <p className="text-xs text-slate-500">
                  Hanya pesanan yang telah disetujui (Negosiasi / Pembayaran DP tervalidasi) yang dialokasikan mitra vendornya.
                </p>
              </div>

              {/* Filter Switcher */}
              <div className="flex items-center space-x-2 bg-slate-100 p-1 rounded-2xl border border-slate-200 text-xs">
                <button
                  type="button"
                  onClick={() => setBookingFilter('confirmed_only')}
                  className={`px-3 py-1.5 rounded-xl font-bold transition ${
                    bookingFilter === 'confirmed_only'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Pesanan Dikonfirmasi ({confirmedBookings.length})
                </button>
                <button
                  type="button"
                  onClick={() => setBookingFilter('all')}
                  className={`px-3 py-1.5 rounded-xl font-bold transition ${
                    bookingFilter === 'all'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Semua Pesanan ({bookings.length})
                </button>
              </div>
            </div>

            {/* Confirmed Bookings Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
              {displayedBookings.map((b) => {
                const isSelected = b.id === activeBooking?.id;
                const allocatedCount = Object.keys(b.alokasiVendor || {}).length;

                return (
                  <div
                    key={b.id}
                    onClick={() => setSelectedBookingId(b.id)}
                    className={`p-4 rounded-2xl border cursor-pointer transition text-xs space-y-2 ${
                      isSelected
                        ? 'border-amber-500 bg-amber-50/60 shadow-md ring-2 ring-amber-400/30'
                        : 'border-[#EAE2D4] hover:bg-slate-50 bg-[#FAF8F5]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 text-sm">{b.namaKlien}</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white text-slate-700 border border-slate-200 font-bold">
                        #{b.id}
                      </span>
                    </div>

                    <div className="flex items-center space-x-2 text-slate-600">
                      <Calendar className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span className="font-semibold text-slate-900">{b.tanggalAcara}</span>
                      <span>•</span>
                      <span>{b.namaPaket}</span>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 text-[11px]">
                      <span className="text-slate-500">Status Alokasi:</span>
                      <span className={`font-bold px-2 py-0.5 rounded-full text-[10px] ${
                        allocatedCount >= 3
                          ? 'bg-emerald-100 text-emerald-800'
                          : allocatedCount > 0
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-200 text-slate-600'
                      }`}>
                        {allocatedCount} / 4 Layanan Terkunci
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* STEP 2: MELIHAT KALENDER KETERSEDIAAN SELURUH VENDOR */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EAE2D4] shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#EAE2D4] pb-4">
              <div>
                <div className="flex items-center space-x-2 text-xs font-bold text-indigo-700 uppercase tracking-wider">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Kalender Ketersediaan Seluruh Vendor</span>
                </div>
                <h2 className="text-lg font-serif font-bold text-slate-900 mt-1">
                  Matriks Ketersediaan Vendor pada Tanggal Acara: {targetDate}
                </h2>
                <p className="text-xs text-slate-500">
                  Acara: <strong>{activeBooking?.namaKlien}</strong> • Lokasi: {activeBooking?.lokasiAcara}
                </p>
              </div>

              <div className="flex items-center space-x-3 text-xs">
                <div className="flex items-center space-x-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <span className="text-slate-600 font-medium">Tersedia</span>
                </div>
                <div className="flex items-center space-x-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
                  <span className="text-slate-600 font-medium">Tidak Tersedia</span>
                </div>
                <div className="flex items-center space-x-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#0B1325]" />
                  <span className="text-slate-600 font-medium">Booked (Terkunci)</span>
                </div>
              </div>
            </div>

            {/* ALL VENDORS AVAILABILITY GRID ON TARGET DATE */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {vendors.map((v) => {
                const status = getVendorStatusOnDate(v.id, targetDate);
                const isBooked = status === 'Booked';
                const isAvailable = status === 'Tersedia';

                return (
                  <div
                    key={v.id}
                    className={`p-3.5 rounded-2xl border text-xs flex flex-col justify-between transition ${
                      isBooked
                        ? 'bg-[#0B1325] text-white border-[#0B1325] shadow-sm'
                        : isAvailable
                        ? 'bg-emerald-50/70 border-emerald-300 text-slate-900'
                        : 'bg-slate-100 border-slate-200 text-slate-500'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className={`text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full ${
                          isBooked ? 'bg-amber-400 text-slate-900' : 'bg-white/80 text-slate-700 border border-slate-200'
                        }`}>
                          {v.jenisLayanan}
                        </span>
                        {v.isReplacement && (
                          <span className="text-[9px] bg-sky-100 text-sky-800 font-bold px-1.5 py-0.2 rounded">
                            Mitra Cadangan
                          </span>
                        )}
                      </div>
                      <h4 className="font-bold text-sm mt-1.5">{v.nama}</h4>
                      <p className={`text-[11px] mt-0.5 ${isBooked ? 'text-slate-300' : 'text-slate-500'}`}>
                        Fee Acuan: Rp {v.fee?.toLocaleString('id-ID')}
                      </p>
                    </div>

                    <div className="mt-3 pt-2 border-t border-slate-200/40 flex items-center justify-between">
                      <span className="text-[10px] text-slate-400">Status {targetDate}:</span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        isBooked
                          ? 'bg-amber-400 text-slate-950'
                          : isAvailable
                          ? 'bg-emerald-200 text-emerald-900'
                          : 'bg-slate-300 text-slate-700'
                      }`}>
                        {status}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* STEP 3: DECISION DIAMOND "Ada vendor tersedia pada tanggal acara?" & ALLOCATION ACTION */}
            <div className="pt-4 border-t border-[#EAE2D4] space-y-4">
              <div className="flex items-center space-x-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
                <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold">Evaluasi</span>
                <span>Ketersediaan Tiap Layanan Acara #{activeBooking?.id}</span>
              </div>

              <div className="space-y-4">
                {roles.map((r) => {
                  const currentAlloc = activeBooking?.alokasiVendor?.[r.key];
                  const { hasAvailablePrimary, availablePrimary, availableAll, primaryRoleVendors } = checkRoleAvailability(r.key, r.categoryName);

                  return (
                    <div
                      key={r.key}
                      className="p-5 rounded-2xl border border-[#EAE2D4] bg-[#FAF8F5] flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      {/* Left: Role & Current Allocation Info */}
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <h3 className="font-bold text-sm text-slate-900">{r.label}</h3>
                          {currentAlloc && (
                            <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold flex items-center">
                              <Lock className="w-3 h-3 mr-1 text-emerald-700" />
                              Terkunci: {currentAlloc.nama}
                            </span>
                          )}
                          {currentAlloc?.isReplacement && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 font-bold">
                              Mitra Pengganti
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-slate-500">
                          {currentAlloc
                            ? `Honor disepakati: Rp ${currentAlloc.fee?.toLocaleString('id-ID')} • Status Kesiapan: ${currentAlloc.statusKerja || 'Menunggu Konfirmasi'}`
                            : `Belum ada vendor yang dikunci untuk layanan ini pada tanggal ${targetDate}`}
                        </p>
                      </div>

                      {/* Right: Decision Diamond [Ya] vs [Tidak] Actions */}
                      <div className="flex flex-wrap items-center gap-2">
                        {/* BRANCH [YA]: Ada vendor utama tersedia */}
                        {hasAvailablePrimary ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[10px] font-bold px-2.5 py-1 rounded-xl bg-emerald-100 text-emerald-900 border border-emerald-300 flex items-center">
                              <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-700" />
                              [Ya] {availablePrimary.length} Vendor Tersedia
                            </span>

                            {availablePrimary.map((vnd) => (
                              <button
                                key={vnd.id}
                                type="button"
                                onClick={() => assignVendorToEvent(activeBooking.id, r.key, vnd, { isReplacement: false })}
                                className="px-3.5 py-1.5 rounded-xl bg-[#0B1325] hover:bg-[#162A45] text-amber-300 font-bold text-xs shadow-sm transition flex items-center space-x-1"
                              >
                                <Lock className="w-3 h-3" />
                                <span>Pilih {vnd.nama}</span>
                              </button>
                            ))}
                          </div>
                        ) : (
                          /* BRANCH [TIDAK]: Tidak ada vendor utama tersedia */
                          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
                            {/* Peringatan: "Tidak ada vendor tersedia" */}
                            <div className="p-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center space-x-1.5">
                              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                              <span>[Tidak] Tidak ada vendor utama tersedia pada tanggal ini!</span>
                            </div>

                            {/* Tombol: Mencari vendor pengganti */}
                            <button
                              type="button"
                              onClick={() => {
                                setReplacementModal({ roleKey: r.key, categoryName: r.categoryName, roleLabel: r.label, defaultFee: r.defaultFee });
                                setSearchQuery('');
                              }}
                              className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-bold text-xs shadow transition flex items-center space-x-1.5"
                            >
                              <Search className="w-3.5 h-3.5" />
                              <span>Mencari Vendor Pengganti</span>
                            </button>
                          </div>
                        )}

                        {/* Quick switch to alternative partners if already assigned */}
                        {currentAlloc && (
                          <button
                            type="button"
                            onClick={() => {
                              setReplacementModal({ roleKey: r.key, categoryName: r.categoryName, roleLabel: r.label, defaultFee: r.defaultFee });
                              setSearchQuery('');
                            }}
                            className="px-2.5 py-1 rounded-xl border border-slate-300 text-slate-600 hover:bg-slate-200 text-xs font-bold transition"
                            title="Ganti atau alihkan penugasan"
                          >
                            Ganti Mitra
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

          {/* TABLE OF CONFIRMED BOOKINGS WITH DETAILED ALLOCATION STATUS (Mockup Gambar 2.25) */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EAE2D4] shadow-sm space-y-6">
            <div>
              <h2 className="text-lg font-serif font-bold text-slate-900">
                Penugasan Kemitraan Vendor Terhadap Acara Klien
              </h2>
              <p className="text-xs text-slate-500">
                Daftar ringkasan alokasi seluruh pesanan. Pastikan vendor telah menerima notifikasi penugasan dan mengonfirmasi kesiapan.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#EAE2D4] text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-[#FAF8F5]">
                    <th className="py-3 px-4 rounded-l-xl">Nama Studio / Vendor</th>
                    <th className="py-3 px-4">Kategori</th>
                    <th className="py-3 px-4">Tipe Kemitraan</th>
                    <th className="py-3 px-4">Kontak & WhatsApp</th>
                    <th className="py-3 px-4">Fee Acuan</th>
                    <th className="py-3 px-4 rounded-r-xl text-center min-w-[240px]">Link Akses Vendor (Magic Link)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE2D4]">
                  {vendors
                    .filter((v) => {
                      if (vendorCategoryFilter !== 'all' && v.jenisLayanan?.toLowerCase() !== vendorCategoryFilter.toLowerCase()) {
                        return false;
                      }
                      if (vendorSearchTerm) {
                        const q = vendorSearchTerm.toLowerCase();
                        return (
                          v.nama?.toLowerCase().includes(q) ||
                          v.kontak?.toLowerCase().includes(q) ||
                          v.id?.toLowerCase().includes(q)
                        );
                      }
                      return true;
                    })
                    .map((v) => {
                      const displayStatus = getLinkDisplayStatus(v.id);
                      const linkRecord = getLinkRecord(v.id);
                      const freshGenerated = generatedLinks[v.id];
                      const isLinkLoading = linkLoading[v.id];
                      const isCopied = copiedVendorId === v.id;

                      const statusBadgeMap = {
                        belum_dibuat: { label: 'Belum Dibuat', cls: 'bg-slate-100 text-slate-600 border border-slate-200' },
                        aktif: { label: '✓ Aktif', cls: 'bg-emerald-50 text-emerald-800 border border-emerald-300' },
                        nonaktif: { label: '— Dinonaktifkan', cls: 'bg-rose-50 text-rose-700 border border-rose-200' },
                        kedaluwarsa: { label: '⌛ Kedaluwarsa', cls: 'bg-amber-50 text-amber-800 border border-amber-300' },
                      };
                      const statusBadge = statusBadgeMap[displayStatus] || statusBadgeMap.belum_dibuat;

                      const lastAccessed = linkRecord?.lastAccessedAt
                        ? new Date(linkRecord.lastAccessedAt).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit'
                          })
                        : null;

                      const handleCopyFreshLink = () => {
                        if (!freshGenerated?.rawToken) return;
                        const url = buildMagicLinkUrl(freshGenerated.rawToken);
                        navigator.clipboard?.writeText(url);
                        setCopiedVendorId(v.id);
                        showToast(`Link akses ${v.nama} berhasil disalin!`, 'success');
                        setTimeout(() => setCopiedVendorId(null), 2500);
                      };

                      return (
                        <tr key={v.id} className="text-slate-800 hover:bg-[#FCF8EE]/60 transition">
                          <td className="py-4 px-4 font-bold text-slate-900">
                            <div>{v.nama}</div>
                            <span className="text-[10px] text-slate-400 font-mono">Kode: #{v.id}</span>
                            {v.email && (
                              <div className="text-[11px] text-slate-500 font-normal">{v.email}</div>
                            )}
                          </td>
                          <td className="py-4 px-4 font-semibold text-slate-700">
                            <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 border border-slate-200 text-[11px]">
                              {v.jenisLayanan}
                            </span>
                          </td>
                          <td className="py-4 px-4">
                            {v.isReplacement ? (
                              <span className="px-2.5 py-1 rounded-full bg-sky-100 text-sky-800 font-bold text-[10px]">
                                Mitra Cadangan
                              </span>
                            ) : (
                              <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                                Mitra Utama
                              </span>
                            )}
                          </td>
                          <td className="py-4 px-4">
                            <div className="flex items-center space-x-1.5 text-slate-700">
                              <Phone className="w-3.5 h-3.5 text-slate-400" />
                              <span>{v.kontak || '-'}</span>
                            </div>
                            {v.kontak && (
                              <a
                                href={`https://wa.me/${v.kontak.replace(/[^0-9]/g, '')}`}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[10px] text-emerald-600 hover:underline font-semibold mt-0.5 inline-block"
                              >
                                Hubungi via WhatsApp ↗
                              </a>
                            )}
                          </td>
                          <td className="py-4 px-4 font-bold text-slate-900">
                            Rp {Number(v.fee || 0).toLocaleString('id-ID')}
                          </td>

                          {/* ── Magic Link Column (PRD UC-08) ── */}
                          <td className="py-4 px-4">
                            <div className="flex flex-col gap-2 items-start">
                              {/* Status Badge & Last Accessed Info */}
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusBadge.cls}`}>
                                  {statusBadge.label}
                                </span>
                                {lastAccessed && (
                                  <span className="text-[10px] text-slate-400 flex items-center gap-0.5" title={`Terakhir diakses: ${lastAccessed}`}>
                                    <Clock className="w-3 h-3 text-slate-400" />
                                    <span>{lastAccessed}</span>
                                  </span>
                                )}
                              </div>

                              {/* Freshly Generated Token Action Box */}
                              {freshGenerated?.rawToken && (
                                <div className="w-full p-2.5 bg-amber-50 rounded-xl border border-amber-200/90 text-left space-y-1.5">
                                  <div className="flex items-center space-x-1 text-[10px] text-amber-900 font-bold">
                                    <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                    <span>Link Baru Siap Dibagikan:</span>
                                  </div>
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <button
                                      type="button"
                                      onClick={handleCopyFreshLink}
                                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition flex items-center space-x-1 ${
                                        isCopied
                                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                          : 'bg-amber-500 hover:bg-amber-600 text-white shadow'
                                      }`}
                                    >
                                      {isCopied ? <Check className="w-3 h-3 text-emerald-700" /> : <Copy className="w-3 h-3" />}
                                      <span>{isCopied ? 'Tersalin' : 'Salin Link'}</span>
                                    </button>

                                    {v.kontak && (
                                      <a
                                        href={`https://api.whatsapp.com/send?phone=${v.kontak.replace(/[^0-9]/g, '')}&text=${encodeURIComponent(
                                          `Halo ${v.nama}, berikut tautan akses dashboard vendor Anda di Semoga Bridal Kupang (akses langsung tanpa login):

${buildMagicLinkUrl(freshGenerated.rawToken)}

Mohon simpan link ini dan jangan dibagikan ke pihak lain.`
                                        )}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold transition flex items-center space-x-1 shadow"
                                      >
                                        <Phone className="w-3 h-3" />
                                        <span>Kirim WA</span>
                                      </a>
                                    )}
                                  </div>
                                </div>
                              )}

                              {/* Control Buttons */}
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {displayStatus === 'belum_dibuat' ? (
                                  <button
                                    type="button"
                                    disabled={isLinkLoading}
                                    onClick={() => handleGenerateMagicLink(v.id, v.nama, false)}
                                    className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 text-xs font-bold transition flex items-center space-x-1 shadow-2xs disabled:opacity-50"
                                  >
                                    {isLinkLoading ? (
                                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <Zap className="w-3.5 h-3.5 text-amber-400" />
                                    )}
                                    <span>Buat Link Akses</span>
                                  </button>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      disabled={isLinkLoading}
                                      onClick={() => setConfirmRegenerate({ vendorId: v.id, vendorNama: v.nama })}
                                      title="Ganti link akses baru (link lama akan otomatis tidak berlaku)"
                                      className="px-2.5 py-1 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700 text-[11px] font-bold transition flex items-center space-x-1 disabled:opacity-50"
                                    >
                                      {isLinkLoading ? (
                                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                      ) : (
                                        <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
                                      )}
                                      <span>Ganti (Regenerate)</span>
                                    </button>

                                    {linkRecord && (
                                      <button
                                        type="button"
                                        onClick={() => handleToggleLinkStatus(linkRecord.id, v.nama, displayStatus)}
                                        title={displayStatus === 'aktif' ? 'Nonaktifkan link akses vendor' : 'Aktifkan kembali link akses'}
                                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition flex items-center space-x-1 border ${
                                          displayStatus === 'aktif'
                                            ? 'border-rose-200 bg-rose-50/70 text-rose-700 hover:bg-rose-100'
                                            : 'border-emerald-200 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-100'
                                        }`}
                                      >
                                        <Power className="w-3 h-3" />
                                        <span>{displayStatus === 'aktif' ? 'Nonaktifkan' : 'Aktifkan'}</span>
                                      </button>
                                    )}
                                  </>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>

            {/* Bottom Button strictly matching Gambar 2.25 */}
            <div className="pt-6 border-t border-[#EAE2D4] flex justify-start">
              <button
                onClick={() => setViewMode('payment')}
                className="px-8 py-3 rounded-xl bg-gradient-to-r from-[#111E38] to-[#1B2D50] text-amber-300 text-xs font-bold shadow-md hover:brightness-110 transition flex items-center space-x-2"
              >
                <DollarSign className="w-4 h-4" />
                <span>Catat Pembayaran Vendor</span>
              </button>
            </div>

          </div>

        </div>
      )}

      {/* VIEW 2: PEMBAYARAN VENDOR ACARA (Mockup Gambar 2.26) */}
      {viewMode === 'payment' && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EAE2D4] shadow-sm space-y-6">
          <div>
            <h2 className="text-lg font-serif font-bold text-slate-900">
              Pembayaran Vendor Acara
            </h2>
            <p className="text-xs text-slate-500">
              Pencatatan mutasi kas keluar untuk honorarium MUA, Dokumentasi, Catering, dan MC
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#EAE2D4] text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-[#FAF8F5]">
                  <th className="py-3 px-4 rounded-l-xl">Acara</th>
                  <th className="py-3 px-4">MUA</th>
                  <th className="py-3 px-4">Dokumentasi</th>
                  <th className="py-3 px-4">Catering</th>
                  <th className="py-3 px-4">Tanggal Pembayaran</th>
                  <th className="py-3 px-4 rounded-r-xl text-center">Status Pembayaran</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE2D4]">
                {bookings.map((booking) => {
                  const mua = booking.alokasiVendor?.mua;
                  const dok = booking.alokasiVendor?.dokumentasi;
                  const cat = booking.alokasiVendor?.catering;
                  const isAllPaid = mua?.statusBayar === 'Lunas' && dok?.statusBayar === 'Lunas' && cat?.statusBayar === 'Lunas';

                  return (
                    <tr
                      key={booking.id}
                      className="text-slate-800 hover:bg-[#FCF8EE]/60 transition"
                    >
                      <td className="py-4 px-4 font-bold text-slate-900">
                        <div>{booking.namaKlien}</div>
                        <span className="text-[10px] text-slate-400">#{booking.id}</span>
                      </td>

                      {/* MUA Box */}
                      <td className="py-4 px-4">
                        <div className="font-bold text-slate-900">{mua?.nama || 'Ayu Salon'}</div>
                        <div className="text-slate-600 font-semibold">(Rp {mua?.fee?.toLocaleString('id-ID') || '1.000.000'})</div>
                        <div className="text-[10px] text-slate-400">no rek: 123882(BCA)</div>
                      </td>

                      {/* Dokumentasi Box */}
                      <td className="py-4 px-4">
                        <div className="font-bold text-slate-900">{dok?.nama || 'Capture Studio'}</div>
                        <div className="text-slate-600 font-semibold">(Rp {dok?.fee?.toLocaleString('id-ID') || '2.000.000'})</div>
                        <div className="text-[10px] text-slate-400">no rek: 123882(BRI)</div>
                      </td>

                      {/* Catering Box */}
                      <td className="py-4 px-4">
                        <div className="font-bold text-slate-900">{cat?.nama || 'Sari Rasa'}</div>
                        <div className="text-slate-600 font-semibold">(Rp {cat?.fee?.toLocaleString('id-ID') || '3.000.000'})</div>
                        <div className="text-[10px] text-slate-400">no rek: 123882(BNI)</div>
                      </td>

                      {/* Tanggal */}
                      <td className="py-4 px-4 font-medium text-slate-700">
                        12-06-2026
                      </td>

                      {/* Status Pembayaran & Tombol Bukti Transfer (Gambar 2.26) */}
                      <td className="py-4 px-4 text-center">
                        <div className="flex flex-col items-center space-y-1.5">
                          {isAllPaid ? (
                            <span className="px-5 py-1.5 rounded-xl bg-emerald-600 text-white font-bold text-xs shadow-sm">
                              Lunas ✓
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                payVendor(booking.id, 'mua', 1000000);
                                payVendor(booking.id, 'dokumentasi', 2000000);
                                payVendor(booking.id, 'catering', 3000000);
                              }}
                              className="px-4 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow"
                            >
                              Bayar Honor Vendor
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setViewingProof({
                              klien: booking.namaKlien,
                              tanggal: "12-06-2026",
                              total: 6000000
                            })}
                            className="px-4 py-1 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-[11px] shadow-sm transition"
                          >
                            Bukti Transfer
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Bottom Button: Kembali strictly matching Gambar 2.26 */}
          <div className="pt-6 border-t border-[#EAE2D4] flex justify-start">
            <button
              onClick={() => setViewMode('allocation')}
              className="px-8 py-3 rounded-xl bg-slate-200 text-slate-800 text-xs font-bold hover:bg-slate-300 transition"
            >
              Kembali
            </button>
          </div>

        </div>
      )}

      {/* VIEW 3: MANAJEMEN AKUN MITRA VENDOR (PRD GAP-01 & BAB 3.1) */}
      {viewMode === 'accounts' && (
        <div className="space-y-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-3xl border border-[#EAE2D4] shadow-sm flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Mitra Terdaftar</span>
                <div className="text-2xl font-serif font-bold text-slate-900 mt-1">{vendors.length} Studio/Mitra</div>
                <span className="text-[11px] text-slate-500">MUA, Dokumentasi, Catering, MC</span>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
                <Users className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-[#EAE2D4] shadow-sm flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Mitra Utama</span>
                <div className="text-2xl font-serif font-bold text-emerald-700 mt-1">
                  {vendors.filter(v => !v.isReplacement).length} Rekanan
                </div>
                <span className="text-[11px] text-slate-500">Diprioritaskan sebagai mitra utama</span>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                <ShieldCheck className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-[#EAE2D4] shadow-sm flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Mitra Cadangan</span>
                <div className="text-2xl font-serif font-bold text-sky-700 mt-1">
                  {vendors.filter(v => v.isReplacement).length} Rekanan
                </div>
                <span className="text-[11px] text-slate-500">Dipilih sebagai mitra cadangan</span>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-sky-100 text-sky-800 flex items-center justify-center font-bold">
                <AlertTriangle className="w-6 h-6" />
              </div>
            </div>
          </div>

          {/* Master Table Card */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EAE2D4] shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#EAE2D4] pb-4">
              <div>
                <h2 className="text-lg font-serif font-bold text-slate-900">
                  Daftar Master Mitra & Kredensial Akses
                </h2>
                <p className="text-xs text-slate-500">
                  Kelola profil, kategori layanan, honor acuan, dan bagikan tautan khusus login ke masing-masing mitra.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowAddVendorModal(true)}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow transition flex items-center space-x-1.5 self-start sm:self-auto"
              >
                <UserPlus className="w-4 h-4" />
                <span>+ Daftarkan Mitra Baru</span>
              </button>
            </div>

            {/* Filter & Search Bar (Dinamis mencakup kategori kustom baru) */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap gap-1.5">
                {['all', ...vendorCategories].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setVendorCategoryFilter(cat)}
                    className={`px-3 py-1.5 rounded-xl font-bold transition ${
                      vendorCategoryFilter === cat
                        ? 'bg-slate-900 text-amber-300 shadow-2xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {cat === 'all' ? 'Semua Kategori' : cat}
                  </button>
                ))}
              </div>

              <div className="relative w-full md:w-64">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari nama atau telepon..."
                  value={vendorSearchTerm}
                  onChange={(e) => setVendorSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-amber-500 bg-[#FAF8F5]"
                />
              </div>
            </div>

            {/* Peringatan jika dijalankan dari localhost agar link tetap bisa dibuka di HP/perangkat lain */}
            {isLocalOriginUrl() && (
              <div className="p-3.5 bg-amber-50 border border-amber-300 rounded-2xl space-y-2 text-xs text-amber-950">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Perhatian Domain Lokal (<code className="bg-amber-100 px-1 rounded">localhost</code>):</span>
                    <p className="text-[11px] text-amber-800 leading-relaxed mt-0.5">
                      Link dengan alamat <strong>localhost</strong> tidak bisa dibuka di HP/perangkat orang lain. Pastikan Anda membuka web ini melalui URL hosting/publik, atau masukkan URL domain publik Anda di bawah agar link yang disalin langsung memakai domain online:
                    </p>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    placeholder="https://semogabridal.vercel.app (domain publik Anda)"
                    value={publicDomainInput}
                    onChange={(e) => setPublicDomainInput(e.target.value)}
                    className="flex-1 px-3 py-1.5 rounded-xl border border-amber-300 bg-white text-[11px] text-slate-800 focus:outline-none focus:border-amber-500"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const saved = setPublicBaseUrl(publicDomainInput);
                      setPublicDomainInput(saved || getPublicBaseUrl());
                      setDomainVersion((v) => v + 1);
                      showToast(saved ? `Domain link vendor diatur ke ${saved}` : 'Domain link direset ke origin saat ini.', 'success');
                    }}
                    className="px-4 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] shrink-0"
                  >
                    Simpan Domain Publik
                  </button>
                </div>
              </div>
            )}

            {/* Security Notice for Vendor Magic Link */}
            <div className="p-3.5 bg-amber-50/80 border border-amber-200/80 rounded-2xl flex items-start gap-2.5 text-xs text-amber-900">
              <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <span className="font-bold">Keamanan Akses Vendor (Magic Link Lintas Perangkat):</span>
                <p className="text-[11px] text-amber-800 leading-relaxed">
                  Token akses vendor disinkronkan ke database cloud sehingga dapat langsung dibuka oleh mitra di HP atau perangkat lain tanpa login. Pastikan link hanya dibagikan ke kontak resmi vendor bersangkutan. Anda dapat menonaktifkan atau mengganti (regenerate) link kapan saja.
                </p>
              </div>
            </div>

            {/* Vendors Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#EAE2D4] text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-[#FAF8F5]">
                    <th className="py-3 px-4 rounded-l-xl">Nama Studio / Vendor</th>
                    <th className="py-3 px-4">Kategori</th>
                    <th className="py-3 px-4">Tipe Kemitraan</th>
                    <th className="py-3 px-4">Kontak & WhatsApp</th>
                    <th className="py-3 px-4">Fee Acuan</th>
                    <th className="py-3 px-4 rounded-r-xl text-center">Tautan Khusus Akses</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE2D4]">
                  {vendors
                    .filter((v) => {
                      if (vendorCategoryFilter !== 'all' && v.jenisLayanan?.toLowerCase() !== vendorCategoryFilter.toLowerCase()) {
                        return false;
                      }
                      if (vendorSearchTerm) {
                        const q = vendorSearchTerm.toLowerCase();
                        return (
                          v.nama?.toLowerCase().includes(q) ||
                          v.kontak?.toLowerCase().includes(q) ||
                          v.id?.toLowerCase().includes(q)
                        );
                      }
                      return true;
                    })
                    .map((v) => {
                      const displayStatus = getLinkDisplayStatus(v.id);
                      const linkRecord = getLinkRecord(v.id);
                      const freshGenerated = generatedLinks[v.id];
                      const isLinkLoading = linkLoading[v.id];
                      const isCopied = copiedVendorId === v.id;

                      const statusBadgeMap = {
                        belum_dibuat: { label: 'Belum Dibuat', cls: 'bg-slate-100 text-slate-600 border border-slate-200' },
                        aktif: { label: '✓ Aktif', cls: 'bg-emerald-50 text-emerald-800 border border-emerald-300' },
                        nonaktif: { label: '— Dinonaktifkan', cls: 'bg-rose-50 text-rose-700 border border-rose-200' },
                        kedaluwarsa: { label: '⌛ Kedaluwarsa', cls: 'bg-amber-50 text-amber-800 border border-amber-300' },
                      };
                      const statusBadge = statusBadgeMap[displayStatus] || statusBadgeMap.belum_dibuat;

                      const rawToken = freshGenerated?.rawToken || (v.accessToken && !String(v.accessToken).startsWith('ml1|') ? v.accessToken : null);
                      const shareUrl = rawToken ? buildMagicLinkUrl(rawToken) : null;

                      const handleCopyLink = () => {
                        if (!shareUrl) return;
                        navigator.clipboard?.writeText(shareUrl);
                        setCopiedVendorId(v.id);
                        showToast(`Tautan akses ${v.nama} berhasil disalin!`, 'success');
                        setTimeout(() => setCopiedVendorId(null), 2500);
                      };

                      return (
                        <tr key={v.id} className="text-slate-800 hover:bg-[#FCF8EE]/60 transition">
                          <td className="py-4 px-4 font-bold text-slate-900">
                            <div>{v.nama}</div>
                            <span className="text-[10px] text-slate-400 font-mono">Kode: #{v.id}</span>
                            {v.email && (
                              <div className="text-[11px] text-slate-500 font-normal">{v.email}</div>
                            )}
                          </td>
                          <td className="py-4 px-4 font-semibold text-slate-700">
                            <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 border border-slate-200 text-[11px]">
                              {v.jenisLayanan}
                            </span>
                          </td>
                          <td className="py-4 px-4">
                            {v.isReplacement ? (
                              <span className="px-2.5 py-1 rounded-full bg-sky-100 text-sky-800 font-bold text-[10px]">
                                Mitra Cadangan
                              </span>
                            ) : (
                              <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                                Mitra Utama
                              </span>
                            )}
                          </td>
                          <td className="py-4 px-4">
                            <div className="flex items-center space-x-1.5 text-slate-700">
                              <Phone className="w-3.5 h-3.5 text-slate-400" />
                              <span>{v.kontak || '-'}</span>
                            </div>
                            {v.kontak && (
                              <a
                                href={`https://wa.me/${v.kontak.replace(/[^0-9]/g, '')}`}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[10px] text-emerald-600 hover:underline font-semibold mt-0.5 inline-block"
                              >
                                Hubungi via WhatsApp ↗
                              </a>
                            )}
                          </td>
                          <td className="py-4 px-4 font-bold text-slate-900">
                            Rp {Number(v.fee || 0).toLocaleString('id-ID')}
                          </td>
                          <td className="py-4 px-4">
                            <div className="flex flex-col items-center gap-1.5">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusBadge.cls}`}>
                                {statusBadge.label}
                              </span>
                              <div className="flex flex-wrap items-center justify-center gap-1.5">
                                {shareUrl ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={handleCopyLink}
                                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 ${
                                        isCopied
                                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                          : 'bg-amber-500 hover:bg-amber-600 text-white shadow-2xs'
                                      }`}
                                      title={shareUrl}
                                    >
                                      {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                                      <span>{isCopied ? 'Tersalin' : 'Salin Link'}</span>
                                    </button>
                                    {v.kontak && (
                                      <a
                                        href={`https://api.whatsapp.com/send?phone=${v.kontak.replace(/[^0-9]/g, '')}&text=${encodeURIComponent(
                                          `Halo ${v.nama}, berikut tautan akses Portal Vendor Semoga Bridal (buka langsung tanpa login):\n\n${shareUrl}`
                                        )}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center space-x-1 shadow-2xs"
                                      >
                                        <Phone className="w-3 h-3" />
                                        <span>Kirim WA</span>
                                      </a>
                                    )}
                                  </>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={isLinkLoading}
                                    onClick={() => handleGenerateMagicLink(v.id, v.nama, displayStatus !== 'belum_dibuat')}
                                    className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 text-xs font-bold transition flex items-center space-x-1.5 shadow-2xs disabled:opacity-50"
                                  >
                                    {isLinkLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5 text-amber-400" />}
                                    <span>{displayStatus === 'belum_dibuat' ? 'Buat Link Akses' : 'Buat Link Baru'}</span>
                                  </button>
                                )}

                                {linkRecord && (
                                  <button
                                    type="button"
                                    onClick={() => handleToggleLinkStatus(linkRecord.id, v.nama, displayStatus)}
                                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                                      displayStatus === 'aktif'
                                        ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                                        : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                    }`}
                                  >
                                    {displayStatus === 'aktif' ? 'Nonaktifkan' : 'Aktifkan'}
                                  </button>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL / DRAWER: MENCARI & MEMILIH VENDOR PENGGANTI (UC-05 Branch [Tidak]) */}
      {replacementModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 sm:p-8 border border-[#EAE2D4] space-y-5">
            <div className="flex items-center justify-between border-b border-[#EAE2D4] pb-4">
              <div>
                <span className="text-[10px] uppercase font-bold text-amber-700 tracking-wider">
                  Mencari & Memilih Vendor Pengganti
                </span>
                <h3 className="font-serif text-lg font-bold text-slate-900 mt-0.5">
                  Cari Vendor Pengganti: {replacementModal.roleLabel}
                </h3>
                <p className="text-xs text-slate-500">
                  Acara: {activeBooking?.namaKlien} ({targetDate})
                </p>
              </div>
              <button
                onClick={() => setReplacementModal(null)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ketik nama mitra cadangan atau kontak..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>

            {/* Replacement Vendor Candidates List */}
            <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
              {vendors
                .filter(v => {
                  const targetCat = (replacementModal.categoryName || replacementModal.roleKey || '').toLowerCase();
                  return (
                    v.jenisLayanan?.toLowerCase() === targetCat &&
                    (v.nama.toLowerCase().includes(searchQuery.toLowerCase()) || (v.kontak && v.kontak.includes(searchQuery)))
                  );
                })
                .map((vnd) => {
                  const status = getVendorStatusOnDate(vnd.id, targetDate);
                  const isAvailable = status === 'Tersedia';

                  return (
                    <div
                      key={vnd.id}
                      className="p-3.5 rounded-2xl border border-slate-200 bg-[#FAF8F5] flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-amber-50/50 transition"
                    >
                      <div>
                        <div className="flex items-center space-x-2">
                          <h4 className="font-bold text-xs text-slate-900">{vnd.nama}</h4>
                          {vnd.isReplacement && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-sky-100 text-sky-800 font-bold">
                              Mitra Cadangan
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Fee: Rp {vnd.fee?.toLocaleString('id-ID')} • Kontak: {vnd.kontak || '0812-xxxx-xxxx'}
                        </div>
                        <div className="text-[10px] mt-1 flex items-center space-x-1">
                          <span className="text-slate-400">Ketersediaan {targetDate}:</span>
                          <span className={`font-bold px-1.5 py-0.2 rounded ${
                            isAvailable ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                          }`}>
                            {status}
                          </span>
                        </div>
                      </div>

                      {/* Action: Memilih vendor pengganti */}
                      <button
                        type="button"
                        onClick={() => {
                          assignVendorToEvent(
                            activeBooking.id,
                            replacementModal.roleKey,
                            vnd,
                            { isReplacement: true, note: 'Vendor Pengganti Terpilih' }
                          );
                          setReplacementModal(null);
                        }}
                        className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow transition flex items-center justify-center space-x-1 shrink-0 w-full sm:w-auto"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Pilih Pengganti</span>
                      </button>
                    </div>
                  );
                })}
            </div>

            <div className="pt-3 border-t border-[#EAE2D4] flex justify-end">
              <button
                type="button"
                onClick={() => setReplacementModal(null)}
                className="px-5 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-100"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Proof Modal */}
      {viewingProof && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full p-6 border border-[#EAE2D4] space-y-4 text-center">
            <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center mx-auto text-emerald-800">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="font-serif text-base font-bold text-slate-900">
              Bukti Transfer Honor Vendor
            </h3>
            <p className="text-xs text-slate-500">
              Acara: <strong>{viewingProof.klien}</strong> • Tanggal {viewingProof.tanggal}
            </p>
            <div className="p-4 bg-[#FAF8F5] rounded-2xl border border-[#EAE2D4] text-xs space-y-1">
              <div className="flex justify-between">
                <span>Total Honor Dibayar:</span>
                <span className="font-bold text-emerald-700">Rp {viewingProof.total?.toLocaleString('id-ID')}</span>
              </div>
              <div className="flex justify-between text-slate-500 text-[11px]">
                <span>Status Transaksi:</span>
                <span className="font-bold text-slate-800">Berhasil (Buku Kas Keluar)</span>
              </div>
            </div>
            <button
              onClick={() => setViewingProof(null)}
              className="w-full py-2.5 rounded-xl bg-slate-900 text-amber-300 font-bold text-xs hover:bg-slate-800"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* MODAL: DAFTARKAN AKUN MITRA VENDOR BARU (KATEGORI FLEKSIBEL) */}
      <AddVendorModal
        isOpen={showAddVendorModal}
        onClose={() => setShowAddVendorModal(false)}
        vendors={vendors}
        createVendorAccount={createVendorAccount}
        showToast={showToast}
      />

      {/* MODAL KONFIRMASI REGENERATE MAGIC LINK */}
      {confirmRegenerate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 border border-[#EAE2D4] space-y-4">
            <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center mx-auto text-amber-700">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="font-serif text-base font-bold text-slate-900">
                Ganti Link Akses Vendor?
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Anda akan membuat link baru untuk <strong>{confirmRegenerate.vendorNama}</strong>.
                Link lama akan <span className="text-rose-600 font-bold">langsung tidak berlaku</span> dan vendor tidak dapat lagi menggunakan link sebelumnya.
              </p>
            </div>
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-[11px] text-amber-900 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>Sesi vendor yang sedang aktif di perangkat lain akan otomatis terputus saat link diganti.</span>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setConfirmRegenerate(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-100 transition"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => handleGenerateMagicLink(confirmRegenerate.vendorId, confirmRegenerate.vendorNama, true)}
                className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow transition flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Ya, Ganti Link</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
