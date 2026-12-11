import React from 'react';
import { Sparkles, ArrowLeft, Home } from 'lucide-react';

export default function NotFoundPage({ onNavigate }) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6 text-center">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 sm:p-12 border border-[#EAE2D4] shadow-sm space-y-5">
        <div className="w-16 h-16 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
          <Sparkles className="w-8 h-8" />
        </div>

        <h1 className="font-serif text-4xl font-bold text-[#0B1325]">
          404
        </h1>

        <h2 className="font-serif text-lg font-bold text-slate-800">
          Halaman Tidak Ditemukan
        </h2>

        <p className="text-xs text-slate-500 leading-relaxed">
          Tautan yang Anda tuju tidak tersedia atau telah dipindahkan dalam penataan katalog Semoga Bridal.
        </p>

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={() => onNavigate('home')}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#0B1325] text-amber-300 font-bold text-xs hover:bg-[#162A45] transition flex items-center justify-center space-x-2"
          >
            <Home className="w-4 h-4" />
            <span>Kembali ke Beranda</span>
          </button>
          <button
            onClick={() => onNavigate('packages')}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-50 transition"
          >
            Lihat Katalog
          </button>
        </div>
      </div>
    </div>
  );
}
