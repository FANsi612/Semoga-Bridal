import React, { useState, useMemo } from 'react';
import { useBridal } from '../../context/BridalContext';
import { useAuth } from '../../context/AuthContext';
import ExpenseEntryModal from '../../components/Finance/ExpenseEntryModal';
import {
  Plus,
  Receipt,
  Banknote,
  CreditCard,
  Clock,
  CheckCircle2,
  XCircle,
  Send,
  FileText,
  Filter,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw
} from 'lucide-react';

/**
 * KelolaPengeluaran (Admin Operasional) — PRD v1.5 Sub-Modul B
 * Admin mencatat pengeluaran HPP Acara (terikat booking_id) dan OpEx Studio,
 * lalu mengajukan ke Pemilik (status SUBMITTED -> APPROVED/REJECTED).
 */
export default function KelolaPengeluaran() {
  const {
    bookings,
    cashOutflows,
    expenseCategories,
    getCashInflows,
    addCashOutflow,
    updateCashOutflowStatus,
    refreshFinancialLedger,
  } = useBridal();
  const { profile, isOwner } = useAuth();

  const [activeSubTab, setActiveSubTab] = useState('outflows'); // 'outflows' | 'inflows'
  const [filterType, setFilterType] = useState('ALL'); // 'ALL' | 'DIRECT_EVENT_COST' | 'OPERATIONAL_COST'
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);

  const actorRole = isOwner ? 'owner' : 'admin';
  const actorName = profile?.full_name || (isOwner ? 'Pemilik Semoga Bridal' : 'Admin Operasional');

  const cashInflows = useMemo(() => getCashInflows(bookings), [bookings, getCashInflows]);

  const filteredOutflows = useMemo(() => {
    return (cashOutflows || []).filter((o) => {
      if (filterType === 'ALL') return true;
      return o.costType === filterType;
    });
  }, [cashOutflows, filterType]);

  const stats = useMemo(() => {
    const approvedSum = (cashOutflows || [])
      .filter((o) => ['APPROVED', 'PAID'].includes(o.approvalStatus))
      .reduce((s, o) => s + Number(o.amount || 0), 0);
    const pendingCount = (cashOutflows || []).filter((o) =>
      ['SUBMITTED', 'DRAFT'].includes(o.approvalStatus)
    ).length;
    const verifiedInSum = cashInflows
      .filter((ci) => ci.verificationStatus === 'VERIFIED')
      .reduce((s, ci) => s + Number(ci.amount || 0), 0);
    return { approvedSum, pendingCount, verifiedInSum };
  }, [cashOutflows, cashInflows]);

  const renderApprovalBadge = (status) => {
    switch (status) {
      case 'APPROVED':
      case 'PAID':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3" />
            <span>{status}</span>
          </span>
        );
      case 'REJECTED':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
            <XCircle className="w-3 h-3" />
            <span>DITOLAK</span>
          </span>
        );
      case 'DRAFT':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-300">
            <FileText className="w-3 h-3" />
            <span>DRAFT</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
            <Clock className="w-3 h-3" />
            <span>MENUNGGU PEMILIK</span>
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Banner */}
      <div className="bg-gradient-to-r from-[#0B1325] via-[#162A45] to-[#1B2D50] text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-[#2B3B5C] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-amber-300 text-xs uppercase font-bold tracking-widest mb-1">
            <Receipt className="w-4 h-4" />
            <span>Kas Keluar &amp; Operasional Admin</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white">
            Pencatatan Kas Keluar (BKK) & Arus Kas Harian
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl leading-relaxed">
            Catat pengeluaran langsung acara pernikahan (HPP Vendor, Dekorasi, Souvenir, Laundry) maupun biaya rutin studio (OpEx). Pengeluaran dari Admin diverifikasi oleh Pemilik Bridal sebelum mengesahkan laba.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={refreshFinancialLedger}
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/20 transition flex items-center space-x-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sinkronkan</span>
          </button>

          <button
            type="button"
            onClick={() => setIsExpenseModalOpen(true)}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] font-extrabold text-xs shadow-lg hover:brightness-105 transition flex items-center space-x-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>+ Catat Kas Keluar (BKK)</span>
          </button>
        </div>
      </div>

      {/* Ringkasan Operasional Kas (Non-Margin) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-white border border-[#EAE2D4] shadow-sm">
          <span className="text-[10px] uppercase font-bold text-emerald-700 tracking-wider block">
            Kas Masuk Terverifikasi (Buku Kas Masuk)
          </span>
          <div className="text-xl sm:text-2xl font-serif font-extrabold text-emerald-800 mt-1 flex items-center space-x-2">
            <ArrowUpRight className="w-5 h-5" />
            <span>Rp {stats.verifiedInSum.toLocaleString('id-ID')}</span>
          </div>
          <span className="text-[11px] text-slate-500 mt-0.5 block">Otomatis dari verifikasi DP & Pelunasan</span>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-[#EAE2D4] shadow-sm">
          <span className="text-[10px] uppercase font-bold text-rose-700 tracking-wider block">
            Kas Keluar Disahkan (APPROVED / PAID)
          </span>
          <div className="text-xl sm:text-2xl font-serif font-extrabold text-rose-700 mt-1 flex items-center space-x-2">
            <ArrowDownRight className="w-5 h-5" />
            <span>Rp {stats.approvedSum.toLocaleString('id-ID')}</span>
          </div>
          <span className="text-[11px] text-slate-500 mt-0.5 block">Total biaya HPP event & operasional sah</span>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-[#EAE2D4] shadow-sm">
          <span className="text-[10px] uppercase font-bold text-amber-700 tracking-wider block">
            Menunggu Persetujuan Pemilik
          </span>
          <div className="text-xl sm:text-2xl font-serif font-extrabold text-amber-800 mt-1">
            {stats.pendingCount} Pengajuan Nota
          </div>
          <span className="text-[11px] text-slate-500 mt-0.5 block">Status DRAFT / SUBMITTED</span>
        </div>
      </div>

      {/* Main Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EAE2D4] shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#EAE2D4] pb-4">
          <div className="flex items-center space-x-2 bg-slate-100 p-1 rounded-2xl border border-slate-200 text-xs font-bold">
            <button
              type="button"
              onClick={() => setActiveSubTab('outflows')}
              className={`px-4 py-2 rounded-xl transition ${
                activeSubTab === 'outflows'
                  ? 'bg-[#0B1325] text-amber-300 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Buku Kas Keluar ({cashOutflows.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('inflows')}
              className={`px-4 py-2 rounded-xl transition ${
                activeSubTab === 'inflows'
                  ? 'bg-[#0B1325] text-amber-300 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Buku Kas Masuk Riil ({cashInflows.length})
            </button>
          </div>

          {activeSubTab === 'outflows' && (
            <div className="flex items-center space-x-1.5 text-xs">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              {['ALL', 'DIRECT_EVENT_COST', 'OPERATIONAL_COST'].map((ft) => (
                <button
                  key={ft}
                  type="button"
                  onClick={() => setFilterType(ft)}
                  className={`px-3 py-1.5 rounded-xl font-bold transition ${
                    filterType === ft
                      ? 'bg-amber-100 text-amber-950 border border-amber-300'
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  {ft === 'ALL' ? 'Semua' : ft === 'DIRECT_EVENT_COST' ? 'HPP Acara' : 'OpEx Studio'}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* SUB-TAB 1: BUKU KAS KELUAR */}
        {activeSubTab === 'outflows' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs min-w-[780px]">
              <thead>
                <tr className="border-b border-[#EAE2D4] text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-[#FAF8F5]">
                  <th className="py-3 px-4 rounded-l-xl">Voucher & Tanggal</th>
                  <th className="py-3 px-4">Jalur & Kode Booking</th>
                  <th className="py-3 px-4">Kategori & Deskripsi</th>
                  <th className="py-3 px-4">Penerima / Vendor</th>
                  <th className="py-3 px-4 text-right">Nominal (Rp)</th>
                  <th className="py-3 px-4 text-center">Status Approval</th>
                  <th className="py-3 px-4 rounded-r-xl text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE2D4]">
                {filteredOutflows.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-10 text-center text-slate-400 italic">
                      Belum ada catatan kas keluar pada kategori ini. Klik "+ Catat Kas Keluar (BKK)" untuk menambahkan.
                    </td>
                  </tr>
                ) : (
                  filteredOutflows.map((o) => (
                    <tr key={o.id} className="hover:bg-[#FAF8F5] transition">
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-bold text-slate-900">{o.voucherNumber}</div>
                        <div className="text-[11px] text-slate-500">{o.expenseDate}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${
                            o.costType === 'DIRECT_EVENT_COST'
                              ? 'bg-amber-100 text-amber-900 border border-amber-300'
                              : 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                          }`}
                        >
                          {o.costType === 'DIRECT_EVENT_COST' ? 'HPP Acara' : 'OpEx Studio'}
                        </span>
                        <div className="font-mono text-[11px] font-bold text-slate-700 mt-1">
                          {o.bookingId ? `#${o.bookingId}` : 'UMUM (Studio)'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="font-bold text-slate-900">
                          [{o.categoryCode}] {o.categoryName}
                        </div>
                        <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">{o.description}</p>
                        {o.approvalStatus === 'REJECTED' && o.rejectionReason && (
                          <span className="text-[10px] text-rose-700 font-semibold block mt-1">
                            Alasan Penolakan: "{o.rejectionReason}"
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
                      <td className="py-3.5 px-4 text-center">{renderApprovalBadge(o.approvalStatus)}</td>
                      <td className="py-3.5 px-4 text-center">
                        {o.approvalStatus === 'DRAFT' ? (
                          <button
                            type="button"
                            onClick={() => updateCashOutflowStatus(o.id, 'SUBMITTED', 'Diajukan admin untuk persetujuan pemilik', { role: actorRole, name: actorName })}
                            className="px-3 py-1.5 rounded-xl bg-[#0B1325] text-amber-300 text-[11px] font-bold hover:bg-[#162A45] transition inline-flex items-center space-x-1"
                          >
                            <Send className="w-3 h-3" />
                            <span>Ajukan</span>
                          </button>
                        ) : (
                          <span className="text-[10px] text-slate-400">
                            {o.approvedBy ? `Oleh: ${o.approvedBy}` : 'Menunggu Review'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* SUB-TAB 2: BUKU KAS MASUK RIIL */}
        {activeSubTab === 'inflows' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs min-w-[740px]">
              <thead>
                <tr className="border-b border-[#EAE2D4] text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-[#FAF8F5]">
                  <th className="py-3 px-4 rounded-l-xl">Tanggal & Kwitansi</th>
                  <th className="py-3 px-4">Kode Booking & Klien</th>
                  <th className="py-3 px-4">Jenis Termin</th>
                  <th className="py-3 px-4">Metode Bayar</th>
                  <th className="py-3 px-4 text-right">Nominal (Rp)</th>
                  <th className="py-3 px-4 rounded-r-xl text-center">Status Verifikasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE2D4]">
                {cashInflows.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-10 text-center text-slate-400 italic">
                      Belum ada transaksi pembayaran klien masuk.
                    </td>
                  </tr>
                ) : (
                  cashInflows.map((ci) => (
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
                          className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            ci.isCash
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                          }`}
                        >
                          {ci.isCash ? <Banknote className="w-3 h-3" /> : <CreditCard className="w-3 h-3" />}
                          <span>{ci.paymentMethodLabel}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-extrabold text-emerald-700">
                        + Rp {Number(ci.amount).toLocaleString('id-ID')}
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
                          {ci.statusLabel}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Tambah Kas Keluar */}
      <ExpenseEntryModal
        isOpen={isExpenseModalOpen}
        onClose={() => setIsExpenseModalOpen(false)}
        bookings={bookings}
        expenseCategories={expenseCategories}
        onSubmit={addCashOutflow}
        actorRole={actorRole}
        actorName={actorName}
      />
    </div>
  );
}
