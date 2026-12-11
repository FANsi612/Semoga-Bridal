import React, { useState, useEffect } from 'react';
import { useBridal } from '../../context/BridalContext';
import { useAuth } from '../../context/AuthContext';
import {
  Sparkles,
  CheckCircle2,
  Image as ImageIcon,
  Calculator,
  Calendar,
  CalendarCheck2,
  MapPin,
  FileText,
  AlertCircle,
  Plus,
  Phone,
  ArrowRight,
  Check,
  X,
  ShieldCheck,
  Layers,
  MessageSquare,
  HelpCircle,
  AlertTriangle,
  RotateCcw,
  Database
} from 'lucide-react';
import PaketDetailModal from './PaketDetailModal';
import GaleriModal from './GaleriModal';
import InteractiveBookingCalendar, { formatIndonesianDate } from '../../components/common/InteractiveBookingCalendar';

/**
 * Komponen BookingKustomisasi
 * Diimplementasikan secara ketat berdasarkan Activity Diagram UC-01: BOOKING & KUSTOMISASI PAKET
 * Swimlanes: Pelanggan -> Sistem -> Admin
 */
export default function BookingKustomisasi({ onNavigate, onNavigateTab, initialPackageId = 'gold' }) {
  const {
    paketWedding,
    nonWeddingPackages,
    katalogLayanan,
    createBooking,
    showToast,
    bookings,
    bookedDates,
    refreshBookedDates,
    refreshBookings
  } = useBridal();
  const { user, profile, customer, isAdmin, isOwner } = useAuth();

  // 1. Swimlane Pelanggan: Memilih jenis acara ('wedding' | 'non-wedding')
  const [eventType, setEventType] = useState('wedding');

  // 2. Swimlane Pelanggan: Pilih paket
  const [selectedPackageId, setSelectedPackageId] = useState(initialPackageId);

  // Decision <<decisionInput>> Kustomisasi Layanan? [Ya] / [Tidak]
  const [isCustomizing, setIsCustomizing] = useState(true);

  // Selected custom components (IDs) — default kosong agar tidak ada phantom ID
  const [selectedCustomItems, setSelectedCustomItems] = useState([]);

  // Modals state
  const [detailModalPackage, setDetailModalPackage] = useState(null);
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);

  // Form inputs (Pelanggan: Mengisi data acara)
  const [namaPemesan, setNamaPemesan] = useState('');
  const [noTelepon, setNoTelepon] = useState('');
  const [tanggalAcara, setTanggalAcara] = useState('');
  const [lokasiAcara, setLokasiAcara] = useState('');
  const [catatanTambahan, setCatatanTambahan] = useState('');

  // Pilihan Skema Pembayaran: 'cicil' (DP Min Rp 1.000.000 + Cicil/Pelunasan) | 'lunas' (Langsung Pelunasan 100%)
  const [skemaPembayaran, setSkemaPembayaran] = useState('cicil');
  // Pilihan Metode Pembayaran: 'transfer' (Transfer Bank BCA) | 'cash' (Bayar Tunai di Studio Bridal)
  const [metodePembayaran, setMetodePembayaran] = useState('transfer');

  // Refresh ketersediaan tanggal booking aktif dari database
  useEffect(() => {
    if (refreshBookedDates) {
      refreshBookedDates();
    }
  }, []);

  // Prefill otomatis data pemesan dari profil akun pelanggan yang sedang login (FR-11)
  useEffect(() => {
    if (profile?.full_name || customer?.full_name) {
      setNamaPemesan((prev) => prev || profile?.full_name || customer?.full_name || '');
    }
    if (profile?.phone || customer?.phone) {
      const sanitizedPhone = String(profile?.phone || customer?.phone || '').replace(/\D/g, '');
      setNoTelepon((prev) => prev || sanitizedPhone);
    }
  }, [profile, customer]);

  // Validasi Kelengkapan Data State (Sistem: Validasi kelengkapan data)
  const [validationError, setValidationError] = useState('');

  // Pengecekan Ketersediaan Jadwal & Konflik State (Sistem: Memeriksa ketersediaan jadwal acara)
  const [showConflictDialog, setShowConflictDialog] = useState(false);
  const [tempAlternativeDate, setTempAlternativeDate] = useState('');

  // Ringkasan Booking State (Sistem: Menampilkan ringkasan booking)
  const [showSummaryModal, setShowSummaryModal] = useState(false);

  // Status Submission & Animasi Penyimpanan ke Database & Admin
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittingStep, setSubmittingStep] = useState(0); // 0: idle, 1: validasi, 2: simpan db, 3: kirim admin, 4: selesai
  const [submittedBookingId, setSubmittedBookingId] = useState(null);

  useEffect(() => {
    if (initialPackageId) {
      setSelectedPackageId(initialPackageId);
    }
  }, [initialPackageId]);

  // Helper pencarian item katalog tahan terhadap format ID lokal vs kode Supabase (misal SRV-GWN vs extra-gaun)
  const getCatalogItemById = (id) => {
    if (!id) return null;
    return (
      katalogLayanan.find(
        (k) =>
          k.id === id ||
          k.service_code === id ||
          (id === 'extra-gaun' && (k.id === 'SRV-GWN' || k.nama?.toLowerCase().includes('gaun'))) ||
          (id === 'extra-dokumentasi' && (k.id === 'SRV-DKM' || k.nama?.toLowerCase().includes('dokumentasi'))) ||
          (id === 'extra-jas' && (k.id === 'SRV-JAS' || k.nama?.toLowerCase().includes('jas'))) ||
          (id === 'catering-premium' && (k.id === 'SRV-CAT' || k.nama?.toLowerCase().includes('catering'))) ||
          (id === 'sound-band' && (k.id === 'SRV-SND' || k.nama?.toLowerCase().includes('sound')))
      ) || null
    );
  };

  // Helper: Cek apakah tanggal bentrok (Aturan 1 Acara/Hari di Kupang)
  const isDateBooked = (dateStr) => {
    if (!dateStr) return false;
    if (bookedDates && bookedDates.includes(dateStr)) return true;
    if (dateStr === '2026-07-25') return true; // Tanggal bentrok demo
    return bookings.some(
      (b) => b.tanggalAcara === dateStr && b.statusAlur !== 'Dibatalkan' && b.status !== 'cancelled'
    );
  };

  // Kalkulasi Biaya Dasar
  let currentBasePrice = 0;
  let currentPackageObj = null;

  if (eventType === 'wedding') {
    const availableWedding = paketWedding.filter((p) => p.statusTersedia !== false);
    currentPackageObj =
      paketWedding.find((p) => p.id === selectedPackageId && p.statusTersedia !== false) ||
      availableWedding[0] ||
      paketWedding[0];
    currentBasePrice = currentPackageObj ? currentPackageObj.hargaDasar : 0;
  } else {
    currentPackageObj = nonWeddingPackages.find((p) => p.id === selectedPackageId) || nonWeddingPackages[0];
    currentBasePrice = currentPackageObj ? currentPackageObj.hargaDasar : 0;
  }

  const currentPackageName = currentPackageObj ? currentPackageObj.nama : 'Paket Standar';

  // Kalkulasi Biaya Kustomisasi / Add-on (Sistem: Menghitung ulang estimasi biaya)
  const customItemsCost = isCustomizing
    ? selectedCustomItems.reduce((acc, itemId) => {
        const item = getCatalogItemById(itemId);
        return acc + (item ? Number(item.hargaSatuan || item.base_price || 0) : 0);
      }, 0)
    : 0;

  // Estimasi Biaya Final Sementara (Aturan Resmi: DP Minimal Rp 1.000.000)
  const MINIMAL_DP_STANDAR = 1000000;
  const totalBiayaEstimasi = currentBasePrice + customItemsCost;
  const nominalDpEstimasi = Math.min(totalBiayaEstimasi, MINIMAL_DP_STANDAR);
  const nominalPelunasanEstimasi = Math.max(0, totalBiayaEstimasi - nominalDpEstimasi);

  // Toggle item kustomisasi
  const toggleCustomItem = (itemId) => {
    if (selectedCustomItems.includes(itemId)) {
      setSelectedCustomItems(selectedCustomItems.filter((id) => id !== itemId));
    } else {
      setSelectedCustomItems([...selectedCustomItems, itemId]);
    }
  };

  // Handler: Pelanggan Melakukan Validasi Form & Pengecekan Jadwal
  const handleProceedToSummary = (e) => {
    e?.preventDefault();
    setValidationError('');

    // Step 5 Diagram: Validasi kelengkapan data
    if (!namaPemesan.trim()) {
      setValidationError('Nama Pemesan / Pasangan Pengantin wajib diisi.');
      return;
    }
    if (!noTelepon.trim()) {
      setValidationError('Nomor Telepon / WhatsApp wajib diisi untuk verifikasi.');
      return;
    }
    if (!/^[0-9]{9,15}$/.test(noTelepon.trim())) {
      setValidationError('Nomor Telepon / WhatsApp hanya boleh berisi angka (9–15 digit).');
      return;
    }
    if (!tanggalAcara) {
      setValidationError('Tanggal Rencana Pelaksanaan Acara wajib dipilih.');
      return;
    }
    if (!lokasiAcara.trim()) {
      setValidationError('Lokasi Acara wajib diisi.');
      return;
    }

    // Step 6 Diagram: Memeriksa ketersediaan jadwal acara
    if (isDateBooked(tanggalAcara)) {
      // Step 6 Decision: Tanggal tersedia? -> [Tidak] -> Menampilkan konflik jadwal
      setTempAlternativeDate('');
      setShowConflictDialog(true);
      return;
    }

    // Step 7 & 8: Menghitung estimasi biaya final & Menampilkan ringkasan booking
    setShowSummaryModal(true);
  };

  // Handler: Pelanggan Memilih Tanggal Lain dari dialog konflik jadwal
  const handleResolveAlternativeDate = () => {
    if (!tempAlternativeDate) {
      showToast('Pilih tanggal alternatif terlebih dahulu!', 'error');
      return;
    }

    // Loop kembali: Memeriksa ketersediaan jadwal acara untuk tanggal baru
    if (isDateBooked(tempAlternativeDate)) {
      showToast(`Tanggal ${tempAlternativeDate} ternyata juga sudah terisi. Silakan pilih tanggal lain!`, 'error');
      return;
    }

    // Tanggal baru tersedia!
    setTanggalAcara(tempAlternativeDate);
    setShowConflictDialog(false);
    showToast(`Tanggal acara berhasil dialihkan ke ${tempAlternativeDate} (Jadwal Tersedia).`, 'success');
  };

  // Handler Step 9 Diagram: Pelanggan menekan tombol "Ajukan Booking"
  const handleFinalSubmitBooking = async () => {
    setIsSubmitting(true);
    setSubmittingStep(1); // Step 1: Validasi data

    try {
      // Simulasi visual tahapan validasi (500ms)
      await new Promise((r) => setTimeout(r, 500));
      setSubmittingStep(2); // Step 2: Sinkronisasi ke Database

      // Mapping add-on terpilih secara aman tanpa melempar exception jika ada ID tidak ditemukan
      const chosenItems = isCustomizing
        ? selectedCustomItems
            .map((id) => {
              const it = getCatalogItemById(id);
              if (!it) return null;
              return {
                id: it.id,
                nama: it.nama,
                harga: Number(it.hargaSatuan || it.base_price || 0)
              };
            })
            .filter(Boolean)
        : [];

      // Step 10 & 11 Diagram: Menyimpan data booking ("Menunggu Negosiasi") & Kirim notifikasi ke Admin
      const newBookingId = await createBooking({
        customerId: customer?.id || null,
        profileId: user?.id || profile?.id || null,
        userId: user?.id || null,
        namaKlien: namaPemesan,
        email: user?.email || `${namaPemesan.toLowerCase().replace(/[^a-z0-9]/g, '') || 'klien'}@gmail.com`,
        noTelp: noTelepon,
        telepon: noTelepon,
        jenisAcara:
          eventType === 'wedding'
            ? 'Pernikahan (Wedding Ceremony)'
            : `Acara Non-Wedding (${currentPackageName})`,
        paketId: selectedPackageId,
        namaPaket: currentPackageName,
        hargaDasar: currentBasePrice,
        komponenTambahan: chosenItems,
        totalBiaya: totalBiayaEstimasi,
        skemaPembayaran: skemaPembayaran, // 'cicil' | 'lunas'
        metodePembayaran: metodePembayaran, // 'transfer' | 'cash'
        nominalDpEstimasi: nominalDpEstimasi,
        nominalPelunasanEstimasi: skemaPembayaran === 'lunas' ? 0 : nominalPelunasanEstimasi,
        tanggalAcara,
        lokasiAcara,
        catatanTambahan: catatanTambahan || ''
      });

      setSubmittingStep(3); // Step 3: Meneruskan ke Portal Admin
      await new Promise((r) => setTimeout(r, 650));

      setSubmittingStep(4); // Step 4: Selesai!
      await new Promise((r) => setTimeout(r, 500));

      if (newBookingId) {
        setShowSummaryModal(false);
        // Refresh bookings di BridalContext agar BookingSaya langsung bisa menampilkan pesanan baru
        try { if (refreshBookings) await refreshBookings(); } catch { /* ignore */ }
        setSubmittedBookingId(newBookingId);
        showToast(`Pengajuan booking #${newBookingId} berhasil disimpan ke database & diteruskan ke antrean Admin!`, 'success');
      }
    } catch (err) {
      console.error('Gagal mengajukan booking:', err);
      showToast('Terjadi kendala saat menyimpan booking. Silakan coba lagi.', 'error');
    } finally {
      setIsSubmitting(false);
      setSubmittingStep(0);
    }
  };

  // Tampilan Sukses Pengajuan Booking — Lengkap dengan Animasi & Konfirmasi Database/Admin
  if (submittedBookingId) {
    return (
      <div className="max-w-2xl mx-auto my-10 p-8 sm:p-10 rounded-3xl bg-white border border-[#EAE2D4] shadow-2xl space-y-6 text-center animate-fade-in">
        {/* Animated Celebration Icon */}
        <div className="relative mx-auto w-20 h-20 mb-1">
          <div className="absolute inset-0 rounded-3xl bg-emerald-400/25 animate-ping" />
          <div className="relative w-20 h-20 rounded-3xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white flex items-center justify-center shadow-xl">
            <CheckCircle2 className="w-10 h-10 animate-bounce" />
          </div>
        </div>

        <div>
          <div className="inline-flex items-center space-x-2 text-[11px] font-bold uppercase tracking-widest text-emerald-800 bg-emerald-100/80 px-3.5 py-1 rounded-full border border-emerald-300">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Booking Berhasil Diajukan</span>
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 mt-3">
            Pengajuan Booking Berhasil Terkirim!
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-2 max-w-lg mx-auto leading-relaxed">
            Pesanan Anda telah diterima oleh sistem Semoga Bridal. Admin akan segera menghubungi Anda untuk konfirmasi detail dan langkah selanjutnya.
          </p>
        </div>

        {/* Info Menunggu Tinjauan Admin */}
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-1 text-left">
          <div className="flex items-center space-x-2 text-amber-900 font-bold text-xs">
            <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Menunggu Konfirmasi Admin</span>
          </div>
          <p className="text-[11px] text-amber-800 leading-relaxed">
            Tim Semoga Bridal akan segera meninjau pesanan Anda dan menghubungi untuk konfirmasi detail acara serta negosiasi.
          </p>
        </div>

        {/* Ringkasan Tiket Booking */}
        <div className="p-6 rounded-2xl bg-[#FAF8F5] border border-[#EAE2D4] text-left space-y-3 text-xs shadow-inner">
          <div className="flex justify-between items-center pb-3 border-b border-slate-200">
            <span className="text-slate-500 font-semibold">Kode Booking Resmi:</span>
            <span className="font-mono font-extrabold text-amber-700 text-sm tracking-wider">#{submittedBookingId}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-500">Nama Pemesan:</span>
            <span className="font-bold text-slate-800">{namaPemesan}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-500">Paket & Acara:</span>
            <span className="font-bold text-slate-800">{currentPackageName} ({eventType === 'wedding' ? 'Pernikahan' : 'Non-Wedding'})</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-500">Tanggal Acara:</span>
            <span className="font-bold text-slate-800">{tanggalAcara}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-500">Lokasi Acara:</span>
            <span className="font-bold text-slate-800">{lokasiAcara}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-500">Estimasi Total Biaya:</span>
            <span className="font-serif font-extrabold text-[#0B1325] text-base">
              Rp {totalBiayaEstimasi.toLocaleString('id-ID')}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-500">Skema Pembayaran:</span>
            <span className="font-bold text-slate-800">
              {skemaPembayaran === 'lunas' ? 'Langsung Lunas (100%)' : 'DP + Cicil'}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-500">Metode Bayar:</span>
            <span className="font-bold text-slate-800">
              {metodePembayaran === 'cash' ? 'Cash di Studio Bridal' : 'Transfer Bank BCA'}
            </span>
          </div>
          <div className="flex justify-between items-center pt-2 border-t border-slate-200">
            <span className="text-slate-500 font-semibold">Status Pesanan:</span>
            <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 font-extrabold text-[10px] flex items-center space-x-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
              <span>Menunggu Konfirmasi Admin</span>
            </span>
          </div>
        </div>

        {/* Panduan Langkah Selanjutnya */}
        <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200/80 text-[11px] text-amber-900 text-left flex items-start space-x-3">
          <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <strong>Langkah Selanjutnya:</strong> Admin Semoga Bridal akan meninjau kustomisasi layanan Anda. Anda dapat langsung membuka <strong className="underline">Ruang Negosiasi</strong> untuk berkonsultasi dan memfinalisasi detail acara.
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
          {/* Tombol utama: Lihat Pesanan Saya — customer langsung bisa tracking */}
          <button
            onClick={() => {
              if (onNavigate) onNavigate('booking-saya');
              else if (onNavigateTab) onNavigateTab('booking-saya');
            }}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] text-xs font-extrabold hover:brightness-105 shadow-md transition flex items-center justify-center space-x-2"
          >
            <CalendarCheck2 className="w-4 h-4" />
            <span>Lacak Pesanan Saya</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          {/* Tombol sekunder: Buka Ruang Negosiasi */}
          <button
            onClick={() => {
              if (onNavigate) onNavigate('negosiasi');
              else if (onNavigateTab) onNavigateTab('negosiasi');
            }}
            className="px-6 py-3 rounded-xl bg-[#0B1325] text-amber-300 text-xs font-extrabold hover:bg-[#162A45] shadow-md transition flex items-center justify-center space-x-2 border border-amber-400/30"
          >
            <MessageSquare className="w-4 h-4 text-amber-400" />
            <span>Buka Ruang Negosiasi</span>
          </button>

          {/* Tombol tersier: Kembali ke Beranda */}
          <button
            onClick={() => {
              if (onNavigate) onNavigate('home');
              else if (onNavigateTab) onNavigateTab('home');
            }}
            className="px-5 py-3 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50 transition"
          >
            Kembali ke Beranda
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in pb-16">
      
      {/* Visual Pipeline Tahapan Pemesanan */}
      <div className="bg-white p-4 rounded-2xl border border-[#EAE2D4] shadow-sm hidden md:flex items-center justify-between text-[11px] font-bold text-slate-400 overflow-x-auto">
        <div className="flex items-center space-x-2 text-amber-600 font-extrabold">
          <span className="w-5 h-5 rounded-full bg-amber-100 flex items-center justify-center text-[10px]">1</span>
          <span>Pilih Jenis & Paket</span>
        </div>
        <ArrowRight className="w-3.5 h-3.5 text-slate-300" />
        <div className={`flex items-center space-x-2 ${isCustomizing ? 'text-amber-600 font-extrabold' : ''}`}>
          <span className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center text-[10px]">2</span>
          <span>Kustomisasi Komponen</span>
        </div>
        <ArrowRight className="w-3.5 h-3.5 text-slate-300" />
        <div className="flex items-center space-x-2">
          <span className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center text-[10px]">3</span>
          <span>Isi Data Acara</span>
        </div>
        <ArrowRight className="w-3.5 h-3.5 text-slate-300" />
        <div className="flex items-center space-x-2">
          <span className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center text-[10px]">4</span>
          <span>Validasi & Cek Jadwal</span>
        </div>
        <ArrowRight className="w-3.5 h-3.5 text-slate-300" />
        <div className="flex items-center space-x-2">
          <span className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center text-[10px]">5</span>
          <span>Status: Menunggu Negosiasi</span>
        </div>
      </div>

      {/* Top Banner */}
      <div className="bg-gradient-to-r from-[#0B1325] via-[#162A45] to-[#1B2D50] text-white p-6 sm:p-8 rounded-3xl shadow-xl relative overflow-hidden border border-[#2B3B5C]">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-amber-300 text-xs uppercase font-bold tracking-widest mb-1">
              <Sparkles className="w-4 h-4" />
              <span>Formulir Booking & Kustomisasi Acara</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white">
              Formulir Booking & Kustomisasi Acara
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl leading-relaxed">
              Pilih spesifikasi paket pernikahan atau non-wedding, lakukan kustomisasi komponen sesuai preferensi, dan ajukan jadwal acara Anda.
            </p>
          </div>
          <button
            onClick={() => setIsGalleryOpen(true)}
            className="self-start md:self-auto flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] font-bold text-xs shadow-lg shadow-amber-950/20 hover:brightness-105 transition"
          >
            <ImageIcon className="w-4 h-4" />
            <span>Inspirasi Galeri Konsep</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Left Catalog & Customization, Right Calculator & Event Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column (7-8 cols) */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-8">
          
          {/* TAHAP 1: Memilih Jenis Acara (Decision <<decisionInput>> Jenis Acara?) */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EAE2D4] shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#EAE2D4] gap-4">
              <div>
                <span className="text-[10px] uppercase font-bold text-amber-600 tracking-wider">
                  Langkah 1
                </span>
                <h2 className="text-lg font-serif font-bold text-slate-900 mt-0.5">
                  Pilih Jenis Acara
                </h2>
                <p className="text-xs text-slate-500">
                  Pilih kategori acara: Pernikahan (Wedding) atau Acara Lain (Non-Wedding)
                </p>
              </div>

              {/* Event Type Switcher Pills */}
              <div className="flex bg-[#FAF8F5] p-1.5 rounded-2xl border border-[#EAE2D4]">
                <button
                  type="button"
                  onClick={() => {
                    setEventType('wedding');
                    setSelectedPackageId('gold');
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    eventType === 'wedding'
                      ? 'bg-[#0B1325] text-amber-300 shadow-md'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Pernikahan (Wedding)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEventType('non-wedding');
                    setSelectedPackageId('dekor-wisuda');
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    eventType === 'non-wedding'
                      ? 'bg-[#0B1325] text-amber-300 shadow-md'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Acara Lain (Non-Wedding)
                </button>
              </div>
            </div>

            {/* Jalur [Wedding]: Tampilkan paket Silver / Gold / Platinum / Diamond */}
            {eventType === 'wedding' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {paketWedding.map((pkg) => {
                  const isAvailable = pkg.statusTersedia !== false;
                  const isSelected = selectedPackageId === pkg.id && isAvailable;
                  const isDiamond = pkg.id === 'diamond';
                  const isPlatinum = pkg.id === 'platinum';
                  const isGold = pkg.id === 'gold';

                  return (
                    <div
                      key={pkg.id}
                      className={`relative rounded-2xl p-5 border transition-all duration-300 flex flex-col justify-between ${
                        !isAvailable
                          ? 'opacity-60 bg-slate-100/80 border-slate-200'
                          : isSelected
                          ? 'border-amber-400 bg-gradient-to-b from-amber-50/50 to-white ring-2 ring-amber-400/40 shadow-lg'
                          : 'border-[#EAE2D4] bg-[#FAF8F5]/50 hover:border-slate-300 hover:bg-white'
                      }`}
                    >
                      {isSelected && (
                        <div className="absolute -top-3 right-4 bg-gradient-to-r from-amber-500 to-amber-600 text-slate-900 font-extrabold text-[10px] px-2.5 py-0.5 rounded-full uppercase tracking-wider shadow">
                          Dipilih
                        </div>
                      )}
                      {!isAvailable && (
                        <div className="absolute -top-3 right-4 bg-rose-500 text-white font-extrabold text-[10px] px-2.5 py-0.5 rounded-full uppercase tracking-wider shadow">
                          Tidak Tersedia (Nonaktif)
                        </div>
                      )}
                      <div>
                        <div className="flex items-center space-x-1.5 text-amber-600 text-[11px] font-semibold mb-1">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>
                            {isDiamond
                              ? '👑 Royal Eksklusif'
                              : isPlatinum
                              ? 'Signature Mewah'
                              : isGold
                              ? 'Paling Populer'
                              : 'Esensial'}
                          </span>
                        </div>
                        <h3 className="font-serif text-lg font-bold text-slate-900">
                          {pkg.nama}
                        </h3>
                        <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5 mb-2">
                          {pkg.tagline}
                        </p>
                        <div className="text-base font-extrabold text-[#0B1325] pb-2 border-b border-slate-200">
                          Rp {pkg.hargaDasar.toLocaleString('id-ID')}
                        </div>

                        {/* Ringkasan Benefit Utama per Paket */}
                        <div className="mt-2.5 space-y-1 text-[11px] text-slate-600">
                          <div className="font-semibold text-slate-800 text-[10px] uppercase tracking-wider">
                            Benefit Unggulan:
                          </div>
                          {isDiamond && (
                            <ul className="space-y-1 text-amber-950 font-medium">
                              <li className="flex items-center space-x-1 font-bold">
                                <span>👑</span>
                                <span>Free 2 Jas Ortu & 7 Kebaya Dulang</span>
                              </li>
                              <li className="flex items-center space-x-1 font-bold">
                                <span>👑</span>
                                <span>Free Souvenir 150 Pcs & Video ME</span>
                              </li>
                              <li className="flex items-center space-x-1">
                                <span>✓</span>
                                <span>Prewedding + Liputan Video Acara</span>
                              </li>
                            </ul>
                          )}
                          {isPlatinum && (
                            <ul className="space-y-1 text-slate-700">
                              <li className="flex items-center space-x-1 font-bold text-indigo-900">
                                <span>✨</span>
                                <span>Spot Photobooth Tamu Undangan</span>
                              </li>
                              <li className="flex items-center space-x-1">
                                <span>✓</span>
                                <span>Video Liputan + Undangan 200 Pcs</span>
                              </li>
                              <li className="flex items-center space-x-1">
                                <span>✓</span>
                                <span>Prewedding + Kue Tamu 100 Porsi</span>
                              </li>
                            </ul>
                          )}
                          {isGold && (
                            <ul className="space-y-1 text-slate-700">
                              <li className="flex items-center space-x-1 font-bold text-amber-900">
                                <span>✨</span>
                                <span>Video Liputan + Undangan 150 Pcs</span>
                              </li>
                              <li className="flex items-center space-x-1">
                                <span>✓</span>
                                <span>Kue Tamu 50 Potong + Aqua 2 Dus</span>
                              </li>
                              <li className="flex items-center space-x-1">
                                <span>✓</span>
                                <span>Prewedding + Make Up 2 Orang Tua</span>
                              </li>
                            </ul>
                          )}
                          {!isGold && !isPlatinum && !isDiamond && (
                            <ul className="space-y-1 text-slate-700">
                              <li className="flex items-center space-x-1">
                                <span>✓</span>
                                <span>Dekorasi Lengkap 6 Titik & Dulang</span>
                              </li>
                              <li className="flex items-center space-x-1">
                                <span>✓</span>
                                <span>2 Gaun & 1 Jas Pria Bebas Pilih</span>
                              </li>
                              <li className="flex items-center space-x-1">
                                <span>✓</span>
                                <span>MC & Fotografer + Kue & Undangan</span>
                              </li>
                            </ul>
                          )}
                        </div>
                      </div>

                      <div className="mt-4 flex flex-col space-y-2">
                        <button
                          type="button"
                          onClick={() => setDetailModalPackage(pkg)}
                          className="w-full py-2 rounded-xl bg-white border border-[#EAE2D4] text-slate-700 text-xs font-bold hover:bg-slate-50 transition shadow-sm"
                        >
                          Tinjau Komponen Paket
                        </button>
                        <button
                          type="button"
                          disabled={!isAvailable}
                          onClick={() => isAvailable && setSelectedPackageId(pkg.id)}
                          className={`w-full py-2 rounded-xl text-xs font-bold transition ${
                            !isAvailable
                              ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                              : isSelected
                              ? 'bg-[#0B1325] text-amber-300'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          {!isAvailable
                            ? 'Tidak Tersedia'
                            : isSelected
                            ? '✓ Paket Terpilih'
                            : 'Pilih Paket Ini'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* Jalur [Non-Wedding]: Tampilkan katalog layanan tersedia */
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {nonWeddingPackages.map((pkg) => {
                  const isSelected = selectedPackageId === pkg.id;
                  return (
                    <div
                      key={pkg.id}
                      className={`rounded-2xl p-4 border transition-all duration-300 flex flex-col justify-between ${
                        isSelected
                          ? 'border-amber-400 bg-amber-50/50 ring-2 ring-amber-400/30 shadow-md'
                          : 'border-[#EAE2D4] bg-[#FAF8F5]/50 hover:bg-white'
                      }`}
                    >
                      <div>
                        <h3 className="font-serif text-base font-bold text-slate-900">
                          {pkg.nama}
                        </h3>
                        <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                          {pkg.deskripsi}
                        </p>
                        <div className="text-sm font-extrabold text-[#0B1325] mt-2">
                          Rp {pkg.hargaDasar.toLocaleString('id-ID')}
                        </div>
                      </div>

                      <div className="mt-4">
                        <button
                          type="button"
                          onClick={() => setSelectedPackageId(pkg.id)}
                          className={`w-full py-2 rounded-xl text-xs font-bold transition ${
                            isSelected
                              ? 'bg-[#0B1325] text-amber-300'
                              : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {isSelected ? '✓ Terpilih' : 'Pilih Layanan'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* TAHAP 2: Decision <<decisionInput>> Kustomisasi Layanan? */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EAE2D4] shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#EAE2D4] gap-3">
              <div>
                <span className="text-[10px] uppercase font-bold text-amber-600 tracking-wider">
                  Langkah 2
                </span>
                <h2 className="text-lg font-serif font-bold text-slate-900 mt-0.5">
                  Kustomisasi Komponen Layanan?
                </h2>
                <p className="text-xs text-slate-500">
                  Tambahkan, kurangi, atau ganti item add-ons (MUA, gaun, dokumentasi, dekorasi)
                </p>
              </div>

              {/* Toggle Ya vs Tidak */}
              <div className="flex items-center space-x-2 bg-slate-100 p-1 rounded-xl self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setIsCustomizing(true)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    isCustomizing ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Ya, Kustomisasi
                </button>
                <button
                  type="button"
                  onClick={() => setIsCustomizing(false)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    !isCustomizing ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Standar Saja
                </button>
              </div>
            </div>

            {/* Jika [Ya]: Menambah / Menghapus / Mengganti Layanan */}
            {isCustomizing ? (
              <div className="space-y-3">
                <p className="text-[11px] text-slate-600 italic">
                  Centang item add-ons di bawah ini. Sistem akan langsung menghitung ulang estimasi biaya secara otomatis.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                  {katalogLayanan
                    .filter((k) => k.aktif)
                    .map((item) => {
                      const isChecked = selectedCustomItems.includes(item.id);
                      return (
                        <label
                          key={item.id}
                          className={`flex items-center justify-between p-4 rounded-2xl border cursor-pointer transition-all ${
                            isChecked
                              ? 'border-amber-400 bg-[#FCF8EE] shadow-sm ring-1 ring-amber-400/50'
                              : 'border-[#EAE2D4] bg-[#FAF8F5]/60 hover:bg-white'
                          }`}
                        >
                          <div className="flex items-center space-x-3">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleCustomItem(item.id)}
                              className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500 border-slate-300"
                            />
                            <div>
                              <span className="text-xs font-semibold text-slate-800 block">
                                {item.nama}
                              </span>
                              <span className="text-[10px] text-slate-400">
                                {item.kategori || 'Fasilitas Acara'}
                              </span>
                            </div>
                          </div>
                          <span className="text-xs font-bold text-amber-800">
                            +Rp {item.hargaSatuan.toLocaleString('id-ID')}
                          </span>
                        </label>
                      );
                    })}
                </div>
              </div>
            ) : (
              /* Jika [Tidak]: Menggunakan paket standar */
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center space-x-3">
                <Check className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>
                  Anda memilih menggunakan kelengkapan paket <strong>{currentPackageName}</strong> murni tanpa tambahan komponen luar.
                </span>
              </div>
            )}
          </div>

        </div>

        {/* Right Column (4-5 cols): Kalkulator & Form Validasi Data */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-6">
          
          {/* TAHAP 3: Sistem Menampilkan Estimasi Biaya ke Pelanggan */}
          <div className="bg-gradient-to-br from-[#111E38] to-[#1B2D50] text-white rounded-3xl p-6 sm:p-7 shadow-xl border border-[#2B3B5C]">
            <div className="flex items-center space-x-2 text-amber-300 text-xs font-bold uppercase tracking-wider">
              <Calculator className="w-4 h-4" />
              <span>Estimasi Biaya</span>
            </div>
            
            <div className="mt-4 pt-4 border-t border-[#2B3B5C]/80 space-y-2">
              <div className="flex justify-between text-xs text-slate-300">
                <span>Paket Dasar ({currentPackageName}):</span>
                <span>Rp {currentBasePrice.toLocaleString('id-ID')}</span>
              </div>
              {isCustomizing && (
                <div className="flex justify-between text-xs text-slate-300">
                  <span>Add-Ons ({selectedCustomItems.length} item):</span>
                  <span>+Rp {customItemsCost.toLocaleString('id-ID')}</span>
                </div>
              )}
              <div className="pt-3 border-t border-white/10 flex justify-between items-baseline">
                <span className="text-xs font-semibold text-slate-200">Total Estimasi:</span>
                <span className="text-2xl font-serif font-extrabold text-amber-400">
                  Rp {totalBiayaEstimasi.toLocaleString('id-ID')}
                </span>
              </div>
              <p className="text-[10px] text-slate-400 pt-1 leading-relaxed">
                *Nilai di atas merupakan estimasi awal. Harga final disepakati bersama admin pada proses negosiasi.
              </p>
            </div>
          </div>

          {/* TAHAP 4: Pelanggan Mengisi Data Acara */}
          <div className="bg-white rounded-3xl p-6 sm:p-7 border border-[#EAE2D4] shadow-sm space-y-5">
            <div>
              <span className="text-[10px] uppercase font-bold text-amber-600 tracking-wider">
                Langkah 3
              </span>
              <h3 className="font-serif text-base font-bold text-slate-900 mt-0.5">
                Pengisian Data Acara
              </h3>
              <p className="text-[11px] text-slate-500">
                Nama Pemesan, Tanggal, Lokasi Acara, dan Catatan
              </p>
            </div>

            {/* Feedback Validasi Kelengkapan Data (Decision <<decisionInput>> Data Valid? -> [Tidak]) */}
            {validationError && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start space-x-2 animate-shake">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div className="leading-snug">
                  <strong>Data Tidak Lengkap!</strong>
                  <p className="text-[11px] mt-0.5">{validationError}</p>
                </div>
              </div>
            )}

            <form onSubmit={handleProceedToSummary} className="space-y-4 text-xs">
              
              {/* Nama Pemesan */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Nama Pemesan / Pasangan Pengantin <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={namaPemesan}
                  onChange={(e) => setNamaPemesan(e.target.value)}
                  placeholder="Contoh: Sarah & Michael"
                  className={`w-full px-3.5 py-2.5 rounded-xl border focus:ring-2 text-slate-800 transition ${
                    validationError && !namaPemesan ? 'border-rose-400 bg-rose-50/30' : 'border-slate-300 focus:ring-amber-400'
                  }`}
                />
              </div>

              {/* Nomor Telepon / WhatsApp */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Nomor WhatsApp / Kontak Aktif <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={noTelepon}
                    onChange={(e) => setNoTelepon(e.target.value.replace(/\D/g, ''))}
                    placeholder="Contoh: 081234567890"
                    className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border focus:ring-2 text-slate-800 transition ${
                      validationError && !noTelepon ? 'border-rose-400 bg-rose-50/30' : 'border-slate-300 focus:ring-amber-400'
                    }`}
                  />
                </div>
                <span className="text-[10px] text-slate-400 block mt-1">
                  Hanya angka (tanpa huruf, spasi, atau simbol).
                </span>
              </div>

              {/* Tanggal Acara — Kalender Interaktif & Berwarna (PRD Pembaruan UI/UX) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block font-semibold text-slate-800 text-xs sm:text-sm">
                    Pilih Tanggal Pelaksanaan Acara <span className="text-rose-500">*</span>
                  </label>
                  {tanggalAcara && (
                    <span className="text-[11px] text-amber-700 font-bold bg-amber-50 px-2.5 py-0.5 rounded-lg border border-amber-200">
                      {formatIndonesianDate(tanggalAcara)}
                    </span>
                  )}
                </div>

                <InteractiveBookingCalendar
                  selectedDate={tanggalAcara}
                  onSelectDate={(dateStr) => {
                    setTanggalAcara(dateStr);
                    setValidationError('');
                  }}
                  bookedDates={bookedDates || []}
                  className={validationError && !tanggalAcara ? 'border-rose-400 ring-2 ring-rose-200' : ''}
                />

                {validationError && !tanggalAcara && (
                  <p className="text-[11px] text-rose-600 font-semibold mt-1 flex items-center space-x-1">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>{validationError}</span>
                  </p>
                )}
              </div>

              {/* Lokasi Acara */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Lokasi Acara (Gedung / Tempat) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={lokasiAcara}
                    onChange={(e) => setLokasiAcara(e.target.value)}
                    placeholder="Contoh: Grand Mutiara Hotel / Alamat Rumah"
                    className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border focus:ring-2 text-slate-800 transition ${
                      validationError && !lokasiAcara ? 'border-rose-400 bg-rose-50/30' : 'border-slate-300 focus:ring-amber-400'
                    }`}
                  />
                </div>
              </div>

              {/* Catatan Tambahan */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Catatan Tambahan (Opsional)
                </label>
                <textarea
                  rows="2"
                  value={catatanTambahan}
                  onChange={(e) => setCatatanTambahan(e.target.value)}
                  placeholder="Permintaan khusus lainnya (tema warna, jam makeup, request vendor...)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-amber-400 text-slate-800 resize-none"
                />
              </div>

              {/* Pilihan Skema Pembayaran (DP / Cicil vs Langsung Pelunasan) */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block font-bold text-slate-800 text-xs">
                    Pilihan Skema Pembayaran <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[10px] text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full font-bold">
                    Pilih Metode Pelunasan
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Pilih opsi pembayaran yang paling sesuai dengan kebutuhan Anda:
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {/* Opsi 1: DP / Cicil Bertahap */}
                  <div
                    onClick={() => setSkemaPembayaran('cicil')}
                    className={`p-3.5 rounded-2xl border-2 cursor-pointer transition flex flex-col justify-between ${
                      skemaPembayaran === 'cicil'
                        ? 'border-amber-500 bg-gradient-to-br from-amber-50/70 to-white shadow-sm ring-1 ring-amber-400/40'
                        : 'border-slate-200 bg-[#FAF8F5]/60 hover:border-slate-300 hover:bg-white'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[9px] uppercase font-extrabold px-2 py-0.5 rounded-full bg-amber-200 text-amber-900 border border-amber-300">
                          Sistem DP / Cicil
                        </span>
                        <input
                          type="radio"
                          name="skemaPembayaran"
                          checked={skemaPembayaran === 'cicil'}
                          onChange={() => setSkemaPembayaran('cicil')}
                          className="accent-amber-600"
                        />
                      </div>
                      <h4 className="font-bold text-xs text-slate-900">Uang Muka (DP Min Rp 1.000.000) + Pelunasan</h4>
                      <p className="text-[10px] text-slate-500 mt-1 leading-snug">
                        Kunci slot tanggal cukup bayar DP minimal Rp 1.000.000 di awal. Sisa tagihan dilunasi bertahap menjelang acara (maksimal H-3).
                      </p>
                    </div>
                    <div className="mt-3 pt-2 border-t border-slate-200/60 flex justify-between items-baseline text-[11px]">
                      <span className="text-slate-500 text-[10px]">Estimasi DP Awal:</span>
                      <span className="font-serif font-extrabold text-amber-800">
                        Rp {nominalDpEstimasi.toLocaleString('id-ID')}
                      </span>
                    </div>
                  </div>

                  {/* Opsi 2: Langsung Pelunasan (100% Lunas) */}
                  <div
                    onClick={() => setSkemaPembayaran('lunas')}
                    className={`p-3.5 rounded-2xl border-2 cursor-pointer transition flex flex-col justify-between ${
                      skemaPembayaran === 'lunas'
                        ? 'border-emerald-600 bg-gradient-to-br from-emerald-50/70 to-white shadow-sm ring-1 ring-emerald-400/40'
                        : 'border-slate-200 bg-[#FAF8F5]/60 hover:border-slate-300 hover:bg-white'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[9px] uppercase font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                          Langsung Pelunasan
                        </span>
                        <input
                          type="radio"
                          name="skemaPembayaran"
                          checked={skemaPembayaran === 'lunas'}
                          onChange={() => setSkemaPembayaran('lunas')}
                          className="accent-emerald-600"
                        />
                      </div>
                      <h4 className="font-bold text-xs text-slate-900">Bayar Penuh Langsung (100% Lunas)</h4>
                      <p className="text-[10px] text-slate-500 mt-1 leading-snug">
                        Selesaikan seluruh tagihan sekaligus di awal. Bebas tagihan susulan, tanpa piutang, alur pesanan langsung siap ke persiapan.
                      </p>
                    </div>
                    <div className="mt-3 pt-2 border-t border-slate-200/60 flex justify-between items-baseline text-[11px]">
                      <span className="text-slate-500 text-[10px]">Total Bayar Lunas:</span>
                      <span className="font-serif font-extrabold text-emerald-700">
                        Rp {totalBiayaEstimasi.toLocaleString('id-ID')}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Pilihan Metode Pembayaran: Transfer Bank vs Cash di Studio */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block font-bold text-slate-800 text-xs">
                    Metode Pembayaran <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[10px] text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-full font-semibold">
                    Pilih Cara Bayar
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Pilih metode pembayaran yang paling nyaman untuk Anda:
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {/* Transfer Bank BCA */}
                  <div
                    onClick={() => setMetodePembayaran('transfer')}
                    className={`p-3.5 rounded-2xl border-2 cursor-pointer transition flex flex-col justify-between ${
                      metodePembayaran === 'transfer'
                        ? 'border-blue-500 bg-gradient-to-br from-blue-50/70 to-white shadow-sm ring-1 ring-blue-400/40'
                        : 'border-slate-200 bg-[#FAF8F5]/60 hover:border-slate-300 hover:bg-white'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[9px] uppercase font-extrabold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-300">
                          Transfer Bank
                        </span>
                        <input
                          type="radio"
                          name="metodePembayaran"
                          checked={metodePembayaran === 'transfer'}
                          onChange={() => setMetodePembayaran('transfer')}
                          className="accent-blue-600"
                        />
                      </div>
                      <h4 className="font-bold text-xs text-slate-900">Transfer via Bank BCA</h4>
                      <p className="text-[10px] text-slate-500 mt-1 leading-snug">
                        Transfer ke rekening resmi Semoga Bridal (BCA), kemudian unggah bukti transfer melalui sistem untuk diverifikasi admin.
                      </p>
                    </div>
                  </div>

                  {/* Bayar Cash di Studio */}
                  <div
                    onClick={() => setMetodePembayaran('cash')}
                    className={`p-3.5 rounded-2xl border-2 cursor-pointer transition flex flex-col justify-between ${
                      metodePembayaran === 'cash'
                        ? 'border-teal-600 bg-gradient-to-br from-teal-50/70 to-white shadow-sm ring-1 ring-teal-400/40'
                        : 'border-slate-200 bg-[#FAF8F5]/60 hover:border-slate-300 hover:bg-white'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[9px] uppercase font-extrabold px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 border border-teal-300">
                          Bayar Tunai
                        </span>
                        <input
                          type="radio"
                          name="metodePembayaran"
                          checked={metodePembayaran === 'cash'}
                          onChange={() => setMetodePembayaran('cash')}
                          className="accent-teal-600"
                        />
                      </div>
                      <h4 className="font-bold text-xs text-slate-900">Bayar Cash di Studio Bridal</h4>
                      <p className="text-[10px] text-slate-500 mt-1 leading-snug">
                        Bayar secara tunai langsung di studio Semoga Bridal. Admin akan merekam bukti pembayaran saat Anda hadir.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Tombol Lanjut ke Cek Jadwal & Ringkasan */}
              <button
                type="submit"
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] font-extrabold text-xs shadow-lg hover:brightness-105 transition flex items-center justify-center space-x-2"
              >
                <span>Validasi Data & Lihat Ringkasan</span>
                <ArrowRight className="w-4 h-4" />
              </button>

            </form>
          </div>

        </div>

      </div>

      {/* DIALOG KONFLIK JADWAL (Step 6 Decision: Tanggal tersedia? -> [Tidak]) */}
      {showConflictDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full border border-rose-200 shadow-2xl p-6 sm:p-8 space-y-5">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div>
              <span className="text-[10px] uppercase font-bold text-rose-600 tracking-wider">
                Konflik Jadwal Acara (Aturan 1 Acara/Hari)
              </span>
              <h3 className="font-serif text-xl font-bold text-slate-900 mt-1">
                Tanggal Tersebut Sudah Terisi
              </h3>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                Tanggal <strong>{tanggalAcara}</strong> sudah terdaftar untuk acara lain di Semoga Bridal. Demi menjaga mutu, totalitas tim rias, dan kelancaran perlengkapan, kami hanya melayani <strong>maksimal 1 acara per hari</strong> di Kota Kupang.
              </p>
            </div>

            {/* Decision <<decisionInput>> Ingin melanjutkan? */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
              <label className="block font-bold text-slate-800">
                Pilih Tanggal Acara Pengganti:
              </label>
              <div className="pt-1">
                <InteractiveBookingCalendar
                  selectedDate={tempAlternativeDate}
                  onSelectDate={(dateStr) => setTempAlternativeDate(dateStr)}
                  bookedDates={bookedDates || []}
                />
              </div>
              <p className="text-[11px] text-slate-500">
                Sistem akan langsung memeriksa kembali ketersediaan tanggal baru yang Anda tentukan.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowConflictDialog(false)}
                className="w-full sm:w-1/2 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-100 transition"
              >
                Batalkan
              </button>
              <button
                type="button"
                onClick={handleResolveAlternativeDate}
                className="w-full sm:w-1/2 py-2.5 rounded-xl bg-[#0B1325] text-amber-300 text-xs font-bold hover:bg-[#162A45] transition flex items-center justify-center space-x-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Cek Tanggal Ini</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL RINGKASAN BOOKING (Step 8 Diagram: Menampilkan ringkasan booking) */}
      {showSummaryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
          <div className="relative bg-white rounded-3xl max-w-xl w-full border border-[#EAE2D4] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            
            {/* Live Progress Overlay Saat Menekan "Ajukan Booking" */}
            {isSubmitting && (
              <div className="absolute inset-0 z-30 bg-[#0B1325]/92 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center text-white animate-fade-in">
                {/* Animated Pulsing Ring & Icons */}
                <div className="relative mb-5">
                  <div className="w-16 h-16 rounded-full border-4 border-amber-400/30 border-t-amber-400 animate-spin" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    {submittingStep >= 3 ? (
                      <ShieldCheck className="w-7 h-7 text-emerald-400 animate-bounce" />
                    ) : (
                      <Database className="w-6 h-6 text-amber-300 animate-pulse" />
                    )}
                  </div>
                </div>

                <h4 className="font-serif text-lg font-bold text-white tracking-wide mb-1">
                  {submittingStep === 1 && '1. Memvalidasi Rincian Acara...'}
                  {submittingStep === 2 && '2. Menyimpan Data Pesanan ke Database...'}
                  {submittingStep === 3 && '3. Meneruskan Notifikasi ke Tim Admin Semoga Bridal...'}
                  {submittingStep >= 4 && '✓ Selesai! Pesanan Berhasil Disimpan'}
                </h4>

                <p className="text-xs text-slate-300 max-w-sm leading-relaxed mb-6">
                  {submittingStep <= 2 && 'Sistem Semoga Bridal sedang mencatat identitas pemesan, paket, estimasi biaya, dan jadwal acara ke database.'}
                  {submittingStep === 3 && 'Mengirimkan notifikasi pengajuan baru kepada Admin Semoga Bridal untuk verifikasi dan pembukaan sesi negosiasi.'}
                  {submittingStep >= 4 && 'Data pesanan telah aktif dan siap untuk dinegosiasikan.'}
                </p>

                {/* Animated Step Progress Indicators */}
                <div className="w-full max-w-md bg-white/10 rounded-2xl p-4 border border-white/15 space-y-2.5 text-left text-xs">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center space-x-2">
                      {submittingStep >= 2 ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <span className="w-3.5 h-3.5 rounded-full border-2 border-amber-300 border-t-transparent animate-spin inline-block shrink-0" />
                      )}
                      <span className={submittingStep >= 2 ? 'text-emerald-300 font-semibold' : 'text-slate-200'}>
                        1. Verifikasi Kelengkapan Data Acara
                      </span>
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {submittingStep >= 2 ? '✓ Selesai' : 'Memproses...'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="flex items-center space-x-2">
                      {submittingStep >= 3 ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : submittingStep === 2 ? (
                        <span className="w-3.5 h-3.5 rounded-full border-2 border-amber-300 border-t-transparent animate-spin inline-block shrink-0" />
                      ) : (
                        <span className="w-3.5 h-3.5 rounded-full bg-white/20 inline-block shrink-0" />
                      )}
                      <span className={submittingStep >= 3 ? 'text-emerald-300 font-semibold' : submittingStep === 2 ? 'text-amber-300 font-semibold' : 'text-slate-400'}>
                        2. Simpan Permanen ke Database Sistem
                      </span>
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {submittingStep >= 3 ? '✓ Tersimpan' : submittingStep === 2 ? 'Menyimpan...' : 'Menunggu'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="flex items-center space-x-2">
                      {submittingStep >= 4 ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : submittingStep === 3 ? (
                        <span className="w-3.5 h-3.5 rounded-full border-2 border-amber-300 border-t-transparent animate-spin inline-block shrink-0" />
                      ) : (
                        <span className="w-3.5 h-3.5 rounded-full bg-white/20 inline-block shrink-0" />
                      )}
                      <span className={submittingStep >= 4 ? 'text-emerald-300 font-semibold' : submittingStep === 3 ? 'text-amber-300 font-semibold' : 'text-slate-400'}>
                        3. Notifikasi Terkirim ke Tim Admin Semoga Bridal
                      </span>
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {submittingStep >= 4 ? '✓ Terkirim' : submittingStep === 3 ? 'Mengirim...' : 'Menunggu'}
                    </span>
                  </div>
                </div>
              </div>
            )}
            
            {/* Header */}
            <div className="p-6 bg-gradient-to-r from-[#0B1325] via-[#162A45] to-[#1B2D50] text-white flex items-center justify-between">
              <div>
                <span className="text-[10px] text-amber-300 font-bold uppercase tracking-wider block">
                  Ringkasan Booking
                </span>
                <h3 className="font-serif text-xl font-bold text-white">
                  Konfirmasi Pengajuan Pesanan
                </h3>
              </div>
              <button
                onClick={() => !isSubmitting && setShowSummaryModal(false)}
                disabled={isSubmitting}
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition disabled:opacity-30"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="p-6 overflow-y-auto space-y-5 text-xs text-slate-700 divide-y divide-slate-100">
              
              {/* Ringkasan Acara */}
              <div className="space-y-2">
                <span className="font-bold text-slate-900 block text-xs uppercase tracking-wider">
                  Informasi Acara & Pemesan:
                </span>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div><span className="text-slate-400">Pemesan:</span> <strong className="text-slate-800">{namaPemesan}</strong></div>
                  <div><span className="text-slate-400">Kontak:</span> <strong className="text-slate-800">{noTelepon}</strong></div>
                  <div><span className="text-slate-400">Tanggal:</span> <strong className="text-slate-800">{formatIndonesianDate(tanggalAcara) || tanggalAcara}</strong></div>
                  <div><span className="text-slate-400">Lokasi:</span> <strong className="text-slate-800">{lokasiAcara}</strong></div>
                </div>
              </div>

              {/* Ringkasan Komponen Layanan */}
              <div className="pt-4 space-y-2">
                <span className="font-bold text-slate-900 block text-xs uppercase tracking-wider">
                  Paket & Komponen Terpilih:
                </span>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                  <div className="flex justify-between font-bold text-slate-900">
                    <span>{currentPackageName}</span>
                    <span>Rp {currentBasePrice.toLocaleString('id-ID')}</span>
                  </div>
                  {isCustomizing && (
                    (() => {
                      const validAddons = selectedCustomItems.map(id => getCatalogItemById(id)).filter(Boolean);
                      if (validAddons.length === 0) return null;
                      return (
                        <div className="pt-2 border-t border-slate-200 space-y-1">
                          <span className="text-[10px] text-slate-400 font-semibold block">Add-Ons Tambahan:</span>
                          {validAddons.map((it) => (
                            <div key={it.id} className="flex justify-between text-[11px] text-slate-600">
                              <span>+ {it.nama}</span>
                              <span>Rp {Number(it.hargaSatuan || it.base_price || 0).toLocaleString('id-ID')}</span>
                            </div>
                          ))}
                        </div>
                      );
                    })()
                  )}
                </div>
              </div>

              {/* Skema & Metode Pembayaran Terpilih */}
              <div className="pt-4 space-y-2">
                <span className="font-bold text-slate-900 block text-xs uppercase tracking-wider">
                  Rencana Pembayaran:
                </span>
                <div className={`p-3.5 rounded-2xl border text-xs space-y-2 ${
                  skemaPembayaran === 'lunas'
                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                    : 'bg-amber-50/70 border-amber-200 text-amber-950'
                }`}>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs">
                      {skemaPembayaran === 'lunas' ? '✨ Langsung Pelunasan Penuh (100%)' : '💳 Pembayaran Bertahap (DP / Cicil)'}
                    </span>
                    <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                      skemaPembayaran === 'lunas' ? 'bg-emerald-200 text-emerald-900' : 'bg-amber-200 text-amber-900'
                    }`}>
                      {skemaPembayaran === 'lunas' ? 'Bebas Piutang' : 'DP Min Rp 1 Jt + Sisa H-3'}
                    </span>
                  </div>

                  {skemaPembayaran === 'cicil' ? (
                    <div className="grid grid-cols-2 gap-2 pt-1 border-t border-amber-200/60 text-[11px]">
                      <div>
                        <span className="text-slate-500 block text-[10px]">Estimasi DP (Awal):</span>
                        <strong className="text-amber-900 font-serif">Rp {nominalDpEstimasi.toLocaleString('id-ID')}</strong>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[10px]">Sisa Pelunasan (H-3):</span>
                        <strong className="text-slate-700 font-serif">Rp {nominalPelunasanEstimasi.toLocaleString('id-ID')}</strong>
                      </div>
                    </div>
                  ) : (
                    <div className="pt-1 border-t border-emerald-200/60 text-[11px] flex justify-between items-center">
                      <span className="text-slate-600">Total Dibayar Sekaligus di Awal:</span>
                      <strong className="text-emerald-800 font-serif font-extrabold text-sm">
                        Rp {totalBiayaEstimasi.toLocaleString('id-ID')}
                      </strong>
                    </div>
                  )}

                  {/* Metode Pembayaran */}
                  <div className="pt-1 border-t border-slate-200/60 text-[11px] flex justify-between items-center">
                    <span className="text-slate-600">Metode Bayar:</span>
                    <span className={`font-bold px-2 py-0.5 rounded-full text-[10px] ${
                      metodePembayaran === 'cash'
                        ? 'bg-teal-100 text-teal-800 border border-teal-200'
                        : 'bg-blue-100 text-blue-800 border border-blue-200'
                    }`}>
                      {metodePembayaran === 'cash' ? '💵 Cash di Studio Bridal' : '🏦 Transfer Bank BCA'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Total Estimasi Final */}
              <div className="pt-4 flex items-baseline justify-between">
                <div>
                  <span className="text-xs text-slate-500 font-bold block">Total Estimasi Biaya Final:</span>
                  <span className="text-[10px] text-slate-400">Status awal: Menunggu Negosiasi</span>
                </div>
                <span className="font-serif text-2xl font-extrabold text-[#0B1325]">
                  Rp {totalBiayaEstimasi.toLocaleString('id-ID')}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 text-[11px] text-amber-900 flex items-start space-x-2 pt-3">
                <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span className="leading-relaxed">
                  Menekan tombol <strong>"Ajukan Booking"</strong> akan menyimpan data pesanan Anda dan secara otomatis mengirim notifikasi ke Admin Semoga Bridal untuk verifikasi dan pembukaan sesi negosiasi.
                </span>
              </div>

            </div>

            {/* Modal Actions */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end space-x-3">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setShowSummaryModal(false)}
                className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-100 transition disabled:opacity-40"
              >
                Ubah Data
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleFinalSubmitBooking}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] hover:brightness-105 font-extrabold text-xs shadow-md transition flex items-center space-x-2 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <>
                    <span className="w-3.5 h-3.5 rounded-full border-2 border-[#0B1325] border-t-transparent animate-spin inline-block" />
                    <span>Mengirim Pengajuan...</span>
                  </>
                ) : (
                  <>
                    <span>Ajukan Booking</span>
                    <Check className="w-4 h-4 text-[#0B1325]" />
                  </>
                )}
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Package Detail Modal */}
      <PaketDetailModal
        paket={detailModalPackage}
        isOpen={Boolean(detailModalPackage)}
        onClose={() => setDetailModalPackage(null)}
        onSelect={(pkg) => {
          setSelectedPackageId(pkg.id);
          setDetailModalPackage(null);
        }}
      />

      {/* Gallery Modal */}
      <GaleriModal
        isOpen={isGalleryOpen}
        onClose={() => setIsGalleryOpen(false)}
      />

    </div>
  );
}
