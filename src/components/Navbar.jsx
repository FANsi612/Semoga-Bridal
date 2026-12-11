import React from 'react';
import { useBridal } from '../context/BridalContext';
import {
  Sparkles,
  BookOpen,
  Settings,
  Layers,
  RefreshCw,
  User,
  Shield,
  Users,
  Crown
} from 'lucide-react';

export default function Navbar({ activeSection, setActiveSection }) {
  const { currentRole, setCurrentRole, resetToDefaultData, showToast } = useBridal();

  const roleConfigs = [
    { key: 'pelanggan', label: 'Pelanggan', icon: User },
    { key: 'admin', label: 'Admin Bridal', icon: Shield },
    { key: 'vendor', label: 'Vendor Mitra', icon: Users },
    { key: 'pemilik', label: 'Pemilik (Owner)', icon: Crown }
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#0B1325] text-white border-b border-[#2A3958] shadow-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          
          {/* Logo & Brand */}
          <div
            onClick={() => setActiveSection('katalog-publik')}
            className="flex items-center space-x-3 cursor-pointer group"
          >
            <img
              src="/logo-semoga-bridal.jpg"
              alt="Semoga Bridal"
              className="h-14 w-auto object-contain group-hover:scale-105 transition-transform duration-300 shrink-0 drop-shadow-sm"
            />
          </div>

          {/* Primary Nav Navigation: MVP Focus */}
          <div className="hidden md:flex items-center space-x-2 bg-[#15233E] p-1.5 rounded-2xl border border-[#2B3B5C]">
            <button
              onClick={() => setActiveSection('katalog-publik')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeSection === 'katalog-publik'
                  ? 'bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] shadow-md font-extrabold'
                  : 'text-slate-300 hover:text-white hover:bg-[#1D2F54]'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Katalog Publik</span>
            </button>

            <button
              onClick={() => setActiveSection('admin-katalog')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeSection === 'admin-katalog'
                  ? 'bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] shadow-md font-extrabold'
                  : 'text-slate-300 hover:text-white hover:bg-[#1D2F54]'
              }`}
            >
              <Settings className="w-4 h-4" />
              <span>Kelola Katalog (Admin)</span>
            </button>

            <button
              onClick={() => setActiveSection('modul-lanjutan')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeSection === 'modul-lanjutan'
                  ? 'bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] shadow-md font-extrabold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-[#1D2F54]'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>Modul Lanjutan (UAS)</span>
            </button>
          </div>

          {/* Right Tools */}
          <div className="flex items-center space-x-3">
            <button
              onClick={() => {
                if (window.confirm('Reset data contoh ke default awal?')) {
                  resetToDefaultData();
                }
              }}
              title="Reset data ke default"
              className="p-2 rounded-xl bg-[#15233E] text-slate-300 hover:text-amber-300 hover:bg-[#1D2F54] transition border border-[#2B3B5C]"
            >
              <RefreshCw className="w-4 h-4" />
            </button>

            {/* Role indicator */}
            <div className="hidden sm:flex items-center space-x-2 pl-3 border-l border-[#2B3B5C]">
              <span className="text-[10px] uppercase font-bold text-slate-400">Mode:</span>
              <span className="text-xs font-bold text-amber-300 capitalize bg-[#15233E] px-2.5 py-1 rounded-lg border border-[#2B3B5C]">
                {activeSection === 'katalog-publik' && 'Pengunjung Publik'}
                {activeSection === 'admin-katalog' && 'Admin Katalog'}
                {activeSection === 'modul-lanjutan' && `UAS: ${currentRole}`}
              </span>
            </div>
          </div>

        </div>

        {/* Mobile Nav Bar */}
        <div className="md:hidden py-2.5 border-t border-[#2A3958] flex space-x-2 overflow-x-auto scrollbar-none">
          <button
            onClick={() => setActiveSection('katalog-publik')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${
              activeSection === 'katalog-publik' ? 'bg-amber-400 text-slate-900' : 'bg-[#15233E] text-slate-300'
            }`}
          >
            Katalog Publik
          </button>
          <button
            onClick={() => setActiveSection('admin-katalog')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${
              activeSection === 'admin-katalog' ? 'bg-amber-400 text-slate-900' : 'bg-[#15233E] text-slate-300'
            }`}
          >
            Kelola Katalog (Admin)
          </button>
          <button
            onClick={() => setActiveSection('modul-lanjutan')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${
              activeSection === 'modul-lanjutan' ? 'bg-amber-400 text-slate-900' : 'bg-[#15233E] text-slate-300'
            }`}
          >
            Modul Lanjutan (UAS)
          </button>
        </div>

      </div>
    </header>
  );
}
