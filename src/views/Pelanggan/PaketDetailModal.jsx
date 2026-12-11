import React from 'react';
import { X, CheckCircle2, AlertTriangle, Sparkles, Heart, Camera } from 'lucide-react';
import { INITIAL_PAKET_WEDDING } from '../../data/initialData';

export default function PaketDetailModal({ paket, isOpen, onClose, onSelect }) {
  if (!isOpen || !paket) return null;

  // Resolusi data lengkap dengan fallback resmi dari initial data Semoga Bridal
  const rawName = (paket.nama || '').toLowerCase();
  const rawId = (paket.id || '').toLowerCase();
  const slugId =
    paket.slug === 'paket-silver' || rawId === 'silver' || rawName.includes('silver') ? 'silver' :
    paket.slug === 'paket-gold' || rawId === 'gold' || rawName.includes('gold') ? 'gold' :
    paket.slug === 'paket-platinum' || rawId === 'platinum' || rawName.includes('platinum') ? 'platinum' :
    paket.slug === 'paket-diamond' || rawId === 'diamond' || rawName.includes('diamond') ? 'diamond' :
    rawId;
  const fallback = INITIAL_PAKET_WEDDING.find(p => p.id === slugId || p.id === rawId || p.nama?.toLowerCase() === rawName) || {};

  const namaPaket = paket.nama || fallback.nama || 'Paket Pernikahan';
  const hargaDasar = paket.hargaDasar || fallback.hargaDasar || 0;

  const preweddingList = (Array.isArray(paket.prewedding) && paket.prewedding.length > 0) ? paket.prewedding : (fallback.prewedding || null);
  const dekorasiList = (Array.isArray(paket.dekorasi) && paket.dekorasi.length > 0) ? paket.dekorasi : (fallback.dekorasi || []);
  const makeUpList = (Array.isArray(paket.makeUp) && paket.makeUp.length > 0) ? paket.makeUp : (fallback.makeUp || []);
  const resepsiList = (Array.isArray(paket.resepsi) && paket.resepsi.length > 0) ? paket.resepsi : (fallback.resepsi || []);
  const bonusList = (Array.isArray(paket.bonus) && paket.bonus.length > 0) ? paket.bonus : (fallback.bonus || []);
  const catatanList = (Array.isArray(paket.catatanPenting) && paket.catatanPenting.length > 0) ? paket.catatanPenting : ((Array.isArray(paket.ketentuan) && paket.ketentuan.length > 0) ? paket.ketentuan : (fallback.catatanPenting || fallback.ketentuan || [
    'Saat mencoba pakaian pengantin wajib memberikan DP minimal Rp 1.000.000',
    'Biaya angkut Pergi Pulang di tanggung Klien',
    'Apabila terjadi pembatalan dari klien maka DP di nyatakan hangus',
    'Pelunasan tiga hari sebelum hari H (H-3)'
  ]));

  const isDiamond = slugId === 'diamond' || namaPaket.toLowerCase().includes('diamond');
  const isPlatinum = slugId === 'platinum' || namaPaket.toLowerCase().includes('platinum');
  const isGold = slugId === 'gold' || namaPaket.toLowerCase().includes('gold');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-3xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto border border-[#EAE2D4]">
        
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-[#0B1325] via-[#162A45] to-[#1B2D50] text-white p-6 sm:p-8 flex items-center justify-between sticky top-0 z-10 shadow-md">
          <div>
            <div className="flex items-center space-x-2 text-amber-300 text-xs uppercase tracking-widest font-bold">
              <Sparkles className="w-4 h-4" />
              <span>Rincian Fasilitas &amp; Cakupan Layanan Lengkap</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-white mt-1">
              {namaPaket}
            </h2>
            <p className="text-amber-400 text-lg font-bold mt-1">
              Rp {hargaDasar.toLocaleString('id-ID')}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-white/10 text-white hover:bg-white/20 transition"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 sm:p-8 space-y-6">
          
          {/* Highlight Khusus Diamond / Platinum / Gold */}
          {isDiamond && (
            <div className="p-4 bg-gradient-to-r from-amber-200/50 via-yellow-100/60 to-amber-300/50 rounded-2xl border-2 border-amber-400 text-amber-950 flex items-start space-x-3 shadow-sm">
              <span className="text-3xl">👑</span>
              <div>
                <span className="font-extrabold text-xs uppercase tracking-wide block text-amber-950">
                  Fasilitas &amp; Benefit Mahakarya Paket Diamond
                </span>
                <p className="text-[11px] text-slate-700 mt-1 leading-relaxed">
                  Termasuk <strong>Free 2 Jas Orang Tua</strong>, <strong>Free 7 Kebaya Pemegang Dulang</strong>, <strong>Bonus Make Up 2 Orang Tua</strong>, <strong>Free Souvenir 150 Pcs</strong>, serta <strong>Video ME</strong> dan <strong>Video Liputan Acara</strong>!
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
                  Mencakup <strong>Spot Photobooth Tamu</strong>, <strong>Video Liputan Pernikahan</strong>, <strong>Undangan 200 Pcs</strong>, dan <strong>Kue Tamu 100 Potong</strong>.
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
                  Lengkap dengan <strong>Sesi Foto Prewedding</strong>, <strong>Make Up 2 Orang Tua &amp; Saksi</strong>, <strong>Video Liputan Pernikahan</strong>, serta <strong>Undangan 150 Pcs</strong>.
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Left: Prewedding & Dekorasi */}
            <div className="space-y-6">
              {preweddingList && preweddingList.length > 0 && (
                <div className="bg-[#FAF8F5] p-5 rounded-2xl border border-[#EAE2D4]">
                  <div className="flex items-center justify-between mb-3 border-b border-[#EAE2D4] pb-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center space-x-1.5">
                      <Camera className="w-3.5 h-3.5 text-amber-600" />
                      <span>Prewedding</span>
                    </h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                      {preweddingList.length} Poin
                    </span>
                  </div>
                  <ul className="space-y-2">
                    {preweddingList.map((item, i) => (
                      <li key={i} className="flex items-start text-xs text-slate-700">
                        <CheckCircle2 className="w-4 h-4 text-amber-600 mr-2 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {dekorasiList.length > 0 && (
                <div className="bg-[#FAF8F5] p-5 rounded-2xl border border-[#EAE2D4]">
                  <div className="flex items-center justify-between mb-3 border-b border-[#EAE2D4] pb-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center space-x-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-amber-600" />
                      <span>Dekorasi Acara Lengkap</span>
                    </h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                      {dekorasiList.length} Titik
                    </span>
                  </div>
                  <ul className="space-y-2">
                    {dekorasiList.map((item, i) => (
                      <li key={i} className="flex items-start text-xs text-slate-700">
                        <CheckCircle2 className="w-4 h-4 text-amber-600 mr-2 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Right: Make Up & Resepsi */}
            <div className="space-y-6">
              {makeUpList.length > 0 && (
                <div className="bg-[#FAF8F5] p-5 rounded-2xl border border-[#EAE2D4]">
                  <div className="flex items-center justify-between mb-3 border-b border-[#EAE2D4] pb-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center space-x-1.5">
                      <Heart className="w-3.5 h-3.5 text-amber-600" />
                      <span>Tata Rias / Make Up</span>
                    </h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                      {makeUpList.length} Sesi Rias
                    </span>
                  </div>
                  <ul className="space-y-2">
                    {makeUpList.map((item, i) => (
                      <li key={i} className="flex items-start text-xs text-slate-700">
                        <CheckCircle2 className="w-4 h-4 text-amber-600 mr-2 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {resepsiList.length > 0 && (
                <div className="bg-[#FAF8F5] p-5 rounded-2xl border border-[#EAE2D4]">
                  <div className="flex items-center justify-between mb-3 border-b border-[#EAE2D4] pb-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center space-x-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                      <span>Resepsi &amp; Busana</span>
                    </h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                      {resepsiList.length} Layanan
                    </span>
                  </div>
                  <ul className="space-y-2">
                    {resepsiList.map((item, i) => (
                      <li key={i} className="flex items-start text-xs text-slate-700">
                        <CheckCircle2 className="w-4 h-4 text-amber-600 mr-2 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

          </div>

          {/* Bonus Spesial */}
          {bonusList.length > 0 && (
            <div className="bg-gradient-to-br from-[#FCF8EE] to-[#F7EDD2] p-5 sm:p-6 rounded-2xl border border-amber-300">
              <div className="flex items-center justify-between mb-3 border-b border-amber-300 pb-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-950 flex items-center space-x-1.5">
                  <Sparkles className="w-4 h-4 text-amber-700" />
                  <span>Bonus Spesial Termasuk</span>
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-300 text-amber-950">
                  {bonusList.length} Bonus
                </span>
              </div>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {bonusList.map((item, i) => (
                  <li key={i} className="flex items-start text-xs text-amber-950 font-medium">
                    <Sparkles className="w-3.5 h-3.5 text-amber-600 mr-1.5 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Catatan Penting Box (Sesuai Brosur Asli) */}
          <div className="bg-amber-50/80 p-5 rounded-2xl border border-amber-200 text-xs">
            <div className="flex items-center space-x-2 text-amber-900 font-bold uppercase mb-3">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Catatan Penting (Ketentuan Pemesanan)</span>
            </div>
            <ul className="space-y-1.5 pl-5 list-disc text-slate-700">
              {catatanList.map((note, idx) => (
                <li key={idx} className="leading-relaxed">
                  {note.includes('H-3') || note.includes('tiga hari') ? (
                    <strong className="text-amber-900">{note}</strong>
                  ) : (
                    note
                  )}
                </li>
              ))}
            </ul>
          </div>

        </div>

        {/* Modal Footer with Action Buttons */}
        <div className="p-6 bg-[#FAF8F5] border-t border-[#EAE2D4] flex items-center justify-end space-x-4">
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-100 transition"
          >
            Tutup
          </button>
          <button
            onClick={() => {
              onSelect(paket);
              onClose();
            }}
            className="px-8 py-2.5 rounded-xl bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] text-xs font-bold shadow-lg shadow-amber-900/10 hover:brightness-105 transition"
          >
            Pilih Paket Ini
          </button>
        </div>

      </div>
    </div>
  );
}
