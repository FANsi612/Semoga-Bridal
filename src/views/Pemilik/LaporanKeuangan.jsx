/**
 * LaporanKeuangan.jsx — UC-07 LAPORAN KEUANGAN & PRODUCTION FINANCIAL LEDGER (v1.5)
 *
 * Activity Diagram swimlanes: Pemilik Bridal | Sistem
 * Fitur PRD v1.5:
 *   - Real-time Cash Inflows (Transfer BCA & Cash Studio) otomatis dari verifikasi pembayaran
 *   - Real-time Cash Outflows (HPP Event vs OpEx Studio) dengan Expense Approval Workflow
 *   - Analisis Profitabilitas & Margin Kotor per Event (Target Margin Minimum 35%)
 *   - Ekspor Laporan Excel (.xlsx) 4-Sheet asli menggunakan client-side ExcelJS
 *   - Pengaturan Target Margin Minimum & Log Audit Keuangan Anti-Manipulasi
 */

import React, { useState, useMemo } from 'react';
import { useBridal } from '../../context/BridalContext';
import { useAuth } from '../../context/AuthContext';
import ExpenseEntryModal from '../../components/Finance/ExpenseEntryModal';
import { downloadFinancialWorkbookExcel } from '../../utils/excelExporter';
import {
  filterRecordsByPeriod,
  extractCashInflowsFromBookings,
  buildEventProfitabilityList,
  calculateFinancialSummary,
} from '../../utils/financialCalculations';
import {
  TrendingUp,
  TrendingDown,
  Download,
  FileSpreadsheet,
  FileText,
  AlertCircle,
  AlertTriangle,
  CheckCircle,
  CheckCircle2,
  XCircle,
  Sparkles,
  Link2,
  ArrowRight,
  RefreshCw,
  Clock,
  CreditCard,
  Banknote,
  Receipt,
  Plus,
  ShieldCheck,
  Settings,
  History,
  Check,
  X
} from 'lucide-react';

export default function LaporanKeuangan({ onNavigate }) {
  const {
    bookings,
    paketWedding,
    cashOutflows,
    expenseCategories,
    systemSettings,
    financialAuditLogs,
    addCashOutflow,
    updateCashOutflowStatus,
    updateSystemSettings,
    refreshFinancialLedger,
    getPiutangKonsumen,
    showToast
  } = useBridal();
  const { profile } = useAuth();

  // ── Navigation Sub-Tab v1.5 ──────────────────────────────────────────────
  const [ledgerTab, setLedgerTab] = useState('ringkasan'); // 'ringkasan' | 'kas-masuk' | 'kas-keluar' | 'profitabilitas' | 'audit'

  // ── Node: Memilih periode laporan (Semua / Harian / Bulanan / Tahunan) ───
  const [periodType, setPeriodType] = useState('Semua'); // 'Semua' | 'Harian' | 'Bulanan' | 'Tahunan'
  const [selectedDate, setSelectedDate] = useState('2026-07-15');
  const [selectedMonth, setSelectedMonth] = useState('2026-07');
  const [selectedYear, setSelectedYear] = useState('2026');

  // Filter Khusus Tab Kas Keluar
  const [outflowApprovalFilter, setOutflowApprovalFilter] = useState('ALL'); // 'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'

  // Modals
  const [showExportModal, setShowExportModal] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [rejectModalItem, setRejectModalItem] = useState(null);
  const [rejectReasonInput, setRejectReasonInput] = useState('Nota/nominal tidak sesuai kesepakatan');

  // Margin Settings State
  const [minMarginInput, setMinMarginInput] = useState(String(systemSettings?.minMarginPct ?? 35));
  const [allowAdminMarginInput, setAllowAdminMarginInput] = useState(
    systemSettings?.allowAdminViewMargin !== false
  );

  const actorName = profile?.full_name || 'Pemilik Semoga Bridal';
  const minMarginPct = systemSettings?.minMarginPct ?? 35;

  // ── Ekstraksi & Filter Data Real-Time PRD v1.5 ───────────────────────────
  const allCashInflows = useMemo(() => extractCashInflowsFromBookings(bookings), [bookings]);

  const periodFilter = useMemo(
    () => ({ periodType, selectedDate, selectedMonth, selectedYear }),
    [periodType, selectedDate, selectedMonth, selectedYear]
  );

  const filteredInflows = useMemo(
    () => filterRecordsByPeriod(allCashInflows, 'paymentDate', periodFilter),
    [allCashInflows, periodFilter]
  );

  const filteredOutflows = useMemo(
    () => filterRecordsByPeriod(cashOutflows || [], 'expenseDate', periodFilter),
    [cashOutflows, periodFilter]
  );

  const filteredBookings = useMemo(() => {
    if (periodType === 'Semua') return bookings || [];
    const matchingIds = new Set([
      ...filteredInflows.map((i) => i.bookingId),
      ...filteredOutflows.map((o) => o.bookingId).filter(Boolean),
    ]);
    return (bookings || []).filter((b) => {
      if (matchingIds.has(b.id) || matchingIds.has(b.booking_code)) return true;
      return filterRecordsByPeriod([b], 'tanggalAcara', periodFilter).length > 0;
    });
  }, [bookings, filteredInflows, filteredOutflows, periodType, periodFilter]);

  const eventProfitability = useMemo(
    () => buildEventProfitabilityList(filteredBookings, filteredOutflows, paketWedding, minMarginPct),
    [filteredBookings, filteredOutflows, paketWedding, minMarginPct]
  );

  const summary = useMemo(
    () =>
      calculateFinancialSummary({
        bookings: filteredBookings,
        cashInflows: filteredInflows,
        cashOutflows: filteredOutflows,
        packages: paketWedding,
        minMarginPct,
      }),
    [filteredBookings, filteredInflows, filteredOutflows, paketWedding, minMarginPct]
  );

  // Daftar Piutang Konsumen (seluruh booking belum lunas)
  const piutangList = useMemo(() => getPiutangKonsumen(), [bookings, getPiutangKonsumen]);
  const totalPiutangAll = useMemo(
    () => piutangList.reduce((sum, p) => sum + (p.sisaPiutang || 0), 0),
    [piutangList]
  );

  // Filter tampilan di Tab Kas Keluar
  const displayedOutflows = useMemo(() => {
    return filteredOutflows.filter((o) => {
      if (outflowApprovalFilter === 'PENDING') return ['SUBMITTED', 'DRAFT'].includes(o.approvalStatus);
      if (outflowApprovalFilter === 'APPROVED') return ['APPROVED', 'PAID'].includes(o.approvalStatus);
      if (outflowApprovalFilter === 'REJECTED') return o.approvalStatus === 'REJECTED';
      return true;
    });
  }, [filteredOutflows, outflowApprovalFilter]);

  // Decision Node: Ada data transaksi pada periode tersebut?
  const hasData = filteredInflows.length > 0 || filteredOutflows.length > 0;

  const periodLabel =
    periodType === 'Semua'
      ? 'Semua Periode'
      : periodType === 'Harian'
      ? `Harian (${selectedDate})`
      : periodType === 'Bulanan'
      ? `Bulanan (${selectedMonth})`
      : `Tahunan (${selectedYear})`;

  // ── Handlers ─────────────────────────────────────────────────────────────
  const handleCopyTautanKhusus = () => {
    const url = `${window.location.origin}${window.location.pathname}?role=pemilik#dashboard-eksekutif`;
    navigator.clipboard?.writeText(url).then(() => {
      setCopiedLink(true);
      showToast('Tautan khusus Dashboard Executive berhasil disalin!', 'success');
      setTimeout(() => setCopiedLink(false), 3000);
    });
  };

  const handleSwitchToAvailablePeriod = (type = 'Semua') => {
    setPeriodType(type);
    if (type === 'Harian') setSelectedDate('2026-07-15');
    if (type === 'Bulanan') setSelectedMonth('2026-07');
    if (type === 'Tahunan') setSelectedYear('2026');
    showToast(`Beralih ke periode ${type} yang memiliki riwayat transaksi`, 'info');
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    const parsedMargin = Number(minMarginInput);
    if (isNaN(parsedMargin) || parsedMargin < 0 || parsedMargin > 95) {
      showToast('Target margin minimum harus antara 0% dan 95%.', 'error');
      return;
    }
    await updateSystemSettings(
      { minMarginPct: parsedMargin, allowAdminViewMargin: allowAdminMarginInput },
      { role: 'owner', name: actorName }
    );
  };

  const handleConfirmRejectOutflow = async () => {
    if (!rejectModalItem) return;
    await updateCashOutflowStatus(rejectModalItem.id, 'REJECTED', rejectReasonInput, {
      role: 'owner',
      name: actorName,
    });
    setRejectModalItem(null);
  };

  // ── Node: Ekspor Laporan (.xlsx 4-Sheet ExcelJS & PDF Print) ─────────────
  const handleDownloadReport = async (format) => {
    setIsExporting(true);
    try {
      if (format === 'excel') {
        await downloadFinancialWorkbookExcel({
          summary,
          cashInflows: filteredInflows,
          cashOutflows: filteredOutflows,
          eventProfitability,
          periodLabel,
          minMarginPct,
        });
      } else if (format === 'pdf') {
        const printWindow = window.open('', '_blank');
        if (printWindow) {
          printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
              <title>Laporan Keuangan Semoga Bridal v1.5 - ${periodLabel}</title>
              <style>
                body { font-family: Arial, sans-serif; padding: 28px; color: #0f172a; line-height: 1.45; font-size: 10pt; }
                h1 { font-size: 18pt; margin-bottom: 4px; color: #881337; text-align: center; text-transform: uppercase; }
                .subtitle { text-align: center; font-size: 9.5pt; color: #475569; margin-bottom: 20px; }
                .metrics-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 20px; }
                .metric-box { border: 1px solid #cbd5e1; padding: 10px; border-radius: 6px; background: #faf8f5; }
                .metric-label { font-size: 7.5pt; text-transform: uppercase; color: #64748b; font-weight: bold; }
                .metric-val { font-size: 12pt; font-weight: bold; margin-top: 4px; }
                table { width: 100%; border-collapse: collapse; margin-top: 8px; margin-bottom: 20px; font-size: 9pt; }
                th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
                th { background-color: #881337; color: #fff; font-weight: bold; }
                .text-right { text-align: right; }
                .badge-red { color: #b91c1c; font-weight: bold; }
                .badge-green { color: #047857; font-weight: bold; }
                .footer { margin-top: 32px; font-size: 8.5pt; color: #64748b; text-align: right; }
              </style>
            </head>
            <body>
              <h1>Semoga Bridal Kupang — Laporan Keuangan Eksekutif</h1>
              <div class="subtitle">Periode: ${periodLabel} • Target Margin Min: ${minMarginPct}% • Dicetak: ${new Date().toLocaleString('id-ID')}</div>

              <div class="metrics-grid">
                <div class="metric-box">
                  <div class="metric-label">Kas Masuk Riil</div>
                  <div class="metric-val" style="color: #047857;">Rp ${summary.realizedCashIn.toLocaleString('id-ID')}</div>
                </div>
                <div class="metric-box">
                  <div class="metric-label">HPP Event Disahkan</div>
                  <div class="metric-val" style="color: #b45309;">Rp ${summary.totalHppEvent.toLocaleString('id-ID')}</div>
                </div>
                <div class="metric-box">
                  <div class="metric-label">OpEx Studio Disahkan</div>
                  <div class="metric-val" style="color: #be123c;">Rp ${summary.totalOpEx.toLocaleString('id-ID')}</div>
                </div>
                <div class="metric-box">
                  <div class="metric-label">Laba Bersih (Margin ${summary.netMarginPct}%)</div>
                  <div class="metric-val" style="color: #0f172a;">Rp ${summary.netProfit.toLocaleString('id-ID')}</div>
                </div>
              </div>

              <h3>Profitabilitas & Margin per Event (${eventProfitability.length} Acara)</h3>
              <table>
                <thead>
                  <tr>
                    <th>Kode</th>
                    <th>Nama Pengantin</th>
                    <th>Paket</th>
                    <th class="text-right">Kontrak Bersih</th>
                    <th class="text-right">Kas Masuk</th>
                    <th class="text-right">HPP Aktual</th>
                    <th class="text-right">Laba Kotor</th>
                    <th class="text-right">Margin %</th>
                  </tr>
                </thead>
                <tbody>
                  ${eventProfitability.map(ev => `
                    <tr>
                      <td>${ev.bookingCode}</td>
                      <td>${ev.clientName}</td>
                      <td>${ev.packageName}</td>
                      <td class="text-right">Rp ${ev.netContractAmount.toLocaleString('id-ID')}</td>
                      <td class="text-right">Rp ${ev.realizedCashIn.toLocaleString('id-ID')}</td>
                      <td class="text-right">Rp ${ev.actualHppCost.toLocaleString('id-ID')}</td>
                      <td class="text-right">Rp ${ev.grossProfit.toLocaleString('id-ID')}</td>
                      <td class="text-right ${ev.grossMarginPct < minMarginPct ? 'badge-red' : 'badge-green'}">${ev.grossMarginPct}%</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>

              <h3>Daftar Piutang Konsumen Belum Lunas (Total: Rp ${totalPiutangAll.toLocaleString('id-ID')})</h3>
              <table>
                <thead>
                  <tr>
                    <th>Kode</th>
                    <th>Nama Klien</th>
                    <th>Tanggal Acara</th>
                    <th class="text-right">Total Biaya</th>
                    <th class="text-right">Sudah Dibayar</th>
                    <th class="text-right">Sisa Piutang</th>
                  </tr>
                </thead>
                <tbody>
                  ${piutangList.map(p => `
                    <tr>
                      <td>${p.id}</td>
                      <td>${p.namaKlien}</td>
                      <td>${p.tanggalAcara}</td>
                      <td class="text-right">Rp ${p.totalBiaya.toLocaleString('id-ID')}</td>
                      <td class="text-right">Rp ${p.sudahDibayar.toLocaleString('id-ID')}</td>
                      <td class="text-right badge-red">Rp ${p.sisaPiutang.toLocaleString('id-ID')}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>

              <div class="footer">Dicetak resmi oleh Sistem Informasi Keuangan Semoga Bridal v1.5</div>
            </body>
            </html>
          `);
          printWindow.document.close();
          printWindow.focus();
          setTimeout(() => printWindow.print(), 350);
        }
      }
      setShowExportModal(false);
      showToast(
        format === 'excel'
          ? `File Excel (.xlsx) 4-Sheet periode ${periodLabel} berhasil diunduh!`
          : `Laporan PDF periode ${periodLabel} siap dicetak!`,
        'success'
      );
    } catch (err) {
      console.error('[LaporanKeuangan] Export error:', err);
      showToast(`Gagal mengekspor laporan: ${err.message}`, 'error');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-7 animate-fade-in pb-16">
      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* Header Banner Executive Owner Dashboard                             */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <div className="bg-gradient-to-r from-[#0B1325] via-[#162A45] to-[#1B2D50] text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-[#2B3B5C] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-bold bg-amber-500/20 text-amber-300 px-2.5 py-0.5 rounded-full border border-amber-500/30">
              Laporan Keuangan
            </span>
            <span className="text-[11px] text-slate-300">
              Single Source of Truth • Target Margin Minimum: {minMarginPct}%
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white tracking-wide">
            Dashboard Executive &amp; Pembukuan Keuangan
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
            Pembukuan kas masuk riil (Transfer &amp; Cash), persetujuan kas keluar (HPP Acara vs OpEx), analisis margin keuntungan per pasangan pengantin, dan ekspor Excel (.xlsx) 4-Sheet siap audit.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={refreshFinancialLedger}
            className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs text-white font-semibold transition flex items-center gap-1.5"
          >
            <RefreshCw size={14} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleCopyTautanKhusus}
            className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs text-amber-200 font-semibold transition flex items-center gap-1.5"
          >
            {copiedLink ? <CheckCircle size={14} className="text-emerald-400" /> : <Link2 size={14} />}
            <span>{copiedLink ? 'Tautan Disalin!' : 'Tautan Khusus'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsExpenseModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-lg transition flex items-center gap-1.5"
          >
            <Plus size={14} />
            <span>Catat Kas Keluar</span>
          </button>

          <button
            type="button"
            onClick={() => setShowExportModal(true)}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] font-extrabold text-xs shadow-lg hover:brightness-105 transition flex items-center space-x-1.5"
          >
            <Download size={14} />
            <span>Ekspor Excel (.xlsx) / PDF</span>
          </button>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* Filter Rentang Waktu (Semua / Harian / Bulanan / Tahunan)           */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#EAE2D4] shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">
              Filter Periode Pembukuan
            </p>
            <h3 className="font-serif text-base font-bold text-slate-900 mt-0.5">
              Rentang Waktu Laporan ({periodLabel})
            </h3>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-2xl border border-slate-200 w-full sm:w-auto">
            {['Semua', 'Harian', 'Bulanan', 'Tahunan'].map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setPeriodType(type)}
                className={`flex-1 sm:flex-initial px-3 sm:px-4 py-2 rounded-xl text-xs font-bold transition text-center ${
                  periodType === type
                    ? 'bg-gradient-to-r from-[#0B1325] to-[#1E335C] text-amber-300 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          {periodType === 'Harian' && (
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-700">Tanggal:</span>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 font-medium"
              />
            </div>
          )}

          {periodType === 'Bulanan' && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-slate-700">Bulan:</span>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 font-medium"
              />
              {['2026-06', '2026-07', '2026-11'].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setSelectedMonth(m)}
                  className={`px-2.5 py-1.5 rounded-lg font-bold text-[11px] transition ${
                    selectedMonth === m ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          )}

          {periodType === 'Tahunan' && (
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-700">Tahun:</span>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 font-medium"
              >
                <option value="2026">Tahun 2026</option>
                <option value="2025">Tahun 2025</option>
                <option value="2027">Tahun 2027</option>
              </select>
            </div>
          )}

          <div className="text-slate-500 text-[11px] ml-auto flex items-center gap-3">
            <span>Kas Masuk: <strong className="text-emerald-700">{filteredInflows.length}</strong></span>
            <span>Kas Keluar: <strong className="text-rose-700">{filteredOutflows.length}</strong></span>
            <span>Acara Aktif: <strong className="text-slate-900">{eventProfitability.length}</strong></span>
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* Decision Node: Ada data transaksi pada periode tersebut?            */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {!hasData && (
        <div className="bg-white rounded-3xl p-8 sm:p-12 border-2 border-dashed border-rose-200 text-center space-y-4 shadow-sm">
          <div className="w-16 h-16 mx-auto rounded-3xl bg-rose-50 flex items-center justify-center text-rose-500">
            <AlertCircle size={32} />
          </div>
          <div className="max-w-md mx-auto space-y-1">
            <span className="text-[10px] uppercase font-bold text-rose-400 tracking-wider">
              Periode Belum Selesai • Sistem Keuangan
            </span>
            <h3 className="text-lg font-serif font-bold text-slate-900">
              Tidak Ada Data Pada Periode Ini
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Belum ada mutasi kas masuk maupun kas keluar pada periode <strong>{periodLabel}</strong>.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => handleSwitchToAvailablePeriod('Semua')}
              className="px-4 py-2 rounded-xl bg-amber-500 text-white font-bold text-xs shadow-md hover:bg-amber-600 transition flex items-center gap-1.5"
            >
              <span>Tampilkan Semua Periode Aktif</span>
              <ArrowRight size={14} />
            </button>
            <button
              type="button"
              onClick={() => handleSwitchToAvailablePeriod('Bulanan')}
              className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-50 transition"
            >
              Lihat Bulan Juli 2026
            </button>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* BRANCH [Ya]: Dashboard & Ledger v1.5                                */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {hasData && (
        <div className="space-y-6">
          {/* Sub-Tab Navigasi Buku Besar v1.5 */}
          <div className="flex items-center space-x-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setLedgerTab('ringkasan')}
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition whitespace-nowrap flex items-center gap-1.5 border ${
                ledgerTab === 'ringkasan'
                  ? 'bg-[#0B1325] text-amber-300 border-[#0B1325] shadow'
                  : 'bg-white text-slate-600 border-[#EAE2D4] hover:bg-slate-50'
              }`}
            >
              <TrendingUp size={14} />
              <span>1. Ringkasan Laba Rugi (P&amp;L)</span>
            </button>

            <button
              type="button"
              onClick={() => setLedgerTab('kas-masuk')}
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition whitespace-nowrap flex items-center gap-1.5 border ${
                ledgerTab === 'kas-masuk'
                  ? 'bg-[#0B1325] text-amber-300 border-[#0B1325] shadow'
                  : 'bg-white text-slate-600 border-[#EAE2D4] hover:bg-slate-50'
              }`}
            >
              <Banknote size={14} />
              <span>2. Buku Kas Masuk ({filteredInflows.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setLedgerTab('kas-keluar')}
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition whitespace-nowrap flex items-center gap-1.5 border ${
                ledgerTab === 'kas-keluar'
                  ? 'bg-[#0B1325] text-amber-300 border-[#0B1325] shadow'
                  : 'bg-white text-slate-600 border-[#EAE2D4] hover:bg-slate-50'
              }`}
            >
              <Receipt size={14} />
              <span>3. Kas Keluar &amp; Approval ({filteredOutflows.length})</span>
              {summary.pendingExpenseCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black animate-pulse">
                  {summary.pendingExpenseCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setLedgerTab('profitabilitas')}
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition whitespace-nowrap flex items-center gap-1.5 border ${
                ledgerTab === 'profitabilitas'
                  ? 'bg-[#0B1325] text-amber-300 border-[#0B1325] shadow'
                  : 'bg-white text-slate-600 border-[#EAE2D4] hover:bg-slate-50'
              }`}
            >
              <Sparkles size={14} />
              <span>4. Margin per Event ({eventProfitability.length})</span>
              {summary.lowMarginEventsCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black">
                  ! {summary.lowMarginEventsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setLedgerTab('audit')}
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition whitespace-nowrap flex items-center gap-1.5 border ${
                ledgerTab === 'audit'
                  ? 'bg-[#0B1325] text-amber-300 border-[#0B1325] shadow'
                  : 'bg-white text-slate-600 border-[#EAE2D4] hover:bg-slate-50'
              }`}
            >
              <Settings size={14} />
              <span>5. Target Margin &amp; Log Audit</span>
            </button>
          </div>

          {/* ═══════════════════════════════════════════════════════════════ */}
          {/* TAB 1: RINGKASAN LABA RUGI (P&L) & PIUTANG                      */}
          {/* ═══════════════════════════════════════════════════════════════ */}
          {ledgerTab === 'ringkasan' && (
            <div className="space-y-6">
              {/* Alert Pending Expense Approval */}
              {summary.pendingExpenseCount > 0 && (
                <div className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center space-x-3">
                    <Clock className="w-6 h-6 text-amber-700 shrink-0" />
                    <div className="text-xs">
                      <strong className="text-amber-950 block">
                        Ada {summary.pendingExpenseCount} Pengajuan Kas Keluar Menunggu Persetujuan Anda
                      </strong>
                      <span className="text-amber-800">
                        Total diajukan: Rp {summary.pendingExpenseAmount.toLocaleString('id-ID')} (Belum memotong laba hingga disetujui).
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOutflowApprovalFilter('PENDING');
                      setLedgerTab('kas-keluar');
                    }}
                    className="px-4 py-2 rounded-xl bg-[#0B1325] text-amber-300 text-xs font-bold hover:bg-[#162A45] transition shrink-0"
                  >
                    Tinjau &amp; Setujui Sekarang →
                  </button>
                </div>
              )}

              {/* 6 KPI Cards sesuai Formula Baku PRD Section 4 */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {/* 1. Kas Masuk Riil + Breakdown Cash vs BCA */}
                <div className="rounded-3xl p-6 text-white shadow-lg bg-gradient-to-br from-emerald-600 to-emerald-800 border border-emerald-500 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-100">
                        Kas Masuk Riil (Verified Cash In)
                      </span>
                      <TrendingUp size={18} className="text-emerald-200" />
                    </div>
                    <div className="text-2xl sm:text-3xl font-serif font-extrabold mt-2">
                      Rp {summary.realizedCashIn.toLocaleString('id-ID')}
                    </div>
                    <span className="text-[11px] text-emerald-100 block mt-1">
                      Omzet Kontrak Terpesan: Rp {summary.totalContractValue.toLocaleString('id-ID')}
                    </span>
                  </div>
                  <div className="mt-4 pt-3 border-t border-white/20 grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <span className="text-emerald-200 block">💵 Cash Studio:</span>
                      <strong>Rp {summary.cashStudioIn.toLocaleString('id-ID')}</strong>
                    </div>
                    <div>
                      <span className="text-emerald-200 block">💳 Transfer BCA:</span>
                      <strong>Rp {summary.transferBankIn.toLocaleString('id-ID')}</strong>
                    </div>
                  </div>
                </div>

                {/* 2. Total Kas Keluar (HPP Event vs OpEx) */}
                <div className="rounded-3xl p-6 text-white shadow-lg bg-gradient-to-br from-rose-600 to-rose-800 border border-rose-500 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-rose-100">
                        Total Kas Keluar Disahkan (BKK)
                      </span>
                      <TrendingDown size={18} className="text-rose-200" />
                    </div>
                    <div className="text-2xl sm:text-3xl font-serif font-extrabold mt-2">
                      Rp {summary.totalCashOut.toLocaleString('id-ID')}
                    </div>
                    <span className="text-[11px] text-rose-100 block mt-1">
                      Mencakup HPP Acara &amp; Biaya Operasional Studio
                    </span>
                  </div>
                  <div className="mt-4 pt-3 border-t border-white/20 grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <span className="text-rose-200 block">🎯 HPP Acara:</span>
                      <strong>Rp {summary.totalHppEvent.toLocaleString('id-ID')}</strong>
                    </div>
                    <div>
                      <span className="text-rose-200 block">🏢 OpEx Studio:</span>
                      <strong>Rp {summary.totalOpEx.toLocaleString('id-ID')}</strong>
                    </div>
                  </div>
                </div>

                {/* 3. Laba Bersih & Net Margin % */}
                <div className="rounded-3xl p-6 text-white shadow-lg bg-gradient-to-br from-[#0B1325] to-[#1E335C] border border-[#2B3B5C] flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                        Laba Bersih Aktual (Net Profit)
                      </span>
                      <Sparkles size={18} className="text-amber-300" />
                    </div>
                    <div className="text-2xl sm:text-3xl font-serif font-extrabold mt-2 text-white">
                      Rp {summary.netProfit.toLocaleString('id-ID')}
                    </div>
                    <span className="text-[11px] text-slate-300 block mt-1">
                      Laba Kotor Event (Basis Kas): Rp {summary.cashGrossProfit.toLocaleString('id-ID')}
                    </span>
                  </div>
                  <div className="mt-4 pt-3 border-t border-white/15 flex items-center justify-between text-xs">
                    <span className="text-slate-300">Net Profit Margin:</span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-black ${
                        summary.netMarginPct >= minMarginPct
                          ? 'bg-emerald-500 text-white'
                          : 'bg-rose-500 text-white'
                      }`}
                    >
                      {summary.netMarginPct}% (Target {minMarginPct}%)
                    </span>
                  </div>
                </div>
              </div>

              {/* Bar Visualization */}
              <div className="bg-white rounded-3xl p-6 border border-[#EAE2D4] shadow-sm space-y-4">
                <h3 className="font-serif text-base font-bold text-slate-900">
                  Proporsi Arus Kas Masuk vs HPP Acara vs OpEx Studio
                </h3>
                {(() => {
                  const base = Math.max(summary.realizedCashIn + summary.totalCashOut, 1);
                  return (
                    <div className="space-y-3 text-xs">
                      <div>
                        <div className="flex justify-between font-semibold mb-1">
                          <span>Kas Masuk Riil (Revenue)</span>
                          <span className="text-emerald-700 font-bold">Rp {summary.realizedCashIn.toLocaleString('id-ID')}</span>
                        </div>
                        <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${(summary.realizedCashIn / base) * 100}%` }} />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between font-semibold mb-1">
                          <span>HPP Langsung Acara (Vendor, Dekor, Material)</span>
                          <span className="text-amber-700 font-bold">Rp {summary.totalHppEvent.toLocaleString('id-ID')}</span>
                        </div>
                        <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full bg-amber-500 rounded-full" style={{ width: `${(summary.totalHppEvent / base) * 100}%` }} />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between font-semibold mb-1">
                          <span>Biaya Operasional Studio (OpEx)</span>
                          <span className="text-rose-700 font-bold">Rp {summary.totalOpEx.toLocaleString('id-ID')}</span>
                        </div>
                        <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full bg-rose-500 rounded-full" style={{ width: `${(summary.totalOpEx / base) * 100}%` }} />
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Daftar Piutang Konsumen Belum Lunas */}
              <div className="bg-gradient-to-br from-amber-50/60 to-rose-50/40 rounded-3xl p-6 border-2 border-amber-300/80 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-200 pb-3">
                  <div>
                    <h3 className="font-serif text-lg font-bold text-slate-900 flex items-center gap-2">
                      <AlertTriangle className="text-amber-600" size={18} />
                      <span>Daftar Piutang Konsumen Belum Lunas (Jatuh Tempo H-3)</span>
                    </h3>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] text-slate-500 block">Total Piutang Tertunggak:</span>
                    <span className="font-serif font-extrabold text-lg text-rose-600">
                      Rp {totalPiutangAll.toLocaleString('id-ID')}
                    </span>
                  </div>
                </div>

                {piutangList.length === 0 ? (
                  <div className="p-4 rounded-2xl bg-emerald-50 text-emerald-800 text-xs text-center font-medium">
                    ✓ Seluruh tagihan acara konsumen berstatus lunas. Tidak ada piutang tertunggak.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {piutangList.map((p) => (
                      <div key={p.id} className="p-4 rounded-2xl bg-white border border-amber-200 shadow-xs space-y-2 text-xs">
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="text-[10px] font-mono font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md">
                              #{p.id}
                            </span>
                            <h4 className="font-serif font-bold text-slate-900 text-sm mt-1">{p.namaKlien}</h4>
                          </div>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                            {p.statusAlur}
                          </span>
                        </div>
                        <div className="space-y-1 pt-1 border-t border-slate-100">
                          <div className="flex justify-between text-slate-500">
                            <span>Tanggal Acara:</span>
                            <strong className="text-slate-800">{p.tanggalAcara}</strong>
                          </div>
                          <div className="flex justify-between text-slate-500">
                            <span>Nilai Kontrak / Sudah Dibayar:</span>
                            <span>
                              Rp {p.totalBiaya.toLocaleString('id-ID')} /{' '}
                              <strong className="text-emerald-700">Rp {p.sudahDibayar.toLocaleString('id-ID')}</strong>
                            </span>
                          </div>
                          <div className="flex justify-between font-bold pt-1 border-t border-slate-100">
                            <span>Sisa Piutang:</span>
                            <span className="text-rose-600 font-extrabold">Rp {p.sisaPiutang.toLocaleString('id-ID')}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════════ */}
          {/* TAB 2: BUKU KAS MASUK (cash_inflows terhubung ke sb_payments)   */}
          {/* ═══════════════════════════════════════════════════════════════ */}
          {ledgerTab === 'kas-masuk' && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EAE2D4] shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#EAE2D4]">
                <div>
                  <h3 className="font-serif text-lg font-bold text-slate-900">
                    Buku Kas Masuk Riil (Sumber: Verifikasi Pembayaran Klien)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Otomatis mencatat pembayaran DP minimal Rp 1 Jt &amp; Pelunasan (baik Transfer BCA maupun Tunai Kasir Studio).
                  </p>
                </div>
                <span className="text-xs font-extrabold px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-900">
                  Total Terverifikasi: Rp {summary.realizedCashIn.toLocaleString('id-ID')}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs min-w-[780px]">
                  <thead>
                    <tr className="border-b border-[#EAE2D4] text-[11px] font-bold text-slate-400 uppercase bg-[#FAF8F5]">
                      <th className="py-3 px-4 rounded-l-xl">No Kwitansi &amp; Tgl</th>
                      <th className="py-3 px-4">Pesanan &amp; Klien</th>
                      <th className="py-3 px-4">Termin</th>
                      <th className="py-3 px-4">Metode Bayar</th>
                      <th className="py-3 px-4">Ref / Catatan</th>
                      <th className="py-3 px-4 text-right">Nominal (Rp)</th>
                      <th className="py-3 px-4 rounded-r-xl text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE2D4]">
                    {filteredInflows.map((ci) => (
                      <tr key={ci.id} className="hover:bg-[#FAF8F5] transition">
                        <td className="py-3.5 px-4">
                          <div className="font-mono font-bold text-slate-900">{ci.receiptNumber}</div>
                          <div className="text-[11px] text-slate-500">{ci.paymentDate}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-900">{ci.clientName}</div>
                          <div className="text-[11px] font-mono text-amber-800">
                            #{ci.bookingCode} • {ci.packageName}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-slate-700">{ci.jenisLabel}</td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              ci.isCash
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                            }`}
                          >
                            {ci.isCash ? <Banknote size={11} /> : <CreditCard size={11} />}
                            <span>{ci.paymentMethodLabel}</span>
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 max-w-xs truncate">{ci.referenceNo}</td>
                        <td className="py-3.5 px-4 text-right font-extrabold text-emerald-700">
                          + Rp {ci.amount.toLocaleString('id-ID')}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              ci.verificationStatus === 'VERIFIED'
                                ? 'bg-emerald-100 text-emerald-800'
                                : ci.verificationStatus === 'REJECTED'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-amber-100 text-amber-900'
                            }`}
                          >
                            {ci.verificationStatus}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════════ */}
          {/* TAB 3: BUKU KAS KELUAR & EXPENSE APPROVAL PEMILIK               */}
          {/* ═══════════════════════════════════════════════════════════════ */}
          {ledgerTab === 'kas-keluar' && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EAE2D4] shadow-sm space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#EAE2D4]">
                <div>
                  <h3 className="font-serif text-lg font-bold text-slate-900">
                    Buku Kas Keluar (HPP Acara vs OpEx) &amp; Persetujuan Biaya
                  </h3>
                  <p className="text-xs text-slate-500">
                    Verifikasi pengajuan biaya dari Admin Operasional. Hanya item berstatus APPROVED / PAID yang memotong laba.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { key: 'ALL', label: 'Semua' },
                    { key: 'PENDING', label: `Menunggu Approval (${summary.pendingExpenseCount})` },
                    { key: 'APPROVED', label: 'Disahkan' },
                    { key: 'REJECTED', label: 'Ditolak' },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setOutflowApprovalFilter(tab.key)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                        outflowApprovalFilter === tab.key
                          ? 'bg-[#0B1325] text-amber-300 border-[#0B1325]'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs min-w-[820px]">
                  <thead>
                    <tr className="border-b border-[#EAE2D4] text-[11px] font-bold text-slate-400 uppercase bg-[#FAF8F5]">
                      <th className="py-3 px-4 rounded-l-xl">Voucher &amp; Tanggal</th>
                      <th className="py-3 px-4">Tipe &amp; Pesanan</th>
                      <th className="py-3 px-4">Kategori &amp; Deskripsi</th>
                      <th className="py-3 px-4">Vendor / Penerima</th>
                      <th className="py-3 px-4 text-right">Nominal (Rp)</th>
                      <th className="py-3 px-4 text-center">Status</th>
                      <th className="py-3 px-4 rounded-r-xl text-center">Persetujuan Pemilik</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE2D4]">
                    {displayedOutflows.length === 0 ? (
                      <tr>
                        <td colSpan="7" className="py-10 text-center text-slate-400 italic">
                          Tidak ada data pengeluaran untuk filter ini.
                        </td>
                      </tr>
                    ) : (
                      displayedOutflows.map((o) => {
                        const isPendingApproval = ['SUBMITTED', 'DRAFT'].includes(o.approvalStatus);
                        const isApproved = ['APPROVED', 'PAID'].includes(o.approvalStatus);
                        return (
                          <tr key={o.id} className="hover:bg-[#FAF8F5] transition">
                            <td className="py-3.5 px-4">
                              <div className="font-mono font-bold text-slate-900">{o.voucherNumber}</div>
                              <div className="text-[11px] text-slate-500">{o.expenseDate}</div>
                            </td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`inline-block px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                                  o.costType === 'DIRECT_EVENT_COST'
                                    ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                    : 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                                }`}
                              >
                                {o.costType === 'DIRECT_EVENT_COST' ? 'HPP Acara' : 'OpEx Studio'}
                              </span>
                              <div className="font-mono text-[11px] font-bold text-slate-700 mt-1">
                                {o.bookingId ? `#${o.bookingId}` : 'UMUM'}
                              </div>
                            </td>
                            <td className="py-3.5 px-4 max-w-xs">
                              <div className="font-bold text-slate-900">
                                [{o.categoryCode}] {o.categoryName}
                              </div>
                              <p className="text-[11px] text-slate-600 mt-0.5">{o.description}</p>
                              {o.rejectionReason && (
                                <span className="text-[10px] text-rose-700 font-semibold block mt-1">
                                  Ditolak: "{o.rejectionReason}"
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="font-semibold text-slate-800">{o.vendorPayee}</div>
                              <span className="text-[10px] text-slate-400">{o.paymentMethod}</span>
                            </td>
                            <td className="py-3.5 px-4 text-right font-extrabold text-rose-700">
                              - Rp {Number(o.amount).toLocaleString('id-ID')}
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                  isApproved
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : o.approvalStatus === 'REJECTED'
                                    ? 'bg-rose-100 text-rose-800'
                                    : 'bg-amber-100 text-amber-900'
                                }`}
                              >
                                {o.approvalStatus}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              {isPendingApproval ? (
                                <div className="flex items-center justify-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateCashOutflowStatus(
                                        o.id,
                                        'APPROVED',
                                        'Disetujui oleh Pemilik Bridal',
                                        { role: 'owner', name: actorName }
                                      )
                                    }
                                    className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] flex items-center gap-1 shadow-xs"
                                  >
                                    <Check size={12} />
                                    <span>Setujui</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRejectModalItem(o);
                                      setRejectReasonInput('Nota tidak lengkap / nominal tidak sesuai');
                                    }}
                                    className="px-2.5 py-1.5 rounded-lg border border-rose-300 text-rose-700 hover:bg-rose-50 font-bold text-[11px] flex items-center gap-1"
                                  >
                                    <X size={12} />
                                    <span>Tolak</span>
                                  </button>
                                </div>
                              ) : (
                                <span className="text-[10px] text-slate-400">
                                  {o.approvedBy || '-'}
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════════ */}
          {/* TAB 4: ANALISIS PROFITABILITAS & MARGIN PER EVENT               */}
          {/* ═══════════════════════════════════════════════════════════════ */}
          {ledgerTab === 'profitabilitas' && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EAE2D4] shadow-sm space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EAE2D4]">
                <div>
                  <h3 className="font-serif text-lg font-bold text-slate-900">
                    Analisis Profitabilitas &amp; Margin Keuntungan per Event
                  </h3>
                  <p className="text-xs text-slate-500">
                    Perbandingan Nilai Kontrak Bersih, Estimasi HPP Standar Paket, HPP Aktual disahkan, dan Gross Margin (%) dengan batas aman minimum {minMarginPct}%.
                  </p>
                </div>
                <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-amber-100 text-amber-950">
                  Target Minimum Margin: {minMarginPct}%
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs min-w-[920px]">
                  <thead>
                    <tr className="border-b border-[#EAE2D4] text-[11px] font-bold text-slate-400 uppercase bg-[#FAF8F5]">
                      <th className="py-3 px-4 rounded-l-xl">Acara &amp; Pasangan</th>
                      <th className="py-3 px-4">Paket Utama</th>
                      <th className="py-3 px-4 text-right">Kontrak Bersih</th>
                      <th className="py-3 px-4 text-right">Kas Masuk Riil</th>
                      <th className="py-3 px-4 text-right">Est. HPP Standar</th>
                      <th className="py-3 px-4 text-right">HPP Aktual Sah</th>
                      <th className="py-3 px-4 text-right">Laba Kotor Event</th>
                      <th className="py-3 px-4 text-center">Gross Margin %</th>
                      <th className="py-3 px-4 rounded-r-xl text-center">Status Margin</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE2D4]">
                    {eventProfitability.map((ev) => {
                      const isRedAlert = ev.grossMarginPct < minMarginPct;
                      return (
                        <tr key={ev.bookingCode} className={`hover:bg-[#FAF8F5] transition ${isRedAlert ? 'bg-rose-50/40' : ''}`}>
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-slate-900">{ev.clientName}</div>
                            <div className="text-[11px] font-mono text-slate-500">
                              #{ev.bookingCode} • {ev.eventDate}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-slate-700">{ev.packageName}</td>
                          <td className="py-3.5 px-4 text-right font-bold text-slate-900">
                            Rp {ev.netContractAmount.toLocaleString('id-ID')}
                          </td>
                          <td className="py-3.5 px-4 text-right font-semibold text-emerald-700">
                            Rp {ev.realizedCashIn.toLocaleString('id-ID')}
                            {ev.remainingReceivable > 0 && (
                              <span className="block text-[10px] text-rose-600">
                                Sisa: Rp {ev.remainingReceivable.toLocaleString('id-ID')}
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right text-slate-600">
                            Rp {ev.estimatedHppCost.toLocaleString('id-ID')}
                          </td>
                          <td className="py-3.5 px-4 text-right font-bold text-rose-700">
                            Rp {ev.actualHppCost.toLocaleString('id-ID')}
                            {ev.actualHppCost > 0 && (
                              <span
                                className={`block text-[10px] ${
                                  ev.costVariance >= 0 ? 'text-emerald-700' : 'text-rose-600 font-bold'
                                }`}
                              >
                                {ev.costVariance >= 0
                                  ? `Hemat Rp ${ev.costVariance.toLocaleString('id-ID')}`
                                  : `Over Rp ${Math.abs(ev.costVariance).toLocaleString('id-ID')}`}
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right font-extrabold text-[#0B1325]">
                            Rp {ev.grossProfit.toLocaleString('id-ID')}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span
                              className={`px-2.5 py-1 rounded-xl font-black text-xs ${
                                isRedAlert
                                  ? 'bg-rose-600 text-white'
                                  : ev.grossMarginPct < minMarginPct + 5
                                  ? 'bg-amber-300 text-amber-950'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {ev.grossMarginPct}%
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            {isRedAlert ? (
                              <span className="text-[10px] font-extrabold text-rose-700 uppercase">
                                ⚠️ Di Bawah Target
                              </span>
                            ) : (
                              <span className="text-[10px] font-extrabold text-emerald-700 uppercase">
                                ✓ {ev.marginStatus}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════════ */}
          {/* TAB 5: PENGATURAN MARGIN MINIMUM & JEJAK AUDIT KEUANGAN         */}
          {/* ═══════════════════════════════════════════════════════════════ */}
          {ledgerTab === 'audit' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Pengaturan Target Margin & RBAC */}
              <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-[#EAE2D4] shadow-sm space-y-5">
                <div className="flex items-center space-x-2.5 border-b border-[#EAE2D4] pb-3">
                  <ShieldCheck className="w-5 h-5 text-amber-700" />
                  <div>
                    <h3 className="font-serif text-base font-bold text-slate-900">
                      Kebijakan Margin &amp; Hak Akses (RBAC)
                    </h3>
                    <span className="text-[11px] text-slate-500">Pengaturan eksklusif Pemilik Bridal</span>
                  </div>
                </div>

                <form onSubmit={handleSaveSettings} className="space-y-4 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Target Ambang Margin Minimum (%) *
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="95"
                      value={minMarginInput}
                      onChange={(e) => setMinMarginInput(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-extrabold text-slate-900 focus:ring-2 focus:ring-amber-400"
                    />
                    <span className="text-[10px] text-slate-500 mt-1 block">
                      Standar kesepakatan awal adalah <strong>35%</strong>. Jika negosiasi diskon Admin membuat margin turun di bawah angka ini, sistem memunculkan peringatan merah.
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-[#EAE2D4] flex items-start space-x-3">
                    <input
                      id="allowAdminMargin"
                      type="checkbox"
                      checked={allowAdminMarginInput}
                      onChange={(e) => setAllowAdminMarginInput(e.target.checked)}
                      className="mt-1 accent-[#0B1325]"
                    />
                    <label htmlFor="allowAdminMargin" className="cursor-pointer">
                      <span className="font-bold text-slate-900 block">
                        Izinkan Admin Melihat Proyeksi HPP &amp; Margin di Ruang Negosiasi
                      </span>
                      <span className="text-[10px] text-slate-500">
                        Jika dinonaktifkan, Admin hanya menerima sinyal warna Merah/Kuning tanpa melihat nominal laba rupiah internal.
                      </span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] font-extrabold shadow hover:brightness-105 transition"
                  >
                    Simpan Pengaturan Kebijakan
                  </button>
                </form>
              </div>

              {/* Log Audit Keuangan */}
              <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-[#EAE2D4] shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-[#EAE2D4] pb-3">
                  <div className="flex items-center space-x-2">
                    <History className="w-5 h-5 text-indigo-700" />
                    <h3 className="font-serif text-base font-bold text-slate-900">
                      Jejak Audit Keuangan (Anti-Manipulasi)
                    </h3>
                  </div>
                  <span className="text-[11px] font-bold text-slate-500">
                    {(financialAuditLogs || []).length} Aktivitas Tercatat
                  </span>
                </div>

                <div className="space-y-2.5 max-h-[400px] overflow-y-auto pr-1 text-xs">
                  {(financialAuditLogs || []).map((log) => (
                    <div key={log.id} className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-slate-200 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-[#0B1325] text-amber-300">
                          {log.actionType} • {log.tableName}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {log.createdAt ? new Date(log.createdAt).toLocaleString('id-ID') : ''}
                        </span>
                      </div>
                      <div className="font-bold text-slate-900">
                        Ref: {log.recordId} — <span className="font-medium text-slate-700">{log.reason}</span>
                      </div>
                      <div className="text-[10px] text-slate-500">
                        Oleh: <strong>{log.actorName}</strong> ({log.actorRole})
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* Modal Tambah Kas Keluar Pemilik (Langsung APPROVED)                 */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <ExpenseEntryModal
        isOpen={isExpenseModalOpen}
        onClose={() => setIsExpenseModalOpen(false)}
        bookings={bookings}
        expenseCategories={expenseCategories}
        onSubmit={addCashOutflow}
        actorRole="owner"
        actorName={actorName}
      />

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* Modal Penolakan Pengajuan Pengeluaran                               */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {rejectModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 border border-rose-200 shadow-2xl space-y-4 text-xs">
            <h3 className="font-serif text-lg font-bold text-slate-900">
              Tolak Pengajuan Biaya #{rejectModalItem.voucherNumber}
            </h3>
            <p className="text-slate-600">
              Nominal: <strong>Rp {Number(rejectModalItem.amount).toLocaleString('id-ID')}</strong> ({rejectModalItem.vendorPayee})
            </p>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Alasan Penolakan *</label>
              <textarea
                rows="2"
                value={rejectReasonInput}
                onChange={(e) => setRejectReasonInput(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-rose-400"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRejectModalItem(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 font-bold text-slate-700"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmRejectOutflow}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold shadow"
              >
                Konfirmasi Penolakan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* Modal Pilih Format Ekspor (.xlsx 4-Sheet ExcelJS vs PDF Print)      */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {showExportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full border border-[#EAE2D4] shadow-2xl p-6 sm:p-7 space-y-5">
            <div className="text-center space-y-1">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-100 flex items-center justify-center text-amber-700 mb-2">
                <Download size={22} />
              </div>
              <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">
                Ekspor Laporan Keuangan Resmi (v1.5)
              </p>
              <h3 className="font-serif text-lg font-bold text-slate-900">
                Pilih Format Ekspor Dokumen
              </h3>
              <p className="text-xs text-slate-500">
                Periode: <strong className="text-slate-800">{periodLabel}</strong>
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => handleDownloadReport('excel')}
                disabled={isExporting}
                className="p-4 rounded-2xl border-2 border-emerald-300 bg-emerald-50/70 hover:border-emerald-600 hover:shadow-md transition text-left space-y-2 group"
              >
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
                  <FileSpreadsheet size={18} />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-xs group-hover:text-emerald-800">
                    Microsoft Excel (.xlsx)
                  </h4>
                  <p className="text-[10px] text-slate-600 mt-0.5 leading-snug">
                    4 Sheet lengkap (P&amp;L, Kas Masuk, Kas Keluar, Profitabilitas Event) + rumus dinamis &amp; warna margin
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleDownloadReport('pdf')}
                disabled={isExporting}
                className="p-4 rounded-2xl border-2 border-rose-200 bg-rose-50/60 hover:border-rose-500 hover:shadow-md transition text-left space-y-2 group"
              >
                <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shadow-sm">
                  <FileText size={18} />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-xs group-hover:text-rose-700">
                    Dokumen PDF Resmi
                  </h4>
                  <p className="text-[10px] text-slate-600 mt-0.5 leading-snug">
                    Format cetak siap tanda tangan dengan ringkasan P&amp;L, tabel margin &amp; daftar piutang
                  </p>
                </div>
              </button>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setShowExportModal(false)}
                className="w-full py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50 transition"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
