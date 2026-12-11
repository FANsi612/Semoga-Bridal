import React, { useState, useEffect } from 'react';
import { useBridal } from '../../context/BridalContext';
import { useAuth } from '../../context/AuthContext';
import KetersediaanVendor from '../../views/Vendor/KetersediaanVendor';
import PenugasanMasuk from '../../views/Vendor/PenugasanMasuk';
import RiwayatKerjaVendor from '../../views/Vendor/RiwayatKerjaVendor';
import NegosiasiVendor from '../../views/Vendor/NegosiasiVendor';
import {
  Calendar,
  Inbox,
  History,
  Users,
  LogOut,
  Phone,
  Search,
  MessageSquare
} from 'lucide-react';

/**
 * VendorPortalPage — Portal Mitra Vendor Semoga Bridal (FR-17 / UC-05)
 * Menggabungkan tiga view vendor ke dalam satu halaman bertab:
 * - Penugasan Masuk (Daftar Booking Ditugaskan & Konfirmasi)
 * - Ketersediaan Vendor (Kalender Tanggal Tersedia / Tidak Tersedia)
 * - Riwayat Kerja Vendor (Rekam Jejak Pekerjaan Selesai)
 * Dijaga oleh RequireRole(['vendor', 'admin', 'owner']) di App.jsx.
 */
export default function VendorPortalPage({ onNavigate }) {
  const { profile, role, signOut, vendor: authVendor } = useAuth();
  const { vendors, currentVendorId, setCurrentVendorId } = useBridal();

  const [activeTab, setActiveTab] = useState('penugasan');
  const [mitraSearch, setMitraSearch] = useState('');
  const [mitraCategory, setMitraCategory] = useState('all');

  // PRD GAP-03: Kunci profil vendor pada akun yang sedang login jika role === 'vendor'
  const authMatchedVendor = vendors?.find((v) =>
    (authVendor?.id && (v.id === authVendor.id || v.rawId === authVendor.id || v.id === authVendor.vendor_code)) ||
    (authVendor?.vendor_code && v.id === authVendor.vendor_code) ||
    (profile?.id && v.profileId === profile.id)
  );

  const activeVendor = role === 'vendor' && (authMatchedVendor || authVendor)
    ? (authMatchedVendor || {
        id: authVendor.vendor_code || authVendor.id,
        nama: authVendor.vendor_name || profile?.full_name || 'Mitra Vendor',
        jenisLayanan: authVendor.vendor_category || 'Mitra',
        statusAktif: true,
        accessToken: authVendor.access_token || authVendor.id
      })
    : (vendors?.find((v) => v.id === currentVendorId) || vendors?.[0]);

  // Pastikan currentVendorId di BridalContext sinkron dengan akun vendor yang login
  useEffect(() => {
    if (role === 'vendor' && activeVendor?.id && currentVendorId !== activeVendor.id) {
      setCurrentVendorId(activeVendor.id);
    }
  }, [role, activeVendor?.id, currentVendorId, setCurrentVendorId]);

  const tabs = [
    {
      id: 'penugasan',
      label: 'Penugasan Masuk',
      mobileLabel: 'Penugasan',
      icon: Inbox,
      desc: 'Terima dan konfirmasi mandat tugas dari Admin'
    },
    {
      id: 'negosiasi',
      label: 'Negosiasi & Umpan Balik',
      mobileLabel: 'Negosiasi',
      icon: MessageSquare,
      desc: 'Diskusi penawaran honor, jadwal & umpan balik rencana acara dengan Admin'
    },
    {
      id: 'ketersediaan',
      label: 'Ketersediaan',
      mobileLabel: 'Kalender',
      icon: Calendar,
      desc: 'Kelola kalender tanggal tersedia / tidak tersedia'
    },
    {
      id: 'riwayat',
      label: 'Riwayat Kerja',
      mobileLabel: 'Riwayat',
      icon: History,
      desc: 'Rekam jejak pekerjaan dan status pembayaran honor'
    },
    {
      id: 'mitra',
      label: 'Daftar Mitra',
      mobileLabel: 'Mitra',
      icon: Users,
      desc: 'Direktori mitra vendor dalam jaringan Semoga Bridal'
    }
  ];

  const handleLogout = async () => {
    await signOut();
    if (onNavigate) onNavigate('home');
  };

  return (
    <div className="space-y-6 pb-12 animate-fade-in">
      {/* Header Banner Portal Vendor */}
      <div className="bg-gradient-to-r from-[#0B1325] via-[#162A45] to-[#1B2D50] text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-[#2B3B5C]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-3 mb-2">
              <img
                src="/logo-semoga-bridal.jpg"
                alt="Semoga Bridal"
                className="h-12 w-auto object-contain drop-shadow-sm"
              />
            </div>
            <div className="flex items-center space-x-2 text-amber-300 text-xs uppercase font-bold tracking-widest mb-1.5">
              <span>Portal Mitra • Semoga Bridal Kupang</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white">
              Portal Vendor
            </h1>
            <p className="text-xs text-slate-300 mt-1">
              Selamat datang,{' '}
              <span className="font-semibold text-amber-300">
                {profile?.full_name || activeVendor?.nama || 'Mitra Vendor'}
              </span>
              {activeVendor && (
                <span className="ml-1 text-slate-400">
                  · {activeVendor.jenisLayanan}
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Badge Peran */}
            <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-amber-400/15 border border-amber-400/30 text-amber-300 text-xs font-bold">
              <Users className="w-3.5 h-3.5" />
              <span className="capitalize">{role}</span>
            </div>

            {/* Tombol Keluar */}
            {role === 'vendor' && (
              <button
                onClick={handleLogout}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-rose-900/40 border border-rose-700/50 text-rose-300 hover:bg-rose-900/60 text-xs font-semibold transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white rounded-2xl border border-[#EAE2D4] shadow-sm overflow-hidden">
        <div className="flex overflow-x-auto scrollbar-hide">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-4 sm:px-6 py-3.5 text-xs font-bold whitespace-nowrap transition-all border-b-2 flex-1 justify-center ${
                  isActive
                    ? 'border-amber-500 text-amber-700 bg-amber-50/70'
                    : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-amber-600' : 'text-slate-400'}`} />
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.mobileLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content */}
      <div>
        {activeTab === 'penugasan' && (
          <PenugasanMasuk onNavigateTab={onNavigate} activeVendor={activeVendor} isVendorRole={role === 'vendor'} />
        )}
        {activeTab === 'negosiasi' && (
          <NegosiasiVendor activeVendor={activeVendor} />
        )}
        {activeTab === 'ketersediaan' && (
          <KetersediaanVendor onNavigateTab={onNavigate} activeVendor={activeVendor} isVendorRole={role === 'vendor'} />
        )}
        {activeTab === 'riwayat' && (
          <RiwayatKerjaVendor activeVendor={activeVendor} isVendorRole={role === 'vendor'} />
        )}
        {activeTab === 'mitra' && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EAE2D4] shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EAE2D4]">
              <div>
                <h2 className="text-lg font-serif font-bold text-slate-900">
                  Jaringan Mitra &amp; Vendor Acara
                </h2>
                <p className="text-xs text-slate-500">
                  Direktori mitra vendor aktif berdasarkan kategori layanan di Semoga Bridal.
                </p>
              </div>
            </div>

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap gap-1.5">
                {['all', ...Array.from(new Set((vendors || []).map((v) => v.jenisLayanan).filter(Boolean)))].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setMitraCategory(cat)}
                    className={`px-3 py-1.5 rounded-xl font-bold transition ${
                      mitraCategory === cat
                        ? 'bg-slate-900 text-amber-300'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {cat === 'all' ? 'Semua Kategori' : cat}
                  </button>
                ))}
              </div>
              <div className="relative w-full md:w-64">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari vendor atau kontak..."
                  value={mitraSearch}
                  onChange={(e) => setMitraSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-amber-500 bg-[#FAF8F5]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {(vendors || [])
                .filter((v) => {
                  if (mitraCategory !== 'all' && v.jenisLayanan?.toLowerCase() !== mitraCategory.toLowerCase()) return false;
                  if (mitraSearch) {
                    const q = mitraSearch.toLowerCase();
                    return v.nama?.toLowerCase().includes(q) || v.jenisLayanan?.toLowerCase().includes(q) || v.kontak?.toLowerCase().includes(q);
                  }
                  return true;
                })
                .map((v) => (
                  <div key={v.id} className="p-4 rounded-2xl border border-[#EAE2D4] bg-[#FAF8F5] space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-sm text-slate-900">{v.nama}</h3>
                        <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                          {v.jenisLayanan}
                        </span>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${v.isReplacement ? 'bg-sky-100 text-sky-800' : 'bg-emerald-100 text-emerald-800'}`}>
                        {v.isReplacement ? 'Cadangan' : 'Utama'}
                      </span>
                    </div>
                    {v.kontak && (
                      <div className="flex items-center space-x-1.5 text-xs text-slate-600 pt-1">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        <span>{v.kontak}</span>
                      </div>
                    )}
                    <div className="text-[11px] font-bold text-slate-700">
                      Fee Acuan: Rp {Number(v.fee || 0).toLocaleString('id-ID')}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
