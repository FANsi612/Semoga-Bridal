import React, { useState, useEffect } from 'react';
import { useBridal } from '../../context/BridalContext';
import {
  Eye,
  Edit,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  FileText,
  AlertCircle,
  X,
  CreditCard,
  Building,
  Printer,
  Sparkles,
  Check,
  AlertTriangle,
  RotateCcw,
  Banknote,
  Download,
  ZoomIn,
  ZoomOut,
  RotateCw,
  Maximize2,
  ExternalLink,
  Image as ImageIcon
} from 'lucide-react';
import StatusBadge from '../../components/Shared/StatusBadge';

/**
 * Komponen VerifikasiPembayaran (Admin)
 * Diimplementasikan berdasarkan Activity Diagram UC-04: PEMBAYARAN & VERIFIKASI
 * Swimlanes: Pelanggan -> Sistem -> Admin
 */
export default function VerifikasiPembayaran({ onNavigateTab }) {
  const { bookings, verifyPayment, showToast } = useBridal();

  // Active filter tab: 'menunggu' | 'lunas' | 'semua'
  const [filterTab, setFilterTab] = useState('menunggu');

  // Modal inspection & verification state
  const [activeProofModal, setActiveProofModal] = useState(null);

  // Rejection modal state (Decision: Pembayaran valid? -> [Tidak])
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [paymentToReject, setPaymentToReject] = useState(null);
  const [rejectReason, setRejectReason] = useState('Nominal transfer tidak sesuai dengan mutasi rekening');

  // Digital Receipt modal state (Node: Generate bukti pembayaran digital)
  const [generatedReceipt, setGeneratedReceipt] = useState(null);

  // Lightbox Modal state (Perbesar gambar bukti pembayaran & zoom/rotate)
  const [lightboxProof, setLightboxProof] = useState(null); // { url, pay, booking }
  const [zoomScale, setZoomScale] = useState(1);
  const [rotation, setRotation] = useState(0);

  const openLightbox = (url, pay, booking) => {
    if (!url || url === 'CASH_PAYMENT') return;
    setLightboxProof({ url, pay, booking });
    setZoomScale(1);
    setRotation(0);
  };

  const closeLightbox = () => {
    setLightboxProof(null);
    setZoomScale(1);
    setRotation(0);
  };

  // Handler Download Bukti Transfer Pelanggan (UC-04 Admin Download)
  const handleDownloadProof = async (url, paymentInfo = {}) => {
    if (!url || url === 'CASH_PAYMENT') return;
    try {
      showToast?.('Mengunduh berkas bukti pembayaran...', 'info');
      const clientSanitized = (paymentInfo.namaKlien || 'klien').replace(/[^a-zA-Z0-9]/g, '_');
      const payId = paymentInfo.id || Date.now();
      const filename = `Bukti_Transfer_${clientSanitized}_${payId}.jpg`;

      const res = await fetch(url);
      const blob = await res.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
      showToast?.('Bukti pembayaran berhasil diunduh ke komputer!', 'success');
    } catch (err) {
      const link = document.createElement('a');
      link.href = url;
      link.download = `Bukti_Transfer_${paymentInfo.id || 'struk'}.jpg`;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast?.('Membuka unduhan bukti transfer...', 'info');
    }
  };

  // Keyboard shortcut: Esc to close Lightbox modal
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && lightboxProof) {
        closeLightbox();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxProof]);

  // Filter list
  const pendingCount = bookings.reduce((acc, b) => {
    const pend = (b.pembayaran || []).filter((p) => p.status === 'Menunggu Verifikasi Admin').length;
    return acc + pend;
  }, 0);

  const filteredBookings = bookings.filter((b) => {
    const hasPending = (b.pembayaran || []).some((p) => p.status === 'Menunggu Verifikasi Admin');
    const isLunas = (b.totalSudahDibayar || 0) >= (b.totalBiaya || 0);

    if (filterTab === 'menunggu') return hasPending;
    if (filterTab === 'lunas') return isLunas;
    return true;
  });

  // Handler Decision [Ya]: Konfirmasi Pembayaran
  const handleApprovePayment = async (booking, payment) => {
    await verifyPayment(booking.id, payment.id, true);

    const isLunasAfter = (booking.totalSudahDibayar || 0) + payment.nominal >= (booking.totalBiaya || 0);
    const isCashPay =
      payment.isCash ||
      payment.metodePembayaran === 'cash' ||
      payment.buktiUrl === 'CASH_PAYMENT' ||
      (payment.catatan && payment.catatan.toLowerCase().includes('tunai'));

    // Node: Generate bukti pembayaran digital
    setGeneratedReceipt({
      nomorKwitansi: `KWT-${payment.id.replace('PAY-', '')}`,
      tanggalTerbit: new Date().toISOString().split('T')[0],
      namaKlien: booking.namaKlien,
      bookingId: booking.id,
      namaPaket: booking.namaPaket,
      nominal: payment.nominal,
      jenis: payment.jenis,
      metodePembayaran: isCashPay ? 'Tunai / Cash di Kasir Studio' : 'Transfer Bank BCA',
      sisaPiutang: Math.max(0, (booking.totalBiaya || 0) - ((booking.totalSudahDibayar || 0) + payment.nominal)),
      statusLunas: isLunasAfter,
      stempel: isLunasAfter ? 'LUNAS' : 'DP TERVERIFIKASI'
    });

    setActiveProofModal(null);
  };

  // Handler Decision [Tidak]: Menolak Pembayaran
  const handleConfirmRejection = async () => {
    if (!activeProofModal || !paymentToReject) return;
    await verifyPayment(activeProofModal.id, paymentToReject.id, false, rejectReason);
    setIsRejectModalOpen(false);
    setPaymentToReject(null);
    setActiveProofModal(null);
  };

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Top Banner (Mockup Gambar 2.21) */}
      <div className="bg-gradient-to-r from-[#0B1325] via-[#162A45] to-[#1B2D50] text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-[#2B3B5C] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-amber-300 text-xs uppercase font-bold tracking-widest mb-1">
            <Sparkles className="w-4 h-4" />
            <span>Verifikasi Pembayaran &amp; Pencatatan Piutang</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white">
            Verifikasi Pembayaran & Kas Masuk
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
            Admin • Semoga Bridal Kupang — Cek kecocokan mutasi bank (nominal, rekening, tanggal), konfirmasi pelunasan, catat sisa piutang konsumen, dan terbitkan kwitansi digital resmi.
          </p>
        </div>

        <button
          onClick={() => onNavigateTab && onNavigateTab('negosiasi')}
          className="self-start md:self-auto flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-white/10 text-white font-bold text-xs hover:bg-white/20 transition border border-white/20"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Negosiasi</span>
        </button>
      </div>

      {/* ADMIN NOTIFICATION BANNER (Node: Menerima notifikasi pembayaran) */}
      {pendingCount > 0 && (
        <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 border-2 border-amber-300 text-amber-950 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md animate-fade-in">
          <div className="flex items-start space-x-3">
            <div className="w-10 h-10 rounded-xl bg-amber-200 text-amber-800 flex items-center justify-center shrink-0 mt-0.5">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-900">
                🔔 Notifikasi Pembayaran: {pendingCount} Pembayaran Menunggu Verifikasi
              </h4>
              <p className="text-xs text-amber-800/90 mt-0.5">
                Pelanggan telah mengunggah struk transfer bank. Cocokkan nominal dan nama pengirim dengan mutasi rekening BCA Semoga Bridal.
              </p>
            </div>
          </div>

          <button
            onClick={() => setFilterTab('menunggu')}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-xs shadow transition shrink-0"
          >
            Tampilkan Yang Menunggu
          </button>
        </div>
      )}

      {/* Main Table Card (Mockup Gambar 2.21) */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EAE2D4] shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#EAE2D4] pb-4">
          <div>
            <h2 className="text-lg font-serif font-bold text-slate-900">
              Daftar Verifikasi Transaksi Masuk
            </h2>
            <p className="text-xs text-slate-500">
              Periksa kecocokan struk transfer, konfirmasi pembayaran sah, atau tolak berkas yang tidak sesuai
            </p>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center p-1 rounded-2xl bg-slate-100 border border-slate-200 text-xs">
            <button
              type="button"
              onClick={() => setFilterTab('menunggu')}
              className={`px-3.5 py-1.5 rounded-xl font-bold transition ${
                filterTab === 'menunggu'
                  ? 'bg-amber-400 text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Menunggu Verifikasi ({pendingCount})
            </button>
            <button
              type="button"
              onClick={() => setFilterTab('lunas')}
              className={`px-3.5 py-1.5 rounded-xl font-bold transition ${
                filterTab === 'lunas'
                  ? 'bg-[#0B1325] text-amber-300 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sudah Lunas
            </button>
            <button
              type="button"
              onClick={() => setFilterTab('semua')}
              className={`px-3.5 py-1.5 rounded-xl font-bold transition ${
                filterTab === 'semua'
                  ? 'bg-[#0B1325] text-amber-300 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua ({bookings.length})
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#EAE2D4] text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-[#FAF8F5]">
                <th className="py-3 px-4 rounded-l-xl">Nama Klien & ID</th>
                <th className="py-3 px-4">Tanggal Acara</th>
                <th className="py-3 px-4">Paket Acara</th>
                <th className="py-3 px-4">Total Biaya</th>
                <th className="py-3 px-4">Sudah Dibayar</th>
                <th className="py-3 px-4 text-center">Sisa Piutang</th>
                <th className="py-3 px-4 text-center">Status Pembayaran</th>
                <th className="py-3 px-4 rounded-r-xl text-center">Aksi Verifikasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE2D4]">
              {filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-8 text-center text-slate-400 italic">
                    Tidak ada transaksi dalam kategori ini.
                  </td>
                </tr>
              ) : (
                filteredBookings.map((booking) => {
                  const isLunas = (booking.totalSudahDibayar || 0) >= (booking.totalBiaya || 0);
                  const hasPending = (booking.pembayaran || []).some(
                    (p) => p.status === 'Menunggu Verifikasi Admin'
                  );
                  const sisaPiutang = Math.max(0, (booking.totalBiaya || 0) - (booking.totalSudahDibayar || 0));

                  return (
                    <tr key={booking.id} className="text-slate-800 hover:bg-[#FCF8EE]/60 transition">
                      <td className="py-4 px-4 font-bold text-slate-900">
                        <div>{booking.namaKlien}</div>
                        <span className="text-[10px] text-slate-400 font-mono">#{booking.id}</span>
                      </td>
                      <td className="py-4 px-4">{booking.tanggalAcara}</td>
                      <td className="py-4 px-4 font-medium text-slate-700">
                        <div>{booking.namaPaket}</div>
                        <div className="mt-1">
                          {booking.skemaPembayaran === 'lunas' ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              ✨ Langsung Lunas
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                              💳 Cicil / DP
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-4 font-bold text-slate-900">
                        Rp {(booking.totalBiaya || 0).toLocaleString('id-ID')}
                      </td>
                      <td className="py-4 px-4 font-extrabold text-emerald-700">
                        Rp {(booking.totalSudahDibayar || 0).toLocaleString('id-ID')}
                      </td>
                      <td className="py-4 px-4 text-center font-bold text-rose-700">
                        Rp {sisaPiutang.toLocaleString('id-ID')}
                      </td>
                      <td className="py-4 px-4 text-center">
                        <span
                          className={`px-3 py-1 rounded-full text-[11px] font-bold ${
                            isLunas
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : hasPending
                              ? 'bg-amber-100 text-amber-900 border border-amber-300 animate-pulse'
                              : 'bg-slate-100 text-slate-700 border border-slate-200'
                          }`}
                        >
                          {isLunas ? 'Lunas' : hasPending ? 'Ada Bukti Masuk' : 'Sebagian Terbayar'}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => setActiveProofModal(booking)}
                          className={`px-3.5 py-1.5 rounded-xl font-bold text-xs shadow-xs transition flex items-center justify-center space-x-1.5 mx-auto ${
                            hasPending
                              ? 'bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold shadow-sm'
                              : 'bg-[#0B1325] text-amber-300 hover:bg-[#162A45]'
                          }`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{hasPending ? 'Verifikasi Bukti' : 'Lihat Struk'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: Memverifikasi kesesuaian bukti & Decision: Pembayaran valid? */}
      {activeProofModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full p-6 sm:p-8 border border-[#EAE2D4] space-y-6 max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#EAE2D4] pb-4">
              <div>
                <div className="flex items-center space-x-2 text-amber-700 text-[10px] uppercase font-bold tracking-widest mb-1">
                  <span>Pemeriksaan Kesesuaian Bukti Pembayaran</span>
                </div>
                <h3 className="font-serif text-lg font-bold text-slate-900">
                  Verifikasi Pembayaran #{activeProofModal.id}
                </h3>
                <p className="text-xs text-slate-500">
                  Klien: <strong>{activeProofModal.namaKlien}</strong> ({activeProofModal.namaPaket}) • Tanggal Acara: {activeProofModal.tanggalAcara}
                </p>
              </div>
              <button
                onClick={() => setActiveProofModal(null)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Financial Summary */}
            <div className="grid grid-cols-3 gap-3 p-4 bg-[#FAF8F5] rounded-2xl border border-[#EAE2D4] text-center text-xs">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Total Tagihan</span>
                <span className="font-bold text-slate-900 mt-1 block">
                  Rp {(activeProofModal.totalBiaya || 0).toLocaleString('id-ID')}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Sudah Terverifikasi</span>
                <span className="font-bold text-emerald-700 mt-1 block">
                  Rp {(activeProofModal.totalSudahDibayar || 0).toLocaleString('id-ID')}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Sisa Piutang</span>
                <span className="font-bold text-rose-700 mt-1 block">
                  Rp {Math.max(0, (activeProofModal.totalBiaya || 0) - (activeProofModal.totalSudahDibayar || 0)).toLocaleString('id-ID')}
                </span>
              </div>
            </div>

            {/* Scheme Information Banner */}
            <div className={`p-4 rounded-2xl border text-xs flex items-start space-x-3 ${
              activeProofModal.skemaPembayaran === 'lunas'
                ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                : 'bg-amber-50/70 border-amber-200 text-amber-950'
            }`}>
              <div className={`p-2 rounded-xl shrink-0 ${
                activeProofModal.skemaPembayaran === 'lunas' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
              }`}>
                {activeProofModal.skemaPembayaran === 'lunas' ? <Sparkles className="w-4 h-4" /> : <CreditCard className="w-4 h-4" />}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold">
                    {activeProofModal.skemaPembayaran === 'lunas'
                      ? 'Skema Pembayaran: Langsung Pelunasan (100% Lunas)'
                      : 'Skema Pembayaran: Bertahap / DP (Cicil)'}
                  </span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                    activeProofModal.skemaPembayaran === 'lunas'
                      ? 'bg-emerald-200/80 text-emerald-800'
                      : 'bg-amber-200/80 text-amber-800'
                  }`}>
                    {activeProofModal.skemaPembayaran === 'lunas' ? '1x Bayar Lunas' : 'DP + Pelunasan'}
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                  {activeProofModal.skemaPembayaran === 'lunas'
                    ? 'Pelanggan memilih langsung membayar lunas tanpa DP. Begitu diverifikasi sah, status pesanan otomatis menjadi Lunas 100% dan langsung siap lanjut ke Tahap 5 (Persiapan).'
                    : `Pelanggan memilih pembayaran bertahap. Ketentuan DP awal minimal Rp 1.000.000. Sisa tagihan wajib dilunasi maksimal H-3 acara.`}
                </p>
              </div>
            </div>

            {/* List Bukti Transfer */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-slate-700">
                Bukti Transfer Pelanggan yang Terlampir:
              </h4>

              {(activeProofModal.pembayaran || []).length === 0 ? (
                <div className="p-6 text-center text-slate-400 italic bg-[#FAF8F5] rounded-2xl border border-slate-200">
                  Belum ada bukti transfer yang diunggah oleh pelanggan.
                </div>
              ) : (
                activeProofModal.pembayaran.map((pay) => {
                  const isPending = pay.status === 'Menunggu Verifikasi Admin';
                  const isValid = pay.status === 'Valid';
                  const isRejected = pay.status?.includes('Ditolak');
                  const isCashPay =
                    pay.isCash ||
                    pay.metodePembayaran === 'cash' ||
                    pay.buktiUrl === 'CASH_PAYMENT' ||
                    (pay.catatan && pay.catatan.toLowerCase().includes('tunai'));

                  return (
                    <div
                      key={pay.id}
                      className={`p-4 rounded-2xl border transition ${
                        isPending
                          ? 'border-amber-300 bg-amber-50/60 shadow-xs'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        <div className="flex flex-col sm:flex-row items-start gap-4 flex-1">
                          {isCashPay ? (
                            <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl bg-emerald-100 border-2 border-emerald-300 flex flex-col items-center justify-center text-emerald-800 shrink-0 shadow-xs">
                              <Banknote className="w-8 h-8" />
                              <span className="text-[9px] font-black uppercase mt-1">TUNAI / CASH</span>
                              <span className="text-[8px] text-emerald-600 mt-0.5">Tanpa Berkas Foto</span>
                            </div>
                          ) : (
                            <div className="flex flex-col items-center gap-1.5 shrink-0">
                              <div
                                onClick={() => openLightbox(pay.buktiUrl, pay, activeProofModal)}
                                className="group relative block shrink-0 cursor-pointer overflow-hidden rounded-2xl border-2 border-amber-300/80 shadow-sm hover:shadow-md transition bg-slate-900"
                                title="Klik untuk membuka gambar ukuran besar"
                              >
                                <img
                                  src={pay.buktiUrl}
                                  alt="Struk Transfer"
                                  className="w-28 h-28 sm:w-32 sm:h-32 object-cover rounded-2xl group-hover:scale-105 group-hover:opacity-85 transition duration-200 bg-white"
                                />
                                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition duration-200 text-white p-1 text-center">
                                  <ZoomIn className="w-6 h-6 mb-1 text-amber-300 drop-shadow" />
                                  <span className="text-[10px] font-bold leading-tight">Perbesar Ukuran</span>
                                </div>
                              </div>

                              {/* Tombol Cepat: Perbesar & Unduh */}
                              <div className="flex items-center gap-1 w-full max-w-[128px]">
                                <button
                                  type="button"
                                  onClick={() => openLightbox(pay.buktiUrl, pay, activeProofModal)}
                                  className="flex-1 py-1 px-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 text-[10px] font-bold transition flex items-center justify-center gap-1 border border-amber-200 shadow-2xs"
                                  title="Lihat ukuran penuh & zoom detail struk"
                                >
                                  <ZoomIn className="w-3 h-3 text-amber-600" />
                                  <span>Perbesar</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDownloadProof(pay.buktiUrl, { namaKlien: activeProofModal.namaKlien, id: pay.id })}
                                  className="flex-1 py-1 px-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-[10px] font-bold transition flex items-center justify-center gap-1 border border-emerald-200 shadow-2xs"
                                  title="Unduh berkas bukti transfer ke komputer"
                                >
                                  <Download className="w-3 h-3 text-emerald-600" />
                                  <span>Unduh</span>
                                </button>
                              </div>
                            </div>
                          )}

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center space-x-2">
                              <span className="font-bold text-slate-900 text-xs">{pay.jenis}</span>
                              <span className="text-[10px] font-mono text-slate-400">#{pay.id}</span>
                              <span
                                className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                                  isCashPay
                                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                    : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                                }`}
                              >
                                {isCashPay ? '💵 Setoran Tunai di Studio' : '💳 Transfer Bank BCA'}
                              </span>
                            </div>
                            <div className="text-sm font-extrabold text-amber-800 mt-0.5">
                              Rp {pay.nominal?.toLocaleString('id-ID')}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              Tanggal: {pay.tanggal} • Catatan: "{pay.catatan}"
                            </div>
                            <div className="mt-1">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                  isValid
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : isRejected
                                    ? 'bg-rose-100 text-rose-800'
                                    : 'bg-amber-100 text-amber-900'
                                }`}
                              >
                                {pay.status}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* DECISION NODE: Pembayaran Valid? [Ya] vs [Tidak] */}
                        {isPending && (
                          <div className="flex sm:flex-col gap-2 shrink-0">
                            {/* Branch [Ya]: Konfirmasi Pembayaran */}
                            <button
                              type="button"
                              onClick={() => handleApprovePayment(activeProofModal, pay)}
                              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow transition flex items-center justify-center space-x-1"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>{isCashPay ? 'Terima Kas Fisik' : 'Konfirmasi Sah'}</span>
                            </button>

                            {/* Branch [Tidak]: Menolak Pembayaran */}
                            <button
                              type="button"
                              onClick={() => {
                                setPaymentToReject(pay);
                                setIsRejectModalOpen(true);
                              }}
                              className="px-4 py-1.5 rounded-xl border border-rose-300 text-rose-700 hover:bg-rose-50 font-bold text-xs transition flex items-center justify-center space-x-1"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Tolak</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="pt-4 border-t border-[#EAE2D4] flex justify-end">
              <button
                type="button"
                onClick={() => setActiveProofModal(null)}
                className="px-6 py-2.5 rounded-xl bg-slate-800 text-white text-xs font-bold hover:bg-slate-900 transition"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PENOLAKAN PEMBAYARAN (Branch [Tidak]: Menolak Pembayaran) */}
      {isRejectModalOpen && paymentToReject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 sm:p-7 border border-rose-300 space-y-4">
            <div className="flex items-center space-x-3 text-rose-700">
              <div className="w-10 h-10 rounded-xl bg-rose-100 flex items-center justify-center font-bold">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-rose-600 block">
                  Tolak Pembayaran
                </span>
                <h3 className="font-serif text-lg font-bold text-slate-900">
                  Tolak Pembayaran #{paymentToReject.id}
                </h3>
              </div>
            </div>

            <p className="text-xs text-slate-600">
              Status pesanan akan dikembalikan ke <strong>"Menunggu Pembayaran"</strong> dan pelanggan akan menerima notifikasi penolakan beserta alasan di bawah ini:
            </p>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Alasan Penolakan:
              </label>
              <textarea
                rows="2"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-800 focus:ring-2 focus:ring-rose-400"
              />
            </div>

            <div className="pt-2 flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setIsRejectModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmRejection}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow"
              >
                Konfirmasi Penolakan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL KWITANSI DIGITAL RESMI ADMIN (Node: Generate bukti pembayaran digital) */}
      {generatedReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 sm:p-8 border border-[#EAE2D4] space-y-6">
            <div className="flex items-center justify-between border-b border-[#EAE2D4] pb-4">
              <div>
                <span className="text-[10px] uppercase font-bold text-emerald-700 tracking-widest block">
                  Bukti Pembayaran Digital Sah
                </span>
                <h3 className="font-serif text-xl font-bold text-slate-900 mt-0.5">
                  KWITANSI RESMI SEMOGA BRIDAL
                </h3>
              </div>
              <button
                onClick={() => setGeneratedReceipt(null)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 rounded-2xl bg-[#FAF8F5] border border-[#EAE2D4] space-y-3.5 text-xs">
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Nomor Kwitansi:</span>
                <span className="font-mono font-bold text-slate-900">{generatedReceipt.nomorKwitansi}</span>
              </div>

              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Diterima Dari Klien:</span>
                <span className="font-bold text-slate-900">{generatedReceipt.namaKlien}</span>
              </div>

              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Pesanan / Acara:</span>
                <span className="font-semibold text-slate-800">
                  #{generatedReceipt.bookingId} — {generatedReceipt.namaPaket}
                </span>
              </div>

              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Untuk Pembayaran:</span>
                <span className="font-bold text-slate-800">{generatedReceipt.jenis}</span>
              </div>

              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Metode Pembayaran:</span>
                <span className="font-bold text-slate-800">{generatedReceipt.metodePembayaran || 'Tunai / Transfer'}</span>
              </div>

              <div className="pt-2 flex justify-between items-baseline">
                <span className="text-xs font-bold text-slate-700">Nominal Disahkan:</span>
                <span className="text-xl font-serif font-extrabold text-emerald-800">
                  Rp {generatedReceipt.nominal.toLocaleString('id-ID')}
                </span>
              </div>

              {/* Sisa Piutang Status */}
              <div className="p-3 bg-white rounded-xl border border-slate-200 flex justify-between items-center">
                <span className="text-slate-600 font-medium">Status Sisa Piutang:</span>
                <span className="font-bold text-slate-900">
                  {generatedReceipt.statusLunas
                    ? 'Rp 0 (LUNAS)'
                    : `Rp ${generatedReceipt.sisaPiutang.toLocaleString('id-ID')} (Dicatat Piutang)`}
                </span>
              </div>

              {/* Official Stamp */}
              <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 block">Diverifikasi & Diterbitkan:</span>
                  <span className="font-bold text-slate-800">Admin Semoga Bridal Kupang</span>
                </div>
                <div className="px-3.5 py-1 rounded-lg border-2 border-emerald-600 text-emerald-700 font-black text-[11px] uppercase tracking-wider rotate-[-2deg]">
                  ✓ {generatedReceipt.stempel}
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end space-x-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-5 py-2.5 rounded-xl bg-[#0B1325] text-amber-300 font-bold text-xs hover:bg-[#162A45] shadow flex items-center space-x-2 transition"
              >
                <Printer className="w-4 h-4" />
                <span>Cetak / Unduh Kwitansi Digital</span>
              </button>

              <button
                type="button"
                onClick={() => setGeneratedReceipt(null)}
                className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-100"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL LIGHTBOX: PRATINJAU BUKTI PEMBAYARAN UKURAN BESAR & DOWNLOAD (UC-04) ── */}
      {lightboxProof && (
        <div className="fixed inset-0 z-[80] flex flex-col bg-slate-950/90 backdrop-blur-md animate-fade-in text-white">
          {/* Top Bar / Header */}
          <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 bg-slate-900/90 border-b border-slate-800 shrink-0">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-300 flex items-center justify-center shrink-0 border border-amber-400/30">
                <ImageIcon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-serif font-bold text-sm sm:text-base text-white flex items-center gap-2">
                  <span>Pratinjau Bukti Transfer Pembayaran</span>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                    #{lightboxProof.pay?.id}
                  </span>
                </h3>
                <p className="text-xs text-slate-300">
                  Klien: <strong className="text-amber-300">{lightboxProof.booking?.namaKlien}</strong> •{' '}
                  <span className="text-emerald-400 font-bold">
                    Rp {(lightboxProof.pay?.nominal || 0).toLocaleString('id-ID')}
                  </span>
                  {lightboxProof.pay?.tanggal ? ` • Tanggal: ${lightboxProof.pay.tanggal}` : ''}
                </p>
              </div>
            </div>

            {/* Action Bar (Zoom, Rotate, Download, New Tab, Close) */}
            <div className="flex items-center space-x-1.5 sm:space-x-2">
              {/* Zoom Controls */}
              <div className="hidden sm:flex items-center bg-slate-800 rounded-xl border border-slate-700 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setZoomScale((s) => Math.max(0.5, Number((s - 0.25).toFixed(2))))}
                  className="p-1.5 rounded-lg hover:bg-slate-700 text-slate-300 hover:text-white transition"
                  title="Perkecil (-)"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoomScale(1)}
                  className="px-2 py-1 rounded-lg hover:bg-slate-700 text-[11px] font-mono font-bold text-slate-300 hover:text-white transition"
                  title="Reset Skala 100%"
                >
                  {Math.round(zoomScale * 100)}%
                </button>
                <button
                  type="button"
                  onClick={() => setZoomScale((s) => Math.min(3, Number((s + 0.25).toFixed(2))))}
                  className="p-1.5 rounded-lg hover:bg-slate-700 text-slate-300 hover:text-white transition"
                  title="Perbesar (+)"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              </div>

              {/* Rotate Control */}
              <button
                type="button"
                onClick={() => setRotation((r) => (r + 90) % 360)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white transition text-xs font-bold flex items-center space-x-1"
                title="Putar Gambar 90 Derajat"
              >
                <RotateCw className="w-4 h-4 text-amber-300" />
                <span className="hidden md:inline">Putar</span>
              </button>

              {/* Download Button */}
              <button
                type="button"
                onClick={() => handleDownloadProof(lightboxProof.url, { namaKlien: lightboxProof.booking?.namaKlien, id: lightboxProof.pay?.id })}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg transition flex items-center space-x-1.5"
                title="Unduh Berkas Bukti Transfer Pelanggan"
              >
                <Download className="w-4 h-4" />
                <span>Unduh Gambar</span>
              </button>

              {/* Buka di Tab Baru */}
              <a
                href={lightboxProof.url}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white transition"
                title="Buka Gambar Asli di Tab Baru"
              >
                <ExternalLink className="w-4 h-4" />
              </a>

              {/* Close Button */}
              <button
                type="button"
                onClick={closeLightbox}
                className="p-2 rounded-xl bg-rose-600/80 hover:bg-rose-600 text-white transition ml-1"
                title="Tutup (Esc)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Main Viewer Area */}
          <div className="flex-1 overflow-auto flex items-center justify-center p-4 sm:p-8 select-none relative bg-slate-950/40">
            <div className="relative inline-block transition-transform duration-200">
              <img
                src={lightboxProof.url}
                alt="Bukti Transfer Penuh"
                style={{
                  transform: `scale(${zoomScale}) rotate(${rotation}deg)`,
                  transformOrigin: 'center center',
                  transition: 'transform 0.15s ease-out',
                  maxHeight: zoomScale <= 1 ? '78vh' : 'none',
                  maxWidth: zoomScale <= 1 ? '85vw' : 'none',
                }}
                className="object-contain rounded-2xl shadow-2xl border-2 border-white/20 bg-white cursor-zoom-in"
                onClick={() => setZoomScale((s) => (s >= 2.5 ? 1 : Number((s + 0.5).toFixed(2))))}
                title="Klik untuk zoom masuk / keluar"
              />
            </div>
          </div>

          {/* Bottom Bar Info / Tips */}
          <div className="px-4 py-2 bg-slate-900/90 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <div className="flex items-center space-x-2">
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-400"></span>
              <span>
                Tip: Klik gambar untuk perbesar/perkecil • Skala: <strong>{Math.round(zoomScale * 100)}%</strong> • Rotasi: <strong>{rotation}°</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={closeLightbox}
              className="text-slate-400 hover:text-white underline text-[11px]"
            >
              Kembali ke Menu Verifikasi
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
