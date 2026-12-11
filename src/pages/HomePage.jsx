import React, { useState, useEffect } from 'react';
import { WEDDING_PACKAGES, GALLERY_ITEMS, VERIFIED_COMPANY_PROFILE } from '../data/catalogData';
import { catalogService } from '../services/catalogService';
import {
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Calendar,
  Building,
  Heart,
  ShieldCheck,
  Star,
  Eye,
  MessageCircle,
  Clock
} from 'lucide-react';

export default function HomePage({ onNavigate, onSelectPackage }) {
  const [packages, setPackages] = useState(WEDDING_PACKAGES);

  useEffect(() => {
    catalogService.getPackages().then(data => {
      if (data && data.length > 0) {
        setPackages(data.filter(p => p.statusAktif !== false));
      }
    }).catch(err => console.error(err));
  }, []);
  const handleConsultWhatsApp = (packageName) => {
    const text = encodeURIComponent(
      `Halo Admin Semoga Bridal, saya tertarik untuk berkonsultasi mengenai ${packageName || 'Paket Pernikahan'}. Bisakah kami mendiskusikan ketersediaan jadwalnya?`
    );
    window.open(`https://wa.me/6282147767118?text=${text}`, '_blank');
  };

  return (
    <div className="space-y-12 sm:space-y-20 pb-12 sm:pb-20">
      
      {/* 1. HERO SECTION (Editorial Bridal Atelier) */}
      <section className="relative pt-2 sm:pt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          
          {/* Left Text Column (7 cols) */}
          <div className="lg:col-span-7 space-y-5 sm:space-y-6">
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-amber-50 border border-amber-200/80 text-amber-900 text-[11px] sm:text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>Katalog Resmi • Wedding &amp; Event Organizer Kupang</span>
            </div>

            <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[#0B1325] leading-[1.15]">
              Keindahan Momen Sakral, Terwujud Penuh Makna.
            </h1>

            <p className="text-slate-600 text-sm sm:text-base leading-relaxed max-w-xl">
              Semoga Bridal memadukan keanggunan tata rias pengantin, kemegahan dekorasi pelaminan, serta pilihan busana istimewa di Kota Kupang sejak tahun 2000-an.
            </p>

            <div className="pt-1 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4 text-xs font-bold">
              <button
                onClick={() => onNavigate('packages')}
                className="px-6 py-3.5 min-h-[44px] rounded-2xl bg-[#0B1325] text-amber-300 hover:bg-[#162A45] shadow-lg shadow-slate-900/10 transition flex items-center justify-center space-x-2.5"
              >
                <span>Jelajahi Paket Pernikahan</span>
                <ArrowRight className="w-4 h-4 text-amber-300" />
              </button>

              <button
                onClick={() => onNavigate('services')}
                className="px-6 py-3.5 min-h-[44px] rounded-2xl bg-white border border-[#EAE2D4] text-slate-800 hover:bg-slate-50 transition shadow-sm text-center"
              >
                Layanan Acara
              </button>
            </div>

            {/* Quality Commitment Badges */}
            <div className="pt-5 grid grid-cols-3 gap-2.5 sm:gap-4 border-t border-[#EAE2D4] text-xs">
              <div>
                <div className="font-serif text-lg sm:text-2xl font-bold text-[#0B1325]">2000-an</div>
                <div className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5 leading-snug">Berpengalaman di Kupang</div>
              </div>
              <div>
                <div className="font-serif text-lg sm:text-2xl font-bold text-[#0B1325]">1 Acara</div>
                <div className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5 leading-snug">Eksklusif per Hari</div>
              </div>
              <div>
                <div className="font-serif text-lg sm:text-2xl font-bold text-[#0B1325]">H-3</div>
                <div className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5 leading-snug">Pelunasan Tertib</div>
              </div>
            </div>
          </div>

          {/* Right Visual Column (5 cols) */}
          <div className="lg:col-span-5 relative">
            <div className="relative aspect-[4/5] rounded-3xl overflow-hidden shadow-2xl border-4 border-white bg-slate-100">
              <img
                src="/images/portfolio/pelaminan-tenda-merah.jpg"
                alt="Dekorasi Pelaminan Resmi Semoga Bridal Kupang"
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B1325]/90 via-[#0B1325]/25 to-transparent flex flex-col justify-end p-5 sm:p-6 text-white">
                <span className="text-[10px] font-bold text-amber-300 uppercase tracking-widest">
                  PORTOFOLIO DEKORASI PELAMINAN
                </span>
                <h3 className="font-serif text-lg sm:text-xl font-bold mt-1">
                  Nuansa Megah &amp; Khidmat
                </h3>
                <p className="text-xs text-slate-200 mt-1 leading-relaxed">
                  Pilihan dekorasi pelaminan, gereja, dan dulang adat untuk hari bahagia Anda.
                </p>
                <div className="mt-3 pt-2.5 border-t border-white/15 flex items-center space-x-2 text-[11px] text-amber-200">
                  <ShieldCheck className="w-4 h-4 shrink-0 text-amber-300" />
                  <span>Pelayanan terpadu MUA, busana &amp; dekorasi</span>
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* 2. PAKET PERNIKAHAN UTAMA (Silver, Gold, Platinum, Diamond) */}
      <section className="space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="text-xs font-bold uppercase tracking-widest text-amber-700">
            Pilihan Paket Utama
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#0B1325]">
            Paket Pernikahan Standar
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
            Paket dirancang terstruktur mencakup dekorasi, make up, busana resepsi, prewedding, dan bonus eksklusif. Rincian dan harga dapat disesuaikan kembali bersama admin.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-8 md:gap-6 pt-4">
          {packages.map((pkg) => {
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
                className={`bg-white rounded-3xl border p-5 sm:p-6 flex flex-col justify-between transition-all duration-300 hover:shadow-xl relative mt-2 sm:mt-0 ${
                  isDiamond
                    ? 'border-amber-500 ring-2 ring-amber-400/50 shadow-xl bg-gradient-to-b from-amber-50/20 to-white'
                    : isGold
                    ? 'border-amber-400 ring-2 ring-amber-400/30 shadow-lg'
                    : 'border-[#EAE2D4] shadow-sm'
                }`}
              >
                {isDiamond && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full bg-gradient-to-r from-amber-400 via-amber-300 to-amber-500 text-slate-950 text-[10px] font-black uppercase tracking-wider shadow whitespace-nowrap">
                    👑 Royal Diamond
                  </div>
                )}
                {isGold && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] text-[10px] font-extrabold uppercase tracking-wider shadow whitespace-nowrap">
                    Paling Banyak Dipilih
                  </div>
                )}
                {isPlatinum && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full bg-indigo-950 text-amber-300 border border-amber-400/40 text-[10px] font-extrabold uppercase tracking-wider shadow whitespace-nowrap">
                    Signature Luxe
                  </div>
                )}

                <div className="space-y-5">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Paket Pernikahan
                    </span>
                    <h3 className="font-serif text-2xl font-bold text-[#0B1325] mt-1">
                      {pkg.nama}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1 min-h-[32px] line-clamp-2">
                      {pkg.tagline}
                    </p>
                  </div>

                  {/* Price in pure integer format */}
                  <div className="pt-3 border-t border-[#EAE2D4]">
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                      Harga Acuan Dasar:
                    </span>
                    <div className="font-serif text-2xl sm:text-3xl font-extrabold text-[#0B1325] mt-1">
                      Rp {pkg.hargaDasar.toLocaleString('id-ID')}
                    </div>
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      *Pelunasan 3 hari sebelum hari H (H-3)
                    </span>
                  </div>

                  {/* Key Inclusions & Benefits preview */}
                  <div className="space-y-2.5 pt-1">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                      Benefit & Fasilitas Utama:
                    </span>
                    <ul className="space-y-1.5 text-xs text-slate-600">
                      {pkg.prewedding ? (
                        <li className="flex items-start space-x-2 text-amber-900 font-semibold">
                          <Star className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                          <span>Prewedding: {pkg.prewedding.join(', ')}</span>
                        </li>
                      ) : (
                        <li className="flex items-start space-x-2 text-slate-400">
                          <span className="w-3.5 text-center font-bold text-slate-300">-</span>
                          <span>Fokus Acara Hari H (Tanpa Prewedding)</span>
                        </li>
                      )}
                      <li className="flex items-start space-x-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                        <span>Dekorasi: Pinangan, Kamar, Gereja, Resepsi, Mobil, Dulang</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                        <span>Tata Rias: {pkg.makeUp ? `${pkg.makeUp.length} Sesi Rias` : 'Lengkap'}</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                        <span>Busana Resepsi: {pkg.id === 'silver' ? '2 Gaun & 1 Jas' : '2 Gaun & 2 Jas Pria'}</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                        <span>MC & Fotografer Resepsi</span>
                      </li>
                    </ul>

                    {/* Highlight Box Keunggulan */}
                    <div className={`mt-3 p-3 rounded-2xl border text-[11px] leading-relaxed ${
                      isDiamond
                        ? 'bg-amber-100/60 border-amber-300 text-amber-950 font-medium'
                        : isPlatinum
                        ? 'bg-indigo-50/60 border-indigo-200 text-indigo-950'
                        : isGold
                        ? 'bg-amber-50/60 border-amber-200 text-amber-950'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}>
                      <span className="font-bold block text-slate-900 mb-1">Benefit Unggulan:</span>
                      {isDiamond && (
                        <span>👑 Free 2 Jas Ortu, 7 Kebaya Dulang, Free Souvenir 150 Pcs, Video ME & Liputan Acara.</span>
                      )}
                      {isPlatinum && (
                        <span>✨ Spot Photobooth Tamu, Video Liputan Pernikahan, Undangan 200 Pcs, Kue Tamu 100 Potong.</span>
                      )}
                      {isGold && (
                        <span>✨ Video Liputan Pernikahan, Undangan 150 Pcs, Kue Tamu 50 Potong + Aqua 2 Dus.</span>
                      )}
                      {!isGold && !isPlatinum && !isDiamond && (
                        <span>✓ Kue Pengantin Tradisi, Gabus & Kue Suap, Air Mancur, Anggur Love & Undangan.</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="pt-6 border-t border-[#EAE2D4] mt-6 space-y-2">
                  <button
                    onClick={() => onSelectPackage(packageWithResolved)}
                    className="w-full py-2.5 rounded-xl bg-[#0B1325] text-amber-300 font-bold text-xs hover:bg-[#162A45] transition flex items-center justify-center space-x-2 shadow-sm"
                  >
                    <Eye className="w-4 h-4" />
                    <span>Lihat Rincian Fasilitas Lengkap</span>
                  </button>
                  <button
                    onClick={() => handleConsultWhatsApp(pkg.nama)}
                    className="w-full py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-50 transition flex items-center justify-center space-x-2"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Konsultasi via WhatsApp</span>
                  </button>
                </div>

              </div>
            );
          })}
        </div>
      </section>

      {/* 3. LAYANAN ACARA LAIN & ADD-ON */}
      <section className="bg-white rounded-3xl p-8 sm:p-12 border border-[#EAE2D4] shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <span className="text-xs font-bold uppercase tracking-widest text-amber-700">
              Fleksibilitas Tanpa Batas
            </span>
            <h2 className="font-serif text-3xl font-bold text-[#0B1325]">
              Layanan Acara Lain &amp; Komponen Tambahan
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Selain paket pernikahan, Semoga Bridal juga melayani dekorasi wisuda, syukuran keluarga, acara duka, serta beragam add-on kustomisasi untuk melengkapi hari istimewa Anda.
            </p>

            <div className="space-y-2 text-xs text-slate-700 pt-2">
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0" />
                <span><strong>Dekorasi Wisuda:</strong> Konsep panggung dan backdrop foto modern</span>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0" />
                <span><strong>Syukuran &amp; Duka:</strong> Penataan dekorasi keluarga &amp; penghormatan khidmat</span>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0" />
                <span><strong>Add-on Kustom:</strong> Tambahan gaun, jas, MUA keluarga, catering, &amp; sound system</span>
              </div>
            </div>

            <div className="pt-4">
              <button
                onClick={() => onNavigate('services')}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] font-bold text-xs hover:brightness-105 transition shadow-md"
              >
                Lihat Seluruh Layanan &amp; Komponen Tambahan
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 gap-3 sm:gap-4">
            <div className="aspect-[4/5] rounded-2xl overflow-hidden border border-[#EAE2D4] bg-slate-100">
              <img
                src="/images/portfolio/pasangan-adat-bunga.jpg"
                alt="Busana & Rias Pengantin Adat NTT"
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div className="aspect-[4/5] rounded-2xl overflow-hidden border border-[#EAE2D4] bg-slate-100">
              <img
                src="/images/portfolio/pelaminan-hijau-emerald.jpg"
                alt="Dekorasi Pelaminan Semoga Bridal"
                className="w-full h-full object-cover object-center"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 4. PRATINJAU GALERI KONSEP VISUAL [LABEL DEMO] */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#EAE2D4] pb-4">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#0B1325]">
              Inspirasi Konsep Visual
            </h2>
            <p className="text-xs text-slate-500">
              Ide penataan tata rias, gaun pengantin, dan panggung pelaminan
            </p>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={() => onNavigate('gallery')}
              className="text-xs font-bold text-amber-800 hover:text-amber-950 flex items-center space-x-1"
            >
              <span>Buka Galeri Lengkap</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {GALLERY_ITEMS.slice(0, 6).map((img) => {
            const useTop = Boolean(img.isPortrait || /pengantin|prewedding|pasangan|mua/i.test(img.url || ''));
            return (
              <div
                key={img.id}
                className="group relative aspect-[4/5] rounded-2xl overflow-hidden border border-[#EAE2D4] shadow-sm cursor-pointer bg-slate-100"
                onClick={() => onNavigate('gallery')}
              >
                <img
                  src={img.url}
                  alt={`${img.title} - ${img.category}`}
                  className={`w-full h-full object-cover ${useTop ? 'object-top' : 'object-center'} group-hover:scale-105 transition-transform duration-300`}
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent flex flex-col justify-end p-2.5 opacity-95 group-hover:opacity-100 transition">
                  <span className="text-[8px] font-bold text-amber-300 uppercase tracking-widest">
                    {img.category}
                  </span>
                  <p className="text-[10px] font-semibold text-white leading-tight mt-0.5 line-clamp-2">
                    {img.title}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. BANNER KONSULTASI RESMI */}
      <section className="bg-gradient-to-br from-[#0B1325] via-[#111E38] to-[#1B2D50] text-white rounded-3xl p-8 sm:p-12 text-center border border-[#2B3B5C] relative overflow-hidden">
        <div className="max-w-2xl mx-auto space-y-4 relative z-10">
          <span className="text-amber-300 text-xs font-bold uppercase tracking-widest">
            Konsultasi Rencana Pernikahan
          </span>
          <h2 className="font-serif text-2xl sm:text-4xl font-bold">
            Konsultasikan Kebutuhan Acara Anda Bersama Kami
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Admin Semoga Bridal siap mendiskusikan rincian komponen, rekomendasi busana, dan jadwal tanggal acara Anda.
          </p>
          <div className="pt-2 flex justify-center">
            <button
              onClick={() => window.open('https://wa.me/6282147767118?text=' + encodeURIComponent('Halo Admin Semoga Bridal, saya ingin konsultasi rencana acara pernikahan.'), '_blank')}
              className="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] font-extrabold text-xs shadow-xl hover:brightness-105 transition flex items-center space-x-2"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Konsultasi WhatsApp Sekarang</span>
            </button>
          </div>
        </div>
      </section>

    </div>
  );
}
