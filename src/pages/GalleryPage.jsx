import React, { useState, useEffect } from 'react';
import { catalogService } from '../services/catalogService';
import { Sparkles, X, ZoomIn, RefreshCw } from 'lucide-react';

export default function GalleryPage() {
  const [galleryItems, setGalleryItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('Semua');
  const [activePreview, setActivePreview] = useState(null);

  const categories = ['Semua', 'Dekorasi', 'Tata Rias', 'Busana', 'Resepsi', 'Acara Lain'];

  useEffect(() => {
    const fetchGallery = async () => {
      try {
        const data = await catalogService.getGalleryItems();
        setGalleryItems(data);
      } catch (err) {
        console.error('Gagal memuat galeri:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchGallery();
  }, []);

  const filtered = activeCategory === 'Semua'
    ? galleryItems
    : galleryItems.filter(g => g.category === activeCategory);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setActivePreview(null);
    };
    if (activePreview) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activePreview]);

  return (
    <div className="space-y-10 pb-20">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#0B1325] via-[#162A45] to-[#1B2D50] text-white p-6 sm:p-12 rounded-3xl shadow-xl border border-[#2B3B5C] space-y-3">
        <div className="flex items-center space-x-2 text-amber-300 text-xs uppercase font-bold tracking-widest">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>Portofolio Resmi • Galeri Konsep</span>
        </div>
        <h1 className="font-serif text-2xl sm:text-5xl font-bold">
          Galeri Konsep &amp; Tata Rias
        </h1>
        <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
          Eksplorasi ragam karya dekorasi pelaminan, tata rias pengantin, serta busana adat NTT maupun modern Semoga Bridal di Kota Kupang.
        </p>
      </div>

      {/* Category Filter Pills (Scrollable horizontal di smartphone agar rapi - Jakob's Law) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 -mx-1 px-1">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-4 py-2 min-h-[40px] rounded-xl text-xs font-bold transition whitespace-nowrap shrink-0 ${
              activeCategory === cat
                ? 'bg-[#0B1325] text-amber-300 shadow-md'
                : 'bg-white border border-[#EAE2D4] text-slate-600 hover:bg-slate-50'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Gallery Photo Grid (2 kolom nyaman di smartphone, hingga 4 kolom di desktop) */}
      {loading ? (
        <div className="py-16 text-center space-y-2">
          <RefreshCw className="w-6 h-6 animate-spin text-amber-600 mx-auto" />
          <p className="text-xs font-semibold text-slate-500">Memuat koleksi galeri...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-12 bg-white rounded-3xl border border-dashed border-slate-200 text-center text-xs text-slate-500">
          Tidak ada foto pada kategori ini.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
          {filtered.map((item) => {
            const isPortraitSubject = Boolean(item.isPortrait || /pengantin|prewedding|pasangan|mua/i.test(item.url || ''));
            return (
              <div
                key={item.id}
                onClick={() => setActivePreview(item)}
                className="group relative rounded-2xl sm:rounded-3xl overflow-hidden bg-white border border-[#EAE2D4] shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer flex flex-col"
              >
                <div className="relative aspect-[4/5] overflow-hidden bg-slate-100">
                  <img
                    src={item.url}
                    alt={item.title}
                    className={`w-full h-full object-cover ${isPortraitSubject ? 'object-top' : 'object-center'} group-hover:scale-105 transition-transform duration-500`}
                    loading="lazy"
                  />
                  
                  {/* Overlay on hover */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent opacity-85 group-hover:opacity-100 transition-opacity" />

                  <div className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-black/40 sm:bg-white/20 backdrop-blur-md flex items-center justify-center text-white">
                      <ZoomIn className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </div>
                  </div>

                  {/* Bottom title info */}
                  <div className="absolute bottom-2.5 left-2.5 right-2.5 sm:bottom-3 sm:left-3 sm:right-3 text-white">
                    <span className="text-[9px] sm:text-[10px] text-amber-300 font-bold uppercase tracking-wider block">
                      {item.category}
                    </span>
                    <h3 className="font-serif text-xs sm:text-base font-bold line-clamp-2 sm:line-clamp-1 leading-snug">
                      {item.title}
                    </h3>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Accessible Lightbox Preview Modal */}
      {activePreview && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setActivePreview(null)}
        >
          <div
            className="relative max-w-4xl w-full bg-slate-900 rounded-3xl overflow-hidden border border-slate-700 shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Close Bar */}
            <div className="p-4 flex justify-between items-center bg-slate-950/80 text-white border-b border-slate-800">
              <div className="flex items-center space-x-2 text-xs">
                <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 font-bold text-[10px]">
                  {activePreview.category}
                </span>
                <span className="text-slate-400">•</span>
                <span className="text-slate-300 font-medium">{activePreview.category}</span>
              </div>
              <button
                onClick={() => setActivePreview(null)}
                className="p-1 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition"
                aria-label="Tutup Pratinjau Foto"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Image display */}
            <div className="relative aspect-video sm:aspect-[16/10] bg-black flex items-center justify-center overflow-hidden">
              <img
                src={activePreview.url}
                alt={activePreview.title}
                className="max-h-[75vh] w-auto max-w-full object-contain"
              />
            </div>

            {/* Bottom title info */}
            <div className="p-4 bg-slate-950 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-slate-800 text-xs">
              <div>
                <h4 className="font-serif text-lg font-bold text-amber-200">{activePreview.title}</h4>
                <p className="text-slate-400 text-[11px]">Koleksi Portofolio Konsep Semoga Bridal Kupang</p>
              </div>
              <span className="text-[10px] text-slate-500">Tekan ESC atau klik luar untuk menutup</span>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
