import React, { useState, useEffect, useMemo } from 'react';
import { useBridal } from '../../context/BridalContext';
import { useAuth } from '../../context/AuthContext';
import {
  Calendar,
  Clock,
  MapPin,
  CheckCircle2,
  ArrowLeft,
  CalendarCheck2,
  Sparkles,
  ChevronRight,
  MessageSquare,
  CreditCard,
  AlertCircle,
  ArrowRight,
  Send,
  BellRing,
  RefreshCw,
  Printer,
  Info,
  ShieldCheck,
  History,
  AlertTriangle,
  Receipt
} from 'lucide-react';
import StatusBadge from '../../components/Shared/StatusBadge';
import {
  STAGE_DEFINITIONS,
  getBookingProgressStage,
  isBookingFullyPaid,
  getSisaTagihan,
  getStage4Details,
  getStageTitleAndDesc,
  checkH3Warning,
  formatRupiah,
  filterBookingsForCustomer
} from '../../utils/bookingProgress';

// ── Helper Formatter Tanggal Bahasa Indonesia ──────────────────────────────
function formatHumanDate(dateStr) {
  if (!dateStr) return '-';
  try {
    const cleanStr = dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`;
    const d = new Date(cleanStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  } catch {
    return dateStr;
  }
}

// ── Subkomponen: Hitung Mundur Hari H (PRD Section 3.A) ────────────────────
function BookingCountdown({ targetDate }) {
  const [timeLeft, setTimeLeft] = useState(() => calculateTime(targetDate));

  useEffect(() => {
    setTimeLeft(calculateTime(targetDate));
    const timer = setInterval(() => {
      setTimeLeft(calculateTime(targetDate));
    }, 1000);
    return () => clearInterval(timer);
  }, [targetDate]);

  function calculateTime(dateStr) {
    if (!dateStr) return { days: 0, hours: 0, minutes: 0, seconds: 0, status: 'unknown' };
    const cleanStr = dateStr.includes('T') ? dateStr : `${dateStr}T08:00:00`;
    const target = new Date(cleanStr).getTime();
    const now = new Date().getTime();
    const diff = target - now;

    const todayStr = new Date().toISOString().split('T')[0];
    const isToday = dateStr.startsWith(todayStr);

    if (isToday) {
      return { days: 0, hours: 0, minutes: 0, seconds: 0, status: 'today' };
    }
    if (diff <= 0) {
      return { days: 0, hours: 0, minutes: 0, seconds: 0, status: 'past' };
    }

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    return { days, hours, minutes, seconds, status: 'upcoming' };
  }

  return (
    <div className="bg-[#0B1325] border border-[#2B3B5C] rounded-2xl p-5 text-white shadow-lg relative overflow-hidden">
      {/* Glow ambient background */}
      <div className="absolute -right-8 -bottom-8 w-36 h-36 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />

      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative z-10">
        <div>
          <div className="flex items-center space-x-2 text-amber-300 text-[11px] font-bold uppercase tracking-wider mb-1">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Hitung Mundur Menuju Hari Bahagia (Countdown)</span>
          </div>
          <h4 className="text-sm sm:text-base font-semibold text-slate-100">
            {timeLeft.status === 'today'
              ? '🎉 Hari H Acara Berlangsung Hari Ini!'
              : timeLeft.status === 'past'
              ? '✨ Acara Telah Terlaksana dengan Sukses'
              : `Menuju Hari Pernikahan (H-${timeLeft.days} Hari)`}
          </h4>
          <p className="text-xs text-slate-400 mt-0.5">
            {timeLeft.status === 'today'
              ? 'Tim Semoga Bridal siap mendampingi seluruh rangkaian momen sakral Anda di Kupang.'
              : timeLeft.status === 'past'
              ? 'Terima kasih telah mempercayakan Semoga Bridal sebagai mitra pernikahan Anda.'
              : 'Pastikan seluruh tahapan persiapan selesai sebelum hari pelaksanaan acara.'}
          </p>
        </div>

        {timeLeft.status === 'upcoming' && (
          <div className="flex items-center space-x-2 sm:space-x-3 self-center md:self-auto shrink-0">
            <div className="flex flex-col items-center bg-[#15233E] border border-amber-500/30 rounded-xl px-3 py-2 min-w-[58px]">
              <span className="text-xl sm:text-2xl font-serif font-bold text-amber-300 leading-none">
                {String(timeLeft.days).padStart(2, '0')}
              </span>
              <span className="text-[9px] uppercase tracking-wider text-slate-400 font-semibold mt-1">Hari</span>
            </div>
            <span className="text-amber-400 font-bold text-lg">:</span>
            <div className="flex flex-col items-center bg-[#15233E] border border-amber-500/30 rounded-xl px-3 py-2 min-w-[58px]">
              <span className="text-xl sm:text-2xl font-serif font-bold text-amber-300 leading-none">
                {String(timeLeft.hours).padStart(2, '0')}
              </span>
              <span className="text-[9px] uppercase tracking-wider text-slate-400 font-semibold mt-1">Jam</span>
            </div>
            <span className="text-amber-400 font-bold text-lg">:</span>
            <div className="flex flex-col items-center bg-[#15233E] border border-amber-500/30 rounded-xl px-3 py-2 min-w-[58px]">
              <span className="text-xl sm:text-2xl font-serif font-bold text-amber-300 leading-none">
                {String(timeLeft.minutes).padStart(2, '0')}
              </span>
              <span className="text-[9px] uppercase tracking-wider text-slate-400 font-semibold mt-1">Menit</span>
            </div>
            <span className="text-amber-400 font-bold text-lg">:</span>
            <div className="flex flex-col items-center bg-[#15233E] border border-amber-500/30 rounded-xl px-3 py-2 min-w-[58px]">
              <span className="text-xl sm:text-2xl font-serif font-bold text-amber-300 leading-none animate-pulse">
                {String(timeLeft.seconds).padStart(2, '0')}
              </span>
              <span className="text-[9px] uppercase tracking-wider text-slate-400 font-semibold mt-1">Detik</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Subkomponen: Stepper Alur 7 Tahap (PRD v1.1 Model Resmi) ───────────────
function BookingProgressStepper7({ booking }) {
  const activeStage = getBookingProgressStage(booking);
  const isLunas = isBookingFullyPaid(booking);

  if (activeStage === -1) {
    return (
      <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center space-x-2">
        <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
        <span>Pesanan ini berstatus <strong>Dibatalkan</strong>. Slot tanggal acara telah dilepaskan ke publik.</span>
      </div>
    );
  }

  return (
    <div className="w-full py-2">
      <div className="relative">
        {/* Background track bar */}
        <div className="hidden lg:block absolute top-1/2 left-8 right-8 -translate-y-1/2 h-1 bg-slate-200 z-0" />
        {/* Active progress fill */}
        <div
          className="hidden lg:block absolute top-1/2 left-8 -translate-y-1/2 h-1 bg-gradient-to-r from-amber-500 via-[#D8B26E] to-emerald-600 transition-all duration-500 z-0"
          style={{ width: `${((Math.max(1, Math.min(activeStage, 7)) - 1) / 6) * 88}%` }}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5 relative z-10">
          {STAGE_DEFINITIONS.map((st) => {
            const isCompleted = st.num < activeStage;
            const isCurrent = st.num === activeStage;

            // Diferensiasi Judul & Deskripsi berdasarkan Skema Pembayaran (Cicil vs Lunas)
            const stageInfo = getStageTitleAndDesc(st, booking);
            let stageTitle = stageInfo.title;
            let stageDesc = stageInfo.desc;
            let stageBadge = null;

            if (st.num === 4) {
              const isLunasScheme = booking?.skemaPembayaran === 'lunas';
              const isCashMethod = booking?.metodePembayaran === 'cash';
              const badgeLabel = isLunas
                ? 'LUNAS 100%'
                : isLunasScheme
                ? (isCashMethod ? 'Pelunasan Cash' : 'Pelunasan 100%')
                : 'DP Diterima';
              stageBadge = (
                <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-md inline-block ${
                  isLunas || isLunasScheme
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                    : 'bg-amber-100 text-amber-900 border border-amber-300'
                }`}>
                  {badgeLabel}
                </span>
              );
            }

            return (
              <div
                key={st.num}
                className={`p-3 rounded-2xl border transition-all flex lg:flex-col items-center lg:text-center space-x-2.5 lg:space-x-0 lg:space-y-1.5 ${
                  isCurrent
                    ? 'bg-amber-50/90 border-amber-400 ring-2 ring-amber-400/25 shadow-md'
                    : isCompleted
                    ? 'bg-emerald-50/70 border-emerald-200 text-slate-800'
                    : 'bg-slate-50/60 border-slate-200 text-slate-400 opacity-75'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition ${
                    isCompleted
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : isCurrent
                      ? 'bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] ring-4 ring-amber-200 font-extrabold animate-pulse'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {isCompleted ? <CheckCircle2 className="w-4 h-4 text-white" /> : st.num}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center lg:justify-center gap-1">
                    <h5 className={`text-[11px] font-bold leading-tight truncate ${isCurrent ? 'text-amber-950 font-extrabold' : isCompleted ? 'text-emerald-950' : 'text-slate-500'}`}>
                      {stageTitle}
                    </h5>
                  </div>
                  {stageBadge && <div className="mt-0.5">{stageBadge}</div>}
                  <p className="text-[9px] text-slate-500 mt-0.5 leading-snug hidden sm:block">
                    {stageDesc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── KOMPONEN UTAMA: BookingSaya ───────────────────────────────────────────
export default function BookingSaya({ onNavigateTab }) {
  const {
    bookings,
    activeBookingId,
    setActiveBookingId,
    sendChatMessage,
    refreshBookings,
    showToast
  } = useBridal();

  const { user, customer, profile, isAdmin, isOwner } = useAuth();

  // State navigasi detail & modal
  const [selectedBookingId, setSelectedBookingId] = useState(null);
  const [isTimelineModalOpen, setIsTimelineModalOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // State pesan cepat ke Admin (PRD Section 3.C)
  const [quickMessageText, setQuickMessageText] = useState('');
  const [isSendingMessage, setIsSendingMessage] = useState(false);

  // Auto-refresh bookings saat halaman ini dibuka agar data selalu fresh
  useEffect(() => {
    let alive = true;
    const autoRefresh = async () => {
      try {
        if (refreshBookings) await refreshBookings();
      } catch {
        // silent fail
      }
    };
    autoRefresh();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // FR-14 & PRD v1.1: Filter booking yang aman & akurat (shared helper)
  const myBookings = useMemo(
    () => filterBookingsForCustomer({ bookings, isAdmin, isOwner, user, customer, profile, activeBookingId }),
    [bookings, isAdmin, isOwner, user, customer, profile, activeBookingId]
  );

  // Data booking yang aktif dibuka detailnya
  const currentDetailBooking = useMemo(() => {
    if (!selectedBookingId) return null;
    return bookings.find((b) => b.id === selectedBookingId) || myBookings.find((b) => b.id === selectedBookingId) || null;
  }, [selectedBookingId, bookings, myBookings]);

  // Handler Refresh Data Realtime
  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    try {
      if (refreshBookings) await refreshBookings();
      showToast('Data jadwal dan pembaruan admin berhasil disegarkan.', 'success');
    } catch {
      showToast('Gagal menyegarkan data. Cek koneksi Anda.', 'error');
    } finally {
      setIsRefreshing(false);
    }
  };

  // Handler Kirim Pesan Cepat ke Admin
  const handleSendQuickMessage = async (e) => {
    e?.preventDefault();
    if (!quickMessageText.trim()) return;
    if (!currentDetailBooking) return;

    setIsSendingMessage(true);
    try {
      await sendChatMessage(currentDetailBooking.id, quickMessageText.trim(), 'pelanggan');
      setQuickMessageText('');
      showToast('Pesan berhasil dikirim ke Admin Semoga Bridal.', 'success');
    } catch (err) {
      console.error('Error sending message:', err);
      showToast('Gagal mengirim pesan. Silakan coba lagi.', 'error');
    } finally {
      setIsSendingMessage(false);
    }
  };

  // Handler Cetak Nota Pemesanan (Nota Sederhana — bukan full UI)
  const handlePrintSchedule = () => {
    const booking = currentDetailBooking;
    if (!booking) return;

    const activeStage = getBookingProgressStage(booking);
    const isLunas = isBookingFullyPaid(booking);
    const totalBiaya = Number(booking.totalBiaya || booking.agreed_total || 0);
    const sudahDibayar = Number(booking.totalSudahDibayar || 0);
    const sisaTagihan = Math.max(0, totalBiaya - sudahDibayar);

    const isLunasScheme = booking.skemaPembayaran === 'lunas';
    const isCashMethod = booking.metodePembayaran === 'cash';

    const tahapanLabels = [
      '1. Pengajuan & Negosiasi',
      isLunasScheme ? '2. Disetujui · Menunggu Pelunasan' : '2. Disetujui · Menunggu DP',
      '3. Verifikasi Pembayaran',
      isLunas
        ? `4. Pembayaran Lunas (${isCashMethod ? 'Cash' : 'Transfer'})`
        : isLunasScheme
        ? `4. Pelunasan (${isCashMethod ? 'Cash' : 'Transfer'})`
        : '4. DP Diterima · Menunggu Pelunasan',
      '5. Persiapan Acara',
      '6. Hari H Acara',
      '7. Selesai'
    ];

    const skemaLabel = isLunasScheme
      ? 'Langsung Lunas (100%)'
      : 'DP / Bertahap';
    const metodeLabel = isCashMethod
      ? 'Bayar Cash di Studio Bridal'
      : 'Transfer Bank';

    const statusPembayaran = isLunas
      ? 'LUNAS SEPENUHNYA'
      : (sudahDibayar > 0
          ? 'DP Diterima - Ada Sisa Tagihan'
          : (isLunasScheme ? 'Menunggu Pelunasan (100%)' : 'Belum Ada Pembayaran Masuk'));

    const printDate = new Date().toLocaleDateString('id-ID', {
      day: '2-digit', month: 'long', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });

    const tahapanRows = tahapanLabels.map((label, i) => {
      const num = i + 1;
      const cls = num < activeStage ? 'done' : (num === activeStage ? 'active' : 'pending');
      const icon = num < activeStage ? '&#10003;' : (num === activeStage ? '&#9658;' : String(num));
      const textColor = num === activeStage ? '#0B1325' : (num < activeStage ? '#16a34a' : '#94a3b8');
      const fontW = num === activeStage ? '900' : '400';
      const posLabel = num === activeStage ? ' &larr; POSISI SAAT INI' : '';
      return `<div class="tahap-row"><div class="tahap-num ${cls}">${icon}</div><span style="font-weight:${fontW};color:${textColor}">${label}${posLabel}</span></div>`;
    }).join('');

    const html = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8"/>
<title>Nota #${booking.id} - Semoga Bridal</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Arial,sans-serif;color:#111;padding:32px;max-width:680px;margin:0 auto}
.header{text-align:center;border-bottom:2px solid #0B1325;padding-bottom:16px;margin-bottom:20px}
.header h1{font-size:22px;font-weight:900;letter-spacing:1px;color:#0B1325}
.header p{font-size:11px;color:#555;margin-top:2px}
.nota-id{text-align:center;background:#0B1325;color:#D8B26E;padding:10px;border-radius:8px;font-size:16px;font-weight:900;letter-spacing:2px;margin-bottom:20px}
table{width:100%;border-collapse:collapse;font-size:12px;margin-bottom:16px}
td{padding:7px 10px;vertical-align:top}
td:first-child{font-weight:700;color:#333;width:40%;border-right:1px solid #EAE2D4}
tr{border-bottom:1px solid #F0EBE3}
.section-title{font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:1px;color:#888;margin:16px 0 6px;border-bottom:1px solid #EAE2D4;padding-bottom:4px}
.tahap-box{background:#FAF8F5;border:1px solid #EAE2D4;border-radius:8px;padding:12px 16px;margin-bottom:14px}
.tahap-current{background:#FEF9EE;border:2px solid #C8A23A}
.tahap-row{display:flex;align-items:center;gap:8px;padding:4px 0;font-size:12px}
.tahap-num{width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:11px;flex-shrink:0}
.done{background:#16a34a;color:white}
.active{background:#C8A23A;color:#0B1325}
.pending{background:#e2e8f0;color:#64748b}
.status-badge{display:inline-block;padding:4px 10px;border-radius:20px;font-size:11px;font-weight:700;margin-top:6px}
.lunas{background:#d1fae5;color:#065f46;border:1px solid #6ee7b7}
.dp{background:#fef3c7;color:#92400e;border:1px solid #fcd34d}
.footer{margin-top:24px;border-top:2px solid #0B1325;padding-top:14px;text-align:center;font-size:10px;color:#666}
.footer b{color:#0B1325}
.rupiah{font-weight:900;font-size:13px}
@media print{body{padding:20px}}
</style>
</head>
<body>
<div class="header">
  <h1>SEMOGA BRIDAL</h1>
  <p>Wedding &amp; Event Organizer &mdash; Kota Kupang, NTT</p>
  <p>082147767118 &nbsp;|&nbsp; Dicetak: ${printDate}</p>
</div>
<div class="nota-id">NOTA PESANAN &nbsp; #${booking.id}</div>
<div class="section-title">Informasi Pemesanan</div>
<table>
  <tr><td>Nama Klien</td><td><b>${booking.namaKlien || '-'}</b></td></tr>
  <tr><td>Paket Dipilih</td><td>${booking.namaPaket || '-'}</td></tr>
  <tr><td>Jenis Acara</td><td>${booking.jenisAcara || '-'}</td></tr>
  <tr><td>Tanggal Acara</td><td><b>${booking.tanggalAcara ? new Date(booking.tanggalAcara).toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'}) : '-'}</b></td></tr>
  <tr><td>Lokasi Acara</td><td>${booking.lokasiAcara || '-'}</td></tr>
</table>
<div class="section-title">Informasi Pembayaran</div>
<table>
  <tr><td>Skema Pembayaran</td><td>${skemaLabel}</td></tr>
  <tr><td>Metode Pembayaran</td><td>${metodeLabel}</td></tr>
  <tr><td>Total Biaya Disepakati</td><td class="rupiah">Rp ${totalBiaya.toLocaleString('id-ID')}</td></tr>
  <tr><td>Sudah Terbayar</td><td class="rupiah" style="color:#16a34a">Rp ${sudahDibayar.toLocaleString('id-ID')}</td></tr>
  <tr><td>Sisa Tagihan</td><td class="rupiah" style="color:${isLunas ? '#16a34a' : '#b45309'}">${isLunas ? 'Rp 0 (Lunas)' : 'Rp ' + sisaTagihan.toLocaleString('id-ID')}</td></tr>
  <tr><td>Status Pembayaran</td><td><span class="status-badge ${isLunas ? 'lunas' : 'dp'}">${statusPembayaran}</span></td></tr>
</table>
<div class="section-title">Tahapan Alur Pesanan &mdash; Tahap Aktif: ${activeStage}/7</div>
<div class="tahap-box tahap-current">
  ${tahapanRows}
</div>
<div class="footer">
  <b>Semoga Bridal</b> &mdash; Terima kasih atas kepercayaan Anda.<br/>
  Simpan nota ini sebagai bukti pemesanan resmi Anda.<br/>
  <i>Pelunasan wajib diselesaikan maksimal H-3 sebelum hari acara.</i>
</div>
</body>
</html>`;

    // Gunakan Blob URL agar tidak diblokir popup-blocker browser
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const blobUrl = URL.createObjectURL(blob);
    const printWin = window.open(blobUrl, '_blank', 'width=820,height=950,scrollbars=yes');
    if (printWin) {
      printWin.addEventListener('load', () => {
        setTimeout(() => {
          printWin.print();
          URL.revokeObjectURL(blobUrl);
        }, 400);
      });
    } else {
      // Fallback: download sebagai file HTML jika popup benar-benar diblokir
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `Nota-${booking.id}-SemogaBridal.html`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
    }
  };

  // ══════════════════════════════════════════════════════════════════════════
  // VIEW 1: DETAIL BOOKING (PELACAKAN PROGRES 7 TAHAP)
  // ══════════════════════════════════════════════════════════════════════════
  if (currentDetailBooking) {
    const booking = currentDetailBooking;
    const activeStage = getBookingProgressStage(booking);
    const isLunas = isBookingFullyPaid(booking);
    const sisaPiutang = getSisaTagihan(booking);
    const stage4Details = getStage4Details(booking);
    const h3Warning = checkH3Warning(booking.tanggalAcara, isLunas);

    // Normalisasi Timeline Tahapan Persiapan
    const timelineStages = (booking.timeline && booking.timeline.length > 0)
      ? booking.timeline
      : [
          { id: 'tl-1', nama: 'Fitting Busana Pengantin (Gaun & Jas)', tanggal: '', waktu: '10:00 WITA', status: 'Perlu Tanggal', notifikasi: 'Belum', lokasi: 'Studio Busana Semoga Bridal Kupang', deskripsi: 'Penyesuaian ukuran gaun pengantin wanita dan jas pengantin pria.' },
          { id: 'tl-2', nama: 'Pertemuan Klien & Finalisasi Konsep', tanggal: '', waktu: '14:00 WITA', status: 'Perlu Tanggal', notifikasi: 'Belum', lokasi: 'Kantor Semoga Bridal Kupang', deskripsi: 'Pembahasan detail rundown, dekorasi pelaminan, dan susunan acara.' },
          { id: 'tl-3', nama: 'Briefing Vendor & Gladi Resik', tanggal: '', waktu: '09:00 WITA', status: 'Perlu Tanggal', notifikasi: 'Belum', lokasi: booking.lokasiAcara || 'Lokasi Acara', deskripsi: 'Sinkronisasi MUA (Ayu Salon), Dokumentasi (Capture Studio), & Catering.' },
          { id: 'tl-4', nama: 'Hari H Pelaksanaan Acara', tanggal: booking.tanggalAcara, waktu: '08:00 WITA', status: 'Terjadwal', notifikasi: 'Terkirim', lokasi: booking.lokasiAcara || 'Lokasi Acara', deskripsi: 'Pelaksanaan seluruh rangkaian resepsi & tata rias pengantin.' }
        ];

    // Ekstrak pesan komunikasi
    const chatMessages = booking.chatNegosiasi || [];
    const adminMessages = chatMessages.filter(
      (m) => m.sender === 'admin' || m.sender_role === 'admin'
    );

    // Ekstrak log progres riwayat
    const progressLogs = booking.progress_logs || booking.progressLogs || [];

    const totalBiaya = Number(booking.totalBiaya || booking.agreed_total || 0);
    const sudahDibayar = Number(booking.totalSudahDibayar || 0);

    return (
      <div className="space-y-6 animate-fade-in pb-16">
        
        {/* Banner Utama */}
        <div className="bg-gradient-to-r from-[#0B1325] via-[#162A45] to-[#1B2D50] text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-[#2B3B5C] print:hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center space-x-2 text-amber-300 text-xs uppercase font-bold tracking-widest mb-1">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>Detail Pesanan</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white flex items-center gap-2">
                <span>#{booking.id}</span>
              </h1>
              <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
                Pantau perkembangan tahapan acara pernikahan Anda secara transparan bersama Semoga Bridal Kupang.
              </p>
            </div>
            
            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                onClick={handleManualRefresh}
                disabled={isRefreshing}
                title="Segarkan data jadwal & kabar admin"
                className="flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-white/10 text-slate-200 font-bold text-xs hover:bg-white/20 transition border border-white/20 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-amber-300' : ''}`} />
                <span className="hidden sm:inline">Segarkan</span>
              </button>
              
              <button
                onClick={handlePrintSchedule}
                title="Cetak ringkasan jadwal persiapan"
                className="flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-white/10 text-slate-200 font-bold text-xs hover:bg-white/20 transition border border-white/20"
              >
                <Printer className="w-3.5 h-3.5 text-amber-300" />
                <span className="hidden sm:inline">Cetak</span>
              </button>

              <button
                onClick={() => setSelectedBookingId(null)}
                className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] font-bold text-xs hover:brightness-105 transition shadow-sm"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali</span>
              </button>
            </div>
          </div>
        </div>

        {/* ── SEKSI 1: WIDGET HITUNG MUNDUR (PRD Section 3.A) ──────────────── */}
        <BookingCountdown targetDate={booking.tanggalAcara} />

        {/* ── SEKSI 2: KARTU INFORMASI ACARA & STEPPER 7 TAHAP ────────────── */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EAE2D4] shadow-sm space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-[#EAE2D4]">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 bg-amber-100 px-3 py-0.5 rounded-full">
                Informasi Utama Acara
              </span>
              <h2 className="text-xl sm:text-2xl font-serif font-bold text-slate-900">
                {booking.namaKlien}
              </h2>
              <p className="text-xs text-slate-500">
                Paket: <strong className="text-slate-800">{booking.namaPaket || 'Kustomisasi Khusus'}</strong> • Jenis: <strong className="text-slate-800">{booking.jenisAcara || 'Resepsi Pernikahan'}</strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <Calendar className="w-4 h-4 text-amber-600" />
                <span className="font-semibold text-slate-800">
                  {formatHumanDate(booking.tanggalAcara)}
                </span>
              </div>
              <div className="flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <MapPin className="w-4 h-4 text-rose-500" />
                <span className="font-medium text-slate-700">
                  {booking.lokasiAcara || 'Lokasi Acara'}
                </span>
              </div>
              {booking.skemaPembayaran === 'lunas' ? (
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center space-x-1">
                  <span>✨ Skema: Langsung Lunas ({booking.metodePembayaran === 'cash' ? 'Cash' : 'Transfer'})</span>
                </span>
              ) : (
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300 flex items-center space-x-1">
                  <span>💳 Skema: DP / Cicil ({booking.metodePembayaran === 'cash' ? 'Cash' : 'Transfer'})</span>
                </span>
              )}
              <StatusBadge status={booking.statusAlur} />
            </div>
          </div>

          {/* Stepper Progres 7 Tahap (PRD v1.1) */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-amber-600" />
                <span>Tahapan Alur Pesanan</span>
              </h3>
              <span className="text-[11px] font-bold text-amber-700">
                Tahap Aktif: {activeStage > 0 ? `${activeStage}/7` : 'Dibatalkan'}
              </span>
            </div>
            <BookingProgressStepper7 booking={booking} />
          </div>

          {/* ── SEKSI DIFERENSIASI TAHAP 4 (4A: DP vs 4B: LUNAS) ──────────── */}
          {activeStage >= 4 && (
            <div className={`p-6 rounded-2xl border transition-all ${
              isLunas
                ? 'bg-gradient-to-br from-emerald-50 via-teal-50/50 to-white border-emerald-300'
                : 'bg-gradient-to-br from-amber-50 via-orange-50/40 to-white border-amber-300'
            }`}>
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/60">
                <div className="flex items-center space-x-3">
                  <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                    isLunas ? 'bg-emerald-200 text-emerald-900' : 'bg-amber-200 text-amber-900'
                  }`}>
                    {isLunas ? <ShieldCheck className="w-6 h-6 text-emerald-700" /> : <Receipt className="w-5 h-5 text-amber-800" />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`px-3 py-0.5 rounded-full text-xs font-extrabold border ${stage4Details.badgeClass}`}>
                        {stage4Details.badgeText}
                      </span>
                    </div>
                    <h4 className="text-sm sm:text-base font-bold text-slate-900 mt-1">
                      {stage4Details.title}
                    </h4>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto">
                  {!isLunas ? (
                    <button
                      onClick={() => {
                        setActiveBookingId(booking.id);
                        if (onNavigateTab) onNavigateTab('pembayaran');
                      }}
                      className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-white font-bold text-xs hover:brightness-105 transition shadow-sm flex items-center space-x-2"
                    >
                      <CreditCard className="w-4 h-4" />
                      <span>Unggah Bukti Pelunasan</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => setIsTimelineModalOpen(true)}
                      className="px-5 py-2.5 rounded-xl bg-emerald-700 text-white font-bold text-xs hover:bg-emerald-800 transition shadow-sm flex items-center space-x-2"
                    >
                      <CalendarCheck2 className="w-4 h-4" />
                      <span>Lihat Agenda Persiapan</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Rincian 3 Metrik Finansial */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4">
                <div className="p-3.5 rounded-xl bg-white/80 border border-slate-200">
                  <span className="text-[10px] uppercase font-bold text-slate-400">Total Biaya Disepakati</span>
                  <p className="text-base font-bold font-serif text-slate-900 mt-0.5">
                    {formatRupiah(totalBiaya)}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-white/80 border border-emerald-200">
                  <span className="text-[10px] uppercase font-bold text-emerald-700">Sudah Terbayar Sah</span>
                  <p className="text-base font-bold font-serif text-emerald-800 mt-0.5">
                    {formatRupiah(sudahDibayar)}
                  </p>
                </div>

                <div className={`p-3.5 rounded-xl bg-white/80 border ${isLunas ? 'border-emerald-200' : 'border-amber-300'}`}>
                  <span className={`text-[10px] uppercase font-bold ${isLunas ? 'text-emerald-700' : 'text-amber-800'}`}>
                    Sisa Kewajiban Tagihan
                  </span>
                  <p className={`text-base font-bold font-serif mt-0.5 ${isLunas ? 'text-emerald-700' : 'text-amber-700'}`}>
                    {isLunas ? 'Rp 0 (Lunas Sepenuhnya ✓)' : formatRupiah(sisaPiutang)}
                  </p>
                </div>
              </div>

              {/* Peringatan H-3 (Hanya untuk DP / Belum Lunas) */}
              {h3Warning.show && (
                <div className="mt-4 p-4 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-xs flex items-start space-x-3 animate-pulse">
                  <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-extrabold text-rose-950">
                      Peringatan Jatuh Tempo Pelunasan (H-{h3Warning.daysLeft})
                    </h5>
                    <p className="text-rose-800 text-[11px] mt-0.5 leading-relaxed">
                      {h3Warning.message}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Banner Interaktif Berdasarkan Tahap 1 - 3 */}
          {activeStage === 1 && (
            <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-start space-x-3.5">
                <div className="w-10 h-10 rounded-2xl bg-amber-200 text-amber-900 flex items-center justify-center shrink-0">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-amber-900">
                    Tahap 1/7: Pengajuan Diterima & Diskusi Negosiasi Aktif
                  </h4>
                  <p className="text-xs text-amber-800/90 mt-1 leading-relaxed">
                    Admin Semoga Bridal sedang meninjau kustomisasi layanan, dekorasi, busana, atau penyesuaian biaya dengan Anda. Anda dapat berdiskusi via pesan atau membuka Ruang Negosiasi.
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setActiveBookingId(booking.id);
                  if (onNavigateTab) onNavigateTab('negosiasi');
                }}
                className="shrink-0 w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] text-xs font-bold hover:brightness-105 transition shadow-sm flex items-center justify-center space-x-2"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Masuk Ruang Negosiasi</span>
              </button>
            </div>
          )}

          {activeStage === 2 && (
            <div className="p-5 rounded-2xl bg-orange-50 border border-orange-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-start space-x-3.5">
                <div className="w-10 h-10 rounded-2xl bg-orange-200 text-orange-900 flex items-center justify-center shrink-0">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-orange-900">
                    {booking.skemaPembayaran === 'lunas'
                      ? 'Tahap 2/7: Pesanan Disetujui! Segera Lakukan Pelunasan (100%)'
                      : 'Tahap 2/7: Pesanan Disetujui! Segera Amankan Tanggal dengan DP'}
                  </h4>
                  <p className="text-xs text-orange-800/90 mt-1 leading-relaxed">
                    Total biaya yang disepakati adalah <strong className="font-extrabold text-orange-950">{formatRupiah(totalBiaya)}</strong>.{' '}
                    {booking.skemaPembayaran === 'lunas'
                      ? (booking.metodePembayaran === 'cash'
                          ? 'Silakan lakukan pelunasan tunai (cash) di studio Semoga Bridal agar jadwal Anda resmi terkunci penuh.'
                          : 'Silakan lakukan pelunasan penuh 100% agar jadwal Anda resmi terkunci dari pemesanan klien lain.')
                      : (booking.metodePembayaran === 'cash'
                          ? 'Silakan setor DP 1 (Booking Fee) secara tunai di studio Semoga Bridal agar jadwal Anda resmi terkunci.'
                          : 'Lakukan pembayaran DP 1 (Booking Fee) agar jadwal Anda resmi terkunci dari pemesanan klien lain.')}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setActiveBookingId(booking.id);
                  if (onNavigateTab) onNavigateTab('pembayaran');
                }}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#0B1325] text-amber-300 text-xs font-bold hover:bg-[#162A45] transition shadow-md flex items-center justify-center space-x-2 shrink-0"
              >
                <CreditCard className="w-4 h-4 text-amber-400" />
                <span>{booking.skemaPembayaran === 'lunas' ? 'Bayar Lunas Sekarang' : 'Bayar DP Sekarang'}</span>
              </button>
            </div>
          )}

          {activeStage === 3 && (
            <div className="p-5 rounded-2xl bg-blue-50 border border-blue-200 flex items-start space-x-3.5">
              <div className="w-10 h-10 rounded-2xl bg-blue-200 text-blue-900 flex items-center justify-center shrink-0">
                <RefreshCw className="w-5 h-5 animate-spin text-blue-700" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-blue-900">
                  {booking.metodePembayaran === 'cash'
                    ? 'Tahap 3/7: Pembayaran Tunai (Cash) Sedang Diverifikasi Kasir/Admin'
                    : 'Tahap 3/7: Bukti Pembayaran Sedang Diverifikasi Admin'}
                </h4>
                <p className="text-xs text-blue-800/90 mt-1 leading-relaxed">
                  {booking.metodePembayaran === 'cash'
                    ? 'Pengajuan pembayaran tunai Anda sedang dalam antrean verifikasi oleh kasir/admin Semoga Bridal di studio. Setelah dinyatakan sah, status akan otomatis berpindah ke Tahap 4.'
                    : 'Bukti transfer yang Anda kirimkan sedang dalam antrean verifikasi oleh tim keuangan Semoga Bridal. Setelah dinyatakan sah, status akan otomatis berpindah ke Tahap 4.'}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* ── SEKSI 3: KABAR & CATATAN TERKINI DARI ADMIN BRIDAL ───────────── */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EAE2D4] shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EAE2D4]">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                <BellRing className="w-5 h-5 text-amber-700" />
              </div>
              <div>
                <h3 className="text-lg font-serif font-bold text-slate-900 flex items-center gap-2">
                  <span>Kabar & Catatan Terkini dari Admin Bridal</span>
                  {adminMessages.length > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                      {adminMessages.length} Pesan
                    </span>
                  )}
                </h3>
                <p className="text-xs text-slate-500">
                  Papan komunikasi terpusat mengenai progres invoice, fitting, dan koordinasi acara.
                </p>
              </div>
            </div>

            <button
              onClick={() => {
                setActiveBookingId(booking.id);
                if (onNavigateTab) onNavigateTab('negosiasi');
              }}
              className="text-xs font-bold text-amber-700 hover:text-amber-800 flex items-center space-x-1.5 self-start sm:self-auto"
            >
              <span>Ruang Diskusi Negosiasi</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Kotak Riwayat Pesan Cepat */}
          <div className="space-y-3">
            {adminMessages.length === 0 ? (
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
                Belum ada catatan khusus dari admin untuk pesanan ini. Anda dapat mengirimkan pertanyaan melalui formulir di bawah.
              </div>
            ) : (
              adminMessages.slice(-3).map((msg, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#EAE2D4] text-xs space-y-1">
                  <div className="flex justify-between items-center text-slate-400 text-[10px]">
                    <span className="font-bold text-amber-800">Admin Semoga Bridal</span>
                    <span>{msg.time || msg.timestamp || 'Baru saja'}</span>
                  </div>
                  <p className="text-slate-800 font-medium leading-relaxed">
                    {msg.text || msg.message}
                  </p>
                </div>
              ))
            )}

            {/* Form Pesan Cepat */}
            <form onSubmit={handleSendQuickMessage} className="pt-2 flex items-center gap-2">
              <input
                type="text"
                value={quickMessageText}
                onChange={(e) => setQuickMessageText(e.target.value)}
                placeholder="Tulis pesan atau pertanyaan singkat kepada Admin Semoga Bridal..."
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-amber-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={isSendingMessage || !quickMessageText.trim()}
                className="px-4 py-2.5 rounded-xl bg-[#0B1325] text-amber-300 text-xs font-bold hover:bg-[#162A45] transition disabled:opacity-50 flex items-center space-x-1.5 shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Kirim</span>
              </button>
            </form>
          </div>
        </div>

        {/* ── SEKSI 4: RIWAYAT PEMBARUAN PROGRES (AUDIT TRAIL / LOGS) ──────── */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EAE2D4] shadow-sm space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-[#EAE2D4]">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                <History className="w-4 h-4 text-slate-700" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-serif font-bold text-slate-900">
                  Riwayat & Log Pembaruan Progres
                </h3>
                <p className="text-xs text-slate-500">
                  Catatan kronologis perubahan tahapan pesanan resmi
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {progressLogs.length === 0 ? (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-500">
                Tahap 1 dimulai: Pengajuan pesanan baru berhasil diterima oleh sistem Semoga Bridal.
              </div>
            ) : (
              progressLogs.map((log, idx) => (
                <div key={log.id || idx} className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-[#EAE2D4] flex items-start justify-between gap-3 text-xs">
                  <div className="space-y-0.5">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-slate-800">
                        Tahap {log.toStage || log.to_stage}: {STAGE_DEFINITIONS.find(s => s.num === (log.toStage || log.to_stage))?.title || 'Pembaruan'}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 font-semibold">
                        Oleh: {log.changedByRole || log.changed_by_role || 'Sistem'}
                      </span>
                    </div>
                    <p className="text-slate-600 text-[11px]">
                      {log.note || 'Pembaruan status resmi'}
                    </p>
                  </div>
                  <span className="text-[10px] text-slate-400 shrink-0">
                    {formatHumanDate(log.createdAt || log.created_at)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* ── SEKSI 5: JADWAL PERSIAPAN ACARA (UC-03) ──────────────────────── */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EAE2D4] shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EAE2D4]">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                <CalendarCheck2 className="w-5 h-5 text-amber-700" />
              </div>
              <div>
                <h3 className="text-lg font-serif font-bold text-slate-900">
                  Jadwal Persiapan & Agenda Acara
                </h3>
                <p className="text-xs text-slate-500">
                  Agenda fitting busana, koordinasi konsep, briefing vendor, dan rundown hari H.
                </p>
              </div>
            </div>

            <button
              onClick={() => setIsTimelineModalOpen(true)}
              className="text-xs font-bold text-amber-700 hover:text-amber-800 flex items-center space-x-1.5 self-start sm:self-auto"
            >
              <span>Buka Timeline Lengkap</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {timelineStages.map((stage) => {
              const isCompleted = stage.status === 'Selesai';
              const isScheduled = Boolean(stage.tanggal);

              return (
                <div
                  key={stage.id}
                  className={`p-4 rounded-2xl border transition-all space-y-2 ${
                    isCompleted
                      ? 'bg-emerald-50/60 border-emerald-200'
                      : isScheduled
                      ? 'bg-amber-50/50 border-amber-200'
                      : 'bg-slate-50/60 border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-bold text-xs text-slate-800 leading-snug">
                      {stage.nama}
                    </h4>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                      isCompleted
                        ? 'bg-emerald-100 text-emerald-800'
                        : isScheduled
                        ? 'bg-amber-100 text-amber-900'
                        : 'bg-slate-100 text-slate-600'
                    }`}>
                      {stage.status || 'Perlu Tanggal'}
                    </span>
                  </div>

                  <div className="space-y-1 text-xs text-slate-600">
                    <div className="flex items-center space-x-1.5">
                      <Calendar className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span className="font-semibold text-slate-800">
                        {stage.tanggal ? formatHumanDate(stage.tanggal) : 'Menunggu Admin'}
                      </span>
                    </div>
                    <div className="flex items-center space-x-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{stage.waktu || '10:00 WITA'}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── MODAL TIMELINE LENGKAP ───────────────────────────────────────── */}
        {isTimelineModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
            <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full p-6 sm:p-8 border border-[#EAE2D4] space-y-6 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-[#EAE2D4] pb-4">
                <div>
                  <h3 className="text-lg font-serif font-bold text-slate-900">
                    Timeline Persiapan Acara #{booking.id}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Jadwal resmi fitting gaun, pertemuan, briefing vendor, dan hari H pelaksanaan
                  </p>
                </div>
                <button
                  onClick={() => setIsTimelineModalOpen(false)}
                  className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-3">
                {timelineStages.map((tl, index) => (
                  <div
                    key={tl.id || index}
                    className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#EAE2D4] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <h4 className="font-bold text-slate-800">{tl.nama}</h4>
                      <p className="text-slate-500 text-[11px] mt-0.5">{tl.deskripsi}</p>
                      <div className="flex items-center space-x-3 mt-1 text-slate-600">
                        <span>📅 {tl.tanggal ? formatHumanDate(tl.tanggal) : 'Perlu Penetapan Tanggal'}</span>
                        <span>⏰ {tl.waktu || '10:00 WITA'}</span>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold self-start sm:self-auto bg-amber-100 text-amber-900">
                      {tl.status || 'Terjadwal'}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-[#EAE2D4] flex justify-end">
                <button
                  onClick={() => setIsTimelineModalOpen(false)}
                  className="px-6 py-2.5 rounded-xl bg-[#0B1325] text-amber-300 text-xs font-bold hover:bg-[#162A45] transition"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    );
  }

  // ══════════════════════════════════════════════════════════════════════════
  // VIEW 2: DAFTAR BOOKING SAYA (LIST VIEW & EMPTY STATE)
  // ══════════════════════════════════════════════════════════════════════════
  return (
    <div className="space-y-6 animate-fade-in pb-12">
      
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-[#0B1325] via-[#162A45] to-[#1B2D50] text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-[#2B3B5C] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white">
            Booking Saya
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Pantau riwayat, tahapan alur pesanan, dan koordinasi acara pernikahan impian Anda.
          </p>
        </div>

        <button
          onClick={() => onNavigateTab && onNavigateTab('booking')}
          className="self-start md:self-auto px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] font-bold text-xs shadow-lg hover:brightness-105 transition"
        >
          Ajukan Booking Baru
        </button>
      </div>

      {/* Empty State jika Belum Memiliki Pesanan */}
      {myBookings.length === 0 ? (
        <div className="bg-white rounded-3xl p-8 sm:p-14 border border-[#EAE2D4] shadow-sm text-center space-y-6 animate-fade-in max-w-2xl mx-auto my-4">
          <div className="w-20 h-20 mx-auto rounded-3xl bg-amber-50 border border-amber-200/80 text-amber-600 flex items-center justify-center shadow-sm">
            <CalendarCheck2 className="w-10 h-10 text-amber-600" />
          </div>

          <div className="space-y-2">
            <span className="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold uppercase tracking-wider">
              Status: Belum Ada Pesanan
            </span>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900">
              Anda belum memiliki riwayat pesanan
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
              Mulai wujudkan pernikahan impian Anda bersama Semoga Bridal Kupang. Jelajahi katalog paket lengkap kami atau lakukan kustomisasi langsung sesuai anggaran Anda.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              onClick={() => onNavigateTab ? onNavigateTab('packages') : null}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-[#D8B26E] via-[#C8A23A] to-[#B38E2C] text-[#0B1325] font-bold text-xs uppercase tracking-wider hover:brightness-105 shadow-md transition flex items-center justify-center space-x-2"
            >
              <span>Eksplorasi Katalog</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => onNavigateTab ? onNavigateTab('booking') : null}
              className="w-full sm:w-auto px-6 py-3 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 font-bold text-xs transition"
            >
              Ajukan Booking Baru
            </button>
          </div>
        </div>
      ) : (
        /* Tabel Daftar Pesanan */
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EAE2D4] shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-serif font-bold text-slate-900">
                Daftar Booking Saya
              </h2>
              <p className="text-xs text-slate-500">
                Pilih baris pesanan untuk melihat tahapan alur pesanan, hitung mundur, jadwal persiapan, dan kabar admin
              </p>
            </div>
            
            <button
              onClick={handleManualRefresh}
              disabled={isRefreshing}
              className="self-start sm:self-auto flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-amber-600' : ''}`} />
              <span>Segarkan Data</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EAE2D4] text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-[#FAF8F5]">
                  <th className="py-3 px-4 rounded-l-xl">Kode</th>
                  <th className="py-3 px-4">Acara & Pemesan</th>
                  <th className="py-3 px-4">Tanggal Acara</th>
                  <th className="py-3 px-4">Paket Dipilih</th>
                  <th className="py-3 px-4">Total Biaya</th>
                  <th className="py-3 px-4">Tahapan Pesanan</th>
                  <th className="py-3 px-4 rounded-r-xl text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE2D4]">
                {myBookings.map((booking) => {
                  const stageNum = getBookingProgressStage(booking);
                  const isLunas = isBookingFullyPaid(booking);
                  const stageDef = STAGE_DEFINITIONS.find(s => s.num === stageNum);
                  const stageDisplay = getStageTitleAndDesc(stageDef, booking);

                  return (
                    <tr
                      key={booking.id}
                      className="text-xs text-slate-800 hover:bg-[#FCF8EE]/60 transition"
                    >
                      <td className="py-4 px-4 font-mono font-bold text-slate-900">
                        #{booking.id}
                      </td>
                      <td className="py-4 px-4 font-semibold">
                        <div>{booking.namaKlien}</div>
                        <span className="text-[10px] text-slate-400 font-normal">{booking.jenisAcara}</span>
                      </td>
                      <td className="py-4 px-4">
                        {formatHumanDate(booking.tanggalAcara)}
                      </td>
                      <td className="py-4 px-4 font-medium text-slate-700">
                        {booking.namaPaket}
                      </td>
                      <td className="py-4 px-4 font-extrabold text-amber-700">
                        {formatRupiah(booking.totalBiaya)}
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex flex-col gap-1">
                          <span className="inline-flex items-center space-x-1.5 font-bold text-[11px]">
                            <span className={`w-2 h-2 rounded-full ${
                              stageNum === 7 ? 'bg-emerald-500' :
                              stageNum >= 4 ? (isLunas ? 'bg-emerald-500' : 'bg-amber-500') :
                              'bg-amber-400'
                            }`} />
                            <span>Tahap {stageNum}/7: {stageDisplay.title || stageDef?.title}</span>
                          </span>
                          
                          {/* Badge Finansial Khusus Tahap 4 */}
                          {stageNum === 4 && (
                            <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full inline-block w-fit border ${
                              isLunas || booking.skemaPembayaran === 'lunas'
                                ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                : 'bg-amber-100 text-amber-900 border-amber-300'
                            }`}>
                              {isLunas
                                ? 'LUNAS (100%) ✓'
                                : booking.skemaPembayaran === 'lunas'
                                ? `Pelunasan (${booking.metodePembayaran === 'cash' ? 'Cash' : 'Transfer'})`
                                : 'DP Terbayar · Menunggu Pelunasan'}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-4 text-center">
                        <div className="flex items-center justify-center space-x-2">
                          <button
                            onClick={() => {
                              setActiveBookingId(booking.id);
                              setSelectedBookingId(booking.id);
                            }}
                            className="px-3.5 py-1.5 rounded-xl bg-[#0B1325] text-amber-300 hover:bg-[#162A45] font-bold text-xs shadow-sm transition flex items-center space-x-1"
                            title="Lihat Detail, Jadwal & Pelacakan Progres"
                          >
                            <CalendarCheck2 className="w-3.5 h-3.5 text-amber-400" />
                            <span>Lacak Progres</span>
                          </button>

                          {stageNum === 1 && (
                            <button
                              onClick={() => {
                                setActiveBookingId(booking.id);
                                if (onNavigateTab) onNavigateTab('negosiasi');
                              }}
                              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] hover:brightness-105 font-bold text-xs shadow-sm transition flex items-center space-x-1"
                              title="Buka Ruang Negosiasi"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span>Negosiasi</span>
                            </button>
                          )}

                          {stageNum === 2 && (
                            <button
                              onClick={() => {
                                setActiveBookingId(booking.id);
                                if (onNavigateTab) onNavigateTab('pembayaran');
                              }}
                              className="px-3 py-1.5 rounded-xl bg-orange-600 text-white hover:bg-orange-700 font-bold text-xs shadow-sm transition flex items-center space-x-1"
                              title={booking.skemaPembayaran === 'lunas' ? 'Bayar Lunas' : 'Bayar DP 1 (Booking Fee)'}
                            >
                              <CreditCard className="w-3.5 h-3.5" />
                              <span>{booking.skemaPembayaran === 'lunas' ? 'Bayar Lunas' : 'Bayar DP'}</span>
                            </button>
                          )}

                          {stageNum === 4 && !isLunas && (
                            <button
                              onClick={() => {
                                setActiveBookingId(booking.id);
                                if (onNavigateTab) onNavigateTab('pembayaran');
                              }}
                              className="px-3 py-1.5 rounded-xl bg-amber-600 text-white hover:bg-amber-700 font-bold text-xs shadow-sm transition flex items-center space-x-1"
                              title="Unggah Bukti Pelunasan"
                            >
                              <CreditCard className="w-3.5 h-3.5" />
                              <span>Pelunasan</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
