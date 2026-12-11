import React from 'react';
import { Sparkles, MessageCircle, MapPin, Clock } from 'lucide-react';

export default function Footer({ onNavigate }) {
  return (
    <footer className="bg-[#0B1325] text-white border-t border-[#1C2A44] pt-14 sm:pt-16 pb-28 md:pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[#1C2A44]">
          
          {/* Brand & History (Verified) */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center space-x-2.5">
              <img
                src="/logo-semoga-bridal.jpg"
                alt="Semoga Bridal"
                className="h-16 w-auto object-contain drop-shadow-sm"
              />
            </div>
            
            <p className="text-xs text-slate-300 leading-relaxed max-w-sm">
              Penyedia jasa pernikahan dan dekorasi acara terpercaya di Kota Kupang. Berdiri sejak tahun 2000-an dan membentuk tim kerja tetap sejak 2017 untuk memberikan pelayanan yang rapi, profesional, dan terjangkau bagi masyarakat.
            </p>

            <div className="text-[11px] text-amber-300/80 font-medium pt-1">
              *Makna nama "Semoga": Doa dan harapan agar setiap calon pengantin memperoleh layanan terbaik dengan kebahagiaan sejati.
            </div>
          </div>

          {/* Navigasi Cepat */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-widest text-amber-400">
              Jelajahi Katalog
            </h4>
            <ul className="space-y-2 text-xs text-slate-300">
              <li>
                <button onClick={() => onNavigate('packages')} className="hover:text-amber-300 transition text-left">
                  Paket Pernikahan (Silver, Gold, Platinum, Diamond)
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('services')} className="hover:text-amber-300 transition">
                  Layanan Acara &amp; Komponen Tambahan
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('services')} className="hover:text-amber-300 transition">
                  Dekorasi Wisuda &amp; Acara Khusus
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('gallery')} className="hover:text-amber-300 transition">
                  Inspirasi Konsep Visual
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('about')} className="hover:text-amber-300 transition">
                  Tentang Semoga Bridal
                </button>
              </li>
            </ul>
          </div>

          {/* Konsultasi & Operasional */}
          <div className="md:col-span-4 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-widest text-amber-400">
              Informasi Konsultasi
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              Konsultasi paket, pengecekan jadwal ketersediaan acara, dan kustomisasi dapat dikoordinasikan langsung bersama tim Semoga Bridal.
            </p>

            <div className="p-4 rounded-2xl bg-[#111E38] border border-[#2B3B5C] space-y-2 text-xs">
              <div className="flex items-center space-x-2 text-slate-300">
                <MapPin className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Kota Kupang, Nusa Tenggara Timur</span>
              </div>
              <div className="flex items-center space-x-2 text-slate-300">
                <Clock className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Kapasitas Layanan: Maksimal 1 Acara Per Hari</span>
              </div>
              <div className="pt-2">
                <button
                  onClick={() => window.open('https://wa.me/6282147767118?text=' + encodeURIComponent('Halo Admin Semoga Bridal, saya ingin konsultasi rencana acara pernikahan.'), '_blank')}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] font-bold text-xs hover:brightness-105 transition flex items-center justify-center space-x-2 shadow-md"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Konsultasi WhatsApp Langsung</span>
                </button>
              </div>
            </div>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-4">
          <p>© {new Date().getFullYear()} Semoga Bridal. Seluruh Hak Cipta Dilindungi.</p>
          <div className="flex items-center space-x-4 text-[11px]">
            <span>Sistem Informasi Katalog Berbasis Website</span>
            <span>•</span>
            <span>Kerja Praktik Ilmu Komputer UNDANA</span>
            <span>•</span>
            {/* FR-09: Link Portal Staf diskret di footer */}
            <button
              onClick={() => onNavigate('staff-login')}
              className="text-slate-600 hover:text-amber-400 transition font-medium"
              title="Login Portal Staf & Mitra Vendor"
            >
              Portal Staf
            </button>
          </div>
        </div>

      </div>
    </footer>
  );
}
