import React, { useState } from 'react';
import { useBridal } from '../../context/BridalContext';
import {
  Sparkles,
  Search,
  CheckCircle2,
  Calendar,
  MessageCircle,
  Eye,
  Info,
  Filter,
  Layers,
  ArrowRight
} from 'lucide-react';
import PaketDetailPublicModal from './PaketDetailPublicModal';

export default function KatalogLanding({ onNavigateToModule }) {
  const { paketWedding, nonWeddingPackages, katalogLayanan, galeri } = useBridal();

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');

  // Modal State
  const [selectedPackageDetail, setSelectedPackageDetail] = useState(null);

  // Combine packages for catalog view
  const allPackages = [
    ...paketWedding.map(p => ({ ...p, type: 'wedding', categoryBadge: 'Pernikahan' })),
    ...nonWeddingPackages.map(p => ({ ...p, type: 'non-wedding', categoryBadge: 'Acara Lain' }))
  ];

  // Filtering
  const filteredPackages = allPackages.filter(pkg => {
    const matchesSearch = pkg.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (pkg.tagline && pkg.tagline.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (pkg.deskripsi && pkg.deskripsi.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;

    if (selectedCategory === 'Semua') return true;
    if (selectedCategory === 'Pernikahan') return pkg.categoryBadge === 'Pernikahan';
    if (selectedCategory === 'Acara Lain') return pkg.categoryBadge === 'Acara Lain';
    return true;
  });

  const handleGeneralConsult = () => {
    const message = encodeURIComponent(
      `Halo Admin Semoga Bridal, saya ingin menanyakan informasi paket dan ketersediaan tanggal untuk acara saya.`
    );
    window.open(`https://wa.me/6282147767118?text=${message}`, '_blank');
  };

  return (
    <div className="space-y-12 animate-fade-in pb-16">
      
      {/* 1. HERO SECTION (Haute Couture Bridal Aesthetic) */}
      <section className="relative rounded-3xl overflow-hidden shadow-2xl bg-gradient-to-br from-[#0B1325] via-[#111E38] to-[#1B2D50] text-white border border-[#2B3B5C] p-8 sm:p-12 lg:p-16">
        <div className="absolute top-0 right-0 -mt-12 -mr-12 w-96 h-96 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 max-w-3xl space-y-5">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-amber-400/10 border border-amber-400/30 text-amber-300 text-xs font-semibold">
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>Katalog Resmi • Semoga Bridal Kupang</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-serif font-bold tracking-tight text-white leading-tight">
            Wujudkan Momen Sakral Impian Penuh Keanggunan
          </h1>

          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
            Penyedia jasa pernikahan dan dekorasi acara terpercaya di Kota Kupang sejak tahun 2000-an. 
            Temukan paket pernikahan standar yang dapat dikustomisasi sesuai impian dan anggaran Anda.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-4 text-xs">
            <button
              onClick={handleGeneralConsult}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] font-extrabold shadow-lg shadow-amber-900/20 hover:brightness-105 transition flex items-center space-x-2"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Konsultasi Paket via WhatsApp</span>
            </button>

            {onNavigateToModule && (
              <button
                onClick={() => onNavigateToModule('admin-katalog')}
                className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold transition border border-white/20 flex items-center space-x-2"
              >
                <Layers className="w-4 h-4 text-amber-300" />
                <span>Masuk ke Panel Pengelola Katalog</span>
              </button>
            )}
          </div>

          {/* Verification Banner */}
          <div className="pt-4 flex items-center space-x-2 text-[11px] text-slate-400">
            <Info className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>
              Harga pada katalog ini adalah data acuan dasar yang dapat diperbarui secara dinamis oleh Admin.
            </span>
          </div>
        </div>
      </section>

      {/* 2. SEARCH & FILTER BAR */}
      <section className="bg-white rounded-3xl p-6 border border-[#EAE2D4] shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari paket (Silver, Gold, Wisuda, Make Up)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 focus:ring-2 focus:ring-amber-400 focus:border-amber-400"
            />
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none">
            {['Semua', 'Pernikahan', 'Acara Lain'].map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-[#0B1325] text-amber-300 shadow-md'
                    : 'bg-[#FAF8F5] text-slate-600 hover:bg-slate-100 border border-[#EAE2D4]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

        </div>
      </section>

      {/* 3. SHOWCASE PAKET PERNIKAHAN & ACARA UTAMA */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#EAE2D4] pb-4">
          <div>
            <h2 className="text-2xl font-serif font-bold text-slate-900">
              Daftar Paket & Layanan Tersedia
            </h2>
            <p className="text-xs text-slate-500">
              Menampilkan {filteredPackages.length} paket acuan untuk persiapan acara Anda
            </p>
          </div>
          <span className="text-xs font-semibold text-amber-800 bg-amber-50 px-3 py-1 rounded-full border border-amber-200">
            Dapat Dikustomisasi Bersama Admin
          </span>
        </div>

        {/* Empty State */}
        {filteredPackages.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-3xl border border-[#EAE2D4] space-y-3">
            <Search className="w-8 h-8 text-slate-400 mx-auto" />
            <h3 className="font-serif text-base font-bold text-slate-800">
              Tidak ada paket yang sesuai dengan pencarian "{searchQuery}"
            </h3>
            <p className="text-xs text-slate-500">
              Coba gunakan kata kunci lain seperti "Silver", "Gold", atau "Wisuda".
            </p>
            <button
              onClick={() => { setSearchQuery(''); setSelectedCategory('Semua'); }}
              className="px-4 py-2 rounded-xl bg-slate-900 text-amber-300 text-xs font-bold hover:bg-slate-800"
            >
              Reset Filter Pencarian
            </button>
          </div>
        ) : (
          /* Package Grid */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPackages.map((pkg) => {
              const isAvailable = pkg.statusTersedia !== false;
              const slugId = pkg.slug === 'paket-silver' ? 'silver' : pkg.slug === 'paket-gold' ? 'gold' : pkg.slug === 'paket-platinum' ? 'platinum' : pkg.slug === 'paket-diamond' ? 'diamond' : (pkg.id || '').toLowerCase();
              const fallback = WEDDING_PACKAGES.find(p => p.id === slugId || p.id === (pkg.id || '').toLowerCase() || p.nama?.toLowerCase() === pkg.nama?.toLowerCase()) || {};

              const resolvedDekorasi = (Array.isArray(pkg.dekorasi) && pkg.dekorasi.length > 0) ? pkg.dekorasi : (fallback.dekorasi || []);
              const resolvedMakeUp = (Array.isArray(pkg.makeUp) && pkg.makeUp.length > 0) ? pkg.makeUp : (fallback.makeUp || []);
              const resolvedBonus = (Array.isArray(pkg.bonus) && pkg.bonus.length > 0) ? pkg.bonus : (fallback.bonus || []);
              const resolvedPrewedding = (Array.isArray(pkg.prewedding) && pkg.prewedding.length > 0) ? pkg.prewedding : (fallback.prewedding || null);
              const resolvedResepsi = (Array.isArray(pkg.resepsi) && pkg.resepsi.length > 0) ? pkg.resepsi : (fallback.resepsi || []);

              const pkgResolved = {
                ...fallback,
                ...pkg,
                id: slugId,
                prewedding: resolvedPrewedding,
                dekorasi: resolvedDekorasi,
                makeUp: resolvedMakeUp,
                resepsi: resolvedResepsi,
                bonus: resolvedBonus
              };

              return (
                <div
                  key={pkg.id}
                  className={`bg-white rounded-3xl border border-[#EAE2D4] p-6 sm:p-7 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between relative overflow-hidden group ${
                    !isAvailable ? 'opacity-60 bg-slate-50' : ''
                  }`}
                >
                  <div className="space-y-4">
                    {/* Badge header */}
                    <div className="flex items-center justify-between">
                      <span className="px-3 py-1 rounded-full bg-[#FCF8EE] border border-amber-200 text-amber-900 font-bold text-[10px] uppercase tracking-wider">
                        {pkg.categoryBadge}
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        isAvailable ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                      }`}>
                        {isAvailable ? 'Tersedia' : 'Nonaktif'}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-xl font-serif font-bold text-slate-900 group-hover:text-amber-700 transition">
                        {pkg.nama}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                        {pkg.tagline || pkg.deskripsi}
                      </p>
                    </div>

                    {/* Price in pure integer Rupiah format */}
                    <div className="pt-2 border-t border-slate-100">
                      <span className="text-[10px] font-semibold text-slate-400 block uppercase">
                        Harga Dasar Mulai Dari:
                      </span>
                      <div className="text-2xl font-serif font-extrabold text-[#0B1325] mt-0.5">
                        Rp {pkg.hargaDasar?.toLocaleString('id-ID')}
                      </div>
                    </div>

                    {/* Highlights preview */}
                    <div className="space-y-2 pt-2">
                      <span className="text-[11px] font-bold text-slate-700 block">
                        Cakupan Fasilitas Unggulan:
                      </span>
                      <ul className="space-y-1.5 text-xs text-slate-600">
                        {resolvedDekorasi.slice(0, 3).map((feat, i) => (
                          <li key={i} className="flex items-center space-x-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            <span className="truncate">{feat}</span>
                          </li>
                        ))}
                        {resolvedBonus.length > 0 && (
                          <li className="flex items-center space-x-2 text-amber-900 font-medium">
                            <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            <span className="truncate">{resolvedBonus[0]}</span>
                          </li>
                        )}
                        <li className="text-[11px] text-amber-700 font-bold pt-1">
                          + dan berbagai bonus tambahan lainnya
                        </li>
                      </ul>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="mt-8 pt-4 border-t border-[#EAE2D4] space-y-2">
                    <button
                      onClick={() => setSelectedPackageDetail(pkgResolved)}
                      className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-[#162A45] transition flex items-center justify-center space-x-2 shadow-sm"
                    >
                      <Eye className="w-4 h-4 text-amber-300" />
                      <span>Lihat Rincian Fasilitas Lengkap</span>
                    </button>
                    <button
                      onClick={handleGeneralConsult}
                      className="w-full py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold text-xs hover:bg-slate-50 transition flex items-center justify-center space-x-2"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Tanyakan via WhatsApp</span>
                    </button>
                  </div>

                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. DAFTAR KOMPONEN TAMBAHAN / LAYANAN OPSIONAL */}
      <section className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EAE2D4] shadow-sm space-y-6">
        <div>
          <div className="flex items-center space-x-2 text-amber-600 font-bold text-xs uppercase tracking-wider">
            <Sparkles className="w-4 h-4" />
            <span>Kustomisasi Fleksibel</span>
          </div>
          <h2 className="text-xl font-serif font-bold text-slate-900 mt-1">
            Komponen Layanan Tambahan (Add-Ons)
          </h2>
          <p className="text-xs text-slate-500">
            Komponen satuan yang dapat ditambahkan untuk melengkapi paket utama pilihan Anda
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {katalogLayanan.filter(k => k.aktif).map((item) => (
            <div
              key={item.id}
              className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#EAE2D4] flex items-center justify-between"
            >
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  {item.kategori}
                </span>
                <h4 className="text-xs font-bold text-slate-900 mt-0.5">
                  {item.nama}
                </h4>
              </div>
              <span className="text-xs font-extrabold text-amber-700 font-mono">
                Rp {item.hargaSatuan?.toLocaleString('id-ID')}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* 5. GALERI INSPIRASI KONSEP (Diberi label eksplisit DEMO / ILUSTRASI) */}
      <section className="space-y-6">
        <div className="border-b border-[#EAE2D4] pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-2xl font-serif font-bold text-slate-900">
              Inspirasi Konsep & Estetika Bridal
            </h2>
            <p className="text-xs text-slate-500">
              Gambaran visual tema dekorasi, busana, dan tata rias pengantin
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold uppercase border border-slate-200">
            Inspirasi Visual
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {galeri.slice(0, 5).map((img) => (
            <div
              key={img.id}
              className="relative aspect-square rounded-2xl overflow-hidden border border-[#EAE2D4] shadow-sm group"
            >
              <img
                src={img.url}
                alt={img.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex flex-col justify-end p-3">
                <span className="text-[9px] font-bold text-amber-300 uppercase tracking-widest">
                  {img.category}
                </span>
                <p className="text-[11px] font-semibold text-white leading-tight">
                  {img.title}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 6. TENTANG SEMOGA BRIDAL (Data Terverifikasi dari Laporan Wawancara) */}
      <section className="bg-gradient-to-br from-[#111E38] to-[#1B2D50] text-white rounded-3xl p-8 sm:p-10 border border-[#2B3B5C] space-y-6">
        <div className="max-w-2xl space-y-3">
          <span className="text-amber-300 text-xs font-bold uppercase tracking-widest">
            Profil & Makna Filosofis
          </span>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold">
            Tentang Semoga Bridal Kupang
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Berdiri sejak tahun 2000-an dan berkembang secara tim profesional sejak 2017. 
            Nama <strong>“Semoga Bridal”</strong> mengandung doa dan harapan tulus agar setiap keluarga dan pasangan memperoleh pelayanan pernikahan yang berkesan, indah, dan terjangkau.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4 border-t border-[#2B3B5C]">
          <div>
            <div className="text-2xl font-serif font-bold text-amber-400">2000-an</div>
            <p className="text-xs text-slate-300 mt-1">
              Bermula dari dedikasi salon keluarga hingga berkembang menjadi bridal profesional.
            </p>
          </div>
          <div>
            <div className="text-2xl font-serif font-bold text-amber-400">Tim 2017</div>
            <p className="text-xs text-slate-300 mt-1">
              Membentuk tim kerja terpadu untuk pelayanan yang lebih terstruktur dan berkelas.
            </p>
          </div>
          <div>
            <div className="text-2xl font-serif font-bold text-amber-400">Mitra Lengkap</div>
            <p className="text-xs text-slate-300 mt-1">
              Bekerja sama dengan MUA, fotografer, dekorator, dan MC terpercaya di Kota Kupang.
            </p>
          </div>
        </div>
      </section>

      {/* Package Detail Modal */}
      <PaketDetailPublicModal
        paket={selectedPackageDetail}
        isOpen={Boolean(selectedPackageDetail)}
        onClose={() => setSelectedPackageDetail(null)}
      />

    </div>
  );
}
