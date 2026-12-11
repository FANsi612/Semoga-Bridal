import React, { useState, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Pin,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Info
} from 'lucide-react';

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

const DAY_NAMES = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

/**
 * Format string tanggal YYYY-MM-DD ke Bahasa Indonesia lengkap
 * Contoh: "Sabtu, 21 November 2026"
 */
export function formatIndonesianDate(dateStr) {
  if (!dateStr) return '';
  try {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    if (isNaN(dateObj.getTime())) return dateStr;
    const dayName = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][dateObj.getDay()];
    return `${dayName}, ${d} ${MONTH_NAMES[m - 1]} ${y}`;
  } catch {
    return dateStr;
  }
}

/**
 * Komponen InteractiveBookingCalendar
 * Memenuhi PRD Pembaruan UI/UX Kalender Booking & Pencegahan Double-Booking:
 * - Kalender estetik bertema brand Semoga Bridal (#0B1325 & Gold)
 * - Tampilan visual tanggal berwarna (Tersedia, Terpilih, Penuh/Booked)
 * - Indikator Pin & tooltip pada tanggal yang sudah dipesan orang lain
 * - Nonaktifkan klik (disabled) pada tanggal booked & masa lalu
 */
export default function InteractiveBookingCalendar({
  selectedDate,
  onSelectDate,
  bookedDates = [],
  minDate,
  className = ''
}) {
  const today = useMemo(() => new Date(), []);
  const todayStr = useMemo(() => {
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }, [today]);

  const effectiveMinDate = minDate || todayStr;

  // Inisialisasi tampilan bulan berdasarkan selectedDate atau hari ini
  const [currentYear, setCurrentYear] = useState(() => {
    if (selectedDate) {
      const [y] = selectedDate.split('-').map(Number);
      if (!isNaN(y)) return y;
    }
    return today.getFullYear();
  });

  const [currentMonth, setCurrentMonth] = useState(() => {
    if (selectedDate) {
      const [, m] = selectedDate.split('-').map(Number);
      if (!isNaN(m)) return m - 1;
    }
    return today.getMonth();
  });

  // Navigasi Bulan
  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((prev) => prev - 1);
    } else {
      setCurrentMonth((prev) => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((prev) => prev + 1);
    } else {
      setCurrentMonth((prev) => prev + 1);
    }
  };

  // Cek apakah bulan sebelumnya adalah masa lalu
  const isPrevMonthDisabled = useMemo(() => {
    const prevDate = new Date(currentYear, currentMonth, 1);
    const firstOfCurrentMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    return prevDate <= firstOfCurrentMonth;
  }, [currentYear, currentMonth, today]);

  // Set tanggal booked untuk pencarian O(1)
  const bookedSet = useMemo(() => {
    return new Set(bookedDates.map((d) => (typeof d === 'string' ? d.split('T')[0] : d)));
  }, [bookedDates]);

  // Perhitungan hari dalam bulan aktif
  const calendarDays = useMemo(() => {
    const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();
    const daysInCurrentMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

    const days = [];

    // Hari padding dari bulan sebelumnya
    for (let i = 0; i < firstDayIndex; i++) {
      days.push({ day: null, dateStr: null, isPadding: true });
    }

    // Hari dalam bulan ini
    for (let d = 1; d <= daysInCurrentMonth; d++) {
      const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const isPast = dateStr < effectiveMinDate;
      const isBooked = bookedSet.has(dateStr);
      const isSelected = selectedDate === dateStr;
      const isToday = dateStr === todayStr;

      days.push({
        day: d,
        dateStr,
        isPadding: false,
        isPast,
        isBooked,
        isSelected,
        isToday
      });
    }

    return days;
  }, [currentYear, currentMonth, effectiveMinDate, bookedSet, selectedDate, todayStr]);

  return (
    <div className={`bg-white rounded-3xl p-5 sm:p-6 border border-[#EAE2D4] shadow-sm space-y-5 ${className}`}>
      
      {/* Header Kalender: Bulan & Navigasi */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center border border-amber-200/70">
            <CalendarIcon className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-serif text-base sm:text-lg font-bold text-slate-900 leading-tight">
              {MONTH_NAMES[currentMonth]} {currentYear}
            </h3>
            <p className="text-[10px] sm:text-[11px] text-slate-400">
              Pilih tanggal pernikahan Anda yang masih tersedia
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-1.5">
          <button
            type="button"
            onClick={handlePrevMonth}
            disabled={isPrevMonthDisabled}
            className="w-8 h-8 rounded-xl border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:hover:bg-transparent disabled:cursor-not-allowed transition"
            title="Bulan Sebelumnya"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleNextMonth}
            className="w-8 h-8 rounded-xl border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-100 transition"
            title="Bulan Berikutnya"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Grid Kalender */}
      <div>
        {/* Label Hari */}
        <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-2 text-center text-[11px] font-bold text-slate-400 uppercase tracking-wider">
          {DAY_NAMES.map((name, idx) => (
            <div
              key={name}
              className={`py-1 ${idx === 0 ? 'text-rose-500 font-extrabold' : ''}`}
            >
              {name}
            </div>
          ))}
        </div>

        {/* Tanggal Grid */}
        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {calendarDays.map((item, idx) => {
            if (item.isPadding) {
              return <div key={`pad-${idx}`} className="aspect-square" />;
            }

            // Status 1: SUDAH DIBOOKING (Merah Pudar + PIN + Tooltip + Disabled)
            if (item.isBooked) {
              return (
                <div
                  key={item.dateStr}
                  className="group relative aspect-square"
                >
                  <button
                    type="button"
                    disabled
                    aria-label={`Tanggal ${item.dateStr} sudah dibooking`}
                    className="w-full h-full rounded-2xl bg-rose-50 border border-rose-200 text-rose-400 font-bold text-xs sm:text-sm flex flex-col items-center justify-center cursor-not-allowed relative select-none shadow-inner opacity-90 transition"
                  >
                    <span className="line-through decoration-rose-300 decoration-2">{item.day}</span>
                    <span className="inline-flex items-center space-x-0.5 text-[9px] text-rose-600 mt-0.5 font-extrabold">
                      <Pin className="w-2.5 h-2.5 fill-rose-500 text-rose-500 -rotate-45" />
                      <span className="hidden sm:inline">Penuh</span>
                    </span>
                  </button>

                  {/* Tooltip on hover */}
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:flex flex-col items-center z-30 pointer-events-none whitespace-nowrap">
                    <div className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-[10px] font-semibold shadow-xl border border-slate-700 flex items-center space-x-1">
                      <Pin className="w-3 h-3 text-rose-400 fill-rose-400" />
                      <span>Sudah Dipesan Pelanggan Lain</span>
                    </div>
                    <div className="w-2 h-2 bg-slate-900 rotate-45 -mt-1" />
                  </div>
                </div>
              );
            }

            // Status 2: TERPILIH (Aksen Brand Emas / Navy Gelap)
            if (item.isSelected) {
              return (
                <div key={item.dateStr} className="aspect-square">
                  <button
                    type="button"
                    onClick={() => onSelectDate(item.dateStr)}
                    className="w-full h-full rounded-2xl bg-[#0B1325] border-2 border-amber-400 text-amber-300 font-extrabold text-xs sm:text-sm flex flex-col items-center justify-center shadow-lg shadow-amber-900/10 scale-105 transition transform z-10"
                  >
                    <span>{item.day}</span>
                    <Sparkles className="w-2.5 h-2.5 text-amber-300 mt-0.5" />
                  </button>
                </div>
              );
            }

            // Status 3: MASA LALU (Disabled)
            if (item.isPast) {
              return (
                <div key={item.dateStr} className="aspect-square">
                  <button
                    type="button"
                    disabled
                    className="w-full h-full rounded-2xl bg-slate-50 text-slate-300 font-medium text-xs sm:text-sm flex items-center justify-center cursor-not-allowed select-none"
                  >
                    {item.day}
                  </button>
                </div>
              );
            }

            // Status 4: TERSEDIA (Netral / Putih, Interaktif Hover)
            return (
              <div key={item.dateStr} className="aspect-square">
                <button
                  type="button"
                  onClick={() => onSelectDate(item.dateStr)}
                  className={`w-full h-full rounded-2xl bg-white border border-slate-200 text-slate-800 font-bold text-xs sm:text-sm flex flex-col items-center justify-center hover:bg-amber-50 hover:border-amber-400 hover:text-amber-950 hover:shadow-md hover:scale-105 active:scale-95 transition-all duration-150 ${
                    item.isToday ? 'ring-2 ring-amber-300 ring-offset-1' : ''
                  }`}
                >
                  <span>{item.day}</span>
                  {item.isToday && (
                    <span className="text-[8px] text-amber-600 font-extrabold -mt-0.5">Hari ini</span>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Legenda Warna & Indikator Status (PRD Spesifikasi 3.A) */}
      <div className="pt-3 border-t border-[#EAE2D4] flex flex-wrap items-center justify-between gap-3 text-[11px]">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-slate-600 font-medium">
          {/* Tersedia */}
          <div className="flex items-center space-x-1.5">
            <span className="w-3.5 h-3.5 rounded-lg bg-white border border-slate-300 shadow-xs" />
            <span>Tersedia</span>
          </div>

          {/* Terpilih */}
          <div className="flex items-center space-x-1.5">
            <span className="w-3.5 h-3.5 rounded-lg bg-[#0B1325] border border-amber-400 shadow-xs" />
            <span>Terpilih</span>
          </div>

          {/* Penuh / Sudah Dipesan */}
          <div className="flex items-center space-x-1.5 text-rose-700 font-semibold">
            <span className="w-3.5 h-3.5 rounded-lg bg-rose-100 border border-rose-300 flex items-center justify-center">
              <Pin className="w-2 h-2 text-rose-600 fill-rose-600" />
            </span>
            <span>Sudah Dipesan (Terkunci)</span>
          </div>
        </div>

        <div className="text-[10px] text-slate-400 flex items-center space-x-1">
          <Info className="w-3 h-3 text-slate-400" />
          <span>Kebijakan 1 Acara/Hari</span>
        </div>
      </div>

      {/* Banner Tanggal Terpilih / Peringatan */}
      {selectedDate ? (
        <div className="p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200 flex items-center justify-between gap-3 animate-fade-in">
          <div className="flex items-center space-x-2.5 text-xs text-amber-950 font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <div>
              <span className="text-slate-500 font-normal block text-[10px]">
                Tanggal Terpilih:
              </span>
              <strong className="text-amber-950 text-xs sm:text-sm font-bold">
                {formatIndonesianDate(selectedDate)}
              </strong>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold shrink-0 border border-emerald-200">
            Jadwal Tersedia
          </span>
        </div>
      ) : (
        <div className="p-3 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-slate-500 text-center text-xs flex items-center justify-center space-x-2">
          <CalendarIcon className="w-3.5 h-3.5 text-slate-400" />
          <span>Silakan klik salah satu tanggal berwarna putih di atas untuk memilih tanggal acara Anda.</span>
        </div>
      )}

    </div>
  );
}
