import React, { useState, useEffect } from 'react';
import {
  X,
  Upload,
  AlertCircle,
  Banknote,
  Calendar,
  Building2,
  CheckCircle2,
  Receipt,
  FileText
} from 'lucide-react';

/**
 * ExpenseEntryModal — Formulir Pengajuan & Pencatatan Kas Keluar (PRD v1.5 Sub-Modul B)
 * Mendukung klasifikasi ketat 2 jalur:
 *  - DIRECT_EVENT_COST (HPP Acara — Wajib pilih booking_id)
 *  - OPERATIONAL_COST (Biaya Operasional Studio / OpEx — booking_id = null)
 */
export default function ExpenseEntryModal({
  isOpen,
  onClose,
  bookings = [],
  expenseCategories = [],
  onSubmit,
  actorRole = 'admin',
  actorName = 'Admin Operasional',
}) {
  const activeBookings = (bookings || []).filter(
    (b) => b && b.status !== 'cancelled' && b.statusAlur !== 'Dibatalkan'
  );

  const [costType, setCostType] = useState('DIRECT_EVENT_COST'); // 'DIRECT_EVENT_COST' | 'OPERATIONAL_COST'
  const [bookingId, setBookingId] = useState(activeBookings[0]?.id || '');
  const [categoryId, setCategoryId] = useState('');
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().split('T')[0]);
  const [vendorPayee, setVendorPayee] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('KAS_TUNAI');
  const [receiptUrl, setReceiptUrl] = useState('');
  const [receiptName, setReceiptName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const filteredCategories = (expenseCategories || []).filter(
    (c) => c.costType === costType
  );

  useEffect(() => {
    if (filteredCategories.length > 0) {
      const stillValid = filteredCategories.some((c) => c.id === categoryId || c.code === categoryId);
      if (!stillValid) {
        setCategoryId(filteredCategories[0].id);
      }
    }
  }, [costType, expenseCategories]);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg('');
      if (costType === 'DIRECT_EVENT_COST' && !bookingId && activeBookings.length > 0) {
        setBookingId(activeBookings[0].id);
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Ukuran foto nota maksimal 5 MB.');
      return;
    }
    setReceiptName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setReceiptUrl(String(reader.result || ''));
    };
    reader.readAsDataURL(file);
  };

  const handleFormSubmit = async (e, saveAsDraft = false) => {
    e.preventDefault();
    setErrorMsg('');

    const parsedAmount = parseInt(amount, 10);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setErrorMsg('Nominal pengeluaran wajib berupa bilangan positif (> Rp 0).');
      return;
    }

    if (costType === 'DIRECT_EVENT_COST' && !bookingId) {
      setErrorMsg('Biaya HPP Acara wajib memilih Pesanan / Kode Booking terkait.');
      return;
    }

    if (!vendorPayee.trim()) {
      setErrorMsg('Nama penerima dana / vendor mitra wajib diisi.');
      return;
    }

    if (!description.trim()) {
      setErrorMsg('Deskripsi keperluan pengeluaran wajib diisi.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        costType,
        bookingId: costType === 'DIRECT_EVENT_COST' ? bookingId : null,
        categoryId,
        expenseDate,
        vendorPayee: vendorPayee.trim(),
        description: description.trim(),
        amount: parsedAmount,
        paymentMethod,
        receiptUrl,
        createdByRole: actorRole,
        actorName,
        saveAsDraft,
      });

      // Reset form & tutup
      setVendorPayee('');
      setDescription('');
      setAmount('');
      setReceiptUrl('');
      setReceiptName('');
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Gagal menyimpan data pengeluaran.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isOwner = actorRole === 'owner' || actorRole === 'pemilik';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-3xl max-w-2xl w-full border border-[#EAE2D4] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-5 sm:p-6 bg-gradient-to-r from-[#0B1325] via-[#162A45] to-[#1B2D50] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-rose-500/20 text-rose-300 border border-rose-400/30 flex items-center justify-center">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-amber-300 tracking-wider block">
                Pencatatan Kas Keluar
              </span>
              <h3 className="font-serif text-lg font-bold text-white">
                Catat Pengeluaran HPP Acara & Operasional
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={(e) => handleFormSubmit(e, false)} className="p-6 space-y-5 overflow-y-auto text-xs">
          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-300 text-rose-800 flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span className="font-semibold">{errorMsg}</span>
            </div>
          )}

          {/* 1. Klasifikasi Wajib Dua Jalur (HPP Event vs OpEx) */}
          <div className="space-y-2">
            <label className="block font-bold text-slate-800 uppercase tracking-wider text-[11px]">
              1. Pilih Jalur Klasifikasi Biaya *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setCostType('DIRECT_EVENT_COST')}
                className={`p-3.5 rounded-2xl border-2 text-left transition ${
                  costType === 'DIRECT_EVENT_COST'
                    ? 'border-amber-500 bg-amber-50/70 shadow-xs ring-1 ring-amber-400'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-[#0B1325] text-amber-300">
                    DIRECT_EVENT_COST
                  </span>
                  <Calendar className="w-4 h-4 text-amber-700" />
                </div>
                <div className="font-bold text-slate-900">Biaya Langsung Acara (HPP)</div>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  Fee MUA, Fotografer, Dekorasi, Souvenir, Laundry Gaun. Wajib dikaitkan ke 1 Booking.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setCostType('OPERATIONAL_COST')}
                className={`p-3.5 rounded-2xl border-2 text-left transition ${
                  costType === 'OPERATIONAL_COST'
                    ? 'border-indigo-600 bg-indigo-50/70 shadow-xs ring-1 ring-indigo-400'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-indigo-700 text-white">
                    OPERATIONAL_COST
                  </span>
                  <Building2 className="w-4 h-4 text-indigo-700" />
                </div>
                <div className="font-bold text-slate-900">Biaya Operasional Studio (OpEx)</div>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  Listrik, Sewa Galeri, Gaji Tetap, Iklan, Inventaris Umum. Tidak terikat ke acara.
                </p>
              </button>
            </div>
          </div>

          {/* 2. Tautan Booking (jika HPP Event) & Kategori Akun */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {costType === 'DIRECT_EVENT_COST' ? (
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Tautkan ke Pesanan / Acara (Wajib) *
                </label>
                <select
                  value={bookingId}
                  onChange={(e) => setBookingId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 font-semibold focus:ring-2 focus:ring-amber-400"
                >
                  <option value="">-- Pilih Pesanan Pengantin --</option>
                  {activeBookings.map((b) => (
                    <option key={b.id} value={b.id}>
                      #{b.id} — {b.namaKlien} ({b.tanggalAcara})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="block font-bold text-slate-500 mb-1">
                  Tautan Pesanan (OpEx Studio)
                </label>
                <input
                  type="text"
                  disabled
                  value="UMUM — Operasional Studio (Non-Event)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-500 font-semibold cursor-not-allowed"
                />
              </div>
            )}

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Kategori Akun Pengeluaran *
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 font-semibold focus:ring-2 focus:ring-amber-400"
              >
                {filteredCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    [{cat.code}] {cat.nama}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 3. Tanggal, Nominal, Vendor, Metode */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Nominal Pengeluaran (Rp) *
              </label>
              <input
                type="number"
                min="1"
                step="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Contoh: 1500000"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-slate-900 focus:ring-2 focus:ring-amber-400"
              />
              {amount && Number(amount) > 0 && (
                <span className="text-[10px] font-bold text-emerald-700 block mt-0.5">
                  Terbaca: Rp {Number(amount).toLocaleString('id-ID')}
                </span>
              )}
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Tanggal Pengeluaran *
              </label>
              <input
                type="date"
                value={expenseDate}
                onChange={(e) => setExpenseDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-medium text-slate-900 focus:ring-2 focus:ring-amber-400"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Nama Penerima / Vendor Mitra *
              </label>
              <input
                type="text"
                value={vendorPayee}
                onChange={(e) => setVendorPayee(e.target.value)}
                placeholder="Misal: Ayu Salon, Capture Studio, PLN Kupang"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 focus:ring-2 focus:ring-amber-400"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Sumber Dana / Metode Keluar
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 font-semibold focus:ring-2 focus:ring-amber-400"
              >
                <option value="KAS_TUNAI">💵 Kas Tunai Studio</option>
                <option value="REKENING_OPERASIONAL">🏦 Rekening Operasional Bridal</option>
                <option value="TRANSFER_BCA">💳 Transfer Bank BCA</option>
                <option value="REIMBURSE">🧾 Reimburse Staf / Lapangan</option>
              </select>
            </div>
          </div>

          {/* 4. Deskripsi & Lampiran Nota */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Deskripsi & Rincian Keperluan *
            </label>
            <textarea
              rows="2"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Contoh: Honorarium MUA tambahan orang tua pengantin atau belanja bunga segar resepsi..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-slate-900 focus:ring-2 focus:ring-amber-400 resize-none"
            />
          </div>

          <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-dashed border-[#EAE2D4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold text-slate-800 block">Lampiran Nota / Struk (Opsional)</span>
                <span className="text-[10px] text-slate-500">
                  {receiptName ? `Terpilih: ${receiptName}` : 'Foto kwitansi vendor atau struk belanja untuk jejak audit'}
                </span>
              </div>
            </div>
            <label className="px-4 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 font-bold text-slate-700 cursor-pointer transition text-center shrink-0">
              <span>{receiptName ? 'Ganti Nota' : 'Pilih Foto Nota'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>

          {/* Status Info Box */}
          <div className={`p-3 rounded-xl border flex items-center space-x-2.5 text-[11px] ${
            isOwner
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-sky-50 border-sky-200 text-sky-900'
          }`}>
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              {isOwner
                ? 'Sebagai Pemilik Bridal, pengeluaran yang Anda catat otomatis berstatus APPROVED dan langsung tercatat ke laporan laba rugi.'
                : 'Pengajuan dari Admin Operasional masuk dengan status SUBMITTED dan menunggu konfirmasi persetujuan dari Pemilik Bridal.'}
            </span>
          </div>

          {/* Footer Buttons */}
          <div className="pt-3 border-t border-[#EAE2D4] flex flex-wrap justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-50 transition"
            >
              Batal
            </button>
            {!isOwner && (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={(e) => handleFormSubmit(e, true)}
                className="px-4 py-2.5 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 font-bold hover:bg-amber-100 transition disabled:opacity-50"
              >
                Simpan Draft
              </button>
            )}
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] font-extrabold shadow-md hover:brightness-105 transition disabled:opacity-50 flex items-center space-x-1.5"
            >
              <Banknote className="w-4 h-4" />
              <span>
                {isSubmitting
                  ? 'Menyimpan...'
                  : isOwner
                  ? 'Sahkan & Simpan Kas Keluar'
                  : 'Ajukan Pengeluaran (SUBMITTED)'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
