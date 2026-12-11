import React, { useState } from 'react';
import { useBridal } from '../../context/BridalContext';
import { useAuth } from '../../context/AuthContext';
import { buildMagicLinkUrl, generateMagicLink } from '../../utils/vendorMagicLink';
import {
  CalendarClock,
  CheckCircle2,
  XCircle,
  Lock,
  ChevronLeft,
  ChevronRight,
  Info,
  Link as LinkIcon,
  Copy,
  Check,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Calendar
} from 'lucide-react';

export default function KetersediaanVendor({ onNavigateTab, activeVendor: propActiveVendor, isVendorRole: propIsVendorRole }) {
  const {
    vendors,
    currentVendorId,
    setCurrentVendorId,
    vendorAvailability,
    toggleVendorDate,
    showToast
  } = useBridal();

  const { role, vendor: authVendor } = useAuth();
  const isVendorAccount = propIsVendorRole ?? (role === 'vendor');

  const [copiedLink, setCopiedLink] = useState(false);
  const [lastSavedTime, setLastSavedTime] = useState('Baru saja (Real-time Supabase/Local)');

  // Navigasi Bulan Dinamis (Default ke Juli 2026 sesuai data alur UC-05)
  const [viewDate, setViewDate] = useState(new Date(2026, 6, 1)); // Month index 6 = Juli

  const activeVendor = propActiveVendor || vendors.find(v => v.id === currentVendorId) || vendors[0];
  const activeAvailability = vendorAvailability[activeVendor?.id] || {};

  const monthNames = [
    'JANUARI', 'FEBRUARI', 'MARET', 'APRIL', 'MEI', 'JUNI',
    'JULI', 'AGUSTUS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DESEMBER'
  ];

  const currentYear = viewDate.getFullYear();
  const currentMonth = viewDate.getMonth();
  const monthTitle = `${monthNames[currentMonth]} ${currentYear}`;

  const handlePrevMonth = () => {
    setViewDate(new Date(currentYear, currentMonth - 1, 1));
  };

  const handleNextMonth = () => {
    setViewDate(new Date(currentYear, currentMonth + 1, 1));
  };

  // Hitung jumlah hari dalam bulan dan offset hari pertama (Senin = 0)
  const daysInMonthCount = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayOfWeek = (new Date(currentYear, currentMonth, 1).getDay() + 6) % 7;

  const daysInMonth = Array.from({ length: daysInMonthCount }, (_, i) => {
    const day = i + 1;
    const monthStr = String(currentMonth + 1).padStart(2, '0');
    const dayStr = String(day).padStart(2, '0');
    const dateStr = `${currentYear}-${monthStr}-${dayStr}`;
    const status = activeAvailability[dateStr] || 'Tersedia';
    return { day, dateStr, status };
  });

  const rawSavedToken = activeVendor?.accessToken || activeVendor?.access_token;
  const usableToken = rawSavedToken && !String(rawSavedToken).startsWith('ml1|') ? rawSavedToken : null;
  const [generatedToken, setGeneratedToken] = useState(null);
  const currentRawToken = generatedToken || usableToken;
  const specialTokenLink = currentRawToken ? buildMagicLinkUrl(currentRawToken) : null;

  const handleCopyLink = async () => {
    let urlToCopy = specialTokenLink;
    if (!urlToCopy && activeVendor?.id) {
      const res = await generateMagicLink(activeVendor.id, 'vendor');
      if (res?.rawToken) {
        setGeneratedToken(res.rawToken);
        urlToCopy = buildMagicLinkUrl(res.rawToken);
      }
    }
    if (!urlToCopy) return;
    navigator.clipboard?.writeText(urlToCopy);
    setCopiedLink(true);
    showToast('Tautan akses portal vendor berhasil disalin!', 'success');
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleToggle = async (dateStr, currentStatus) => {
    if (currentStatus === 'Booked') {
      showToast('Tanggal ini telah dikunci oleh penugasan resmi Admin Semoga Bridal.', 'warning');
      return;
    }
    await toggleVendorDate(activeVendor.id, dateStr, currentStatus);
    setLastSavedTime(new Date().toLocaleTimeString('id-ID'));
  };

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-[#0B1325] via-[#162A45] to-[#1B2D50] text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-[#2B3B5C] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-amber-300 text-xs uppercase font-bold tracking-widest mb-1">
            <Sparkles className="w-4 h-4" />
            <span>Portal Mitra • Jadwal Ketersediaan</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white">
            Kalender Ketersediaan Jadwal Mitra
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Vendor • Semoga Bridal — Tandai tanggal ketersediaan Anda agar Admin dapat mengalokasikan Anda pada acara pernikahan tanpa risiko bentrok.
          </p>
        </div>

        {/* Vendor Selector atau Badge Mitra */}
        {isVendorAccount ? (
          <div className="flex items-center space-x-2 bg-[#15233E] px-4 py-2.5 rounded-2xl border border-amber-400/30">
            <ShieldCheck className="w-4 h-4 text-amber-400" />
            <span className="text-xs font-bold text-amber-300">
              {activeVendor?.nama} ({activeVendor?.jenisLayanan})
            </span>
          </div>
        ) : (
          <div className="flex items-center space-x-2 bg-[#15233E] p-2 rounded-2xl border border-[#2B3B5C]">
            <span className="text-xs text-slate-300 pl-2">Ganti Mitra:</span>
            <select
              value={activeVendor?.id}
              onChange={(e) => setCurrentVendorId(e.target.value)}
              className="bg-[#0B1325] text-amber-300 font-bold text-xs px-3 py-1.5 rounded-xl border border-amber-400/30 focus:outline-none"
            >
              {vendors.map(v => (
                <option key={v.id} value={v.id}>
                  {v.nama} ({v.jenisLayanan})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* NODE 1: LOGIN KE SISTEM MELALUI TAUTAN KHUSUS */}
      <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#EAE2D4] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-start sm:items-center space-x-3">
          <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
            <LinkIcon className="w-4 h-4" />
          </div>
          <div>
            <span className="font-bold text-slate-900 block">
              Akses Sistem Melalui Tautan Khusus
            </span>
            <span className="text-slate-500 font-mono text-[11px] break-all">
              {specialTokenLink || 'Klik tombol di kanan untuk membuat link akses lintas perangkat'}
            </span>
          </div>
        </div>

        <div className="flex items-center space-x-2 self-end sm:self-auto">
          <button
            type="button"
            onClick={handleCopyLink}
            className="px-3.5 py-1.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center space-x-1.5 transition shadow-2xs"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedLink ? 'Tersalin' : specialTokenLink ? 'Salin Tautan Akses' : 'Buat & Salin Link'}</span>
          </button>
        </div>
      </div>

      {/* NODE 2 & 3: MEMBUKA MENU KETERSEDIAAN & MENANDAI TANGGAL YANG TERSEDIA */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EAE2D4] shadow-sm space-y-6">
        
        {/* Header, Navigasi Bulan & Legend */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#EAE2D4]">
          <div>
            <div className="flex items-center space-x-2 text-indigo-700 text-xs font-bold uppercase tracking-wider mb-1">
              <Calendar className="w-3.5 h-3.5" />
              <span>Atur Ketersediaan &amp; Tandai Tanggal yang Tersedia</span>
            </div>
            <div className="flex items-center space-x-3 mt-1">
              <h2 className="text-xl font-serif font-bold text-slate-900">
                Ketersediaan {activeVendor?.nama} ({activeVendor?.jenisLayanan}) — {monthTitle}
              </h2>
              {/* Tombol Navigasi Bulan */}
              <div className="inline-flex items-center space-x-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  title="Bulan Sebelumnya"
                  className="p-1 rounded-lg hover:bg-white text-slate-700 transition"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  title="Bulan Berikutnya"
                  className="p-1 rounded-lg hover:bg-white text-slate-700 transition"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Klik pada kotak tanggal untuk mengganti status ketersediaan Anda. Tanggal berstatus "Booked" terkunci oleh penugasan Admin.
            </p>
          </div>

          <div className="flex items-center space-x-3 text-xs font-semibold">
            <div className="flex items-center space-x-1">
              <span className="w-3 h-3 rounded bg-emerald-500" />
              <span className="text-slate-700">Tersedia</span>
            </div>
            <div className="flex items-center space-x-1">
              <span className="w-3 h-3 rounded bg-slate-300" />
              <span className="text-slate-700">Tidak Tersedia</span>
            </div>
            <div className="flex items-center space-x-1">
              <span className="w-3 h-3 rounded bg-[#0B1325]" />
              <span className="text-slate-700">Booked (Terkunci)</span>
            </div>
          </div>
        </div>

        {/* Days Grid */}
        <div className="grid grid-cols-7 gap-2 text-center text-xs">
          {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(d => (
            <div key={d} className="py-2.5 font-bold text-slate-600 bg-slate-100 rounded-xl">
              {d}
            </div>
          ))}

          {/* Empty padding slots untuk hari pertama bulan */}
          {Array.from({ length: firstDayOfWeek }).map((_, idx) => (
            <div key={`empty-${idx}`} className="h-20 rounded-xl bg-transparent" />
          ))}

          {daysInMonth.map(({ day, dateStr, status }) => {
            const isBooked = status === 'Booked';
            const isAvailable = status === 'Tersedia';

            return (
              <button
                key={dateStr}
                type="button"
                disabled={isBooked}
                onClick={() => handleToggle(dateStr, status)}
                className={`h-20 p-2 rounded-2xl border text-left flex flex-col justify-between transition-all duration-200 ${
                  isBooked
                    ? 'bg-[#0B1325] text-white border-[#0B1325] shadow-md cursor-not-allowed'
                    : isAvailable
                    ? 'bg-emerald-50 text-emerald-950 border-emerald-300 hover:border-emerald-500 hover:bg-emerald-100/70 shadow-sm cursor-pointer'
                    : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200 cursor-pointer'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-sm">{day}</span>
                  {isBooked ? (
                    <Lock className="w-3.5 h-3.5 text-amber-300" />
                  ) : isAvailable ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5 text-slate-400" />
                  )}
                </div>

                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                  isBooked
                    ? 'bg-amber-400 text-slate-900'
                    : isAvailable
                    ? 'bg-emerald-200/80 text-emerald-900'
                    : 'bg-slate-200 text-slate-600'
                }`}>
                  {status}
                </span>
              </button>
            );
          })}
        </div>

        {/* NODE 4: SISTEM MENYIMPAN DATA KETERSEDIAAN VENDOR */}
        <div className="pt-4 border-t border-[#EAE2D4] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center space-x-2 text-emerald-800 bg-emerald-50 px-3.5 py-2 rounded-xl border border-emerald-200 font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              Data ketersediaan vendor tersimpan otomatis ({lastSavedTime})
            </span>
          </div>

          {onNavigateTab && (
            <button
              type="button"
              onClick={() => onNavigateTab('penugasan')}
              className="px-5 py-2 rounded-xl bg-[#0B1325] text-amber-300 font-bold text-xs hover:bg-[#162A45] transition flex items-center space-x-1.5 self-end sm:self-auto shadow-sm"
            >
              <span>Lanjut ke Penugasan Masuk</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

      </div>

    </div>
  );
}
