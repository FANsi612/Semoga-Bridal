/**
 * financialCalculations.js — Mesin Kalkulasi Keuangan & Margin Guardrail v1.5
 * Implementasi Single Source of Truth Formula Baku PRD v1.5 Semoga Bridal Kupang.
 */

export const DEFAULT_MIN_MARGIN_PCT = 35;

/**
 * Hitung estimasi HPP standar berdasarkan paket & komponen tambahan booking
 */
export function getBookingEstimatedHpp(booking, packages = []) {
  if (!booking) return 0;
  if (Number(booking.estimatedHpp) > 0) {
    return Number(booking.estimatedHpp);
  }

  const pkg = (packages || []).find(
    (p) =>
      p.id === booking.paketId ||
      (p.nama && booking.namaPaket && p.nama.toLowerCase() === booking.namaPaket.toLowerCase())
  );

  let baseHpp = pkg && Number(pkg.standardHpp) > 0
    ? Number(pkg.standardHpp)
    : Math.round((Number(booking.hargaDasar) || 0) * 0.52);

  // Estimasi HPP untuk add-on tambahan (~55% biaya modal vendor/pelengkap)
  const addonsCost = (booking.komponenTambahan || []).reduce((sum, item) => {
    const unitCost = Number(item.estimatedUnitCost || item.estimatedCost || 0);
    if (unitCost > 0) return sum + unitCost;
    const price = Number(item.harga || item.hargaSatuan || 0);
    return sum + Math.round(price * 0.55);
  }, 0);

  return baseHpp + addonsCost;
}

/**
 * Evaluasi Margin Guardrail (Lampu Indikator Hijau / Kuning / Merah)
 * @param {number} netContractAmount Harga kesepakatan bersih (Rp)
 * @param {number} costBasis HPP Estimasi atau Aktual (Rp)
 * @param {number} minMarginPct Target margin minimum (default 35%)
 */
export function evaluateMarginGuardrail(netContractAmount, costBasis, minMarginPct = DEFAULT_MIN_MARGIN_PCT) {
  const net = Number(netContractAmount) || 0;
  const cost = Number(costBasis) || 0;
  const target = Number(minMarginPct) || DEFAULT_MIN_MARGIN_PCT;

  const grossProfit = net - cost;
  const marginPct = net > 0 ? Number(((grossProfit / net) * 100).toFixed(2)) : 0;

  let status = 'SEHAT';
  let label = 'Margin Sehat & Optimal';
  if (marginPct < target) {
    status = 'KRITIS';
    label = `Margin Di Bawah Target (${target}%)`;
  } else if (marginPct < target + 5) {
    status = 'WASPADA';
    label = 'Margin Mendekati Batas Aman';
  }

  return {
    netContractAmount: net,
    costBasis: cost,
    grossProfit,
    marginPct,
    minMarginPct: target,
    isBelowTarget: marginPct < target,
    status,
    label,
  };
}

/**
 * Ekstrak seluruh Buku Kas Masuk (cash_inflows) langsung dari data pemesanan & pembayaran riil
 * sehingga tidak ada lagi duplikasi atau ketergantungan pada array dummy statis.
 */
export function extractCashInflowsFromBookings(bookings = []) {
  const rows = [];
  (bookings || []).forEach((bk) => {
    if (!bk || bk.status === 'cancelled' || bk.statusAlur === 'Dibatalkan') return;
    const payments = bk.pembayaran || [];
    payments.forEach((pay) => {
      const isCash = Boolean(
        pay.isCash ||
        pay.metodePembayaran === 'cash' ||
        pay.buktiUrl === 'CASH_PAYMENT' ||
        (pay.catatan && pay.catatan.toLowerCase().includes('tunai'))
      );

      let paymentType = 'INSTALLMENT';
      const jenisLower = (pay.jenis || '').toLowerCase();
      if (jenisLower.includes('dp 1') || jenisLower.includes('booking fee') || jenisLower.includes('dp tunai') || jenisLower === 'dp') {
        paymentType = 'DP';
      } else if (jenisLower.includes('pelunasan') || jenisLower.includes('lunas')) {
        paymentType = 'FULL_SETTLEMENT';
      } else if (jenisLower.includes('deposit') || jenisLower.includes('jaminan')) {
        paymentType = 'SECURITY_DEPOSIT';
      }

      const verificationStatus =
        pay.status === 'Valid'
          ? 'VERIFIED'
          : (pay.status || '').includes('Ditolak')
          ? 'REJECTED'
          : 'PENDING';

      rows.push({
        id: pay.id,
        receiptNumber: pay.kwitansiDigital?.nomorKwitansi || `KWT-${String(pay.id || '').replace('PAY-', '')}`,
        bookingId: bk.id,
        bookingCode: bk.booking_code || bk.id,
        clientName: bk.namaKlien || 'Pelanggan',
        eventDate: bk.tanggalAcara || '',
        packageName: bk.namaPaket || '-',
        paymentType,
        jenisLabel: pay.jenis || 'Pembayaran',
        paymentDate: pay.tanggal || bk.tanggalBooking || new Date().toISOString().split('T')[0],
        amount: Number(pay.nominal) || 0,
        paymentMethod: isCash ? 'CASH_STUDIO' : 'TRANSFER_BCA',
        paymentMethodLabel: isCash ? 'Tunai / Cash di Studio' : 'Transfer Bank BCA',
        referenceNo: pay.catatan || (isCash ? 'Kasir Studio' : 'Transfer Bank'),
        proofUrl: pay.buktiUrl || '',
        verificationStatus,
        statusLabel: pay.status || 'Menunggu Verifikasi Admin',
        verifiedBy: pay.kwitansiDigital?.verifikator || (verificationStatus === 'VERIFIED' ? 'Admin Semoga Bridal' : '-'),
        isCash,
      });
    });
  });

  // Urutkan terbaru di atas
  return rows.sort((a, b) => String(b.paymentDate).localeCompare(String(a.paymentDate)));
}

/**
 * Filter array transaksi/dokumen berdasarkan periode (Harian / Bulanan / Tahunan / Semua)
 */
export function filterRecordsByPeriod(records = [], dateField = 'tanggal', { periodType = 'Semua', selectedDate, selectedMonth, selectedYear } = {}) {
  if (!Array.isArray(records)) return [];
  if (!periodType || periodType === 'Semua') return records;

  return records.filter((item) => {
    const rawDate = item?.[dateField];
    if (!rawDate) return false;
    const d = String(rawDate).slice(0, 10);

    if (periodType === 'Harian') {
      const target = selectedDate || new Date().toISOString().slice(0, 10);
      return d === target;
    }
    if (periodType === 'Bulanan') {
      const targetMonth = selectedMonth || new Date().toISOString().slice(0, 7);
      return d.startsWith(targetMonth);
    }
    if (periodType === 'Tahunan') {
      const targetYear = selectedYear || String(new Date().getFullYear());
      return d.startsWith(targetYear);
    }
    return true;
  });
}

/**
 * Hitung daftar Profitabilitas & Margin per Event (mirroring vw_event_profitability)
 */
export function buildEventProfitabilityList(bookings = [], cashOutflows = [], packages = [], minMarginPct = DEFAULT_MIN_MARGIN_PCT) {
  return (bookings || [])
    .filter((b) => b && b.status !== 'cancelled' && b.statusAlur !== 'Dibatalkan')
    .map((b) => {
      const grossAmount = Number(b.grossAmount || b.subtotal || (Number(b.hargaDasar || 0) + (b.komponenTambahan || []).reduce((s, it) => s + Number(it.harga || 0), 0)) || b.totalBiaya || 0);
      const netContractAmount = Number(b.agreed_total || b.totalBiaya || grossAmount);
      const discountAmount = Math.max(0, Number(b.discountAmount ?? (grossAmount > netContractAmount ? grossAmount - netContractAmount : 0)));

      // Kas masuk riil terverifikasi
      const realizedCashIn = (b.pembayaran || [])
        .filter((p) => p.status === 'Valid' && !(p.jenis || '').toLowerCase().includes('deposit'))
        .reduce((s, p) => s + (Number(p.nominal) || 0), 0);

      const remainingReceivable = Math.max(0, netContractAmount - realizedCashIn);

      // HPP Estimasi vs HPP Aktual
      const estimatedHppCost = getBookingEstimatedHpp(b, packages);
      const approvedEventOutflows = (cashOutflows || []).filter(
        (o) =>
          o.costType === 'DIRECT_EVENT_COST' &&
          (o.bookingId === b.id || o.bookingId === b.booking_code) &&
          ['APPROVED', 'PAID'].includes(o.approvalStatus)
      );
      const actualHppCost = approvedEventOutflows.reduce((s, o) => s + (Number(o.amount) || 0), 0);

      // PRD v1.5 Formula Baku: Laba Kotor Event = Nilai Kontrak Bersih - Total HPP Aktual per Event
      const grossProfit = netContractAmount - actualHppCost;
      const grossMarginPct = netContractAmount > 0 ? Number(((grossProfit / netContractAmount) * 100).toFixed(2)) : 0;

      // Proyeksi margin memakai actual bila sudah ada pengeluaran, atau estimasi HPP bila belum dicatat
      const projectedCost = actualHppCost > 0 ? actualHppCost : estimatedHppCost;
      const guardrail = evaluateMarginGuardrail(netContractAmount, projectedCost, minMarginPct);

      // Variance: positif = hemat di bawah anggaran, negatif = pembengkakan biaya di lapangan
      const costVariance = estimatedHppCost - actualHppCost;

      return {
        bookingId: b.id,
        bookingCode: b.booking_code || b.id,
        clientName: b.namaKlien || 'Pelanggan',
        eventDate: b.tanggalAcara || '',
        packageName: b.namaPaket || 'Paket Kustom',
        bookingStatus: b.statusAlur || 'Menunggu',
        paymentStatus:
          realizedCashIn <= 0
            ? 'UNPAID'
            : remainingReceivable === 0
            ? 'PAID_IN_FULL'
            : 'DP_PAID',
        grossAmount,
        discountAmount,
        netContractAmount,
        realizedCashIn,
        remainingReceivable,
        estimatedHppCost,
        actualHppCost,
        hppCount: approvedEventOutflows.length,
        costVariance,
        grossProfit,
        grossMarginPct,
        projectedMarginPct: guardrail.marginPct,
        marginStatus: grossMarginPct < minMarginPct && actualHppCost > 0 ? 'KRITIS' : guardrail.status,
        isBelowTarget: actualHppCost > 0 ? grossMarginPct < minMarginPct : guardrail.isBelowTarget,
      };
    });
}

/**
 * Ringkasan Laba Rugi & Arus Kas Komprehensif (P&L Summary PRD v1.5 Section 4)
 */
export function calculateFinancialSummary({
  bookings = [],
  cashInflows = [],
  cashOutflows = [],
  packages = [],
  minMarginPct = DEFAULT_MIN_MARGIN_PCT,
}) {
  const activeBookings = (bookings || []).filter(
    (b) => b && b.status !== 'cancelled' && b.statusAlur !== 'Dibatalkan'
  );

  // 1. Nilai Kontrak Bersih (Omzet Terpesan)
  const totalContractValue = activeBookings.reduce(
    (s, b) => s + (Number(b.agreed_total || b.totalBiaya || 0)),
    0
  );

  // 2. Kas Masuk Riil Terverifikasi (Cash Basis, excl. Security Deposit)
  const verifiedInflows = (cashInflows || []).filter(
    (ci) => ci.verificationStatus === 'VERIFIED' && ci.paymentType !== 'SECURITY_DEPOSIT'
  );
  const realizedCashIn = verifiedInflows.reduce((s, ci) => s + (Number(ci.amount) || 0), 0);
  const cashStudioIn = verifiedInflows
    .filter((ci) => ci.paymentMethod === 'CASH_STUDIO' || ci.isCash)
    .reduce((s, ci) => s + (Number(ci.amount) || 0), 0);
  const transferBankIn = realizedCashIn - cashStudioIn;

  // Pending inflows (menunggu verifikasi admin)
  const pendingCashIn = (cashInflows || [])
    .filter((ci) => ci.verificationStatus === 'PENDING')
    .reduce((s, ci) => s + (Number(ci.amount) || 0), 0);

  // 3. Sisa Piutang Konsumen (total seluruh booking aktif belum lunas)
  const totalReceivable = activeBookings.reduce(
    (s, b) => s + Math.max(0, Number(b.totalBiaya || 0) - Number(b.totalSudahDibayar || 0)),
    0
  );

  // 4. Pengeluaran Disetujui ('APPROVED' | 'PAID')
  const approvedOutflows = (cashOutflows || []).filter((o) =>
    ['APPROVED', 'PAID'].includes(o.approvalStatus)
  );
  const totalHppEvent = approvedOutflows
    .filter((o) => o.costType === 'DIRECT_EVENT_COST')
    .reduce((s, o) => s + (Number(o.amount) || 0), 0);
  const totalOpEx = approvedOutflows
    .filter((o) => o.costType === 'OPERATIONAL_COST')
    .reduce((s, o) => s + (Number(o.amount) || 0), 0);
  const totalCashOut = totalHppEvent + totalOpEx;

  const pendingExpenseCount = (cashOutflows || []).filter((o) =>
    ['SUBMITTED', 'DRAFT'].includes(o.approvalStatus)
  ).length;
  const pendingExpenseAmount = (cashOutflows || [])
    .filter((o) => ['SUBMITTED', 'DRAFT'].includes(o.approvalStatus))
    .reduce((s, o) => s + (Number(o.amount) || 0), 0);

  // 5. Laba & Margin (Cash Basis & Accrual Contract Basis)
  const cashGrossProfit = realizedCashIn - totalHppEvent;
  const netProfit = realizedCashIn - totalCashOut;
  const netMarginPct = realizedCashIn > 0 ? Number(((netProfit / realizedCashIn) * 100).toFixed(2)) : 0;

  const contractGrossProfit = totalContractValue - totalHppEvent;
  const contractNetProfit = totalContractValue - totalCashOut;
  const contractNetMarginPct = totalContractValue > 0 ? Number(((contractNetProfit / totalContractValue) * 100).toFixed(2)) : 0;

  const eventProfitability = buildEventProfitabilityList(bookings, cashOutflows, packages, minMarginPct);
  const lowMarginEventsCount = eventProfitability.filter((ev) => ev.isBelowTarget).length;

  return {
    totalContractValue,
    realizedCashIn,
    cashStudioIn,
    transferBankIn,
    pendingCashIn,
    totalReceivable,
    totalHppEvent,
    totalOpEx,
    totalCashOut,
    pendingExpenseCount,
    pendingExpenseAmount,
    cashGrossProfit,
    netProfit,
    netMarginPct,
    contractGrossProfit,
    contractNetProfit,
    contractNetMarginPct,
    minMarginPct,
    lowMarginEventsCount,
  };
}
