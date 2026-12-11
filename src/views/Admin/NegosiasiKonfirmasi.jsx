import React, { useState, useRef, useEffect } from 'react';
import ChatErrorBoundary from '../../components/common/ChatErrorBoundary';
import { useBridal } from '../../context/BridalContext';
import {
  MessageSquare,
  CheckCircle,
  Eye,
  Send,
  Paperclip,
  User,
  Sparkles,
  Edit3,
  X,
  CreditCard,
  Phone,
  AlertTriangle,
  RotateCcw,
  Check,
  XCircle,
  HelpCircle,
  ShieldCheck,
  FileText,
  DollarSign,
  TrendingUp,
  Clock,
  Calendar,
  ChevronRight,
  Info,
  RefreshCw
} from 'lucide-react';
import StatusBadge from '../../components/Shared/StatusBadge';
import {
  STAGE_DEFINITIONS,
  getBookingProgressStage,
  isBookingFullyPaid,
  getSisaTagihan,
  checkH3Warning,
  formatRupiah
} from '../../utils/bookingProgress';
import {
  getBookingEstimatedHpp,
  evaluateMarginGuardrail
} from '../../utils/financialCalculations';
import { bridalSupabaseService } from '../../lib/bridalSupabaseService';

/**
 * Komponen NegosiasiKonfirmasi (Admin)
 * Diimplementasikan berdasarkan Activity Diagram UC-02: NEGOSIASI & KONFIRMASI PESANAN
 * Swimlanes: Admin -> Sistem -> Pelanggan
 */
export default function NegosiasiKonfirmasi({ onNavigateTab }) {
  const {
    bookings,
    paketWedding,
    cashOutflows,
    systemSettings,
    sendChatMessage,
    sendVendorNegotiationMessage,
    respondVendorOffer,
    approveBookingAndInvoice,
    cancelBooking,
    sendNegotiationNotification,
    updateBookingProgress,
    refreshBookings,
    showToast
  } = useBridal();

  const [isRefreshing, setIsRefreshing] = useState(false);

  // Filter tab pesanan (Admin: Membuka daftar pesanan baru / PRD v1.1 filter 7 tahap)
  const [filterStatus, setFilterStatus] = useState('menunggu'); // 'semua' | 'menunggu' | 'tahap23' | 'tahap4' | 'tahap56' | 'tahap7' | 'piutang' | 'lunas' | 'dibatalkan'

  // Selected booking for detailed negotiation drawer / modal
  const [selectedBooking, setSelectedBooking] = useState(null);

  // Chat mode: 'pelanggan' | 'vendor'
  const [chatTabMode, setChatTabMode] = useState('pelanggan');
  const [vendorInputText, setVendorInputText] = useState('');
  const [vendorOfferFeeInput, setVendorOfferFeeInput] = useState('');

  // Chat message input & auto-scroll ref
  const [inputText, setInputText] = useState('');
  const chatEndRef = useRef(null);

  // Active booking synced with context bookings to avoid stale state
  const activeBooking = bookings.find((b) => b.id === selectedBooking?.id || b.booking_code === selectedBooking?.id) || selectedBooking;

  // Auto-scroll chat to bottom when new messages arrive
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeBooking?.chatNegosiasi]);

  // Edit / Approve Invoice Modal state
  const [isApproveModalOpen, setIsApproveModalOpen] = useState(false);
  const [adjustedTotal, setAdjustedTotal] = useState('');
  const [adjustmentNotes, setAdjustmentNotes] = useState('');
  const [confirmLowMargin, setConfirmLowMargin] = useState(false);

  // Cancel Booking Dialog state
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('Kesepakatan harga tidak tercapai');

  // Modal Ubah Progres state (FR-A2 / PRD v1.1)
  const [isProgressModalOpen, setIsProgressModalOpen] = useState(false);
  const [bookingForProgress, setBookingForProgress] = useState(null);
  const [selectedStageInput, setSelectedStageInput] = useState(1);
  const [progressNoteInput, setProgressNoteInput] = useState('');
  const [isSubmittingProgress, setIsSubmittingProgress] = useState(false);

  // Perhitungan pesanan jatuh tempo H-3 yang belum lunas (FR-A4)
  const h3UnpaidBookings = bookings.filter((b) => {
    const stage = getBookingProgressStage(b);
    if (stage === -1 || stage >= 7) return false;
    const sisa = getSisaTagihan(b);
    if (sisa <= 0) return false;
    const h3 = checkH3Warning(b.tanggalAcara, false);
    return h3.show;
  });

  // Filtered bookings sesuai 7-Tahap & status pembayaran (FR-A3)
  const filteredBookings = bookings.filter((b) => {
    const stage = getBookingProgressStage(b);
    const isPaid = isBookingFullyPaid(b);
    const sisa = getSisaTagihan(b);

    if (filterStatus === 'menunggu') return stage === 1 || b.statusAlur === 'Menunggu Negosiasi' || b.status === 'submitted';
    if (filterStatus === 'tahap23') return stage === 2 || stage === 3 || (b.statusAlur === 'Disetujui' && stage < 4);
    if (filterStatus === 'tahap4') return stage === 4;
    if (filterStatus === 'tahap56') return stage === 5 || stage === 6;
    if (filterStatus === 'tahap7') return stage === 7 || b.statusAlur === 'Selesai';
    if (filterStatus === 'piutang') return stage >= 4 && !isPaid && sisa > 0;
    if (filterStatus === 'lunas') return isPaid;
    if (filterStatus === 'dibatalkan') return stage === -1 || b.statusAlur === 'Dibatalkan' || b.status === 'cancelled';
    return true; // 'semua'
  });

  // Hitung jumlah tiap kategori filter
  const countMenunggu = bookings.filter((b) => {
    const s = getBookingProgressStage(b);
    return s === 1 || b.statusAlur === 'Menunggu Negosiasi' || b.status === 'submitted';
  }).length;
  const countTahap23 = bookings.filter((b) => {
    const s = getBookingProgressStage(b);
    return s === 2 || s === 3 || (b.statusAlur === 'Disetujui' && s < 4);
  }).length;
  const countTahap4 = bookings.filter((b) => getBookingProgressStage(b) === 4).length;
  const countTahap56 = bookings.filter((b) => {
    const s = getBookingProgressStage(b);
    return s === 5 || s === 6;
  }).length;
  const countTahap7 = bookings.filter((b) => getBookingProgressStage(b) === 7 || b.statusAlur === 'Selesai').length;
  const countPiutang = bookings.filter((b) => {
    const s = getBookingProgressStage(b);
    return s >= 4 && !isBookingFullyPaid(b) && getSisaTagihan(b) > 0;
  }).length;
  const countLunas = bookings.filter((b) => isBookingFullyPaid(b)).length;
  const countDibatalkan = bookings.filter((b) => getBookingProgressStage(b) === -1 || b.statusAlur === 'Dibatalkan' || b.status === 'cancelled').length;

  // Handler buka modal ubah progres
  const handleOpenProgressModal = (b) => {
    const currentStage = getBookingProgressStage(b);
    setBookingForProgress(b);
    setSelectedStageInput(currentStage > 0 ? currentStage : 1);
    setProgressNoteInput('');
    setIsProgressModalOpen(true);
  };

  // Handler simpan ubah progres
  const handleSaveProgress = async () => {
    if (!bookingForProgress) return;
    setIsSubmittingProgress(true);
    try {
      await updateBookingProgress(bookingForProgress.id, selectedStageInput, progressNoteInput.trim());
      setIsProgressModalOpen(false);
      setBookingForProgress(null);
      setProgressNoteInput('');
    } catch (err) {
      console.error('[NegosiasiKonfirmasi] updateBookingProgress error:', err);
    } finally {
      setIsSubmittingProgress(false);
    }
  };

  // Helper render badge tahap alur (FR-A1)
  const renderStageBadge = (stage, booking = null) => {
    const isLunas = booking?.skemaPembayaran === 'lunas';
    switch (stage) {
      case 1:
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
            <span>1. Negosiasi</span>
          </span>
        );
      case 2:
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-sky-100 text-sky-900 border border-sky-300">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-500"></span>
            <span>{isLunas ? '2. Menunggu Pelunasan' : '2. Menunggu DP'}</span>
          </span>
        );
      case 3:
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-indigo-100 text-indigo-900 border border-indigo-300">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse"></span>
            <span>{isLunas ? '3. Verifikasi Pelunasan' : '3. Verifikasi DP'}</span>
          </span>
        );
      case 4:
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-900 border border-emerald-300">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            <span>4. Bayar Valid</span>
          </span>
        );
      case 5:
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-purple-100 text-purple-900 border border-purple-300">
            <span className="w-1.5 h-1.5 rounded-full bg-purple-500"></span>
            <span>5. Persiapan</span>
          </span>
        );
      case 6:
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-fuchsia-100 text-fuchsia-900 border border-fuchsia-300">
            <span className="w-1.5 h-1.5 rounded-full bg-fuchsia-500 animate-ping"></span>
            <span>6. Hari H Acara</span>
          </span>
        );
      case 7:
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-teal-100 text-teal-900 border border-teal-300">
            <CheckCircle className="w-3 h-3 text-teal-700" />
            <span>7. Selesai ✓</span>
          </span>
        );
      case -1:
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-800 border border-rose-200">
            <XCircle className="w-3 h-3 text-rose-600" />
            <span>Dibatalkan</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-slate-100 text-slate-700">
            <span>Tahap {stage}</span>
          </span>
        );
    }
  };

  // Helper render status bayar (LUNAS 100% vs DP vs Belum Bayar) (FR-A1)
  const renderPaymentStatusBadge = (b) => {
    const stage = getBookingProgressStage(b);
    const isPaid = isBookingFullyPaid(b);
    const sisa = getSisaTagihan(b);

    if (isPaid) {
      return (
        <div>
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
            <Check className="w-3 h-3 text-emerald-600" />
            <span>LUNAS 100%</span>
          </span>
        </div>
      );
    }

    if (stage >= 4) {
      return (
        <div>
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
            <span>DP Terbayar</span>
          </span>
          <span className="text-[10px] text-amber-800 font-extrabold block mt-0.5">
            Sisa: Rp {sisa.toLocaleString('id-ID')}
          </span>
        </div>
      );
    }

    return (
      <div>
        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
          <span>{b?.skemaPembayaran === 'lunas' ? 'Belum Bayar Pelunasan' : 'Belum Bayar DP'}</span>
        </span>
      </div>
    );
  };

  // Handler: Kirim pesan chat (Admin & Pelanggan: Melakukan negosiasi)
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputText.trim() || !activeBooking) return;

    const textToSend = inputText.trim();
    // Kriteria Penerimaan: Input teks otomatis dikosongkan secara langsung setelah pesan dikirim
    setInputText('');

    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const isoTime = new Date().toISOString();
    const optimisticMsg = {
      id:          `msg-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      booking_id:  activeBooking.id,
      sender:      'admin',
      sender_role: 'admin',
      sender_name: 'Anda (Admin Semoga Bridal)',
      text:        textToSend,
      message:     textToSend,
      time:        timeStr,
      timestamp:   isoTime,
      created_at:  isoTime,
    };

    // Optimistic UI Update: pesan langsung muncul di sisi antarmuka obrolan (bubble chat kanan)
    setSelectedBooking((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        chatNegosiasi: [...(prev.chatNegosiasi || []), optimisticMsg]
      };
    });

    try {
      const updated = await sendChatMessage(activeBooking.id, textToSend, 'admin');
      if (updated && Array.isArray(updated)) {
        const fresh = updated.find((b) => b.id === activeBooking.id || b.booking_code === activeBooking.id);
        if (fresh) {
          setSelectedBooking(fresh);
        }
      }
    } catch (err) {
      console.error('[NegosiasiKonfirmasi] Error sending chat message:', err);
      showToast('Gagal mengirim balasan chat ke sistem. Silakan coba lagi.', 'error');
    }
  };

  // Handler: Hubungi Pelanggan via Notifikasi Sistem (Sistem: Mengirim notifikasi negosiasi kepada pelanggan)
  const handleTriggerNegotiationNotice = async () => {
    if (!selectedBooking) return;
    await sendNegotiationNotification(selectedBooking.id);
  };

  // Handler: Buka WhatsApp Pelanggan
  const handleContactWhatsApp = () => {
    if (!selectedBooking) return;
    const phone = selectedBooking.telepon || selectedBooking.noTelp || '081234567890';
    const cleanPhone = phone.replace(/^0/, '62');
    const msg = encodeURIComponent(
      `Halo Kak ${selectedBooking.namaKlien}, kami dari Admin Semoga Bridal Kupang ingin mengonfirmasi dan mendiskusikan rincian pesanan #${selectedBooking.id} (${selectedBooking.namaPaket}). Apakah ada penyesuaian layanan atau anggaran yang ingin didiskusikan?`
    );
    window.open(`https://wa.me/${cleanPhone}?text=${msg}`, '_blank');
  };

  // Handler Step Decision [Ya]: Menyesuaikan layanan/paket/harga & Mengubah status menjadi Disetujui
  const handleConfirmApproval = async () => {
    if (!selectedBooking) return;
    const finalAmount = Number(adjustedTotal);
    if (isNaN(finalAmount) || finalAmount <= 0) {
      showToast('Nominal kesepakatan final harus berupa angka positif!', 'error');
      return;
    }

    const estHpp = getBookingEstimatedHpp(selectedBooking, paketWedding);
    const minTarget = systemSettings?.minMarginPct ?? 35;
    const guardrail = evaluateMarginGuardrail(finalAmount, estHpp, minTarget);

    if (guardrail.isBelowTarget && !confirmLowMargin) {
      showToast(
        `Peringatan Margin: Proyeksi margin (${guardrail.marginPct}%) di bawah batas minimum ${minTarget}%! Centang konfirmasi otorisasi terlebih dahulu.`,
        'error'
      );
      return;
    }

    await approveBookingAndInvoice(selectedBooking.id, finalAmount);

    if (guardrail.isBelowTarget) {
      await bridalSupabaseService.appendFinancialAuditLog({
        tableName:  'sb_bookings',
        recordId:   selectedBooking.id,
        actionType: 'MARGIN_OVERRIDE',
        oldData:    { totalBiaya: selectedBooking.totalBiaya || 0 },
        newData:    { totalBiaya: finalAmount, projectedMarginPct: guardrail.marginPct },
        reason:     adjustmentNotes || `Persetujuan harga khusus di bawah margin target ${minTarget}%`,
        actorName:  'Admin Operasional',
        actorRole:  'admin',
      });
    }

    setConfirmLowMargin(false);
    setIsApproveModalOpen(false);
    setSelectedBooking(null);
  };

  // Handler Step Decision [Tidak]: Mengubah status menjadi Dibatalkan
  const handleConfirmCancellation = async () => {
    if (!selectedBooking) return;
    await cancelBooking(selectedBooking.id, cancelReason);
    setIsCancelModalOpen(false);
    setSelectedBooking(null);
  };

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#0B1325] via-[#162A45] to-[#1B2D50] text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-[#2B3B5C] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-amber-300 text-xs uppercase font-bold tracking-widest mb-1">
            <Sparkles className="w-4 h-4" />
            <span>Negosiasi &amp; Konfirmasi Pesanan</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white">
            Kelola Negosiasi & Invoice Klien
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl leading-relaxed">
            Tinjau rincian pengajuan booking dari pelanggan, lakukan tawar-menawar harga dan layanan, serta tentukan keputusan konfirmasi (Setujui atau Batalkan).
          </p>
        </div>

        <button
          onClick={() => onNavigateTab && onNavigateTab('pembayaran')}
          className="self-start md:self-auto px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] font-bold text-xs shadow-lg hover:brightness-105 transition flex items-center space-x-2"
        >
          <CreditCard className="w-4 h-4" />
          <span>Verifikasi Pembayaran Masuk</span>
        </button>
      </div>

      {/* Peringatan Jatuh Tempo H-3 (FR-A4) */}
      {h3UnpaidBookings.length > 0 && (
        <div className="p-4 sm:p-5 rounded-3xl bg-amber-500/10 border-2 border-amber-400 text-amber-950 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm animate-fade-in">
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
                  {h3UnpaidBookings.length} Pesanan Belum Lunas
                </span>
              </div>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                Sesuai kebijakan operasional Semoga Bridal, pelunasan wajib diselesaikan maksimal H-3 sebelum pelaksanaan acara.
              </p>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {h3UnpaidBookings.map((bk) => (
                  <span
                    key={bk.id}
                    className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-xl bg-white border border-amber-300 text-xs font-bold text-slate-800 shadow-xs"
                  >
                    <span>{bk.namaKlien} (#{bk.id})</span>
                    <span className="text-rose-700 font-extrabold">• Sisa Rp {getSisaTagihan(bk).toLocaleString('id-ID')}</span>
                    <span className="text-slate-500 text-[11px]">({bk.tanggalAcara})</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setFilterStatus('piutang')}
            className="self-start md:self-auto px-4 py-2.5 rounded-xl bg-[#0B1325] hover:bg-[#162A45] text-amber-300 font-bold text-xs shrink-0 shadow transition flex items-center space-x-1.5"
          >
            <span>Tampilkan Pesanan Piutang ({countPiutang})</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Table Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EAE2D4] shadow-sm space-y-6">
        
        {/* Step 1: Admin Membuka Daftar Pesanan Baru & Filter 7 Tahap */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#EAE2D4]">
          <div>
            <h2 className="text-lg font-serif font-bold text-slate-900">
              Daftar Pesanan & Pengajuan Masuk
            </h2>
            <p className="text-xs text-slate-500">
              Pantau alur 7-tahap pesanan, status pembayaran DP / Lunas, dan kontrol progres operasional.
            </p>
          </div>

          {/* Filter Status Tabs (FR-A3) */}
          <div className="flex items-center space-x-1 bg-slate-100 p-1.5 rounded-2xl overflow-x-auto text-xs font-bold max-w-full scrollbar-thin">
            <button
              onClick={() => setFilterStatus('menunggu')}
              className={`px-3 py-1.5 rounded-xl transition flex items-center space-x-1.5 whitespace-nowrap ${
                filterStatus === 'menunggu'
                  ? 'bg-[#0B1325] text-amber-300 shadow'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>1. Negosiasi</span>
              {countMenunggu > 0 && (
                <span className="bg-amber-500 text-slate-950 px-1.5 py-0.2 rounded-full text-[10px] font-extrabold">
                  {countMenunggu}
                </span>
              )}
            </button>
            <button
              onClick={() => setFilterStatus('tahap23')}
              className={`px-3 py-1.5 rounded-xl transition flex items-center space-x-1.5 whitespace-nowrap ${
                filterStatus === 'tahap23'
                  ? 'bg-[#0B1325] text-amber-300 shadow'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>2-3. Menunggu DP</span>
              {countTahap23 > 0 && (
                <span className="bg-sky-500 text-white px-1.5 py-0.2 rounded-full text-[10px] font-extrabold">
                  {countTahap23}
                </span>
              )}
            </button>
            <button
              onClick={() => setFilterStatus('tahap4')}
              className={`px-3 py-1.5 rounded-xl transition flex items-center space-x-1.5 whitespace-nowrap ${
                filterStatus === 'tahap4'
                  ? 'bg-[#0B1325] text-amber-300 shadow'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>4. Bayar Valid</span>
              {countTahap4 > 0 && (
                <span className="bg-emerald-500 text-white px-1.5 py-0.2 rounded-full text-[10px] font-extrabold">
                  {countTahap4}
                </span>
              )}
            </button>
            <button
              onClick={() => setFilterStatus('tahap56')}
              className={`px-3 py-1.5 rounded-xl transition flex items-center space-x-1.5 whitespace-nowrap ${
                filterStatus === 'tahap56'
                  ? 'bg-[#0B1325] text-amber-300 shadow'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>5-6. Persiapan & Hari H</span>
              {countTahap56 > 0 && (
                <span className="bg-purple-500 text-white px-1.5 py-0.2 rounded-full text-[10px] font-extrabold">
                  {countTahap56}
                </span>
              )}
            </button>
            <button
              onClick={() => setFilterStatus('tahap7')}
              className={`px-3 py-1.5 rounded-xl transition flex items-center space-x-1.5 whitespace-nowrap ${
                filterStatus === 'tahap7'
                  ? 'bg-[#0B1325] text-amber-300 shadow'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>7. Selesai ({countTahap7})</span>
            </button>
            <button
              onClick={() => setFilterStatus('piutang')}
              className={`px-3 py-1.5 rounded-xl transition flex items-center space-x-1.5 whitespace-nowrap ${
                filterStatus === 'piutang'
                  ? 'bg-rose-600 text-white shadow'
                  : 'text-rose-700 hover:text-rose-900 hover:bg-rose-50'
              }`}
              title="Pesanan dengan status DP yang masih memiliki sisa piutang"
            >
              <AlertTriangle className="w-3 h-3" />
              <span>Ada Sisa ({countPiutang})</span>
            </button>
            <button
              onClick={() => setFilterStatus('lunas')}
              className={`px-3 py-1.5 rounded-xl transition flex items-center space-x-1.5 whitespace-nowrap ${
                filterStatus === 'lunas'
                  ? 'bg-emerald-700 text-white shadow'
                  : 'text-emerald-700 hover:text-emerald-900 hover:bg-emerald-50'
              }`}
            >
              <Check className="w-3 h-3" />
              <span>Lunas 100% ({countLunas})</span>
            </button>
            <button
              onClick={() => setFilterStatus('dibatalkan')}
              className={`px-3 py-1.5 rounded-xl transition flex items-center space-x-1.5 whitespace-nowrap ${
                filterStatus === 'dibatalkan'
                  ? 'bg-[#0B1325] text-amber-300 shadow'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>Dibatalkan ({countDibatalkan})</span>
            </button>
            <button
              onClick={() => setFilterStatus('semua')}
              className={`px-3 py-1.5 rounded-xl transition whitespace-nowrap ${
                filterStatus === 'semua'
                  ? 'bg-[#0B1325] text-amber-300 shadow'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua ({bookings.length})
            </button>

            <button
              onClick={async () => {
                setIsRefreshing(true);
                try {
                  await refreshBookings();
                  showToast('Data antrean booking berhasil diperbarui!', 'success');
                } catch {
                  showToast('Gagal memuat ulang data.', 'error');
                } finally {
                  setIsRefreshing(false);
                }
              }}
              title="Segarkan data antrean booking secara langsung dari server"
              className="px-3 py-1.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 transition flex items-center space-x-1.5 whitespace-nowrap text-xs font-semibold ml-auto"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-amber-500' : 'text-slate-500'}`} />
              <span>Segarkan</span>
            </button>
          </div>
        </div>

        {/* Table List (FR-A1: Kolom Progres 1-7 & Status Bayar) */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#EAE2D4] text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-[#FAF8F5]">
                <th className="py-3 px-4 rounded-l-xl">Kode & Klien</th>
                <th className="py-3 px-4">Tanggal Acara & Deadline</th>
                <th className="py-3 px-4">Jenis & Paket</th>
                <th className="py-3 px-4">Estimasi / Final</th>
                <th className="py-3 px-4">Status Bayar</th>
                <th className="py-3 px-4">Tahap Progres (1–7)</th>
                <th className="py-3 px-4 rounded-r-xl text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE2D4]">
              {filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-slate-400 italic">
                    Tidak ada pesanan pada kategori filter "{filterStatus}".
                  </td>
                </tr>
              ) : (
                filteredBookings.map((b) => {
                  const stage = getBookingProgressStage(b);
                  const isPaid = isBookingFullyPaid(b);
                  const h3Info = checkH3Warning(b.tanggalAcara, isPaid);

                  return (
                    <tr key={b.id} className="text-slate-800 hover:bg-[#FCF8EE]/60 transition">
                      {/* Kode & Klien */}
                      <td className="py-4 px-4 font-bold text-slate-900">
                        <div>{b.namaKlien}</div>
                        <span className="text-[10px] text-slate-400 font-mono">#{b.id}</span>
                        {b.telepon && (
                          <span className="text-[10px] text-slate-500 block">{b.telepon}</span>
                        )}
                      </td>

                      {/* Tanggal Acara & H-3 Warning */}
                      <td className="py-4 px-4">
                        <div className="font-semibold text-slate-800 flex items-center space-x-1.5">
                          <span>{b.tanggalAcara}</span>
                          {h3Info.show && (
                            <span
                              title={h3Info.warningText}
                              className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded-md bg-rose-100 text-rose-700 border border-rose-300 text-[10px] font-extrabold animate-pulse"
                            >
                              <AlertTriangle className="w-3 h-3 shrink-0" />
                              <span>H-{h3Info.daysLeft} Piutang!</span>
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-400 block">{b.lokasiAcara}</span>
                      </td>

                      {/* Jenis & Paket */}
                      <td className="py-4 px-4 font-medium text-slate-700">
                        <div>{b.namaPaket}</div>
                        <span className="text-[10px] text-slate-500">{b.jenisAcara}</span>
                        <div className="mt-1">
                          {b.skemaPembayaran === 'lunas' ? (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              ✨ Langsung Lunas
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                              💳 Cicil / DP
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Estimasi / Final */}
                      <td className="py-4 px-4">
                        <div className="font-serif font-extrabold text-[#0B1325]">
                          Rp {(b.totalBiaya || 0).toLocaleString('id-ID')}
                        </div>
                        {b.agreed_total && b.agreed_total !== b.totalBiaya && (
                          <span className="text-[10px] text-emerald-700 font-semibold block">
                            Deal: Rp {b.agreed_total.toLocaleString('id-ID')}
                          </span>
                        )}
                      </td>

                      {/* Status Bayar (FR-A1: Lunas vs DP vs Belum) */}
                      <td className="py-4 px-4">
                        {renderPaymentStatusBadge(b)}
                      </td>

                      {/* Tahap Progres 1–7 (FR-A1) */}
                      <td className="py-4 px-4 space-y-1">
                        {renderStageBadge(stage, b)}
                        {(b.vendorNegotiations || []).length > 0 && (
                          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[9px] font-bold bg-purple-100 text-purple-900 border border-purple-200">
                            <span>Vendor ({b.vendorNegotiations.length})</span>
                          </span>
                        )}
                      </td>

                      {/* Aksi (UC-02 & UC-08 FR-A2) */}
                      <td className="py-4 px-4 text-center">
                        <div className="flex flex-wrap items-center justify-center gap-1.5">
                          {(stage <= 1 || b.status === 'submitted' || b.statusAlur === 'Menunggu Negosiasi') && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedBooking(b);
                                setAdjustedTotal((b.agreed_total || b.totalBiaya || 0).toString());
                                setConfirmLowMargin(false);
                                setIsApproveModalOpen(true);
                              }}
                              className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition flex items-center space-x-1"
                              title="Verifikasi & Setujui Pesanan Pelanggan"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Verifikasi</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedBooking(b);
                              setAdjustedTotal((b.agreed_total || b.totalBiaya || 0).toString());
                            }}
                            className="px-2.5 py-1.5 rounded-xl bg-[#0B1325] text-amber-300 hover:bg-[#162A45] font-bold text-xs shadow-sm transition flex items-center space-x-1"
                            title="Tinjau Kustomisasi & Ruang Negosiasi Chat"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span className="hidden xl:inline">Tinjau</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenProgressModal(b)}
                            className="px-2.5 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-[#0B1325] font-bold text-xs border border-amber-300 shadow-sm transition flex items-center space-x-1"
                            title="Perbarui Tahap Alur Pesanan (1–7)"
                          >
                            <TrendingUp className="w-3.5 h-3.5 text-amber-700" />
                            <span>Ubah Progres</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

      </div>

      {/* DRAWER / MODAL: Step 2, 3, 4, 5 & 6 (Tinjau Kustomisasi, Chat Negosiasi, Decision Node) */}
      {selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-4xl w-full h-[90vh] max-h-[750px] flex flex-col overflow-hidden border border-[#EAE2D4]">
            
            {/* Modal Header */}
            <div className="p-5 bg-gradient-to-r from-[#0B1325] via-[#162A45] to-[#1B2D50] text-white flex items-center justify-between shrink-0">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center font-bold shadow">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <h3 className="text-base font-serif font-bold text-white">
                      {selectedBooking.namaKlien}
                    </h3>
                    <span className="text-[10px] bg-amber-400/20 text-amber-300 font-mono px-2 py-0.5 rounded-full border border-amber-400/30">
                      #{selectedBooking.id}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    {selectedBooking.jenisAcara} • Tanggal Acara: {selectedBooking.tanggalAcara} • {selectedBooking.lokasiAcara}
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <StatusBadge status={selectedBooking.statusAlur} />
                <button
                  onClick={() => setSelectedBooking(null)}
                  className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition ml-2"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body: 2 Columns (Left: Rincian Kustomisasi, Right: Ruang Chat Negosiasi) */}
            <div className="flex-1 grid grid-cols-1 md:grid-cols-12 overflow-hidden bg-[#FAF8F5]">
              
              {/* Sisi Kiri (5 cols): Step 3 Meninjau Detail Kustomisasi & Estimasi Biaya */}
              <div className="md:col-span-5 p-5 border-r border-[#EAE2D4] overflow-y-auto space-y-4 bg-white text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-amber-600 tracking-wider">
                    Detail Pesanan
                  </span>
                  <h4 className="font-serif font-bold text-slate-900 text-sm mt-0.5">
                    Rincian Kustomisasi &amp; Biaya
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Spesifikasi yang diajukan pelanggan
                  </p>
                </div>

                {/* Ringkasan Biaya Box */}
                <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#EAE2D4] space-y-2">
                  <div className="flex justify-between font-bold text-slate-900">
                    <span>{selectedBooking.namaPaket}</span>
                    <span>Rp {(selectedBooking.hargaDasar || 0).toLocaleString('id-ID')}</span>
                  </div>

                  {/* Komponen Tambahan */}
                  {selectedBooking.komponenTambahan && selectedBooking.komponenTambahan.length > 0 && (
                    <div className="pt-2 border-t border-slate-200 space-y-1">
                      <span className="text-[10px] text-slate-500 font-bold block uppercase tracking-wider">
                        Komponen Kustomisasi:
                      </span>
                      {selectedBooking.komponenTambahan.map((item, i) => (
                        <div key={i} className="flex justify-between text-[11px] text-slate-600">
                          <span>+ {item.nama}</span>
                          <span>Rp {(item.harga || item.hargaSatuan || 0).toLocaleString('id-ID')}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="pt-2 border-t border-slate-300 flex justify-between items-baseline font-bold">
                    <span className="text-slate-800">Total Tagihan:</span>
                    <span className="font-serif text-base text-[#0B1325]">
                      Rp {(selectedBooking.agreed_total || selectedBooking.totalBiaya || 0).toLocaleString('id-ID')}
                    </span>
                  </div>

                  {/* Skema Pembayaran Dipilih Pelanggan */}
                  <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-xs">
                    <span className="text-slate-500 font-medium">Pilihan Skema Bayar:</span>
                    {selectedBooking.skemaPembayaran === 'lunas' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        ✨ Langsung Lunas (100%)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900">
                        💳 Cicil / DP (Bertahap)
                      </span>
                    )}
                  </div>
                </div>

                {/* Verifikasi & Keputusan Pesanan Admin (Ditempatkan di atas agar mudah terlihat) */}
                <div className="p-3.5 rounded-2xl bg-emerald-50/80 border border-emerald-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-bold text-emerald-800 tracking-wider">
                      Verifikasi Pesanan (Admin)
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      getBookingProgressStage(selectedBooking) >= 2
                        ? 'bg-emerald-600 text-white'
                        : 'bg-amber-100 text-amber-900 border border-amber-300'
                    }`}>
                      {getBookingProgressStage(selectedBooking) >= 2 ? '✓ Sudah Disetujui' : 'Perlu Verifikasi'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setAdjustedTotal(String(selectedBooking.agreed_total || selectedBooking.totalBiaya || 0));
                      setConfirmLowMargin(false);
                      setIsApproveModalOpen(true);
                    }}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 text-white font-extrabold text-xs shadow hover:brightness-105 transition flex items-center justify-center space-x-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>
                      {getBookingProgressStage(selectedBooking) >= 2
                        ? 'Perbarui Nominal / Invoice Disetujui'
                        : 'Verifikasi & Setujui Pesanan'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsCancelModalOpen(true)}
                    className="w-full py-2 rounded-xl border border-rose-300 bg-white text-rose-700 hover:bg-rose-50 font-bold text-xs transition flex items-center justify-center space-x-1.5"
                  >
                    <XCircle className="w-3.5 h-3.5 text-rose-600" />
                    <span>Batalkan Pesanan</span>
                  </button>
                </div>

                {/* Kontrol Tahap Progres Pesanan (1-7) & Status Finansial (FR-A1, FR-A2) */}
                <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-bold text-amber-800 tracking-wider">
                      Tahap Progres Pesanan
                    </span>
                    {renderStageBadge(getBookingProgressStage(selectedBooking), selectedBooking)}
                  </div>

                  <div className="flex items-center justify-between text-[11px] pt-1.5 border-t border-amber-200/60">
                    <span className="text-slate-600 font-medium">Status Bayar:</span>
                    <div>{renderPaymentStatusBadge(selectedBooking)}</div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenProgressModal(selectedBooking)}
                    className="w-full py-2 rounded-xl bg-[#0B1325] text-amber-300 hover:bg-[#162A45] font-bold text-xs transition flex items-center justify-center space-x-1.5 shadow-sm"
                  >
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>Ubah Tahap Alur (1–7)</span>
                  </button>
                </div>

                {/* Catatan Pelanggan */}
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] space-y-1">
                  <span className="font-bold text-slate-700 block">Catatan Tambahan Klien:</span>
                  <p className="text-slate-600 italic">
                    "{selectedBooking.catatanTambahan || 'Tidak ada permintaan khusus.'}"
                  </p>
                </div>

                {/* Step 4: Hubungi Pelanggan Actions */}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                    Hubungi Pelanggan
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleTriggerNegotiationNotice}
                      className="p-2.5 rounded-xl border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-800 text-[11px] font-bold transition flex items-center justify-center space-x-1"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-sky-600" />
                      <span>Notif Sistem</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleContactWhatsApp}
                      className="p-2.5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold transition flex items-center justify-center space-x-1"
                    >
                      <Phone className="w-3.5 h-3.5 text-emerald-600" />
                      <span>WhatsApp</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Sisi Kanan (7 cols): Ruang Chat Negosiasi Pelanggan & Koordinasi Vendor */}
              <div className="md:col-span-7 flex flex-col h-full bg-[#FAF8F5] overflow-hidden">
                {/* Tab Switcher Pelanggan vs Vendor */}
                <div className="flex border-b border-[#EAE2D4] bg-white px-4 pt-2 gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setChatTabMode('pelanggan')}
                    className={`px-3.5 py-2 text-xs font-bold border-b-2 transition flex items-center space-x-1.5 ${
                      chatTabMode === 'pelanggan'
                        ? 'border-amber-500 text-amber-900'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <span>Chat Pelanggan</span>
                    <span className="px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-700 text-[10px]">
                      {(activeBooking?.chatNegosiasi || []).length}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setChatTabMode('vendor')}
                    className={`px-3.5 py-2 text-xs font-bold border-b-2 transition flex items-center space-x-1.5 ${
                      chatTabMode === 'vendor'
                        ? 'border-amber-500 text-amber-900'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <span>Koordinasi &amp; Penawaran Vendor</span>
                    <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                      (activeBooking?.vendorNegotiations || []).length > 0
                        ? 'bg-purple-100 text-purple-900'
                        : 'bg-slate-100 text-slate-600'
                    }`}>
                      {(activeBooking?.vendorNegotiations || []).length}
                    </span>
                  </button>
                </div>

                {chatTabMode === 'pelanggan' ? (
                  <>
                    {/* Chat Messages List with Error Boundary & Safe Rendering */}
                    <ChatErrorBoundary onReset={() => {
                      const fresh = bookings.find((b) => b.id === selectedBooking?.id || b.booking_code === selectedBooking?.id);
                      if (fresh) setSelectedBooking(fresh);
                    }}>
                      <div className="flex-1 p-5 overflow-y-auto space-y-3">
                        <div className="text-center my-1">
                          <span className="inline-block px-3.5 py-1 rounded-full bg-slate-200/70 text-slate-600 text-[10px] font-medium">
                            Diskusi Negosiasi Resmi • Acara {activeBooking?.tanggalAcara || '-'}
                          </span>
                        </div>

                        {(activeBooking?.chatNegosiasi || []).map((msg, idx) => {
                          if (!msg) return null;
                          const rawSender = msg?.sender || msg?.sender_role || 'pelanggan';
                          const senderRole = typeof rawSender === 'object' ? (rawSender?.role || 'pelanggan') : String(rawSender);
                          const isAdmin = senderRole.toLowerCase() === 'admin';
                          const senderLabel = isAdmin
                            ? 'Anda (Admin Semoga Bridal)'
                            : (activeBooking?.namaKlien || msg?.sender_name || 'Pelanggan');
                          const timeDisplay = msg?.time || (msg?.created_at ? new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '') || 'Baru saja';
                          const messageText = typeof msg?.text === 'string' ? msg.text : (typeof msg?.message === 'string' ? msg.message : '');
                          const msgKey = msg?.id || `chat-${idx}-${timeDisplay}`;

                          return (
                            <div
                              key={msgKey}
                              className={`flex flex-col ${isAdmin ? 'items-end' : 'items-start'}`}
                            >
                              <span className="text-[10px] text-slate-400 mb-0.5 px-1">
                                {senderLabel} • {timeDisplay}
                              </span>
                              <div
                                className={`max-w-[85%] rounded-2xl p-3.5 text-xs leading-relaxed shadow-sm ${
                                  isAdmin
                                    ? 'bg-gradient-to-br from-[#111E38] to-[#1B2D50] text-white rounded-tr-none'
                                    : 'bg-white text-slate-800 border border-[#EAE2D4] rounded-tl-none shadow'
                                }`}
                              >
                                {messageText}
                              </div>
                            </div>
                          );
                        })}
                        <div ref={chatEndRef} />
                      </div>
                    </ChatErrorBoundary>

                    {/* Chat Input */}
                    <form
                      onSubmit={handleSendMessage}
                      className="p-3 bg-white border-t border-[#EAE2D4] flex items-center space-x-2"
                    >
                      <input
                        type="text"
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        placeholder="Ketik balasan negosiasi penyesuaian harga / komponen..."
                        className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-xs text-slate-800 focus:ring-2 focus:ring-amber-400 focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={!inputText.trim()}
                        className="p-2.5 rounded-xl bg-[#0B1325] text-amber-300 hover:bg-[#162A45] disabled:opacity-40 transition shadow"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </form>
                  </>
                ) : (
                  <>
                    {/* Vendor <-> Admin Coordination Thread */}
                    <div className="flex-1 p-5 overflow-y-auto space-y-3">
                      <div className="text-center my-1">
                        <span className="inline-block px-3.5 py-1 rounded-full bg-purple-100 text-purple-900 text-[10px] font-bold">
                          Koordinasi &amp; Negosiasi Honor Mitra Vendor • #{activeBooking?.id}
                        </span>
                      </div>

                      {(activeBooking?.vendorNegotiations || []).length === 0 ? (
                        <div className="py-10 text-center text-xs text-slate-400">
                          Belum ada penawaran atau umpan balik dari Mitra Vendor pada pesanan ini. Anda dapat mengirim penawaran tugas di bawah.
                        </div>
                      ) : (
                        (activeBooking?.vendorNegotiations || []).map((msg, idx) => {
                          const isFromAdmin = msg.senderRole === 'admin';
                          return (
                            <div
                              key={msg.id || idx}
                              className={`flex flex-col ${isFromAdmin ? 'items-end' : 'items-start'}`}
                            >
                              <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mb-0.5 px-1">
                                <span className="font-semibold text-slate-600">{msg.senderName}</span>
                                <span>•</span>
                                <span>{msg.time || 'Baru saja'}</span>
                                {msg.statusTag && (
                                  <span className="px-1.5 py-0.2 rounded-full bg-amber-100 text-amber-900 font-bold text-[9px]">
                                    {msg.statusTag}
                                  </span>
                                )}
                              </div>
                              <div
                                className={`max-w-[85%] rounded-2xl p-3.5 text-xs leading-relaxed shadow-sm space-y-2 ${
                                  isFromAdmin
                                    ? 'bg-[#0B1325] text-white rounded-tr-none'
                                    : 'bg-white text-slate-800 border border-[#EAE2D4] rounded-tl-none'
                                }`}
                              >
                                {msg.proposedFee && (
                                  <div className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 text-[11px] font-bold">
                                    <span>Nominal Penawaran: Rp {Number(msg.proposedFee).toLocaleString('id-ID')}</span>
                                    {!isFromAdmin && respondVendorOffer && (
                                      <button
                                        type="button"
                                        onClick={() => respondVendorOffer(activeBooking.id, msg.roleKey || 'mua', {
                                          vendorId: msg.vendorId || 'vnd-01',
                                          vendorName: msg.senderName || 'Mitra Vendor',
                                          approvedFee: msg.proposedFee,
                                        })}
                                        className="px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold"
                                      >
                                        Setujui Honor
                                      </button>
                                    )}
                                  </div>
                                )}
                                <p>{msg.text}</p>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Input Tanggapan / Penawaran Admin ke Vendor */}
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!vendorInputText.trim() && !vendorOfferFeeInput.trim()) return;
                        const feeVal = vendorOfferFeeInput ? Number(vendorOfferFeeInput.replace(/\D/g, '')) : null;
                        await sendVendorNegotiationMessage(activeBooking.id, {
                          senderRole: 'admin',
                          senderName: 'Admin Semoga Bridal',
                          vendorId: activeBooking?.alokasiVendor?.mua?.vendorId || 'vnd-01',
                          roleKey: 'mua',
                          statusTag: feeVal ? 'Penawaran Honor' : 'Tanggapan Admin',
                          proposedFee: feeVal,
                          text: vendorInputText.trim(),
                        });
                        setVendorInputText('');
                        setVendorOfferFeeInput('');
                      }}
                      className="p-3 bg-white border-t border-[#EAE2D4] space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="tel"
                          inputMode="numeric"
                          value={vendorOfferFeeInput}
                          onChange={(e) => setVendorOfferFeeInput(e.target.value.replace(/\D/g, ''))}
                          placeholder="Honor penawaran Rp (opsional)"
                          className="w-44 px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-800 focus:ring-2 focus:ring-amber-400 focus:outline-none"
                        />
                        <input
                          type="text"
                          value={vendorInputText}
                          onChange={(e) => setVendorInputText(e.target.value)}
                          placeholder="Kirim penawaran tugas atau balas umpan balik vendor..."
                          className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-xs text-slate-800 focus:ring-2 focus:ring-amber-400 focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={!vendorInputText.trim() && !vendorOfferFeeInput.trim()}
                          className="p-2.5 rounded-xl bg-[#0B1325] text-amber-300 hover:bg-[#162A45] disabled:opacity-40 transition shadow"
                        >
                          <Send className="w-4 h-4" />
                        </button>
                      </div>
                    </form>
                  </>
                )}

              </div>

            </div>

          </div>
        </div>
      )}

      {/* MODAL KEPUTUSAN [YA]: Menyesuaikan Layanan/Harga & Mengubah Status Menjadi Disetujui */}
      {isApproveModalOpen && selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 sm:p-7 border border-[#EAE2D4] space-y-5">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center">
                <Check className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-amber-700 tracking-wider">
                  Persetujuan &amp; Kunci Tagihan
                </span>
                <h3 className="font-serif text-lg font-bold text-slate-900 mt-0.5">
                  Setujui Kesepakatan Pesanan
                </h3>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Tentukan nominal total biaya akhir yang telah disepakati bersama klien <strong>#{selectedBooking.id}</strong>. Nilai ini akan menjadi tagihan resmi (dikunci) untuk pembayaran pesanan.
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Total Biaya Final Disepakati (Rp) *
                </label>
                <div className="relative">
                  <input
                    type="number"
                    value={adjustedTotal}
                    onChange={(e) => {
                      setAdjustedTotal(e.target.value);
                      setConfirmLowMargin(false);
                    }}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-slate-900 focus:ring-2 focus:ring-amber-400"
                  />
                </div>
                <span className="text-[10px] text-slate-400 mt-0.5 block">
                  Estimasi Awal: Rp {(selectedBooking.totalBiaya || 0).toLocaleString('id-ID')}
                </span>
              </div>

              {/* PRD v1.5: MARGIN GUARDRAIL ALERT REAL-TIME (Target Min 35%) */}
              {(() => {
                const estHpp = getBookingEstimatedHpp(selectedBooking, paketWedding);
                const actualHpp = (cashOutflows || [])
                  .filter(o => o.costType === 'DIRECT_EVENT_COST' && (o.bookingId === selectedBooking.id || o.bookingId === selectedBooking.booking_code) && ['APPROVED', 'PAID'].includes(o.approvalStatus))
                  .reduce((s, o) => s + Number(o.amount || 0), 0);
                const costBasis = Math.max(estHpp, actualHpp);
                const minTarget = systemSettings?.minMarginPct ?? 35;
                const guardrail = evaluateMarginGuardrail(Number(adjustedTotal || 0), costBasis, minTarget);
                const showMarginPanel = systemSettings?.allowAdminViewMargin !== false;

                if (!showMarginPanel && !guardrail.isBelowTarget) return null;

                return (
                  <div className={`p-3.5 rounded-2xl border text-xs space-y-2 ${
                    guardrail.status === 'KRITIS'
                      ? 'bg-rose-50 border-rose-300 text-rose-950'
                      : guardrail.status === 'WASPADA'
                      ? 'bg-amber-50 border-amber-300 text-amber-950'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-950'
                  }`}>
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold flex items-center gap-1.5">
                        {guardrail.status === 'KRITIS' && <AlertTriangle className="w-4 h-4 text-rose-600" />}
                        {guardrail.status === 'WASPADA' && <AlertTriangle className="w-4 h-4 text-amber-600" />}
                        {guardrail.status === 'SEHAT' && <ShieldCheck className="w-4 h-4 text-emerald-600" />}
                        <span>Guardrail Margin (Target Min {minTarget}%)</span>
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                        guardrail.status === 'KRITIS'
                          ? 'bg-rose-600 text-white'
                          : guardrail.status === 'WASPADA'
                          ? 'bg-amber-400 text-amber-950'
                          : 'bg-emerald-600 text-white'
                      }`}>
                        {guardrail.marginPct}% ({guardrail.status})
                      </span>
                    </div>

                    {showMarginPanel && (
                      <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-black/10 text-[11px]">
                        <div>
                          <span className="text-slate-500 block text-[10px]">Acuan HPP Vendor/Paket:</span>
                          <strong className="font-bold">Rp {costBasis.toLocaleString('id-ID')}</strong>
                        </div>
                        <div className="text-right">
                          <span className="text-slate-500 block text-[10px]">Proyeksi Laba Kotor:</span>
                          <strong className={`font-extrabold ${guardrail.grossProfit < 0 ? 'text-rose-700' : 'text-emerald-800'}`}>
                            Rp {guardrail.grossProfit.toLocaleString('id-ID')}
                          </strong>
                        </div>
                      </div>
                    )}

                    {guardrail.isBelowTarget && (
                      <div className="pt-1.5 border-t border-rose-200 space-y-1.5">
                        <p className="text-[11px] font-semibold text-rose-800 leading-snug">
                          ⚠️ Peringatan Dini: Diskon/nominal ini menekan margin kotor di bawah batas minimum {minTarget}%! Persetujuan ini akan dicatat ke Log Audit Keuangan.
                        </p>
                        <label className="flex items-start space-x-2 cursor-pointer text-[11px] font-bold text-rose-900">
                          <input
                            type="checkbox"
                            checked={confirmLowMargin}
                            onChange={(e) => setConfirmLowMargin(e.target.checked)}
                            className="mt-0.5 accent-rose-600"
                          />
                          <span>Konfirmasi tetap setujui di bawah margin {minTarget}%</span>
                        </label>
                      </div>
                    )}
                  </div>
                );
              })()}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Catatan Kesepakatan (Diskon / Bonus Tambahan)
                </label>
                <textarea
                  rows="2"
                  value={adjustmentNotes}
                  onChange={(e) => setAdjustmentNotes(e.target.value)}
                  placeholder="Contoh: Diskon khusus acara Jumat, gratis retouch 1x..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs text-slate-800 focus:ring-2 focus:ring-amber-400 resize-none"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end space-x-3">
              <button
                type="button"
                onClick={() => setIsApproveModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-100"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmApproval}
                className="px-6 py-2 rounded-xl bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] text-xs font-extrabold shadow hover:brightness-105 transition"
              >
                Kunci & Setujui Pesanan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL KEPUTUSAN [TIDAK]: Mengubah Status Menjadi Dibatalkan */}
      {isCancelModalOpen && selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 sm:p-7 border border-rose-200 space-y-5">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-rose-700 tracking-wider">
                  Pembatalan Pesanan
                </span>
                <h3 className="font-serif text-lg font-bold text-slate-900 mt-0.5">
                  Batalkan Pesanan Ini?
                </h3>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Anda akan membatalkan pengajuan pesanan <strong>#{selectedBooking.id}</strong>. Status pesanan akan diubah menjadi <strong>Dibatalkan</strong> dan tanggal <strong>{selectedBooking.tanggalAcara}</strong> akan otomatis dibuka kembali untuk pelanggan lain.
            </p>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Alasan Pembatalan:
              </label>
              <textarea
                rows="2"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Contoh: Kesepakatan harga tidak tercapai / Klien membatalkan rencana..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs text-slate-800 focus:ring-2 focus:ring-rose-400 resize-none"
              />
            </div>

            <div className="pt-2 flex justify-end space-x-3">
              <button
                type="button"
                onClick={() => setIsCancelModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-100"
              >
                Kembali
              </button>
              <button
                type="button"
                onClick={handleConfirmCancellation}
                className="px-6 py-2 rounded-xl bg-rose-600 text-white text-xs font-extrabold shadow hover:bg-rose-700 transition"
              >
                Konfirmasi Batalkan Pesanan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL UBAH TAHAP PROGRES PESANAN (1–7) (FR-A2 / PRD v1.1) */}
      {isProgressModalOpen && bookingForProgress && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 sm:p-7 border border-[#EAE2D4] space-y-5 max-h-[92vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-[#0B1325] text-amber-400 flex items-center justify-center font-bold shadow">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-amber-700 tracking-wider">
                    Kelola Progres Pesanan
                  </span>
                  <h3 className="font-serif text-lg font-bold text-slate-900">
                    Perbarui Tahap Alur Pesanan
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsProgressModalOpen(false);
                  setBookingForProgress(null);
                }}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Info Singkat Pesanan */}
            <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-[#EAE2D4] text-xs flex justify-between items-center">
              <div>
                <div className="font-bold text-slate-900">{bookingForProgress.namaKlien}</div>
                <span className="text-[10px] text-slate-500 font-mono">
                  #{bookingForProgress.id} • {bookingForProgress.namaPaket}
                </span>
                <span className="text-[10px] text-slate-500 block">
                  Tanggal Acara: <strong>{bookingForProgress.tanggalAcara}</strong>
                </span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-400 block mb-0.5">Status Finansial:</span>
                {renderPaymentStatusBadge(bookingForProgress)}
              </div>
            </div>

            {/* Pilihan 7 Tahapan */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-800">
                Pilih Tahap Alur Operasional (1–7):
              </label>
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {STAGE_DEFINITIONS.map((def) => {
                  const stageVal = def.num || def.stage;
                  const isSelected = selectedStageInput === stageVal;
                  return (
                    <div
                      key={stageVal}
                      onClick={() => setSelectedStageInput(stageVal)}
                      className={`p-3 rounded-2xl cursor-pointer transition border flex items-start space-x-3 ${
                        isSelected
                          ? 'bg-amber-50/90 border-amber-500 shadow-sm ring-1 ring-amber-400'
                          : 'bg-white border-slate-200 hover:border-amber-300 hover:bg-slate-50/60'
                      }`}
                    >
                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${
                          isSelected
                            ? 'bg-[#0B1325] text-amber-300'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {stageVal}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <h5 className={`text-xs font-bold ${isSelected ? 'text-slate-900' : 'text-slate-700'}`}>
                            Tahap {stageVal}: {def.title}
                          </h5>
                          {isSelected && (
                            <span className="text-[10px] text-amber-800 font-bold bg-amber-200/80 px-2 py-0.5 rounded-full">
                              Dipilih
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                          {def.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Peringatan jika memilih Tahap 5–7 padahal belum lunas */}
            {selectedStageInput >= 5 && !isBookingFullyPaid(bookingForProgress) && (
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 text-[11px] flex items-start space-x-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <span className="font-bold block text-slate-900">Perhatian: Pesanan Belum Lunas 100%</span>
                  <span>
                    Klien masih memiliki sisa tagihan <strong>Rp {getSisaTagihan(bookingForProgress).toLocaleString('id-ID')}</strong>. Sesuai kebijakan Semoga Bridal, pelunasan wajib diselesaikan maksimal H-3 sebelum pelaksanaan acara.
                  </span>
                </div>
              </div>
            )}

            {/* Catatan Admin Opsional */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-800">
                Catatan Operasional / Pesan untuk Pelanggan (Opsional):
              </label>
              <textarea
                rows="2"
                value={progressNoteInput}
                onChange={(e) => setProgressNoteInput(e.target.value)}
                placeholder="Contoh: Fitting gaun pengantin tuntas. Jadwal gladi resik telah dikoordinasikan bersama tim dekorasi..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs text-slate-800 focus:ring-2 focus:ring-amber-400 resize-none"
              />
              <span className="text-[10px] text-slate-400 block">
                Catatan ini akan otomatis masuk ke log riwayat alur pesanan dan disiarkan ke notifikasi akun pelanggan.
              </span>
            </div>

            {/* Footer Buttons */}
            <div className="pt-2 flex justify-end space-x-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setIsProgressModalOpen(false);
                  setBookingForProgress(null);
                }}
                disabled={isSubmittingProgress}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-100 transition"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveProgress}
                disabled={isSubmittingProgress}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] text-xs font-extrabold shadow hover:brightness-105 transition flex items-center space-x-1.5 disabled:opacity-50"
              >
                {isSubmittingProgress ? (
                  <>
                    <RotateCcw className="w-3.5 h-3.5 animate-spin" />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Simpan & Siarkan Progres</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
