import React, { useState, useMemo } from 'react';
import { useBridal } from '../../context/BridalContext';
import { useAuth } from '../../context/AuthContext';
import {
  CreditCard,
  Upload,
  CheckCircle2,
  AlertCircle,
  FileText,
  Clock,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Building2,
  Sparkles,
  Printer,
  X,
  Copy,
  Check,
  Banknote,
  Eye
} from 'lucide-react';
import StatusBadge from '../../components/Shared/StatusBadge';
import { filterBookingsForCustomer } from '../../utils/bookingProgress';

/**
 * Komponen PembayaranPelanggan
 * Diimplementasikan berdasarkan Activity Diagram UC-04: PEMBAYARAN & VERIFIKASI
 * Swimlanes: Pelanggan -> Sistem -> Admin
 */
export default function PembayaranPelanggan({ onNavigateTab }) {
  const {
    bookings,
    activeBookingId,
    setActiveBookingId,
    submitPaymentProof,
    showToast
  } = useBridal();

  const { user, customer, profile, isAdmin, isOwner } = useAuth();

  // Filter booking milik pelanggan ini saja secara konsisten dengan BookingSaya
  const userBookings = useMemo(
    () => filterBookingsForCustomer({ bookings, isAdmin, isOwner, user, customer, profile, activeBookingId }),
    [bookings, customer, profile, user, isAdmin, isOwner, activeBookingId]
  );

  const currentBooking =
    userBookings.find((b) => b.id === activeBookingId || b.booking_code === activeBookingId) ||
    userBookings[0];

  // Hitung status keuangan
  const totalTagihan = currentBooking?.totalBiaya || 0;
  const sudahDibayar = currentBooking?.totalSudahDibayar || 0;
  const sisaPembayaran = Math.max(0, totalTagihan - sudahDibayar);

  // Aturan Resmi DP: Minimal Rp 1.000.000 (Bukan 30%)
  const MINIMAL_DP = 1000000;
  const dp1Calculated = Math.min(sisaPembayaran, MINIMAL_DP);

  // Payment form states (Decision: DP atau Pelunasan)
  const isFullPaymentScheme = currentBooking?.skemaPembayaran === 'lunas';
  const defaultJenis = isFullPaymentScheme || sudahDibayar > 0 ? 'Pelunasan' : 'DP';

  // Metode Pembayaran: 'transfer' (Bank BCA) | 'cash' (Tunai di Studio)
  const [metodePembayaran, setMetodePembayaran] = useState(
    currentBooking?.metodePembayaran === 'cash' ? 'cash' : 'transfer'
  );
  const [pilihanJenis, setPilihanJenis] = useState(defaultJenis); // 'DP' | 'Pelunasan'
  const [nominalBayar, setNominalBayar] = useState(
    defaultJenis === 'Pelunasan' ? sisaPembayaran.toString() : dp1Calculated.toString()
  );

  React.useEffect(() => {
    if (currentBooking) {
      const isLunasScheme = currentBooking.skemaPembayaran === 'lunas';
      const jenis = isLunasScheme || (currentBooking.totalSudahDibayar || 0) > 0 ? 'Pelunasan' : 'DP';
      const preferredMetode = currentBooking.metodePembayaran === 'cash' ? 'cash' : 'transfer';
      setMetodePembayaran(preferredMetode);
      setPilihanJenis(jenis);
      const remaining = Math.max(0, (currentBooking.totalBiaya || 0) - (currentBooking.totalSudahDibayar || 0));
      if (jenis === 'Pelunasan') {
        setNominalBayar(remaining.toString());
        setCatatanBayar(preferredMetode === 'cash' ? 'Pelunasan tunai di kasir studio Semoga Bridal' : 'Transfer via M-Banking BCA');
      } else {
        const dp = Math.min(remaining, MINIMAL_DP);
        setNominalBayar(dp.toString());
        setCatatanBayar(preferredMetode === 'cash' ? 'Setor tunai DP di kasir studio Semoga Bridal' : 'Transfer via M-Banking BCA');
      }
    }
  }, [currentBooking?.id]);
  const [catatanBayar, setCatatanBayar] = useState('Transfer via M-Banking');
  const [selectedFileName, setSelectedFileName] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Format berkas error state (Sistem: Format berkas valid?)
  const [formatError, setFormatError] = useState(null);

  // Digital Receipt (Kwitansi Digital) Modal state
  const [viewingReceipt, setViewingReceipt] = useState(null);

  // Copy rekening status
  const [copiedRek, setCopiedRek] = useState(false);

  if (!currentBooking) {
    return (
      <div className="p-12 text-center bg-white rounded-3xl border border-[#EAE2D4] max-w-xl mx-auto my-12 shadow-sm space-y-4">
        <CreditCard className="w-12 h-12 text-amber-600 mx-auto" />
        <h2 className="text-xl font-serif font-bold text-slate-900">Belum Ada Pesanan Aktif</h2>
        <p className="text-xs text-slate-500">
          Belum ada pesanan aktif yang siap dibayar. Silakan lakukan booking atau periksa pesanan Anda.
        </p>
        <button
          onClick={() => onNavigateTab && onNavigateTab('booking')}
          className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] font-bold text-xs shadow hover:brightness-105 transition"
        >
          Ajukan Booking Baru
        </button>
      </div>
    );
  }

  // Handle Switch Decision: DP vs Pelunasan
  const handlePilihJenis = (jenis) => {
    setPilihanJenis(jenis);
    setFormatError(null);
    if (jenis === 'DP') {
      const dpNom = Math.min(sisaPembayaran, MINIMAL_DP);
      setNominalBayar(dpNom.toString());
      if (metodePembayaran === 'cash') {
        setCatatanBayar('Setor tunai DP di kasir studio Semoga Bridal');
      }
    } else {
      setNominalBayar(sisaPembayaran.toString());
      if (metodePembayaran === 'cash') {
        setCatatanBayar('Pelunasan tunai di kasir studio Semoga Bridal');
      }
    }
  };

  // Handle Switch Metode: Transfer vs Cash
  const handlePilihMetode = (metode) => {
    setMetodePembayaran(metode);
    setFormatError(null);
    if (metode === 'cash') {
      setCatatanBayar(
        pilihanJenis === 'DP'
          ? 'Setor tunai DP di kasir studio Semoga Bridal'
          : 'Pelunasan tunai di kasir studio Semoga Bridal'
      );
    } else {
      setCatatanBayar('Transfer via M-Banking BCA');
    }
  };

  // Handle File Change & Format Check (Sistem: Mengecek format unggahan)
  const handleFileChange = (e) => {
    setFormatError(null);
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
      const validExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.pdf'];
      const fileName = file.name.toLowerCase();
      const hasValidExt = validExtensions.some((ext) => fileName.endsWith(ext));
      const hasValidMime = validTypes.includes(file.type);

      // Branch [Tidak]: Menolak unggahan & Tampilkan pesan "format berkas tidak valid"
      if (!hasValidExt && !hasValidMime) {
        setFormatError(
          'Format berkas tidak valid! Hanya format gambar (.jpg, .jpeg, .png, .webp) atau dokumen PDF (.pdf) yang diperbolehkan.'
        );
        setSelectedFile(null);
        setSelectedFileName('');
        setFilePreview(null);
        return;
      }

      // Check file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setFormatError('Ukuran berkas melebihi batas maksimum 5MB. Silakan pilih berkas yang lebih kecil.');
        setSelectedFile(null);
        setSelectedFileName('');
        setFilePreview(null);
        return;
      }

      // Branch [Ya]: Berkas valid
      setSelectedFile(file);
      setSelectedFileName(file.name);
      if (file.type.startsWith('image/')) {
        setFilePreview(URL.createObjectURL(file));
      } else {
        setFilePreview(null);
      }
    }
  };

  // Handle Submit (Simpan data pembayaran & Memperbarui status ke "Menunggu verifikasi admin")
  const handleSubmitPayment = async (e) => {
    e.preventDefault();
    setFormatError(null);

    const nominal = Number(nominalBayar);
    if (isNaN(nominal) || nominal <= 0) {
      showToast('Nominal pembayaran harus berupa angka positif!', 'error');
      return;
    }

    // Validasi DP Minimal Rp 1.000.000
    if (pilihanJenis === 'DP') {
      const minAllowed = Math.min(sisaPembayaran, MINIMAL_DP);
      if (nominal < minAllowed) {
        setFormatError(`Pembayaran DP minimal adalah Rp ${minAllowed.toLocaleString('id-ID')}!`);
        return;
      }
    }

    if (nominal > sisaPembayaran) {
      setFormatError(
        `Nominal pembayaran tidak boleh melebihi sisa tagihan (Maksimal Rp ${sisaPembayaran.toLocaleString('id-ID')})!`
      );
      return;
    }

    const isCash = metodePembayaran === 'cash';

    // Jika transfer bank, wajib unggah bukti
    if (!isCash && !selectedFile && !selectedFileName) {
      setFormatError('Bukti transfer wajib diunggah (foto struk / screenshot m-banking / PDF)!');
      return;
    }

    setIsSubmitting(true);
    try {
      const labelJenis =
        pilihanJenis === 'DP'
          ? isCash
            ? 'DP Tunai (Kasir Studio)'
            : 'DP 1 (Booking Fee)'
          : isCash
          ? 'Pelunasan Tunai (Kasir Studio)'
          : 'Pelunasan';

      await submitPaymentProof(currentBooking.id, {
        jenis: labelJenis,
        nominal,
        catatan: catatanBayar || (isCash ? 'Setor tunai langsung di kasir studio' : 'Transfer Bank BCA'),
        file: isCash ? null : selectedFile,
        buktiUrl: isCash
          ? 'CASH_PAYMENT'
          : filePreview ||
            'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=400&q=80',
        metode: isCash ? 'cash' : 'transfer',
        isCash
      });

      setSelectedFileName('');
      setSelectedFile(null);
      setFilePreview(null);
      if (isCash) {
        showToast(
          'Pengajuan verifikasi pembayaran tunai berhasil dikirim! Kasir/Admin akan memeriksa uang fisik di studio.',
          'success'
        );
      } else {
        showToast('Bukti transfer berhasil dikirim ke Admin untuk diverifikasi!', 'success');
      }
    } catch (err) {
      setFormatError(err.message || 'Gagal mengirim pembayaran.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyRekening = () => {
    navigator.clipboard.writeText('123882');
    setCopiedRek(true);
    setTimeout(() => setCopiedRek(false), 2500);
  };

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Top Banner (Buka halaman daftar booking & Pilih booking yang akan dibayar) */}
      <div className="bg-gradient-to-r from-[#0B1325] via-[#162A45] to-[#1B2D50] text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-[#2B3B5C] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-amber-300 text-xs uppercase font-bold tracking-widest mb-1">
            <Sparkles className="w-4 h-4" />
            <span>Konfirmasi Pembayaran Pesanan</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white">
            Konfirmasi Pembayaran Pesanan #{currentBooking.id}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
            Kirimkan bukti transfer pembayaran DP 1 (Booking Fee) maupun pelunasan ke rekening resmi Semoga Bridal Kupang untuk diverifikasi admin.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {onNavigateTab && (
            <button
              onClick={() => onNavigateTab('booking-saya')}
              className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-white/10 text-white font-bold text-xs hover:bg-white/20 transition border border-white/20"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Pesanan Saya</span>
            </button>
          )}

          {/* Pilih Booking Selector (Node: Pilih booking yang akan dibayar) */}
          <div className="flex items-center space-x-2 bg-[#15233E] p-1.5 rounded-2xl border border-[#2B3B5C]">
            <span className="text-xs text-slate-300 pl-2">Pesanan:</span>
            <select
              value={currentBooking.id}
              onChange={(e) => setActiveBookingId(e.target.value)}
              className="bg-[#0B1325] text-amber-300 font-bold text-xs px-3 py-1.5 rounded-xl border border-amber-400/30 focus:outline-none"
            >
              {userBookings.map((b) => (
                <option key={b.id} value={b.id}>
                  #{b.id} - {b.namaPaket} ({b.namaKlien})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Rincian Tagihan (Sistem: Menampilkan detail pesanan & total tagihan: total, sudah dibayar, sisa) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-white border border-[#EAE2D4] shadow-sm">
          <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
            Total Tagihan Kesepakatan
          </span>
          <span className="text-xl sm:text-2xl font-serif font-extrabold text-[#0B1325] mt-1 block">
            Rp {totalTagihan.toLocaleString('id-ID')}
          </span>
          <span className="text-[11px] text-slate-500 mt-0.5 block">{currentBooking.namaPaket}</span>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-[#EAE2D4] shadow-sm">
          <span className="text-[10px] uppercase font-bold text-emerald-600 tracking-wider block">
            Total Sudah Terverifikasi
          </span>
          <span className="text-xl sm:text-2xl font-serif font-extrabold text-emerald-700 mt-1 block">
            Rp {sudahDibayar.toLocaleString('id-ID')}
          </span>
          <span className="text-[11px] text-slate-500 mt-0.5 block">
            {sudahDibayar >= totalTagihan ? '✅ Lunas Sepenuhnya' : 'Sebagian terbayar'}
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-[#EAE2D4] shadow-sm">
          <span className="text-[10px] uppercase font-bold text-amber-700 tracking-wider block">
            Sisa Tagihan (Piutang)
          </span>
          <span className="text-xl sm:text-2xl font-serif font-extrabold text-amber-800 mt-1 block">
            Rp {sisaPembayaran.toLocaleString('id-ID')}
          </span>
          <span className="text-[11px] text-slate-500 mt-0.5 block">
            Jatuh tempo pelunasan: H-3 sebelum acara
          </span>
        </div>
      </div>

      {/* Rekening Resmi Box */}
      <div className="bg-white rounded-3xl p-6 border border-[#EAE2D4] shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-800 shrink-0">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Rekening Resmi Pembayaran Semoga Bridal Kupang
            </h4>
            <div className="flex items-center space-x-2 mt-0.5">
              <span className="text-lg font-bold text-slate-900">
                Bank BCA: <strong className="font-mono text-amber-800">123882</strong> a.n. Semoga Bridal Kupang
              </span>
              <button
                type="button"
                onClick={handleCopyRekening}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition"
                title="Salin No Rekening"
              >
                {copiedRek ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              *Wajib mencantumkan Berita Transfer: <strong className="text-slate-800">#{currentBooking.id} - {currentBooking.namaKlien}</strong>
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <StatusBadge status={currentBooking.statusAlur} />
        </div>
      </div>

      {/* DECISION: METODE PEMBAYARAN & JENIS PEMBAYARAN (Node: Pilih jenis & metode pembayaran) */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EAE2D4] shadow-sm space-y-6">
        <div>
          <div className="flex items-center space-x-2 text-indigo-700 text-xs uppercase font-bold tracking-wider mb-1">
            <span>Metode Pembayaran &amp; Skema Bayar</span>
          </div>
          <h2 className="text-lg font-serif font-bold text-slate-900">
            Pilih Metode & Jenis Pembayaran
          </h2>
          <p className="text-xs text-slate-500">
            Tersedia pilihan Transfer Bank (dengan upload bukti) atau Bayar Cash Tunai langsung di kasir studio tanpa upload struk.
          </p>
        </div>

        {/* 1. TOMBOL PILIHAN METODE PEMBAYARAN: TRANSFER vs CASH */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => handlePilihMetode('transfer')}
            className={`p-4 rounded-2xl border-2 transition text-left flex items-center justify-between ${
              metodePembayaran === 'transfer'
                ? 'border-indigo-600 bg-indigo-50/70 text-indigo-950 shadow-sm ring-1 ring-indigo-400'
                : 'border-slate-200 bg-white hover:border-slate-300 text-slate-700'
            }`}
          >
            <div className="flex items-center space-x-3">
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                  metodePembayaran === 'transfer' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-xs sm:text-sm">Transfer Bank / M-Banking</div>
                <div className="text-[11px] text-slate-500 mt-0.5">Transfer rekening BCA & unggah foto struk</div>
              </div>
            </div>
            <div
              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ml-2 ${
                metodePembayaran === 'transfer' ? 'border-indigo-600 bg-indigo-600' : 'border-slate-300'
              }`}
            >
              {metodePembayaran === 'transfer' && <div className="w-2 h-2 rounded-full bg-white" />}
            </div>
          </button>

          <button
            type="button"
            onClick={() => handlePilihMetode('cash')}
            className={`p-4 rounded-2xl border-2 transition text-left flex items-center justify-between ${
              metodePembayaran === 'cash'
                ? 'border-emerald-600 bg-emerald-50/70 text-emerald-950 shadow-sm ring-1 ring-emerald-400'
                : 'border-slate-200 bg-white hover:border-slate-300 text-slate-700'
            }`}
          >
            <div className="flex items-center space-x-3">
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                  metodePembayaran === 'cash' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                <Banknote className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-xs sm:text-sm flex items-center space-x-1.5">
                  <span>Bayar Cash (Tunai di Studio)</span>
                  <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-900">
                    Bebas Upload
                  </span>
                </div>
                <div className="text-[11px] text-emerald-700 font-medium mt-0.5">
                  Setor tunai langsung ke kasir • Tanpa perlu upload foto struk
                </div>
              </div>
            </div>
            <div
              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ml-2 ${
                metodePembayaran === 'cash' ? 'border-emerald-600 bg-emerald-600' : 'border-slate-300'
              }`}
            >
              {metodePembayaran === 'cash' && <div className="w-2 h-2 rounded-full bg-white" />}
            </div>
          </button>
        </div>

        {/* Banner Informasi Skema Pembayaran Pemesanan */}
        {isFullPaymentScheme ? (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs flex items-start space-x-3">
            <Sparkles className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-xs block text-emerald-900">
                Skema Terdaftar: Langsung Pelunasan Penuh (100% Lunas)
              </span>
              <p className="text-emerald-700 mt-0.5 leading-relaxed">
                Saat pemesanan, Anda memilih opsi pembayaran lunas sekaligus. Pembayaran penuh sebesar 100% akan langsung mengunci slot acara dan menyelesaikan seluruh tagihan tanpa piutang.
              </p>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 text-xs flex items-start space-x-3">
            <CreditCard className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-xs block text-amber-900">
                Skema Terdaftar: Pembayaran Bertahap (Sistem DP / Cicil)
              </span>
              <p className="text-amber-800 mt-0.5 leading-relaxed">
                Anda dapat membayar Uang Muka (DP minimal Rp 1.000.000) untuk mengunci slot tanggal acara. Sisa tagihan dapat Anda lunasi bertahap sebelum hari H (maksimal H-3).
              </p>
            </div>
          </div>
        )}

        {/* 2. PILIHAN JENIS PEMBAYARAN: DP vs PELUNASAN */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Opsi DP */}
          <div
            onClick={() => handlePilihJenis('DP')}
            className={`cursor-pointer rounded-2xl p-6 border-2 transition relative ${
              pilihanJenis === 'DP'
                ? 'border-amber-500 bg-amber-50/60 shadow-md ring-1 ring-amber-400/40'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="px-3.5 py-1 rounded-full bg-[#0B1325] text-amber-300 text-xs font-bold uppercase tracking-wider">
                {metodePembayaran === 'cash' ? '💵 DP Tunai' : 'Pembayaran DP'}
              </span>
              <span className="text-xs font-bold text-slate-500">Min Rp 1.000.000</span>
            </div>
            <h3 className="font-serif text-lg font-bold text-slate-900">
              {metodePembayaran === 'cash' ? 'DP Tunai (Minimal Rp 1 Juta)' : 'Uang Muka / Booking Fee (DP)'}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              {metodePembayaran === 'cash'
                ? 'Setor uang muka tunai di kasir studio (minimal Rp 1.000.000) untuk mengunci tanggal acara. Sisa tagihan dilunasi bertahap.'
                : 'Nominal DP untuk mengunci slot tanggal acara & jadwal fitting busana. Minimal Rp 1.000.000. Sisa tagihan dilunasi bertahap.'}
            </p>
            <div className="mt-4 pt-3 border-t border-slate-200 flex justify-between items-baseline">
              <span className="text-xs font-bold text-slate-700">Nominal DP Disarankan:</span>
              <span className="text-lg font-serif font-extrabold text-amber-800">
                Rp {dp1Calculated.toLocaleString('id-ID')}
              </span>
            </div>
          </div>

          {/* Opsi Pelunasan */}
          <div
            onClick={() => handlePilihJenis('Pelunasan')}
            className={`cursor-pointer rounded-2xl p-6 border-2 transition relative ${
              pilihanJenis === 'Pelunasan'
                ? 'border-emerald-600 bg-emerald-50/60 shadow-md ring-1 ring-emerald-400/40'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="px-3.5 py-1 rounded-full bg-emerald-800 text-white text-xs font-bold uppercase tracking-wider">
                {metodePembayaran === 'cash' ? '💵 Pelunasan Tunai' : 'Pelunasan'}
              </span>
              <span className="text-xs font-bold text-slate-500">
                {isFullPaymentScheme ? '100% Lunas' : 'Tahap Akhir'}
              </span>
            </div>
            <h3 className="font-serif text-lg font-bold text-slate-900">
              {isFullPaymentScheme ? 'Pelunasan Penuh (100% Lunas)' : 'Pelunasan Sisa Tagihan'}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              {metodePembayaran === 'cash'
                ? 'Membayar lunas seluruh sisa tagihan secara tunai di kasir studio tanpa sisa piutang.'
                : isFullPaymentScheme
                ? 'Membayar lunas seluruh total tagihan pesanan sekaligus tanpa cicilan.'
                : 'Melunasi sisa seluruh tagihan acara sebelum pelaksanaan hari H (jatuh tempo H-3).'}
            </p>
            <div className="mt-4 pt-3 border-t border-slate-200 flex justify-between items-baseline">
              <span className="text-xs font-bold text-slate-700">
                {isFullPaymentScheme ? 'Total Tagihan:' : 'Sisa Tagihan:'}
              </span>
              <span className="text-lg font-serif font-extrabold text-emerald-800">
                Rp {(isFullPaymentScheme ? totalTagihan : sisaPembayaran).toLocaleString('id-ID')}
              </span>
            </div>
          </div>
        </div>

        {/* Target Box Info */}
        <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#EAE2D4] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center space-x-2">
            <span className="font-bold text-slate-800">
              {metodePembayaran === 'cash' ? 'Target Pembayaran Tunai' : 'Target Transfer'} ({pilihanJenis}):
            </span>
            <span className="font-serif text-base font-extrabold text-[#0B1325]">
              Rp {Number(nominalBayar || 0).toLocaleString('id-ID')}
            </span>
          </div>
          <span className="text-slate-500 text-[11px]">
            {metodePembayaran === 'cash'
              ? 'Silakan serahkan uang tunai sesuai nominal di kasir studio Semoga Bridal, lalu kirimkan verifikasi di bawah.'
              : 'Silakan lakukan transfer m-banking / ATM sesuai nominal di atas, lalu unggah buktinya di bawah ini.'}
          </span>
        </div>

        {/* 3. FORMULIR PEMBAYARAN */}
        <form onSubmit={handleSubmitPayment} className="space-y-5 pt-4 border-t border-[#EAE2D4]">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {metodePembayaran === 'cash'
                  ? 'Nominal Uang Tunai yang Diserahkan (Rp) *'
                  : 'Nominal yang Ditransfer (Rp) *'}
              </label>
              <input
                type="number"
                value={nominalBayar}
                onChange={(e) => setNominalBayar(e.target.value)}
                min={pilihanJenis === 'DP' ? Math.min(sisaPembayaran, 1000000) : 1}
                max={sisaPembayaran}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-900 focus:ring-2 focus:ring-amber-400"
              />
              {pilihanJenis === 'DP' && (
                <span className="text-[10px] text-amber-700 font-semibold block mt-1">
                  * Aturan resmi: Pembayaran DP minimal Rp 1.000.000 (maksimal sisa tagihan).
                </span>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {metodePembayaran === 'cash'
                  ? 'Nama Penyetor / Catatan Kasir Studio'
                  : 'Catatan Pengirim / Nama Pemilik Rekening'}
              </label>
              <input
                type="text"
                value={catatanBayar}
                onChange={(e) => setCatatanBayar(e.target.value)}
                placeholder={
                  metodePembayaran === 'cash'
                    ? 'Contoh: Diserahkan langsung ke kasir oleh Bpk. David'
                    : 'Contoh: Transfer BCA a.n Maria'
                }
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 focus:ring-2 focus:ring-amber-400"
              />
            </div>
          </div>

          {/* SISTEM: VALIDASI FORMAT / NOMINAL ERROR */}
          {formatError && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-300 text-rose-900 flex items-start space-x-3 text-xs animate-fade-in">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <strong className="font-bold">Peringatan Validasi Sistem:</strong>
                <p className="mt-0.5 text-rose-800">{formatError}</p>
              </div>
            </div>
          )}

          {/* AREA KHUSUS PEMBAYARAN CASH (TANPA UPLOAD FOTO) */}
          {metodePembayaran === 'cash' ? (
            <div className="p-6 border-2 border-emerald-200 rounded-2xl bg-gradient-to-br from-emerald-50/80 to-[#FAF8F5] space-y-4">
              <div className="flex items-start space-x-3 text-emerald-950">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-800 shrink-0 mt-0.5">
                  <Banknote className="w-6 h-6" />
                </div>
                <div className="space-y-1 text-xs">
                  <span className="font-bold text-sm text-emerald-900 block">
                    Alur Pembayaran Tunai (Cash di Studio Semoga Bridal)
                  </span>
                  <p className="text-emerald-800 leading-relaxed">
                    <strong>Anda tidak perlu mengunggah foto bukti pembayaran.</strong> Cukup serahkan uang tunai sebesar{' '}
                    <span className="font-bold underline">
                      Rp {Number(nominalBayar || 0).toLocaleString('id-ID')}
                    </span>{' '}
                    ke kasir di studio Semoga Bridal. Setelah menekan tombol verifikasi di bawah, kasir/admin akan memverifikasi fisik penerimaan uang dan menerbitkan kwitansi resmi untuk melanjutkan pesanan ke tahap berikutnya.
                  </p>
                  <p className="text-[11px] text-slate-500 pt-1">
                    📍 Lokasi Kasir: Studio Semoga Bridal, Jl. Perintis Kemerdekaan No. 12, Kota Kupang.
                  </p>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full sm:w-auto px-7 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-lg transition flex items-center justify-center space-x-2 disabled:opacity-50"
                >
                  <Banknote className="w-4 h-4" />
                  {isSubmitting ? (
                    <span>Mengirimkan Verifikasi...</span>
                  ) : (
                    <span>Kirimkan Verifikasi Pembayaran Tunai (Cash)</span>
                  )}
                </button>
              </div>
            </div>
          ) : (
            /* AREA KHUSUS TRANSFER BANK (DENGAN UPLOAD STRUK) */
            <div className="p-6 border-2 border-dashed border-[#EAE2D4] rounded-2xl bg-[#FAF8F5] text-center space-y-3">
              {filePreview ? (
                <div className="space-y-2">
                  <img
                    src={filePreview}
                    alt="Pratinjau Bukti Transfer"
                    className="max-h-48 mx-auto rounded-xl border border-[#EAE2D4] shadow-sm object-contain bg-white"
                  />
                  <div className="text-xs font-bold text-slate-800">{selectedFileName}</div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFile(null);
                      setSelectedFileName('');
                      setFilePreview(null);
                    }}
                    className="text-[11px] text-rose-600 font-semibold hover:underline"
                  >
                    Ganti Berkas Lain
                  </button>
                </div>
              ) : selectedFileName ? (
                <div className="space-y-2">
                  <FileText className="w-10 h-10 text-indigo-600 mx-auto" />
                  <div className="text-xs font-bold text-slate-800">{selectedFileName}</div>
                  <span className="text-[10px] text-emerald-700 font-semibold block">Dokumen PDF Terpilih</span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFile(null);
                      setSelectedFileName('');
                    }}
                    className="text-[11px] text-rose-600 font-semibold hover:underline"
                  >
                    Ganti Berkas
                  </button>
                </div>
              ) : (
                <>
                  <Upload className="w-8 h-8 text-amber-600 mx-auto" />
                  <div className="text-xs text-slate-600">
                    <span>Tarik file struk ke sini, atau klik tombol di bawah untuk memilih</span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">
                      Format didukung: Foto struk / screenshot M-Banking (.jpg, .png) atau Berkas PDF (.pdf) maks 5MB
                    </span>
                  </div>
                </>
              )}

              <div className="flex items-center justify-center space-x-3 pt-2">
                <label className="px-5 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-700 text-xs font-bold cursor-pointer hover:bg-slate-50 transition shadow-sm">
                  <span>{selectedFileName ? 'Pilih Berkas Lain' : 'Pilih Berkas Bukti'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] text-xs font-bold hover:brightness-105 transition shadow-md disabled:opacity-50 flex items-center space-x-2"
                >
                  {isSubmitting ? <span>Mengirim ke Admin...</span> : <span>Kirim Bukti Transfer</span>}
                </button>
              </div>
            </div>
          )}
        </form>
      </div>

      {/* RIWAYAT PEMBAYARAN & KWITANSI DIGITAL RESMI */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EAE2D4] shadow-sm space-y-4">
        <h3 className="font-serif text-base font-bold text-slate-900">
          Riwayat Pembayaran & Kwitansi Digital (#{currentBooking.id})
        </h3>

        {(currentBooking.pembayaran || []).length === 0 ? (
          <div className="p-8 text-center bg-[#FAF8F5] rounded-2xl border border-slate-200 text-xs text-slate-400 italic">
            Belum ada riwayat pembayaran yang diunggah.
          </div>
        ) : (
          <div className="space-y-3">
            {currentBooking.pembayaran.map((pay) => {
              const isValid = pay.status === 'Valid';
              const isRejected = pay.status?.includes('Ditolak');
              const isCashPay = pay.isCash || pay.metodePembayaran === 'cash' || pay.buktiUrl === 'CASH_PAYMENT' || (pay.catatan && pay.catatan.toLowerCase().includes('tunai'));

              return (
                <div
                  key={pay.id}
                  className="p-4 rounded-2xl border border-[#EAE2D4] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs bg-white hover:bg-[#FAF8F5] transition"
                >
                  <div className="flex items-start space-x-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isValid
                          ? 'bg-emerald-100 text-emerald-800'
                          : isRejected
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {isCashPay ? <Banknote className="w-5 h-5 text-emerald-700" /> : <CreditCard className="w-5 h-5 text-indigo-700" />}
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-slate-900">{pay.jenis}</span>
                        <span className="font-mono text-[10px] text-slate-400">#{pay.id}</span>
                        <span
                          className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                            isCashPay
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                          }`}
                        >
                          {isCashPay ? '💵 Tunai / Kasir' : '💳 Transfer BCA'}
                        </span>
                      </div>
                      <div className="text-sm font-extrabold text-amber-800 mt-0.5">
                        Rp {pay.nominal?.toLocaleString('id-ID')}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {pay.tanggal} • {pay.catatan}
                      </div>
                      {isRejected && pay.alasanTolak && (
                        <div className="text-[11px] text-rose-700 font-semibold mt-1">
                          Alasan Ditolak: "{pay.alasanTolak}"
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-bold ${
                        isValid
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : isRejected
                          ? 'bg-rose-100 text-rose-800 border border-rose-300'
                          : 'bg-amber-100 text-amber-800 border border-amber-300'
                      }`}
                    >
                      {pay.status}
                    </span>

                    {/* Tombol Lihat Foto Bukti yang Diunggah */}
                    {!isCashPay && pay.buktiUrl && pay.buktiUrl !== 'CASH_PAYMENT' && (
                      <a
                        href={pay.buktiUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] flex items-center space-x-1 transition"
                        title="Lihat foto bukti transfer yang diunggah"
                      >
                        <Eye className="w-3.5 h-3.5 text-slate-500" />
                        <span>Foto Bukti</span>
                      </a>
                    )}

                    {/* Tombol Lihat Kwitansi Digital Resmi (Generate Bukti Pembayaran Digital) */}
                    {isValid && (
                      <button
                        type="button"
                        onClick={() =>
                          setViewingReceipt({
                            ...pay,
                            kwitansi: pay.kwitansiDigital || {
                              nomorKwitansi: `KWT-${pay.id.replace('PAY-', '')}`,
                              tanggalTerbit: pay.tanggal,
                              nominal: pay.nominal,
                              jenis: pay.jenis,
                              metodePembayaran: isCashPay ? 'Tunai / Cash di Kasir Studio' : 'Transfer Bank',
                              verifikator: 'Admin Semoga Bridal Kupang',
                              stempel: 'OFFICIAL VALID'
                            }
                          })
                        }
                        className="px-3.5 py-1.5 rounded-xl bg-[#0B1325] text-amber-300 hover:bg-[#162A45] font-bold text-xs shadow-sm transition flex items-center space-x-1.5"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Kwitansi Digital</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* MODAL KWITANSI DIGITAL RESMI (Node: Generate bukti pembayaran digital) */}
      {viewingReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 sm:p-8 border border-[#EAE2D4] space-y-6">
            {/* Kwitansi Header */}
            <div className="flex items-center justify-between border-b border-[#EAE2D4] pb-4">
              <div>
                <span className="text-[10px] uppercase font-bold text-amber-700 tracking-widest block">
                  Kwitansi Pembayaran Sah
                </span>
                <h3 className="font-serif text-xl font-bold text-slate-900 mt-0.5">
                  SEMOGA BRIDAL KUPANG
                </h3>
              </div>
              <button
                onClick={() => setViewingReceipt(null)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Receipt Details Card */}
            <div className="p-6 rounded-2xl bg-[#FAF8F5] border border-[#EAE2D4] space-y-4 text-xs">
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Nomor Kwitansi:</span>
                <span className="font-mono font-bold text-slate-900">
                  {viewingReceipt.kwitansi?.nomorKwitansi || `KWT-${viewingReceipt.id}`}
                </span>
              </div>

              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Telah Terima Dari:</span>
                <span className="font-bold text-slate-900">{currentBooking.namaKlien}</span>
              </div>

              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Guna Pembayaran:</span>
                <span className="font-semibold text-slate-800">
                  {viewingReceipt.jenis} — {currentBooking.namaPaket} (#{currentBooking.id})
                </span>
              </div>

              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Tanggal Verifikasi:</span>
                <span className="font-medium text-slate-800">{viewingReceipt.tanggal}</span>
              </div>

              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Metode Pembayaran:</span>
                <span className="font-bold text-slate-900">
                  {viewingReceipt.kwitansi?.metodePembayaran ||
                    (viewingReceipt.isCash || viewingReceipt.buktiUrl === 'CASH_PAYMENT'
                      ? 'Tunai / Cash di Kasir Studio'
                      : 'Transfer Bank BCA')}
                </span>
              </div>

              <div className="pt-2 flex justify-between items-baseline">
                <span className="text-xs font-bold text-slate-700">Jumlah Uang:</span>
                <span className="text-xl font-serif font-extrabold text-[#0B1325]">
                  Rp {viewingReceipt.nominal?.toLocaleString('id-ID')}
                </span>
              </div>

              {/* Digital Stamp */}
              <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 block">Diverifikasi Oleh:</span>
                  <span className="font-bold text-slate-800">Admin Semoga Bridal Kupang</span>
                </div>
                <div className="px-3 py-1 rounded-lg border-2 border-emerald-600 text-emerald-700 font-black text-[10px] uppercase tracking-wider rotate-[-3deg]">
                  ✓ LUNAS / VERIFIED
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
                <span>Cetak Kwitansi</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
