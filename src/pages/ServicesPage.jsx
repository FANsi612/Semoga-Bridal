import React, { useState, useEffect } from 'react';
import { catalogService } from '../services/catalogService';
import {
  Building,
  CheckCircle2,
  Sparkles,
  Layers,
  MessageCircle,
  Search,
  Filter,
  RotateCcw,
  RefreshCw
} from 'lucide-react';

export default function ServicesPage() {
  const [services, setServices] = useState([]);
  const [components, setComponents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('Semua');
  const [searchQuery, setSearchQuery] = useState('');

  const categories = ['Semua', 'Dekorasi', 'Tata Rias', 'Busana', 'Dokumentasi & Hiburan'];

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [servs, comps] = await Promise.all([
          catalogService.getServices(),
          catalogService.getComponents()
        ]);
        setServices(servs.filter(s => s.statusAktif !== false));
        setComponents(comps.filter(c => c.statusAktif !== false));
      } catch (err) {
        console.error('Gagal mengambil layanan:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Filter other services
  const filteredServices = services.filter(item => {
    const matchesSearch = item.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.deskripsi && item.deskripsi.toLowerCase().includes(searchQuery.toLowerCase()));
    if (!matchesSearch) return false;

    if (activeCategory === 'Semua') return true;
    if (activeCategory === 'Dekorasi') return item.kategori === 'Dekorasi';
    if (activeCategory === 'Tata Rias') return item.kategori === 'Tata Rias';
    return true;
  });

  // Filter add-on components
  const filteredAddons = components.filter(item => {
    const matchesSearch = item.nama.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;

    if (activeCategory === 'Semua') return true;
    if (activeCategory === 'Busana') return item.kategori === 'Busana' || item.kategori === 'Gaun' || item.kategori === 'Jas';
    if (activeCategory === 'Tata Rias') return item.kategori === 'Tata Rias' || item.kategori === 'MUA';
    if (activeCategory === 'Dekorasi') return item.kategori === 'Dekorasi';
    if (activeCategory === 'Dokumentasi & Hiburan') return item.kategori === 'Dokumentasi' || item.kategori === 'MC' || item.kategori === 'Hiburan';
    return true;
  });

  const handleConsultWhatsApp = (item) => {
    const text = encodeURIComponent(
      `Halo Admin Semoga Bridal, saya tertarik menanyakan layanan/komponen "${item}". Bisakah kami mendiskusikan ketersediaan jadwalnya?`
    );
    window.open(`https://wa.me/6282147767118?text=${text}`, '_blank');
  };

  return (
    <div className="space-y-12 pb-20">
      
      {/* Editorial Header Banner */}
      <div className="bg-gradient-to-r from-[#0B1325] via-[#162A45] to-[#1B2D50] text-white p-6 sm:p-12 rounded-3xl shadow-xl border border-[#2B3B5C] space-y-3">
        <div className="flex items-center space-x-2 text-amber-300 text-xs uppercase font-bold tracking-widest">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>Layanan Acara &amp; Penataan Khusus</span>
        </div>
        <h1 className="font-serif text-2xl sm:text-5xl font-bold">
          Layanan Acara &amp; Komponen Tambahan
        </h1>
        <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
          Semoga Bridal melayani dekorasi acara non-wedding (wisuda, syukuran, duka), tata rias &amp; busana, serta komponen add-on kustomisasi untuk melengkapi hari bahagia Anda.
        </p>
      </div>

      {/* Filter Category & Search Bar */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#EAE2D4] shadow-sm flex flex-col md:flex-row gap-3 sm:gap-4 justify-between items-stretch md:items-center">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari layanan (Wisuda, Syukuran, Duka, Gaun)..."
            className="w-full pl-10 pr-4 py-2.5 min-h-[42px] rounded-xl border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 w-full md:w-auto">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-bold transition whitespace-nowrap shrink-0 ${
                activeCategory === cat
                  ? 'bg-[#0B1325] text-amber-300 shadow'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Grid Bagian 1: Layanan Khusus & Non-Wedding (Wisuda, Syukuran, Duka) */}
      <div className="space-y-6">
        <div>
          <h2 className="font-serif text-2xl font-bold text-[#0B1325]">
            Paket Dekorasi & Acara Non-Wedding
          </h2>
          <p className="text-xs text-slate-500">
            Penyelenggaraan dekorasi upacara kelulusan wisuda, syukuran, serta acara penghormatan duka.
          </p>
        </div>

        {loading ? (
          <div className="py-12 text-center space-y-2">
            <RefreshCw className="w-6 h-6 animate-spin text-amber-600 mx-auto" />
            <p className="text-xs font-semibold text-slate-500">Memuat layanan...</p>
          </div>
        ) : filteredServices.length === 0 ? (
          <div className="p-8 bg-white rounded-2xl border border-dashed border-slate-200 text-center text-xs text-slate-500">
            Tidak ada layanan non-wedding yang cocok dengan filter yang dipilih.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {filteredServices.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-3xl p-6 border border-[#EAE2D4] shadow-sm hover:shadow-md transition flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex justify-between items-start">
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-900 border border-amber-200">
                      {item.kategori}
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium">Semoga Bridal</span>
                  </div>
                  <h3 className="font-serif text-lg font-bold text-slate-900">{item.nama}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.deskripsi}</p>
                </div>

                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Biaya Acuan</span>
                    <div className="font-serif text-2xl font-bold text-[#0B1325]">
                      Rp {item.hargaDasar.toLocaleString('id-ID')}
                    </div>
                    <span className="text-[10px] text-slate-500">{item.satuan}</span>
                  </div>

                  <button
                    onClick={() => handleConsultWhatsApp(item.nama)}
                    className="w-full py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs transition flex items-center justify-center space-x-1.5"
                  >
                    <MessageCircle className="w-4 h-4 text-emerald-600" />
                    <span>Konsultasi Layanan Ini</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Grid Bagian 2: Komponen Modular Add-Ons */}
      <div className="space-y-6 pt-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-[#0B1325]">
            Komponen Kustomisasi Tambahan (Add-Ons)
          </h2>
          <p className="text-xs text-slate-500">
            Daftar harga acuan komponen satuan untuk penyesuaian kebutuhan pesta pernikahan Anda.
          </p>
        </div>

        {filteredAddons.length === 0 ? (
          <div className="p-8 bg-white rounded-2xl border border-dashed border-slate-200 text-center text-xs text-slate-500">
            Tidak ada komponen kustomisasi yang cocok dengan filter yang dipilih.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {filteredAddons.map((comp) => (
              <div
                key={comp.id}
                className="bg-white rounded-2xl p-5 border border-[#EAE2D4] shadow-sm flex flex-col justify-between space-y-3"
              >
                <div>
                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold block w-fit mb-2 ${
                    comp.kategori === 'Gedung' ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-700'
                  }`}>
                    {comp.kategori}
                  </span>
                  <h4 className="font-bold text-slate-900 text-xs">{comp.nama}</h4>
                  <span className="text-[11px] text-slate-400 block mt-1">{comp.satuan}</span>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                  <span className="font-serif font-extrabold text-[#0B1325] text-sm">
                    Rp {comp.hargaSatuan.toLocaleString('id-ID')}
                  </span>
                  <button
                    onClick={() => handleConsultWhatsApp(comp.nama)}
                    className="p-1.5 rounded-lg bg-amber-50 text-amber-900 hover:bg-amber-100 transition"
                    title="Tanya Komponen"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-emerald-700" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
