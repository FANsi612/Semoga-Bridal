import React, { useEffect } from 'react';
import { X, CheckCircle2, AlertTriangle, Sparkles, MessageCircle, Calendar, ShieldCheck, Heart, Camera } from 'lucide-react';
import { WEDDING_PACKAGES } from '../../data/catalogData';

export default function PaketDetailPublicModal({ paket, isOpen, onClose, onNavigateBooking }) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !paket) return null;

  // Resolusi data lengkap dengan fallback resmi dari katalog data asli Semoga Bridal
  const rawName = (paket.nama || '').toLowerCase();
  const rawId = (paket.id || '').toLowerCase();
  const slugId =
    paket.slug === 'paket-silver' || rawId === 'silver' || rawName.includes('silver') ? 'silver' :
    paket.slug === 'paket-gold' || rawId === 'gold' || rawName.includes('gold') ? 'gold' :
    paket.slug === 'paket-platinum' || rawId === 'platinum' || rawName.includes('platinum') ? 'platinum' :
    paket.slug === 'paket-diamond' || rawId === 'diamond' || rawName.includes('diamond') ? 'diamond' :
    rawId;
  const fallback = WEDDING_PACKAGES.find(p => p.id === slugId || p.id === rawId || p.nama?.toLowerCase() === rawName) || {};

  const namaPaket = paket.nama || fallback.nama || 'Paket Pernikahan';
  const hargaDasar = paket.hargaDasar || fallback.hargaDasar || 0;
  const deskripsi = paket.deskripsi || fallback.deskripsi || '';

  const preweddingList = (Array.isArray(paket.prewedding) && paket.prewedding.length > 0) ? paket.prewedding : (fallback.prewedding || null);
  const dekorasiList = (Array.isArray(paket.dekorasi) && paket.dekorasi.length > 0) ? paket.dekorasi : (fallback.dekorasi || []);
  const makeUpList = (Array.isArray(paket.makeUp) && paket.makeUp.length > 0) ? paket.makeUp : (fallback.makeUp || []);
  const resepsiList = (Array.isArray(paket.resepsi) && paket.resepsi.length > 0) ? paket.resepsi : (fallback.resepsi || []);
  const bonusList = (Array.isArray(paket.bonus) && paket.bonus.length > 0) ? paket.bonus : (fallback.bonus || []);
  const fasilitasList = (Array.isArray(paket.fasilitas) && paket.fasilitas.length > 0) ? paket.fasilitas : [];
  const ketentuanList = (Array.isArray(paket.ketentuan) && paket.ketentuan.length > 0) ? paket.ketentuan : ((Array.isArray(paket.catatanPenting) && paket.catatanPenting.length > 0) ? paket.catatanPenting : (fallback.ketentuan || fallback.catatanPenting || [
    'Saat mencoba pakaian pengantin wajib memberikan DP minimal Rp 1.000.000',
    'Biaya angkut Pergi Pulang di tanggung Klien',
    'Apabila terjadi pembatalan dari klien maka DP di nyatakan hangus',
    'Pelunasan tiga hari sebelum hari H (H-3)'
  ]));

  const isDiamond = slugId === 'diamond' || namaPaket.toLowerCase().includes('diamond');
  const isPlatinum = slugId === 'platinum' || namaPaket.toLowerCase().includes('platinum');
  const isGold = slugId === 'gold' || namaPaket.toLowerCase().includes('gold');

  const handleConsultWhatsApp = () => {
    const message = encodeURIComponent(
      `Halo Admin Semoga Bridal, saya tertarik dengan informasi ${namaPaket} (Rp ${hargaDasar.toLocaleString('id-ID')}). Bisakah saya berkonsultasi mengenai detail fasilitas dan ketersediaan jadwalnya?`
    );
    window.open(`https://wa.me/6282147767118?text=${message}`, '_blank');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-package-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in"
    >
      <div className="bg-white rounded-3xl shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden border border-[#EAE2D4]">
        
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-[#0B1325] via-[#162A45] to-[#1B2D50] text-white p-6 sm:p-8 flex items-start justify-between shrink-0">
          <div className="space-y-1">
            <div className="flex items-center space-x-2 text-amber-300 text-[11px] uppercase tracking-widest font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Rincian Fasilitas &amp; Cakupan Layanan Lengkap</span>
              <span className="text-[10px] bg-amber-400/20 text-amber-300 px-2.5 py-0.5 rounded-full border border-amber-400/30">
                Resmi Semoga Bridal
              </span>
            </div>
            <h2 id="modal-package-title" className="text-2xl sm:text-3xl font-serif font-bold text-white">
              {namaPaket}
            </h2>
            <div className="flex items-baseline space-x-2 pt-1">
              <span className="text-amber-400 text-2xl font-serif font-extrabold">
                Rp {hargaDasar.toLocaleString('id-ID')}
              </span>
              <span className="text-xs text-slate-300 font-medium">
                (Harga Dasar Paket)
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Tutup Dialog"
            className="p-2 rounded-full bg-white/10 text-white hover:bg-white/20 transition focus:outline-none focus:ring-2 focus:ring-amber-400"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body Scroll Area */}
        <div className="p-6 sm:p-8 space-y-6 overflow-y-auto text-xs text-slate-700">
          
          {/* Highlight Khusus Paket Diamond / Platinum / Gold */}
          {isDiamond && (
            <div className="p-4 bg-gradient-to-r from-amber-200/50 via-yellow-100/60 to-amber-300/50 rounded-2xl border-2 border-amber-400 text-amber-950 flex items-start space-x-3 shadow-sm">
              <span className="text-3xl">👑</span>
              <div>
                <span className="font-extrabold text-xs uppercase tracking-wide block text-amber-950">
                  Fasilitas &amp; Benefit Mahakarya Paket Diamond
                </span>
                <p className="text-[11px] text-slate-700 mt-1 leading-relaxed">
                  Paket termewah &amp; terlengkap Semoga Bridal: Termasuk <strong>Free 2 Jas Orang Tua</strong>, <strong>Free 7 Kebaya Pemegang Dulang</strong>, <strong>Bonus Make Up 2 Orang Tua</strong>, <strong>Free Souvenir 150 Pcs</strong>, serta <strong>Video ME (Moment Emotion)</strong> dan <strong>Video Liputan Pernikahan</strong>!
                </p>
              </div>
            </div>
          )}

          {isPlatinum && (
            <div className="p-4 bg-indigo-50/80 rounded-2xl border border-indigo-200 text-indigo-950 flex items-start space-x-3 shadow-sm">
              <span className="text-2xl">✨</span>
              <div>
                <span className="font-extrabold text-xs uppercase tracking-wide block text-indigo-950">
                  Fasilitas Unggulan Paket Platinum
                </span>
                <p className="text-[11px] text-indigo-900 mt-1 leading-relaxed">
                  Mencakup <strong>Spot Photobooth Tamu</strong>, <strong>Video Liputan Pernikahan</strong>, <strong>Undangan 200 Pcs</strong>, dan <strong>Kue Tamu 100 Potong</strong> untuk perayaan resepsi yang mewah dan berkesan.
                </p>
              </div>
            </div>
          )}

          {isGold && (
            <div className="p-4 bg-amber-50/80 rounded-2xl border border-amber-200 text-amber-950 flex items-start space-x-3 shadow-sm">
              <span className="text-2xl">🌟</span>
              <div>
                <span className="font-extrabold text-xs uppercase tracking-wide block text-amber-950">
                  Fasilitas Unggulan Paket Gold
                </span>
                <p className="text-[11px] text-amber-900 mt-1 leading-relaxed">
                  Pilihan favorit calon pengantin di Kupang: Lengkap dengan <strong>Sesi Foto Prewedding</strong>, <strong>Make Up 2 Orang Tua &amp; Saksi</strong>, <strong>Video Liputan Pernikahan</strong>, serta <strong>Undangan 150 Pcs</strong>.
                </p>
              </div>
            </div>
          )}

          {deskripsi && (
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 text-slate-600 leading-relaxed">
              {deskripsi}
            </div>
          )}

          {/* Fasilitas Paket Non-Wedding (jika ada) */}
          {fasilitasList.length > 0 && dekorasiList.length === 0 && (
            <div className="bg-[#FAF8F5] p-5 rounded-2xl border border-[#EAE2D4] shadow-xs">
              <div className="flex items-center justify-between mb-3 border-b border-[#EAE2D4] pb-2">
                <h3 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] flex items-center space-x-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-amber-600" />
                  <span>Cakupan Fasilitas Layanan</span>
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                  {fasilitasList.length} Fasilitas
                </span>
              </div>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {fasilitasList.map((item, i) => (
                  <li key={i} className="flex items-start space-x-2 text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Grid Cakupan Layanan Lengkap Sesuai Brosur Asli */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Left Column: Prewedding & Dekorasi */}
            <div className="space-y-6">
              {preweddingList && preweddingList.length > 0 && (
                <div className="bg-[#FAF8F5] p-5 rounded-2xl border border-[#EAE2D4] shadow-xs">
                  <div className="flex items-center justify-between mb-3 border-b border-[#EAE2D4] pb-2">
                    <h3 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] flex items-center space-x-1.5">
                      <Camera className="w-3.5 h-3.5 text-amber-600" />
                      <span>Sesi Foto Prewedding</span>
                    </h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                      {preweddingList.length} Poin
                    </span>
                  </div>
                  <ul className="space-y-2">
                    {preweddingList.map((item, i) => (
                      <li key={i} className="flex items-start space-x-2 text-slate-700">
                        <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {dekorasiList.length > 0 && (
                <div className="bg-[#FAF8F5] p-5 rounded-2xl border border-[#EAE2D4] shadow-xs">
                  <div className="flex items-center justify-between mb-3 border-b border-[#EAE2D4] pb-2">
                    <h3 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] flex items-center space-x-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-amber-600" />
                      <span>Dekorasi Acara Lengkap</span>
                    </h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                      {dekorasiList.length} Titik Dekor
                    </span>
                  </div>
                  <ul className="space-y-2">
                    {dekorasiList.map((item, i) => (
                      <li key={i} className="flex items-start space-x-2 text-slate-700">
                        <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Right Column: Make Up & Resepsi */}
            <div className="space-y-6">
              {makeUpList.length > 0 && (
                <div className="bg-[#FAF8F5] p-5 rounded-2xl border border-[#EAE2D4] shadow-xs">
                  <div className="flex items-center justify-between mb-3 border-b border-[#EAE2D4] pb-2">
                    <h3 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] flex items-center space-x-1.5">
                      <Heart className="w-3.5 h-3.5 text-amber-600" />
                      <span>Tata Rias / Make Up</span>
                    </h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                      {makeUpList.length} Sesi Rias
                    </span>
                  </div>
                  <ul className="space-y-2">
                    {makeUpList.map((item, i) => (
                      <li key={i} className="flex items-start space-x-2 text-slate-700">
                        <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {resepsiList.length > 0 && (
                <div className="bg-[#FAF8F5] p-5 rounded-2xl border border-[#EAE2D4] shadow-xs">
                  <div className="flex items-center justify-between mb-3 border-b border-[#EAE2D4] pb-2">
                    <h3 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] flex items-center space-x-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                      <span>Busana &amp; Resepsi</span>
                    </h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                      {resepsiList.length} Layanan
                    </span>
                  </div>
                  <ul className="space-y-2">
                    {resepsiList.map((item, i) => (
                      <li key={i} className="flex items-start space-x-2 text-slate-700">
                        <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

          </div>

          {/* Full-Width Row: Bonus Spesial Paket */}
          {bonusList.length > 0 && (
            <div className="bg-gradient-to-br from-[#FCF8EE] via-[#FAF5E6] to-[#F7EDD2] p-5 sm:p-6 rounded-2xl border border-amber-300 shadow-sm">
              <div className="flex items-center justify-between mb-3 border-b border-amber-300/80 pb-2">
                <h3 className="font-bold text-amber-950 uppercase tracking-wider text-[11px] flex items-center space-x-1.5">
                  <Sparkles className="w-4 h-4 text-amber-700" />
                  <span>Daftar Bonus Paket Istimewa (Termasuk Bebas Biaya)</span>
                </h3>
                <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-amber-300/80 text-amber-950">
                  {bonusList.length} Item Bonus
                </span>
              </div>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-amber-900 font-medium">
                {bonusList.map((item, i) => (
                  <li key={i} className="flex items-start space-x-2">
                    <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Ketentuan H-3 & Catatan Penting Box Sesuai Brosur Asli */}
          <div className="p-5 bg-amber-50/90 rounded-2xl border border-amber-200 text-amber-900 space-y-2 text-[11px]">
            <div className="flex items-center space-x-2 font-bold uppercase tracking-wider">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Syarat &amp; Ketentuan Pemesanan (Catatan Resmi)</span>
            </div>
            <ul className="space-y-1.5 pl-5 list-disc text-slate-700">
              {ketentuanList.map((c, idx) => (
                <li key={idx} className="leading-relaxed">
                  {c.includes('H-3') || c.includes('tiga hari') ? (
                    <strong className="text-amber-900">{c}</strong>
                  ) : (
                    c
                  )}
                </li>
              ))}
            </ul>
          </div>

        </div>

        {/* Modal Footer Actions */}
        <div className="p-6 bg-[#FAF8F5] border-t border-[#EAE2D4] flex flex-col sm:flex-row items-center justify-between gap-4 shrink-0">
          <div className="flex items-center space-x-2 text-[11px] text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Kapasitas maksimal 1 acara per hari demi totalitas mutu</span>
          </div>

          <div className="flex flex-wrap items-center space-x-3 w-full sm:w-auto justify-end gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-100 transition"
            >
              Tutup
            </button>
            <button
              onClick={handleConsultWhatsApp}
              className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs font-bold hover:bg-slate-50 transition flex items-center space-x-1.5 shadow-xs"
            >
              <MessageCircle className="w-4 h-4 text-emerald-600" />
              <span>WhatsApp Admin (082147767118)</span>
            </button>
            {onNavigateBooking && (
              <button
                onClick={() => onNavigateBooking(slugId)}
                className="px-5 py-2.5 rounded-xl bg-[#0B1325] text-amber-300 text-xs font-extrabold shadow-md hover:bg-[#162A45] transition flex items-center space-x-2"
              >
                <Calendar className="w-4 h-4 text-amber-300" />
                <span>Ajukan Booking Paket Ini</span>
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
