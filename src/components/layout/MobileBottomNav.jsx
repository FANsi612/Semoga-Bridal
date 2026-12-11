import React from 'react';
import {
  Home,
  Sparkles,
  Layers,
  Image as ImageIcon,
  ClipboardList,
  Lock,
  Users,
  LogIn,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

/**
 * MobileBottomNav — Navigasi bawah khusus smartphone (Jakob's Law UX).
 * Memberikan akses satu ketukan pada menu inti di layar kecil tanpa tumpang tindih.
 */
export default function MobileBottomNav({ currentPath, onNavigate }) {
  const { isAuthenticated, isGuest, isAdmin, isOwner, isVendor } = useAuth();

  const handleTap = (id) => {
    if (onNavigate) onNavigate(id);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  let accountTab = { id: 'login', label: 'Masuk', icon: LogIn, match: ['login', 'register'] };
  if (isAuthenticated && !isGuest) {
    if (isAdmin || isOwner) {
      accountTab = { id: 'admin-dashboard', label: 'Admin', icon: Lock, match: ['admin-dashboard', 'executive'] };
    } else if (isVendor) {
      accountTab = { id: 'vendor-portal', label: 'Vendor', icon: Users, match: ['vendor-portal', 'vendor-magic'] };
    } else {
      accountTab = { id: 'booking-saya', label: 'Pesanan', icon: ClipboardList, match: ['booking-saya', 'booking', 'negosiasi', 'pembayaran'] };
    }
  }

  const navItems = [
    { id: 'home', label: 'Beranda', icon: Home, match: ['home'] },
    { id: 'packages', label: 'Paket', icon: Sparkles, match: ['packages'] },
    { id: 'services', label: 'Layanan', icon: Layers, match: ['services'] },
    { id: 'gallery', label: 'Galeri', icon: ImageIcon, match: ['gallery'] },
    accountTab,
  ];

  return (
    <nav
      aria-label="Navigasi Utama Mobile"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#EAE2D4] shadow-[0_-4px_24px_rgba(11,19,37,0.08)] px-1.5 pt-1 pb-[calc(env(safe-area-inset-bottom,0px)+6px)]"
    >
      <div className="grid grid-cols-5 gap-1 max-w-md mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.match.includes(currentPath);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleTap(item.id)}
              className={`flex flex-col items-center justify-center min-h-[52px] rounded-xl px-1 py-1.5 transition-all ${
                isActive
                  ? 'text-[#0B1325] bg-amber-50 font-bold'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50 font-medium'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 ${isActive ? 'text-amber-600' : 'text-slate-400'}`} />
                {isActive && (
                  <span className="absolute -top-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-amber-500" />
                )}
              </div>
              <span className={`text-[10px] mt-1 leading-none truncate max-w-full ${isActive ? 'text-[#0B1325] font-extrabold' : ''}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
