import React, { useState, useEffect } from 'react';
import { catalogService } from '../services/catalogService';
import { WEDDING_PACKAGES } from '../data/catalogData';
import {
  Search,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Eye,
  MessageCircle,
  Calendar,
  Clock,
  RotateCcw,
  RefreshCw
} from 'lucide-react';

export default function PackagesPage({ onSelectPackage, onNavigate }) {
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [priceFilter, setPriceFilter] = useState('all');

  useEffect(() => {
    const fetchPkgs = async () => {
      try {
        const data = await catalogService.getPackages();
        // Hanya tampilkan paket yang aktif untuk publik
        setPackages(data.filter(p => p.statusAktif !== false));
      } catch (err) {
        console.error('Gagal mengambil paket:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchPkgs();
  }, []);

  const filtered = packages.filter(p => {
    const matchesSearch = p.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.tagline && p.tagline.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (p.deskripsi && p.deskripsi.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;

    if (priceFilter === 'under-10jt') return p.hargaDasar < 10000000;
    if (priceFilter === '10-14jt') return p.hargaDasar >= 10000000 && p.hargaDasar < 15000000;
    if (priceFilter === '15jt-up') return p.hargaDasar >= 15000000;
    return true;
  });

  const handleConsultWhatsApp = (packageName) => {
    const text = encodeURIComponent(
      `Halo Admin Semoga Bridal, saya ingin berkonsultasi mengenai ${packageName}. Apakah tanggal pelaksanaan kami masih tersedia?`
    );
    window.open(`https://wa.me/6282147767118?text=${text}`, '_blank');
  };

  return (
    <div className="space-y-10 pb-20">
      
      {/* Editorial Header Banner */}
      <div className="bg-gradient-to-r from-[#0B1325] via-[#162A45] to-[#1B2D50] text-white p-6 sm:p-12 rounded-3xl shadow-xl border border-[#2B3B5C] space-y-3">
        <div className="flex items-center space-x-2 text-amber-300 text-xs uppercase font-bold tracking-widest">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>Katalog Resmi • Paket Pernikahan Standar</span>
        </div>
        <h1 className="font-serif text-2xl sm:text-5xl font-bold">
          Koleksi Paket Pernikahan
        </h1>
        <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
          Pilihan paket pernikahan terstruktur (Silver, Gold, Platinum, Diamond) yang dirancang untuk memberikan kepastian mutu, kenyamanan, dan benefit terbaik bagi Anda dan keluarga di Kota Kupang.
        </p>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#EAE2D4] shadow-sm flex flex-col md:flex-row gap-3 sm:gap-4 justify-between items-stretch md:items-center">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari paket (Silver, Gold, Platinum, Diamond)..."
            className="w-full pl-10 pr-4 py-2.5 min-h-[42px] rounded-xl border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 w-full md:w-auto">
          <span className="text-xs font-bold text-slate-500 mr-1 whitespace-nowrap shrink-0">Rentang Harga:</span>
          <button
            onClick={() => setPriceFilter('all')}
            className={`px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-bold transition whitespace-nowrap shrink-0 ${
              priceFilter === 'all'
                ? 'bg-[#0B1325] text-amber-300 shadow'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Semua
          </button>
          <button
            onClick={() => setPriceFilter('under-10jt')}
            className={`px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-bold transition whitespace-nowrap shrink-0 ${
              priceFilter === 'under-10jt'
                ? 'bg-[#0B1325] text-amber-300 shadow'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            &lt; Rp 10 Juta (Silver)
          </button>
          <button
            onClick={() => setPriceFilter('10-14jt')}
            className={`px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-bold transition whitespace-nowrap shrink-0 ${
              priceFilter === '10-14jt'
                ? 'bg-[#0B1325] text-amber-300 shadow'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Rp 10 - 12.5 Juta (Gold &amp; Platinum)
          </button>
          <button
            onClick={() => setPriceFilter('15jt-up')}
            className={`px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-bold transition whitespace-nowrap shrink-0 ${
              priceFilter === '15jt-up'
                ? 'bg-[#0B1325] text-amber-300 shadow'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            ≥ Rp 15 Juta (Diamond)
          </button>
        </div>
      </div>

      {/* Package Cards Grid (Silver, Gold, Platinum, Diamond) */}
      {loading ? (
        <div className="py-20 text-center space-y-3">
          <RefreshCw className="w-8 h-8 animate-spin text-amber-600 mx-auto" />
          <p className="text-xs font-semibold text-slate-500">Memuat katalog paket pernikahan...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-[#EAE2D4] space-y-4">
          <p className="text-slate-500 text-sm">Tidak ditemukan paket pernikahan yang sesuai dengan kata kunci pencarian.</p>
          <button
            onClick={() => { setSearchQuery(''); setPriceFilter('all'); }}
            className="px-4 py-2 rounded-xl bg-[#0B1325] text-amber-300 text-xs font-bold"
          >
            Reset Filter
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 items-stretch">
          {filtered.map((pkg) => {
            const slugId = pkg.slug === 'paket-silver' ? 'silver' : pkg.slug === 'paket-gold' ? 'gold' : pkg.slug === 'paket-platinum' ? 'platinum' : pkg.slug === 'paket-diamond' ? 'diamond' : (pkg.id || '').toLowerCase();
            const fallback = WEDDING_PACKAGES.find(p => p.id === slugId || p.id === (pkg.id || '').toLowerCase() || p.nama?.toLowerCase() === pkg.nama?.toLowerCase()) || {};

            const isGold = slugId === 'gold' || pkg.nama?.toLowerCase().includes('gold');
            const isPlatinum = slugId === 'platinum' || pkg.nama?.toLowerCase().includes('platinum');
            const isDiamond = slugId === 'diamond' || pkg.nama?.toLowerCase().includes('diamond');

            const prewedding = (Array.isArray(pkg.prewedding) && pkg.prewedding.length > 0) ? pkg.prewedding : (fallback.prewedding || null);
            const dekorasi = (Array.isArray(pkg.dekorasi) && pkg.dekorasi.length > 0) ? pkg.dekorasi : (fallback.dekorasi || []);
            const makeUp = (Array.isArray(pkg.makeUp) && pkg.makeUp.length > 0) ? pkg.makeUp : (fallback.makeUp || []);
            const resepsi = (Array.isArray(pkg.resepsi) && pkg.resepsi.length > 0) ? pkg.resepsi : (fallback.resepsi || []);
            const bonus = (Array.isArray(pkg.bonus) && pkg.bonus.length > 0) ? pkg.bonus : (fallback.bonus || []);

            const packageWithResolved = {
              ...fallback,
              ...pkg,
              id: slugId,
              prewedding,
              dekorasi,
              makeUp,
              resepsi,
              bonus
            };

            return (
              <div
                key={pkg.id}
                className={`rounded-3xl overflow-hidden bg-white border transition-all duration-300 flex flex-col justify-between ${
                  isDiamond
                    ? 'border-amber-500 shadow-2xl ring-2 ring-amber-400/50 bg-gradient-to-b from-amber-50/30 to-white'
                    : isGold
                    ? 'border-amber-400 shadow-xl ring-2 ring-amber-400/30'
                    : 'border-[#EAE2D4] shadow-md hover:shadow-xl'
                }`}
              >
                {/* Image Cover */}
                <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
                  <img
                    src={pkg.coverImage}
                    alt={pkg.nama}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                  
                  <div className="absolute top-3 left-3 right-3 flex justify-between items-start gap-1">
                    <span className="px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider bg-black/60 text-amber-300 backdrop-blur-md border border-amber-300/30">
                      {pkg.kategori}
                    </span>
                    {isDiamond && (
                      <span className="px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-gradient-to-r from-amber-400 via-amber-300 to-amber-500 text-slate-950 shadow-md">
                        👑 Royal Diamond
                      </span>
                    )}
                    {isGold && (
                      <span className="px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider bg-amber-400 text-slate-950 shadow-md">
                        Paling Diminati
                      </span>
                    )}
                    {isPlatinum && (
                      <span className="px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider bg-indigo-950 text-amber-300 border border-amber-400/40">
                        Signature Luxe
                      </span>
                    )}
                  </div>

                  <div className="absolute bottom-3 left-3 right-3 text-white">
                    <h2 className="font-serif text-xl sm:text-2xl font-bold">{pkg.nama}</h2>
                    <p className="text-[11px] text-slate-200 line-clamp-1">{pkg.tagline}</p>
                  </div>
                </div>

                {/* Content Body */}
                <div className="p-5 space-y-5 flex-1 flex flex-col justify-between">
                  <div className="space-y-4">
                    {/* Price Header */}
                    <div className="border-b border-[#EAE2D4] pb-3">
                      <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                        Harga Dasar Acuan
                      </span>
                      <div className="font-serif text-2xl sm:text-3xl font-extrabold text-[#0B1325] mt-0.5">
                        Rp {pkg.hargaDasar.toLocaleString('id-ID')}
                      </div>
                      <span className="text-[10px] text-amber-800 font-semibold block mt-1">
                        *Dapat disesuaikan melalui kustomisasi modular & negosiasi
                      </span>
                    </div>

                    {/* Deskripsi Singkat */}
                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                      {pkg.deskripsi}
                    </p>

                    {/* Benefit & Fasilitas Utama yang Didapatkan */}
                    <div className="space-y-2 pt-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-slate-900 uppercase tracking-wider">
                          Benefit yang Didapatkan:
                        </span>
                        <span className="text-[10px] text-amber-700 font-semibold">
                          {bonus?.length || 0} Bonus
                        </span>
                      </div>

                      <div className="space-y-1.5 text-xs text-slate-700 bg-[#FAF8F5] p-3 rounded-2xl border border-[#EAE2D4]">
                        {prewedding ? (
                          <div className="flex items-start space-x-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                            <span><strong>Prewedding:</strong> {prewedding.join(', ')}</span>
                          </div>
                        ) : (
                          <div className="flex items-start space-x-2 text-slate-400">
                            <span className="w-3.5 text-center font-bold">-</span>
                            <span>Tanpa sesi prewedding (fokus hari H)</span>
                          </div>
                        )}

                        <div className="flex items-start space-x-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                          <span><strong>Dekorasi:</strong> {dekorasi.slice(0, 3).join(', ')}{dekorasi.length > 3 ? ` (+${dekorasi.length - 3})` : ''}</span>
                        </div>

                        <div className="flex items-start space-x-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                          <span><strong>Make Up:</strong> {makeUp.slice(0, 2).join(', ')}{makeUp.length > 2 ? ` (+${makeUp.length - 2} sesi)` : ''}</span>
                        </div>

                        <div className="flex items-start space-x-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                          <span><strong>Resepsi:</strong> {resepsi.slice(0, 2).join(', ')}</span>
                        </div>
                      </div>
                    </div>

                    {/* Highlight Bonus Spesial */}
                    {bonus && bonus.length > 0 && (
                      <div className={`p-3 rounded-2xl border text-xs space-y-1.5 ${
                        isDiamond
                          ? 'bg-gradient-to-br from-amber-100/70 to-yellow-50 border-amber-300 text-amber-950'
                          : isPlatinum
                          ? 'bg-indigo-50/60 border-indigo-200 text-indigo-950'
                          : isGold
                          ? 'bg-amber-50/60 border-amber-200 text-amber-950'
                          : 'bg-slate-50 border-slate-200 text-slate-800'
                      }`}>
                        <div className="flex items-center space-x-1.5 font-bold text-[11px]">
                          <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span>Highlight Bonus & Keunggulan:</span>
                        </div>
                        <ul className="space-y-1 text-[11px] pl-1">
                          {isDiamond && (
                            <>
                              <li className="font-extrabold text-amber-900 flex items-center space-x-1">
                                <span>👑</span>
                                <span>Free 2 Jas Ortu & 7 Kebaya Pemegang Dulang</span>
                              </li>
                              <li className="font-extrabold text-amber-900 flex items-center space-x-1">
                                <span>👑</span>
                                <span>Free Souvenir 150 Pcs & Video ME (Laptop Klien)</span>
                              </li>
                              <li className="font-bold flex items-center space-x-1">
                                <span>✓</span>
                                <span>Video Liputan, Undangan 200, Kue Tamu 100</span>
                              </li>
                            </>
                          )}
                          {isPlatinum && (
                            <>
                              <li className="font-bold text-indigo-900 flex items-center space-x-1">
                                <span>✨</span>
                                <span>Spot Photobooth Tamu Undangan</span>
                              </li>
                              <li className="font-bold text-indigo-900 flex items-center space-x-1">
                                <span>✨</span>
                                <span>Video Liputan Acara & Undangan (200 Pcs)</span>
                              </li>
                              <li className="flex items-center space-x-1">
                                <span>✓</span>
                                <span>Kue Tamu 100 Potong & Wedding Kiss</span>
                              </li>
                            </>
                          )}
                          {isGold && (
                            <>
                              <li className="font-bold text-amber-900 flex items-center space-x-1">
                                <span>✨</span>
                                <span>Video Liputan Pernikahan & Undangan (150 Pcs)</span>
                              </li>
                              <li className="font-bold text-amber-900 flex items-center space-x-1">
                                <span>✨</span>
                                <span>Kue Tamu 50 Potong + Aqua 2 Dus</span>
                              </li>
                              <li className="flex items-center space-x-1">
                                <span>✓</span>
                                <span>Make Up 2 Orang Tua & Saksi Termasuk</span>
                              </li>
                            </>
                          )}
                          {!isGold && !isPlatinum && !isDiamond && (
                            <>
                              <li className="font-medium flex items-center space-x-1">
                                <span>✓</span>
                                <span>Kue Pengantin Tradisi + Gabus & Kue Suap</span>
                              </li>
                              <li className="font-medium flex items-center space-x-1">
                                <span>✓</span>
                                <span>Air Mancur, Anggur Love & Undangan Standar</span>
                              </li>
                            </>
                          )}
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="pt-4 space-y-2 border-t border-slate-100">
                    <button
                      onClick={() => onSelectPackage(packageWithResolved)}
                      className="w-full py-2.5 rounded-xl border border-slate-200 text-slate-800 hover:bg-slate-50 font-bold text-xs transition flex items-center justify-center space-x-1.5 shadow-xs"
                    >
                      <Eye className="w-3.5 h-3.5 text-amber-600" />
                      <span>Lihat Rincian Fasilitas Lengkap</span>
                    </button>
                    <button
                      onClick={() => onNavigate ? onNavigate('booking', { packageId: slugId }) : onSelectPackage(packageWithResolved)}
                      className="w-full py-2.5 rounded-xl bg-[#0B1325] text-amber-300 hover:bg-[#162A45] font-extrabold text-xs shadow transition flex items-center justify-center space-x-1.5"
                    >
                      <Calendar className="w-3.5 h-3.5 text-amber-300" />
                      <span>Ajukan Booking</span>
                    </button>
                    <button
                      onClick={() => handleConsultWhatsApp(pkg.nama)}
                      className="w-full py-2 rounded-xl bg-slate-50 text-slate-600 hover:bg-slate-100 text-[11px] font-semibold transition flex items-center justify-center space-x-1.5"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Tanya via WhatsApp</span>
                    </button>
                  </div>
                </div>

                {/* Footer Notice Policy */}
                <div className="bg-[#FAF8F5] px-6 py-2.5 border-t border-[#EAE2D4] flex items-center justify-between text-[10px] text-slate-500 font-medium">
                  <span>Maksimal 1 Acara/Hari</span>
                  <span>Pelunasan H-3</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Syarat & Ketentuan Umum Paket */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EAE2D4] shadow-sm space-y-4">
        <h3 className="font-serif text-lg font-bold text-[#0B1325] flex items-center space-x-2">
          <AlertCircle className="w-5 h-5 text-amber-700" />
          <span>Ketentuan Resmi Pemesanan Paket Pernikahan</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-700 leading-relaxed">
          <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#EAE2D4] space-y-1">
            <span className="font-bold text-slate-900 block">1. Waktu Pelunasan Biaya (H-3 Acara)</span>
            <p className="text-slate-600">
              Pelunasan seluruh biaya paket wajib diselesaikan paling lambat <strong>3 hari sebelum hari H (H-3)</strong> agar tim dekorasi, MUA, busana, dan tim acara dapat dipastikan siap tanpa kendala administrasi.
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#EAE2D4] space-y-1">
            <span className="font-bold text-slate-900 block">2. Komitmen Mutu (1 Acara Per Hari)</span>
            <p className="text-slate-600">
              Semoga Bridal hanya menerima <strong>maksimal 1 acara per hari</strong> untuk memastikan dedikasi penuh tenaga penata rias, koordinator lapangan, dan peralatan dekorasi terbaik bagi momen istimewa Anda.
            </p>
          </div>
        </div>
      </div>

    </div>
  );
}
