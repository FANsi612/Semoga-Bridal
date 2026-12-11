import React, { useState } from 'react';
import { X, Sparkles, Filter } from 'lucide-react';
import { useBridal } from '../../context/BridalContext';

export default function GaleriModal({ isOpen, onClose }) {
  const { galeri } = useBridal();
  const [activeCategory, setActiveCategory] = useState('Semua');

  if (!isOpen) return null;

  const categories = ['Semua', 'Dekorasi', 'Make Up', 'Gaun', 'Resepsi', 'Non-Wedding'];

  const filteredItems = activeCategory === 'Semua'
    ? galeri
    : galeri.filter(item => item.category === activeCategory);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-fade-in">
      <div className="bg-white rounded-3xl shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-y-auto border border-[#EAE2D4]">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-[#0B1325] via-[#162A45] to-[#1B2D50] text-white p-6 sm:p-8 flex items-center justify-between sticky top-0 z-10">
          <div>
            <div className="flex items-center space-x-2 text-amber-300 text-xs uppercase tracking-widest font-bold">
              <Sparkles className="w-4 h-4" />
              <span>Portofolio & Dokumentasi Karya</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-white mt-1">
              Galeri Semoga Bridal
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              Dokumentasi nyata pesta pernikahan, tata rias, dan dekorasi megah di Kota Kupang
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-white/10 text-white hover:bg-white/20 transition"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Filter Bar */}
        <div className="p-6 border-b border-[#EAE2D4] bg-[#FAF8F5] flex items-center space-x-2 overflow-x-auto scrollbar-none">
          <Filter className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                activeCategory === cat
                  ? 'bg-[#0B1325] text-amber-300 shadow-sm'
                  : 'bg-white text-slate-600 border border-[#EAE2D4] hover:bg-slate-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Gallery Grid (12 Items as in Gambar 2.15) */}
        <div className="p-6 sm:p-8">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className="group relative rounded-2xl overflow-hidden aspect-square border border-[#EAE2D4] shadow-sm hover:shadow-xl transition-all duration-300"
              >
                <img
                  src={item.url}
                  alt={item.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 p-3 flex flex-col justify-end">
                  <span className="text-[10px] font-bold text-amber-300 uppercase tracking-wider">
                    {item.category}
                  </span>
                  <p className="text-xs font-semibold text-white leading-tight mt-0.5">
                    {item.title}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="p-5 bg-[#FAF8F5] border-t border-[#EAE2D4] flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 rounded-xl bg-[#0B1325] text-amber-300 text-xs font-bold hover:bg-[#162A45] transition"
          >
            Tutup Galeri
          </button>
        </div>

      </div>
    </div>
  );
}
