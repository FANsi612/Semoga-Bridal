/**
 * Helper & Konstanta Pelacakan Progres Pesanan (PRD v1.1)
 * Semoga Bridal - 7 Tahap Model & Diferensiasi DP vs Lunas
 */

export const STAGE_DEFINITIONS = [
  {
    num: 1,
    title: 'Pengajuan & Negosiasi',
    shortLabel: 'Pengajuan',
    desc: 'Menunggu peninjauan & diskusi negosiasi bersama Admin',
    dbStatus: ['submitted', 'negotiation']
  },
  {
    num: 2,
    title: 'Disetujui · Menunggu DP',
    shortLabel: 'Menunggu DP',
    desc: 'Biaya disepakati, silakan bayar DP untuk mengunci slot tanggal',
    dbStatus: ['approved']
  },
  {
    num: 3,
    title: 'Verifikasi Pembayaran',
    shortLabel: 'Verifikasi',
    desc: 'Admin sedang memeriksa keabsahan bukti transfer Anda',
    dbStatus: ['under_review']
  },
  {
    num: 4,
    title: 'Pembayaran Valid',
    shortLabel: 'Terbayar',
    desc: 'Bukti pembayaran telah diverifikasi & slot resmi terkunci',
    dbStatus: ['approved', 'confirmed']
  },
  {
    num: 5,
    title: 'Persiapan Acara',
    shortLabel: 'Persiapan',
    desc: 'Jadwal fitting busana, koordinasi vendor, & gladi resik',
    dbStatus: ['in_progress']
  },
  {
    num: 6,
    title: 'Hari H Acara',
    shortLabel: 'Hari H',
    desc: 'Pelaksanaan seluruh rangkaian acara dan tata rias pengantin',
    dbStatus: ['in_progress']
  },
  {
    num: 7,
    title: 'Selesai',
    shortLabel: 'Selesai',
    desc: 'Acara sukses terselenggara, terima kasih atas kepercayaan Anda',
    dbStatus: ['completed']
  }
];

export const STAGE_MAP = STAGE_DEFINITIONS.reduce((acc, st) => {
  acc[st.num] = st;
  return acc;
}, {});

/**
 * Menghitung tahap progres aktif (1 - 7, atau -1 jika cancelled)
 */
export function getBookingProgressStage(booking) {
  if (!booking) return 1;

  const rawStatus = (booking.status || booking.statusAlur || '').toLowerCase();
  if (rawStatus === 'cancelled' || rawStatus === 'dibatalkan') {
    return -1;
  }

  // Jika sudah ada kolom progress_stage resmi dari database
  const explicitStage = Number(booking.progress_stage || booking.progressStage);
  if (explicitStage && explicitStage >= 1 && explicitStage <= 7) {
    return explicitStage;
  }

  // Fallback berdasarkan status sistem lama
  if (rawStatus === 'completed' || rawStatus === 'selesai' || Number(booking.statusTahapNum) === 7) {
    return 7;
  }
  if (Number(booking.statusTahapNum) === 6 || rawStatus === 'hari h') {
    return 6;
  }
  if (Number(booking.statusTahapNum) === 5 || rawStatus === 'in_progress' || rawStatus === 'persiapan') {
    return 5;
  }
  if (rawStatus === 'confirmed' || booking.is_fully_paid || booking.isFullyPaid) {
    return 4;
  }
  if (rawStatus === 'under_review' || Number(booking.statusTahapNum) === 3) {
    return 3;
  }
  if (rawStatus === 'approved' || rawStatus === 'disetujui' || Number(booking.statusTahapNum) === 2) {
    const totalPaid = Number(booking.totalSudahDibayar || 0);
    if (totalPaid > 0) return 4;
    return 2;
  }

  return 1;
}

/**
 * Cek apakah booking sudah lunas (100%)
 */
export function isBookingFullyPaid(booking) {
  if (!booking) return false;
  if (booking.is_fully_paid === true || booking.isFullyPaid === true) return true;
  if (booking.status === 'confirmed') return true;

  const total = Number(booking.totalBiaya || booking.agreed_total || 0);
  const paid = Number(booking.totalSudahDibayar || 0);
  return total > 0 && paid >= total;
}

/**
 * Menghitung sisa piutang / pembayaran
 */
export function getSisaTagihan(booking) {
  if (!booking) return 0;
  if (isBookingFullyPaid(booking)) return 0;

  const total = Number(booking.totalBiaya || booking.agreed_total || 0);
  const paid = Number(booking.totalSudahDibayar || 0);
  return Math.max(0, total - paid);
}

/**
 * Label khusus untuk Tahap 4 (4A vs 4B)
 */
export function getStage4Details(booking) {
  const isLunas = isBookingFullyPaid(booking);
  const isLunasScheme = booking?.skemaPembayaran === 'lunas';
  const isCash = booking?.metodePembayaran === 'cash';

  if (isLunas) {
    return {
      subStage: '4B',
      isLunas: true,
      badgeText: isLunasScheme ? 'LUNAS (100% LANGSUNG)' : 'LUNAS (100%)',
      badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
      title: isLunasScheme
        ? `Tahap 4/7: Pembayaran Lunas Penuh (${isCash ? 'Cash di Studio' : 'Transfer'})`
        : 'Tahap 4/7: Pembayaran Lunas Penuh (100%)',
      description: isLunasScheme
        ? `Seluruh pembayaran 100% ${isCash ? 'secara tunai (cash) di studio ' : ''}telah diverifikasi sah. Slot acara Anda telah terkunci penuh tanpa ada sisa piutang, dan pesanan langsung siap ke agenda persiapan.`
        : 'Seluruh pembayaran telah terverifikasi lunas. Slot acara Anda telah terkunci 100% dan siap melangkah ke agenda persiapan.',
      ctaText: 'Lihat Jadwal Persiapan',
      ctaAction: 'timeline'
    };
  }

  if (isLunasScheme) {
    return {
      subStage: '4B',
      isLunas: false,
      badgeText: isCash ? 'Pelunasan Tunai (Cash)' : 'Pelunasan Penuh (100%)',
      badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
      title: `Tahap 4/7: Pelunasan Penuh (${isCash ? 'Cash di Studio' : 'Transfer'})`,
      description: isCash
        ? 'Pembayaran penuh secara tunai (cash) di studio Semoga Bridal. Setelah diverifikasi kasir/admin, slot acara terkunci 100% tanpa sisa tagihan.'
        : 'Skema pembayaran langsung pelunasan 100%. Setelah diverifikasi admin, slot acara terkunci penuh tanpa sisa tagihan.',
      ctaText: 'Konfirmasi Pelunasan',
      ctaAction: 'pembayaran'
    };
  }

  return {
    subStage: '4A',
    isLunas: false,
    badgeText: 'DP Terbayar · Menunggu Pelunasan',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
    title: 'Tahap 4/7: Down Payment Terkonfirmasi',
    description: 'Uang muka (DP) Anda telah resmi diterima dan slot tanggal acara telah dikunci. Sisa tagihan dapat dilunasi sebelum hari H.',
    ctaText: 'Unggah Bukti Pelunasan',
    ctaAction: 'pembayaran'
  };
}

/**
 * Helper judul dan deskripsi dinamis per tahap berdasarkan skema pembayaran
 */
export function getStageTitleAndDesc(st, booking) {
  if (!st) return { title: '', shortLabel: '', desc: '' };
  const isLunasScheme = booking?.skemaPembayaran === 'lunas';
  const isCash = booking?.metodePembayaran === 'cash';
  const isLunas = isBookingFullyPaid(booking);

  if (st.num === 2) {
    return {
      title: isLunasScheme ? 'Disetujui · Menunggu Pelunasan' : 'Disetujui · Menunggu DP',
      shortLabel: isLunasScheme ? 'Menunggu Pelunasan' : 'Menunggu DP',
      desc: isLunasScheme
        ? (isCash
            ? 'Biaya disepakati, silakan lakukan pelunasan tunai (cash) di studio untuk mengunci slot & lanjut ke persiapan'
            : 'Biaya disepakati, silakan lakukan pelunasan penuh 100% untuk mengunci slot & lanjut ke persiapan')
        : (isCash
            ? 'Biaya disepakati, silakan setor DP secara tunai di studio untuk mengunci slot tanggal acara'
            : 'Biaya disepakati, silakan bayar DP untuk mengunci slot tanggal acara')
    };
  }

  if (st.num === 3) {
    return {
      title: st.title,
      shortLabel: st.shortLabel,
      desc: isCash
        ? 'Kasir/Admin sedang memverifikasi pembayaran tunai Anda di studio'
        : st.desc
    };
  }

  if (st.num === 4) {
    // Jika sudah lunas
    if (isLunas) {
      return {
        title: isLunasScheme
          ? `Pembayaran Lunas (${isCash ? 'Cash' : 'Transfer'})`
          : 'Pembayaran Lunas Penuh (100%)',
        shortLabel: 'Lunas 100%',
        desc: isLunasScheme
          ? `Lunas sekaligus 100%${isCash ? ' via cash di studio' : ''} · Slot acara terkunci penuh`
          : 'Seluruh tagihan lunas · Slot acara terkunci penuh'
      };
    }
    // Jika skema langsung pelunasan (meski status masih tahap 1-3)
    if (isLunasScheme) {
      return {
        title: `Pembayaran Lunas (${isCash ? 'Cash' : 'Transfer'})`,
        shortLabel: 'Lunas 100%',
        desc: isCash
          ? 'Pelunasan penuh via cash di studio · Tanpa cicilan'
          : 'Pelunasan penuh 100% · Tanpa cicilan'
      };
    }
    // Jika DP / cicil (belum lunas)
    return {
      title: 'DP Diterima · Menunggu Pelunasan',
      shortLabel: 'DP Diterima',
      desc: 'Uang muka telah diterima. Sisa tagihan dapat dilunasi sebelum hari H'
    };
  }

  return {
    title: st.title,
    shortLabel: st.shortLabel,
    desc: st.desc
  };
}

/**
 * Peringatan H-3: Hanya aktif jika belum lunas dan sisa hari <= 3
 */
export function checkH3Warning(eventDateStr, isFullyPaid) {
  if (isFullyPaid || !eventDateStr) return { show: false, daysLeft: null };

  try {
    const dateOnly = eventDateStr.split('T')[0];
    const parts = dateOnly.split('-');
    if (parts.length < 3) return { show: false, daysLeft: null };

    const y = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10) - 1;
    const d = parseInt(parts[2], 10);
    const target = new Date(y, m, d, 0, 0, 0, 0).getTime();

    const nowD = new Date();
    const now = new Date(nowD.getFullYear(), nowD.getMonth(), nowD.getDate(), 0, 0, 0, 0).getTime();
    const diffDays = Math.round((target - now) / (1000 * 60 * 60 * 24));

    if (diffDays <= 3 && diffDays >= 0) {
      return {
        show: true,
        daysLeft: diffDays,
        message: diffDays === 0
          ? '⚠️ Acara Anda berlangsung hari ini! Harap segera konfirmasi pelunasan tagihan Anda.'
          : `⚠️ Acara Anda tinggal ${diffDays} hari lagi (H-${diffDays})! Segera lakukan pelunasan sisa tagihan untuk kelancaran acara.`
      };
    }
  } catch {
    // ignore parsing error
  }

  return { show: false, daysLeft: null };
}

/**
 * Format Rupiah rapi
 */
export function formatRupiah(val) {
  return 'Rp ' + Number(val || 0).toLocaleString('id-ID');
}

/**
 * Filter pesanan milik pelanggan aktif secara konsisten di semua view pelanggan
 * (Booking Saya, Negosiasi, Pembayaran). Admin & Owner melihat seluruh pesanan.
 */
export function filterBookingsForCustomer({
  bookings = [],
  isAdmin = false,
  isOwner = false,
  user = null,
  customer = null,
  profile = null,
  activeBookingId = null,
}) {
  if (isAdmin || isOwner) return bookings;

  const myProfileId = user?.id || profile?.id || null;
  const myCustomerId = customer?.id || null;
  const myEmail = user?.email || customer?.email || null;
  const myName = profile?.full_name || customer?.full_name || null;
  let lastBookingId = null;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      lastBookingId = window.localStorage.getItem('sb_last_booking_id');
    }
  } catch { /* ignore storage errors */ }

  return (bookings || []).filter((b) => {
    if (!b) return false;
    if (activeBookingId && (b.id === activeBookingId || b.booking_code === activeBookingId)) return true;
    if (lastBookingId && (b.id === lastBookingId || b.booking_code === lastBookingId)) return true;
    if (myProfileId && (b.profileId === myProfileId || b.userId === myProfileId)) return true;
    if (myCustomerId && b.customerId && b.customerId === myCustomerId) return true;
    if (myEmail && b.email && b.email.toLowerCase() === myEmail.toLowerCase()) return true;
    if (myName && b.namaKlien && b.namaKlien.toLowerCase() === myName.toLowerCase()) return true;
    return false;
  });
}
