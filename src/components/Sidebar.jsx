import React from 'react';
import { useBridal } from '../context/BridalContext';
import {
  CalendarPlus,
  MessageSquareText,
  CalendarCheck2,
  CreditCard,
  FileSpreadsheet,
  CalendarDays,
  UsersRound,
  Layers,
  Inbox,
  CalendarClock,
  History,
  TrendingUp,
  PieChart
} from 'lucide-react';

export default function Sidebar({ activeTab, setActiveTab }) {
  const { currentRole, bookings } = useBridal();

  // Menus defined strictly per role from Blueprint
  const roleMenus = {
    pelanggan: [
      { id: 'booking', label: 'Buat Booking', icon: CalendarPlus },
      { id: 'negosiasi', label: 'Negosiasi & Konfirmasi', icon: MessageSquareText },
      { id: 'booking-saya', label: 'Booking Saya', icon: CalendarCheck2 },
      { id: 'pembayaran', label: 'Pembayaran', icon: CreditCard }
    ],
    admin: [
      { id: 'admin-negosiasi', label: 'Negosiasi & Invoice', icon: FileSpreadsheet },
      { id: 'admin-jadwal', label: 'Jadwal & Timeline', icon: CalendarDays },
      { id: 'admin-vendor', label: 'Alokasi Vendor', icon: UsersRound },
      { id: 'admin-katalog', label: 'Kelola Katalog & Paket', icon: Layers }
    ],
    vendor: [
      { id: 'vendor-penugasan', label: 'Penugasan Masuk', icon: Inbox },
      { id: 'vendor-ketersediaan', label: 'Kalender Ketersediaan', icon: CalendarClock },
      { id: 'vendor-riwayat', label: 'Riwayat Kerja', icon: History }
    ],
    pemilik: [
      { id: 'pemilik-laporan', label: 'Laporan Keuangan', icon: TrendingUp },
      { id: 'pemilik-bisnis', label: 'Dashboard Bisnis', icon: PieChart }
    ]
  };

  const currentMenus = roleMenus[currentRole] || roleMenus.pelanggan;

  return (
    <aside className="w-full lg:w-64 bg-white/95 backdrop-blur-md border-r border-[#EAE2D4] shadow-sm flex flex-col justify-between shrink-0">
      <div className="p-4 space-y-6">
        
        {/* Role Header Banner */}
        <div className="bg-gradient-to-br from-[#111E38] to-[#1B2D50] p-4 rounded-2xl text-white shadow-md relative overflow-hidden">
          <div className="absolute -right-3 -bottom-3 w-16 h-16 bg-amber-400/10 rounded-full blur-xl pointer-events-none" />
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
            {currentRole === 'pelanggan' && 'PORTAL PELANGGAN'}
            {currentRole === 'admin' && 'PANEL OPERASIONAL'}
            {currentRole === 'vendor' && 'PORTAL MITRA VENDOR'}
            {currentRole === 'pemilik' && 'EXECUTIVE DASHBOARD'}
          </div>
          <div className="text-sm font-semibold text-white mt-1">
            {currentRole === 'pelanggan' && 'Perencanaan Pernikahan'}
            {currentRole === 'admin' && 'Manajemen Transaksi & Acara'}
            {currentRole === 'vendor' && 'Kesiapan & Jadwal Tugas'}
            {currentRole === 'pemilik' && 'Performa Finansial & Bisnis'}
          </div>
        </div>

        {/* Navigation list */}
        <nav className="space-y-1.5">
          {currentMenus.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center space-x-3.5 px-4 py-3 rounded-xl text-xs font-semibold tracking-wide transition-all duration-200 text-left ${
                  isActive
                    ? 'bg-gradient-to-r from-[#111E38] to-[#1E335C] text-white shadow-md shadow-slate-900/10 font-bold border-l-4 border-amber-400'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-[#FAF8F5] hover:border-[#EAE2D4]'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-amber-300' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer Info Box */}
      <div className="p-4 border-t border-[#EAE2D4]/70 bg-[#FAF8F5]/80 m-4 rounded-xl text-center">
        <div className="text-[11px] font-semibold text-slate-700">
          Semoga Bridal Kupang
        </div>
        <div className="text-[10px] text-slate-500 mt-0.5">
          Est. 2000 • Profesional sejak 2017
        </div>
      </div>
    </aside>
  );
}
