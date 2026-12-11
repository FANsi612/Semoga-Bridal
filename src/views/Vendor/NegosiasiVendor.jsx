import React, { useState, useMemo } from 'react';
import { useBridal } from '../../context/BridalContext';
import {
  MessageSquare,
  Send,
  Calendar,
  MapPin,
  CheckCircle2,
  Sparkles,
  DollarSign,
  Package,
  Clock,
  RefreshCw,
  FileText,
  UserCheck,
} from 'lucide-react';

/**
 * NegosiasiVendor — Workspace Terintegrasi Vendor <-> Admin untuk setiap Booking.
 * Menghubungkan akun vendor (mis. hendriktonak716@gmail.com / Ayu Salon) ke daftar booking
 * untuk meninjau rencana pernikahan, menerima penawaran Admin, mengajukan negosiasi honor,
 * serta mengirim umpan balik pelaksanaan langsung ke Admin Semoga Bridal.
 */
export default function NegosiasiVendor({ activeVendor }) {
  const {
    bookings,
    confirmVendorTask,
    sendVendorNegotiationMessage,
    refreshBookings,
    showToast,
  } = useBridal();

  const [filterMode, setFilterMode] = useState('all'); // all | assigned | discussed
  const [selectedBookingId, setSelectedBookingId] = useState(
    () => bookings?.[0]?.id || null
  );
  const [statusTag, setStatusTag] = useState('Diskusi Rencana');
  const [proposedFeeInput, setProposedFeeInput] = useState('');
  const [feedbackText, setFeedbackText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    if (!refreshBookings) return;
    setIsRefreshing(true);
    try {
      await refreshBookings();
      showToast('Data koordinasi & penawaran terbaru dimuat.');
    } finally {
      setIsRefreshing(false);
    }
  };

  const vendorRoleKey = useMemo(() => {
    const cat = (activeVendor?.jenisLayanan || 'mua').toLowerCase();
    if (cat.includes('mua')) return 'mua';
    if (cat.includes('dok')) return 'dokumentasi';
    if (cat.includes('cat')) return 'catering';
    if (cat.includes('mc')) return 'mc';
    return cat.replace(/[^a-z0-9]+/g, '_');
  }, [activeVendor?.jenisLayanan]);

  const getVendorRoleInBooking = (b) => {
    if (!b?.alokasiVendor) return null;
    for (const [k, alloc] of Object.entries(b.alokasiVendor)) {
      if (
        alloc?.vendorId === activeVendor?.id ||
        alloc?.nama === activeVendor?.nama ||
        (activeVendor?.rawId && alloc?.vendorId === activeVendor.rawId)
      ) {
        return k;
      }
    }
    return null;
  };

  const filteredBookings = useMemo(() => {
    return (bookings || []).filter((b) => {
      if (filterMode === 'assigned') return Boolean(getVendorRoleInBooking(b));
      if (filterMode === 'discussed') return (b.vendorNegotiations || []).length > 0;
      return true;
    });
  }, [bookings, filterMode, activeVendor]);

  const activeBooking = useMemo(() => {
    return (
      filteredBookings.find((b) => b.id === selectedBookingId) ||
      filteredBookings[0] ||
      null
    );
  }, [filteredBookings, selectedBookingId]);

  const matchedRole = activeBooking ? getVendorRoleInBooking(activeBooking) : null;
  const activeAlloc = matchedRole ? activeBooking?.alokasiVendor?.[matchedRole] : null;
  const isConfirmed = activeAlloc?.statusKerja === 'Vendor Terkonfirmasi';
  const currentOfferFee = Number(activeAlloc?.fee || activeVendor?.fee || 0);
  const thread = activeBooking?.vendorNegotiations || [];

  const handleSendFeedback = async (e) => {
    e.preventDefault();
    if (!activeBooking) return;
    if (!feedbackText.trim() && !proposedFeeInput.trim()) {
      showToast('Tulis pesan umpan balik atau masukkan nominal penawaran honor.', 'error');
      return;
    }

    setIsSending(true);
    try {
      const feeNum = proposedFeeInput ? Number(proposedFeeInput.replace(/\D/g, '')) : null;
      await sendVendorNegotiationMessage(activeBooking.id, {
        senderRole: 'vendor',
        senderName: `${activeVendor?.nama || 'Mitra Vendor'}${activeVendor?.email ? ` (${activeVendor.email})` : ''}`,
        vendorId: activeVendor?.id || 'vnd-01',
        roleKey: matchedRole || vendorRoleKey,
        statusTag: feeNum && statusTag === 'Diskusi Rencana' ? 'Penawaran Honor' : statusTag,
        proposedFee: feeNum,
        text: feedbackText.trim(),
      });
      setFeedbackText('');
      setProposedFeeInput('');
    } finally {
      setIsSending(false);
    }
  };

  const handleQuickAcceptOffer = async () => {
    if (!activeBooking) return;
    setIsSending(true);
    try {
      const roleToConfirm = matchedRole || vendorRoleKey;
      await confirmVendorTask(activeBooking.id, roleToConfirm, activeVendor?.id || 'vnd-01');
      await sendVendorNegotiationMessage(activeBooking.id, {
        senderRole: 'vendor',
        senderName: `${activeVendor?.nama || 'Mitra Vendor'}${activeVendor?.email ? ` (${activeVendor.email})` : ''}`,
        vendorId: activeVendor?.id || 'vnd-01',
        roleKey: roleToConfirm,
        statusTag: 'Siap & Setuju',
        proposedFee: currentOfferFee || null,
        text: `Kami menyetujui penawaran dan menyatakan siap bertugas untuk acara ${activeBooking.namaKlien} (${activeBooking.tanggalAcara}).`,
      });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Banner */}
      <div className="bg-white rounded-3xl p-5 sm:p-7 border border-[#EAE2D4] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-amber-700 text-[11px] uppercase font-bold tracking-wider mb-1">
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            <span>Koordinasi Langsung Vendor &harr; Admin</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-serif font-bold text-slate-900">
            Penawaran, Negosiasi &amp; Umpan Balik Rencana Acara
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Terhubung ke setiap pesanan klien. Ajukan penawaran honor, bahas jadwal teknis, dan kirim umpan balik langsung kepada Admin Semoga Bridal.
          </p>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 shrink-0">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            title="Muat ulang penawaran & balasan terbaru dari Admin"
            className="px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 flex items-center gap-1.5 transition disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Memuat...' : 'Segarkan'}</span>
          </button>
          {[
            { id: 'all', label: `Semua Booking (${(bookings || []).length})` },
            { id: 'assigned', label: 'Tugas Saya' },
            { id: 'discussed', label: 'Ada Diskusi' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterMode(f.id)}
              className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                filterMode === f.id
                  ? 'bg-[#0B1325] text-amber-300 shadow'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Kolom Kiri: Daftar Booking Klien (4 cols) */}
        <div className="lg:col-span-4 bg-white rounded-3xl border border-[#EAE2D4] shadow-sm p-4 space-y-2.5 max-h-[680px] overflow-y-auto">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1">
            Daftar Pesanan Acara ({filteredBookings.length})
          </h3>

          {filteredBookings.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400 bg-[#FAF8F5] rounded-2xl border border-dashed border-[#EAE2D4]">
              Tidak ada booking pada filter ini.
            </div>
          ) : (
            filteredBookings.map((b) => {
              const isSelected = activeBooking?.id === b.id;
              const myRole = getVendorRoleInBooking(b);
              const msgCount = (b.vendorNegotiations || []).length;
              const alloc = myRole ? b.alokasiVendor?.[myRole] : null;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSelectedBookingId(b.id)}
                  className={`w-full text-left p-3.5 rounded-2xl border transition space-y-1.5 ${
                    isSelected
                      ? 'bg-[#0B1325] text-white border-[#0B1325] shadow-md'
                      : 'bg-[#FAF8F5] hover:bg-amber-50/60 text-slate-800 border-[#EAE2D4]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-bold text-xs line-clamp-1">
                      {b.namaKlien || 'Calon Pengantin'}
                    </div>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full shrink-0 ${
                      isSelected ? 'bg-amber-400/20 text-amber-300' : 'bg-white border border-slate-200 text-slate-600'
                    }`}>
                      #{b.id}
                    </span>
                  </div>

                  <div className={`text-[11px] flex flex-wrap items-center gap-x-3 gap-y-1 ${isSelected ? 'text-slate-300' : 'text-slate-500'}`}>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-amber-500" />
                      {b.tanggalAcara || '-'}
                    </span>
                    <span className="flex items-center gap-1">
                      <Package className="w-3 h-3 text-amber-500" />
                      {b.namaPaket || b.jenisAcara}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    {alloc ? (
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        alloc.statusKerja === 'Vendor Terkonfirmasi'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-900'
                      }`}>
                        {alloc.statusKerja === 'Vendor Terkonfirmasi' ? '✓ Siap Bertugas' : 'Menunggu Respon'}
                      </span>
                    ) : (
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                        isSelected ? 'bg-white/10 text-slate-300' : 'bg-slate-200/70 text-slate-600'
                      }`}>
                        Terbuka untuk Penawaran
                      </span>
                    )}

                    {msgCount > 0 && (
                      <span className={`text-[10px] font-bold flex items-center gap-1 ${
                        isSelected ? 'text-amber-300' : 'text-indigo-700'
                      }`}>
                        <MessageSquare className="w-3 h-3" />
                        <span>{msgCount}</span>
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Kolom Kanan: Rincian Rencana Acara + Thread Negosiasi & Umpan Balik (8 cols) */}
        <div className="lg:col-span-8 bg-white rounded-3xl border border-[#EAE2D4] shadow-sm overflow-hidden flex flex-col">
          {!activeBooking ? (
            <div className="p-12 text-center text-xs text-slate-400">
              Pilih salah satu pesanan di sebelah kiri untuk memulai koordinasi dengan Admin.
            </div>
          ) : (
            <>
              {/* Info Rencana Pernikahan */}
              <div className="p-5 sm:p-6 bg-gradient-to-r from-[#0B1325] via-[#162A45] to-[#1B2D50] text-white space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold text-amber-300 uppercase tracking-widest">
                      Rencana Acara #{activeBooking.id}
                    </span>
                    <h3 className="text-lg sm:text-xl font-serif font-bold mt-0.5">
                      {activeBooking.namaKlien} — {activeBooking.namaPaket}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300 mt-1">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-amber-400" />
                        {activeBooking.tanggalAcara}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-amber-400" />
                        {activeBooking.lokasiAcara || 'Kota Kupang'}
                      </span>
                    </div>
                  </div>

                  {!isConfirmed && (
                    <button
                      type="button"
                      disabled={isSending}
                      onClick={handleQuickAcceptOffer}
                      className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs shadow transition flex items-center space-x-1.5 self-start sm:self-auto shrink-0 disabled:opacity-50"
                    >
                      <UserCheck className="w-4 h-4" />
                      <span>Setuju &amp; Siap Bertugas</span>
                    </button>
                  )}
                  {isConfirmed && (
                    <span className="px-3.5 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 font-bold text-xs inline-flex items-center gap-1.5 self-start sm:self-auto shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                      Terkonfirmasi Siap
                    </span>
                  )}
                </div>

                {/* Info Honor Acuan & Layanan Kustom */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-white/10 text-xs">
                  <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                    <span className="text-[10px] text-slate-400 block">Honor Penawaran Saat Ini</span>
                    <strong className="text-amber-300 text-sm">
                      Rp {currentOfferFee.toLocaleString('id-ID')}
                    </strong>
                    {activeAlloc?.offerStatus && (
                      <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                        {activeAlloc.offerStatus}
                      </span>
                    )}
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 sm:col-span-2">
                    <span className="text-[10px] text-slate-400 block">Tambahan Kustomisasi / Catatan Klien</span>
                    <span className="text-slate-200 text-[11px] line-clamp-2">
                      {(activeBooking.komponenTambahan || []).length > 0
                        ? activeBooking.komponenTambahan.map((k) => k.nama).join(', ')
                        : (activeBooking.catatanTambahan || 'Sesuai standar paket resmi')}
                    </span>
                  </div>
                </div>
              </div>

              {/* Timeline Ringkas Acara (agar vendor tahu jadwal fitting/briefing) */}
              {(activeBooking.timeline || []).length > 0 && (
                <div className="px-5 py-3 bg-[#FAF8F5] border-b border-[#EAE2D4] flex items-center gap-2 overflow-x-auto text-[11px]">
                  <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span className="font-bold text-slate-700 shrink-0">Jadwal:</span>
                  {activeBooking.timeline.map((tl, idx) => (
                    <span key={tl.id || idx} className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 whitespace-nowrap shrink-0">
                      <strong>{tl.nama}:</strong> {tl.tanggal || 'TBA'} ({tl.waktu})
                    </span>
                  ))}
                </div>
              )}

              {/* Thread Negosiasi & Umpan Balik */}
              <div className="p-5 space-y-3 min-h-[260px] max-h-[360px] overflow-y-auto bg-[#FAF8F5]/60">
                {thread.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-400 space-y-1">
                    <FileText className="w-8 h-8 mx-auto opacity-30" />
                    <p>Belum ada percakapan koordinasi dengan Admin pada pesanan ini.</p>
                    <p className="text-[11px]">Kirim penawaran honor atau catatan kesiapan Anda di bawah.</p>
                  </div>
                ) : (
                  thread.map((msg, idx) => {
                    const isVendorMsg = msg.senderRole === 'vendor';
                    return (
                      <div
                        key={msg.id || idx}
                        className={`flex flex-col ${isVendorMsg ? 'items-end' : 'items-start'}`}
                      >
                        <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mb-1 px-1">
                          <span className="font-semibold text-slate-600">
                            {isVendorMsg ? `Anda (${activeVendor?.nama || 'Vendor'})` : (msg.senderName || 'Admin Semoga Bridal')}
                          </span>
                          <span>•</span>
                          <span>{msg.time || 'Baru saja'}</span>
                          {msg.statusTag && (
                            <span className={`px-2 py-0.5 rounded-full font-bold text-[9px] ${
                              msg.statusTag.includes('Disetujui') || msg.statusTag.includes('Siap')
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-900'
                            }`}>
                              {msg.statusTag}
                            </span>
                          )}
                        </div>
                        <div
                          className={`max-w-[85%] rounded-2xl p-3.5 text-xs leading-relaxed shadow-sm space-y-1.5 ${
                            isVendorMsg
                              ? 'bg-[#0B1325] text-white rounded-tr-none'
                              : 'bg-white text-slate-800 border border-[#EAE2D4] rounded-tl-none'
                          }`}
                        >
                          {msg.proposedFee && (
                            <div className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-bold ${
                              isVendorMsg ? 'bg-amber-400/20 text-amber-300' : 'bg-amber-50 text-amber-900 border border-amber-200'
                            }`}>
                              <DollarSign className="w-3 h-3" />
                              <span>Penawaran Honor: Rp {Number(msg.proposedFee).toLocaleString('id-ID')}</span>
                            </div>
                          )}
                          <p>{msg.text}</p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Form Kirim Penawaran / Umpan Balik ke Admin */}
              <form onSubmit={handleSendFeedback} className="p-4 sm:p-5 bg-white border-t border-[#EAE2D4] space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                      Jenis Umpan Balik / Status
                    </label>
                    <select
                      value={statusTag}
                      onChange={(e) => setStatusTag(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-[#FAF8F5] text-xs font-semibold focus:outline-none focus:border-amber-500"
                    >
                      <option value="Diskusi Rencana">Diskusi Rencana &amp; Teknis</option>
                      <option value="Penawaran Honor">Ajukan Penawaran Honor</option>
                      <option value="Siap & Setuju">Konfirmasi Siap &amp; Setuju</option>
                      <option value="Usul Penyesuaian Jadwal">Usul Penyesuaian Jadwal / Perlengkapan</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                      Ajukan Honor / Biaya Vendor (Rp) <span className="font-normal text-slate-400">(Opsional)</span>
                    </label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      placeholder="Contoh: 1250000"
                      value={proposedFeeInput}
                      onChange={(e) => setProposedFeeInput(e.target.value.replace(/\D/g, ''))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-[#FAF8F5] text-xs focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    placeholder="Tulis umpan balik, kebutuhan teknis, atau penawaran untuk Admin..."
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                  <button
                    type="submit"
                    disabled={isSending || (!feedbackText.trim() && !proposedFeeInput.trim())}
                    className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow transition flex items-center gap-1.5 disabled:opacity-50 shrink-0"
                  >
                    {isSending ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    <span>Kirim ke Admin</span>
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
