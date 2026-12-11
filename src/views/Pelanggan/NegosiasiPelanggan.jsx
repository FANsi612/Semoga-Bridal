import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useBridal } from '../../context/BridalContext';
import { useAuth } from '../../context/AuthContext';
import {
  Send,
  Paperclip,
  Headphones,
  CheckCircle2,
  Clock,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Calendar,
  MapPin,
  Sparkles,
  AlertCircle,
  FileText,
  Lock,
  MessageSquare,
  DollarSign
} from 'lucide-react';
import StatusBadge from '../../components/Shared/StatusBadge';
import ChatErrorBoundary from '../../components/common/ChatErrorBoundary';
import { filterBookingsForCustomer } from '../../utils/bookingProgress';

/**
 * Komponen NegosiasiPelanggan
 * Diimplementasikan berdasarkan Activity Diagram UC-02: NEGOSIASI & KONFIRMASI PESANAN
 * Swimlanes: Admin -> Sistem -> Pelanggan
 * Alur Pelanggan:
 * 1. Menerima notifikasi negosiasi
 * 2. Melakukan negosiasi (via chat 2-arah dan permintaan penyesuaian layanan/anggaran)
 * 3. Menampilkan rincian biaya terbaru hasil negosiasi (Sistem)
 * 4. Menerima notifikasi konfirmasi & invoice terkunci untuk lanjut ke pembayaran DP (UC-04)
 */
export default function NegosiasiPelanggan({ onNavigateTab }) {
  const { bookings, activeBookingId, setActiveBookingId, sendChatMessage } = useBridal();
  const [inputText, setInputText] = useState('');
  const chatEndRef = useRef(null);

  // Find active booking or default to first booking
  const { user, customer, profile, isAdmin, isOwner } = useAuth();

  // Filter booking milik pelanggan ini saja secara konsisten dengan BookingSaya
  const userBookings = useMemo(
    () => filterBookingsForCustomer({ bookings, isAdmin, isOwner, user, customer, profile, activeBookingId }),
    [bookings, customer, profile, user, isAdmin, isOwner, activeBookingId]
  );

  const currentBooking =
    userBookings.find((b) => b.id === activeBookingId || b.booking_code === activeBookingId) ||
    userBookings[0];

  // Auto scroll chat to bottom when messages update
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [currentBooking?.chatNegosiasi]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!inputText.trim() || !currentBooking) return;
    const textToSend = inputText.trim();
    setInputText('');
    try {
      await sendChatMessage(currentBooking.id, textToSend, 'pelanggan');
    } catch (err) {
      console.error('[NegosiasiPelanggan] Gagal mengirim pesan chat:', err);
    }
  };

  const handleQuickChip = (text) => {
    setInputText(text);
  };

  if (!currentBooking) {
    return (
      <div className="p-12 text-center bg-white rounded-3xl border border-[#EAE2D4] max-w-xl mx-auto my-12 shadow-sm space-y-4">
        <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center mx-auto">
          <MessageSquare className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-serif font-bold text-slate-900">Belum Ada Pesanan Aktif</h2>
        <p className="text-xs text-slate-500">
          Anda belum memiliki pesanan untuk dinegosiasikan. Silakan buat pemesanan baru melalui menu Booking & Kustomisasi.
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

  const isMenunggu = currentBooking.statusAlur === 'Menunggu Negosiasi' || currentBooking.status === 'submitted' || currentBooking.status === 'negotiation';
  const isApproved = currentBooking.statusAlur === 'Disetujui' || currentBooking.status === 'approved' || (currentBooking.statusTahapNum || 0) >= 2;
  const isCancelled = currentBooking.statusAlur === 'Dibatalkan' || currentBooking.status === 'cancelled';

  // Subtotal calculation before negotiation discount
  const basePrice = currentBooking.hargaDasar || 0;
  const addonsTotal = (currentBooking.komponenTambahan || []).reduce((acc, curr) => acc + (curr.harga || 0), 0);
  const initialSubtotal = basePrice + addonsTotal;
  const finalTotal = currentBooking.totalBiaya || initialSubtotal;
  const negotiationDiscount = initialSubtotal > finalTotal ? initialSubtotal - finalTotal : 0;
  const dpAmount = Math.min(finalTotal, 1000000);

  const quickQuestions = [
    'Halo Admin, apakah rincian kustomisasi saya sudah sesuai?',
    'Bisakah jadwal fitting gaun disesuaikan hari Sabtu?',
    'Apakah ada paket diskon tambahan untuk acara ini?',
    'Berapa DP minimal yang harus kami siapkan untuk mengunci tanggal?'
  ];

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Top Header Banner */}
      <div className="bg-gradient-to-r from-[#0B1325] via-[#162A45] to-[#1B2D50] text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-[#2B3B5C] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-amber-300 text-xs uppercase font-bold tracking-widest mb-1">
            <Sparkles className="w-4 h-4" />
            <span>Negosiasi &amp; Konfirmasi Pesanan</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white">
            Ruang Negosiasi & Konfirmasi #{currentBooking.id}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
            Diskusikan penyesuaian layanan, komponen kustomisasi, jadwal pelaksanaan, dan kesepakatan harga langsung dengan Admin Semoga Bridal.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => onNavigateTab && onNavigateTab('booking-saya')}
            className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-white/10 text-white font-bold text-xs hover:bg-white/20 transition border border-white/20"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Pesanan Saya</span>
          </button>

          {/* Booking Switcher Selector */}
          {userBookings.length > 1 && (
            <div className="flex items-center space-x-2 bg-[#15233E] p-1.5 rounded-2xl border border-[#2B3B5C]">
              <span className="text-[11px] text-slate-300 pl-2 font-medium">Pilih:</span>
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
          )}
        </div>
      </div>

      {/* UC-02 Real-time System Notification Banner */}
      {isMenunggu && (
        <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm">
          <div className="flex items-start space-x-3">
            <div className="w-9 h-9 rounded-xl bg-amber-200 text-amber-900 flex items-center justify-center shrink-0 mt-0.5">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-900">
                🔔 Sesi Negosiasi Sedang Berlangsung
              </h4>
              <p className="text-xs text-amber-800/90 mt-0.5">
                Admin Semoga Bridal siap mendiskusikan kebutuhan Anda. Silakan sampaikan permintaan perubahan atau tawaran pada kolom chat di bawah. Setelah kesepakatan tercapai, Admin akan menyetujui dan mengunci invoice.
              </p>
            </div>
          </div>
          <span className="self-end sm:self-auto px-3 py-1 rounded-full bg-amber-200 text-amber-900 text-[10px] font-bold shrink-0">
            Status: Menunggu Negosiasi
          </span>
        </div>
      )}

      {isApproved && (
        <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm">
          <div className="flex items-start space-x-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-200 text-emerald-900 flex items-center justify-center shrink-0 mt-0.5">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-900">
                ✅ Notifikasi Konfirmasi: Kesepakatan Berhasil Dicapai & Invoice Terkunci!
              </h4>
              <p className="text-xs text-emerald-800/90 mt-0.5">
                Admin Semoga Bridal telah menyetujui pesanan Anda dengan Total Biaya Final{' '}
                <span className="font-extrabold text-emerald-950">
                  Rp {finalTotal.toLocaleString('id-ID')}
                </span>
                . Slot tanggal acara telah diamankan dan invoice siap dibayar ({currentBooking.skemaPembayaran === 'lunas' ? 'pelunasan penuh 100%' : 'DP minimal Rp 1.000.000'}).
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigateTab && onNavigateTab('pembayaran')}
            className="self-end sm:self-auto px-5 py-2.5 rounded-xl bg-emerald-800 text-white font-bold text-xs hover:bg-emerald-900 shadow-md transition flex items-center space-x-2 shrink-0"
          >
            <span>{currentBooking.skemaPembayaran === 'lunas' ? 'Bayar Lunas Sekarang' : 'Bayar DP Sekarang'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {isCancelled && (
        <div className="p-4 sm:p-5 rounded-2xl bg-rose-50 border border-rose-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm">
          <div className="flex items-start space-x-3">
            <div className="w-9 h-9 rounded-xl bg-rose-200 text-rose-900 flex items-center justify-center shrink-0 mt-0.5">
              <AlertCircle className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-rose-900">
                ❌ Status Pesanan: Dibatalkan
              </h4>
              <p className="text-xs text-rose-800/90 mt-0.5">
                Kesepakatan tidak tercapai dalam proses negosiasi atau pesanan dibatalkan oleh Admin. Slot tanggal acara telah dibuka kembali.
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigateTab && onNavigateTab('booking')}
            className="self-end sm:self-auto px-5 py-2.5 rounded-xl bg-rose-900 text-white font-bold text-xs hover:bg-rose-950 shadow-sm transition shrink-0"
          >
            Ajukan Booking Baru
          </button>
        </div>
      )}

      {/* Main Grid Layout: Chat Room (8 cols) & Live Invoice Breakdown (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Chat Conversation Card (8 cols) */}
        <div className="lg:col-span-8 bg-white rounded-3xl border border-[#EAE2D4] shadow-sm flex flex-col h-[480px] sm:h-[560px] lg:h-[620px] overflow-hidden">
          {/* Partner Header */}
          <div className="p-4 sm:px-6 bg-gradient-to-r from-[#FAF8F5] to-white border-b border-[#EAE2D4] flex items-center justify-between shrink-0">
            <div className="flex items-center space-x-3">
              <div className="relative">
                <div className="w-10 h-10 rounded-full bg-[#0B1325] flex items-center justify-center text-amber-300 shadow">
                  <Headphones className="w-5 h-5" />
                </div>
                <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-white rounded-full" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h2 className="text-sm font-bold text-slate-900">
                    ADMIN SEMOGA BRIDAL KUPANG
                  </h2>
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                    Online
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Konsultasi Paket • Kustomisasi Layanan • Penyesuaian Harga
                </p>
              </div>
            </div>

            <StatusBadge status={currentBooking.statusAlur} />
          </div>

          {/* Chat Messages Body with Error Boundary & Safe Rendering */}
          <ChatErrorBoundary>
            <div className="flex-1 p-5 sm:p-6 overflow-y-auto space-y-4 bg-gradient-to-b from-[#FBF9F5] to-white">
              <div className="text-center my-1">
                <span className="inline-block px-4 py-1.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-medium border border-slate-200">
                  Ruang diskusi resmi pesanan #{currentBooking.id} • Dibuat pada {currentBooking.tanggalBooking || '2026'}
                </span>
              </div>

              {(currentBooking?.chatNegosiasi || []).map((msg, idx) => {
                if (!msg) return null;
                const rawSender = msg?.sender || msg?.sender_role || 'pelanggan';
                const senderRole = typeof rawSender === 'object' ? (rawSender?.role || 'pelanggan') : String(rawSender);
                const isPelanggan = senderRole.toLowerCase() === 'pelanggan';
                const senderLabel = isPelanggan
                  ? 'Anda (Klien)'
                  : (msg?.sender_name || 'Admin Semoga Bridal');
                const timeDisplay = msg?.time || (msg?.created_at ? new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '') || 'WITA';
                const messageText = typeof msg?.text === 'string' ? msg.text : (typeof msg?.message === 'string' ? msg.message : '');
                const msgKey = msg?.id || `cust-chat-${idx}-${timeDisplay}`;

                return (
                  <div
                    key={msgKey}
                    className={`flex flex-col ${isPelanggan ? 'items-end' : 'items-start'}`}
                  >
                    <span className="text-[10px] text-slate-400 mb-1 px-1">
                      {senderLabel} • {timeDisplay}
                    </span>
                    <div
                      className={`max-w-[85%] sm:max-w-[75%] rounded-2xl p-4 text-xs leading-relaxed shadow-sm ${
                        isPelanggan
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

          {/* Quick Discussion Chips */}
          {!isCancelled && (
            <div className="px-4 py-2 bg-[#FAF8F5] border-t border-[#EAE2D4] flex items-center space-x-2 overflow-x-auto text-[11px] no-scrollbar shrink-0">
              <span className="text-slate-400 font-semibold shrink-0 text-[10px]">Tanya cepat:</span>
              {quickQuestions.map((chip, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleQuickChip(chip)}
                  className="px-3 py-1 rounded-full bg-white border border-slate-200 text-slate-600 hover:border-amber-400 hover:text-amber-900 transition whitespace-nowrap shrink-0 shadow-2xs"
                >
                  {chip}
                </button>
              ))}
            </div>
          )}

          {/* Chat Input Form */}
          <form
            onSubmit={handleSend}
            className="p-3 sm:p-4 bg-white border-t border-[#EAE2D4] flex items-center space-x-2 sm:space-x-3 shrink-0"
          >
            <input
              type="text"
              disabled={isCancelled}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={
                isCancelled
                  ? 'Sesi negosiasi telah ditutup karena pesanan dibatalkan.'
                  : 'Ketik pesan negosiasi atau pertanyaan kepada Admin...'
              }
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 focus:ring-2 focus:ring-amber-400 focus:border-amber-400 disabled:bg-slate-100 disabled:cursor-not-allowed"
            />
            <button
              type="submit"
              disabled={!inputText.trim() || isCancelled}
              className="p-2.5 rounded-xl bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] hover:brightness-105 disabled:opacity-40 transition shadow-md shrink-0"
              title="Kirim Pesan Negosiasi"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        </div>

        {/* Live Invoice & Order Breakdown (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-[#EAE2D4] shadow-sm space-y-5">
            <div className="border-b border-[#EAE2D4] pb-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-amber-700 uppercase tracking-widest">
                  Rincian Biaya Terbaru
                </span>
                {isApproved && (
                  <span className="flex items-center space-x-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                    <Lock className="w-3 h-3" />
                    <span>Invoice Terkunci</span>
                  </span>
                )}
              </div>
              <h3 className="font-serif text-lg font-bold text-slate-900 mt-1">
                {currentBooking.namaPaket}
              </h3>
              <p className="text-xs text-slate-500">
                Kategori: {currentBooking.jenisAcara || 'Wedding'}
              </p>
            </div>

            {/* Financial Details */}
            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Harga Paket Dasar:</span>
                <span className="font-semibold text-slate-800">
                  Rp {basePrice.toLocaleString('id-ID')}
                </span>
              </div>

              {/* Addons List */}
              {(currentBooking.komponenTambahan || []).length > 0 && (
                <div className="space-y-1.5 py-1 border-b border-slate-100">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                    Kustomisasi Layanan:
                  </span>
                  {currentBooking.komponenTambahan.map((addon, i) => (
                    <div key={i} className="flex justify-between pl-2 text-slate-600">
                      <span>• {addon.nama}:</span>
                      <span className="font-medium text-slate-800">
                        +Rp {(addon.harga || 0).toLocaleString('id-ID')}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Negotiation Adjustment / Discount */}
              {negotiationDiscount > 0 && (
                <div className="flex justify-between py-1 border-b border-slate-100 text-emerald-700 font-semibold">
                  <span>Penyesuaian Negosiasi (Diskon):</span>
                  <span>-Rp {negotiationDiscount.toLocaleString('id-ID')}</span>
                </div>
              )}

              {/* Final Agreed Total */}
              <div className="pt-2 flex justify-between items-baseline border-t border-slate-200">
                <span className="text-xs font-bold text-slate-900">Total Biaya Final:</span>
                <span className="font-serif text-lg font-extrabold text-[#0B1325]">
                  Rp {finalTotal.toLocaleString('id-ID')}
                </span>
              </div>

              {/* Down Payment 1 info */}
              <div className="p-3 bg-[#FAF8F5] rounded-xl border border-[#EAE2D4] text-[11px] space-y-1 text-slate-600">
                <div className="flex justify-between font-bold text-slate-800">
                  <span>Estimasi DP (Minimal):</span>
                  <span className="text-amber-800">Rp {dpAmount.toLocaleString('id-ID')}</span>
                </div>
                <p className="text-[10px] text-slate-500">
                  Wajib dibayarkan setelah persetujuan untuk mengunci slot tanggal di Kota Kupang.
                </p>
              </div>
            </div>

            {/* Decision Call-to-Action */}
            <div className="pt-2">
              {isApproved ? (
                <button
                  type="button"
                  onClick={() => onNavigateTab && onNavigateTab('pembayaran')}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] text-xs font-bold flex items-center justify-center space-x-2 shadow-lg hover:brightness-105 transition"
                >
                  <CreditCard className="w-4 h-4" />
                  <span>Lanjut ke Pembayaran DP</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : isCancelled ? (
                <button
                  type="button"
                  onClick={() => onNavigateTab && onNavigateTab('booking')}
                  className="w-full py-3 rounded-xl bg-rose-900 text-white text-xs font-bold flex items-center justify-center space-x-2 shadow hover:bg-rose-950 transition"
                >
                  <span>Ajukan Booking Baru</span>
                </button>
              ) : (
                <div className="p-3.5 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 text-[11px] leading-relaxed text-center">
                  ⏳ <strong>Menunggu Persetujuan Admin:</strong> Diskusikan kebutuhan Anda dengan Admin. Admin akan mengonfirmasi kesepakatan dan mengunci invoice agar tombol pembayaran terbuka.
                </div>
              )}
            </div>
          </div>

          {/* Event Details Card */}
          <div className="bg-[#FAF8F5] rounded-3xl p-5 border border-[#EAE2D4] text-xs space-y-3">
            <h4 className="font-bold text-slate-800 flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-amber-600" />
              <span>Detail Pelaksanaan Acara</span>
            </h4>
            <div className="space-y-1 pl-6 text-slate-600">
              <p>
                <strong className="text-slate-800">Tanggal:</strong> {currentBooking.tanggalAcara}
              </p>
              <p>
                <strong className="text-slate-800">Lokasi:</strong> {currentBooking.lokasiAcara}
              </p>
              {currentBooking.catatanKhusus && (
                <p>
                  <strong className="text-slate-800">Catatan:</strong> {currentBooking.catatanKhusus}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
