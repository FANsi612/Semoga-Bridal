import React, { useState, useEffect } from 'react';
import { useBridal } from '../../context/BridalContext';
import {
  Calendar,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Plus,
  Send,
  Edit2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  MapPin,
  Building,
  Check,
  RotateCcw,
  Users,
  Bell,
  Trash2,
  ShieldCheck,
  AlertCircle,
  Search,
  CheckCircle
} from 'lucide-react';
import StatusBadge from '../../components/Shared/StatusBadge';
import {
  checkScheduleConflict,
  calculateEndTime,
  findNearestAvailableSlots,
  isWithinOperationalHours,
  isDateInPast,
  OPERATIONAL_HOURS,
  DEFAULT_FITTING_DURATION_MINUTES
} from '../../utils/scheduleValidation';

/**
 * Komponen JadwalTimeline (Admin)
 * Diimplementasikan berdasarkan Activity Diagram UC-03: KELOLA JADWAL & TIMELINE
 * Swimlanes: Admin -> Sistem -> Pelanggan -> Vendor
 * Dilengkapi Engine Validasi Bentrok Jadwal Fitting Studio (09:00 - 17:00 WITA, 60 menit)
 */
export default function JadwalTimeline({ onNavigateTab }) {
  const {
    bookings,
    updateTimeline,
    sendTimelineNotification,
    validateAndSaveSchedule,
    showToast
  } = useBridal();

  // Filter bookings: Prioritaskan pesanan yang telah dikonfirmasi / disetujui (UC-03 Node 1)
  const confirmedBookings = bookings.filter(
    (b) =>
      b.status === 'approved' ||
      b.status === 'confirmed' ||
      b.status === 'in_progress' ||
      b.statusAlur === 'Dikonfirmasi' ||
      b.statusAlur === 'Disetujui' ||
      b.statusAlur === 'Persiapan' ||
      (b.statusTahapNum || 0) >= 2
  );

  const displayBookings = confirmedBookings.length > 0 ? confirmedBookings : bookings;

  // Search filter pemesan
  const [searchClientQuery, setSearchClientQuery] = useState('');

  const filteredBookings = displayBookings.filter((b) => {
    if (!searchClientQuery.trim()) return true;
    const q = searchClientQuery.toLowerCase();
    const name = (b.namaKlien || b.client_name || '').toLowerCase();
    const id = (b.id || '').toLowerCase();
    const code = (b.booking_code || '').toLowerCase();
    const pkg = (b.namaPaket || '').toLowerCase();
    return name.includes(q) || id.includes(q) || code.includes(q) || pkg.includes(q);
  });

  // Selected booking for editing
  const [selectedBookingId, setSelectedBookingId] = useState(
    displayBookings[0]?.id || 'SB-2026-001'
  );
  const currentBooking = bookings.find((b) => b.id === selectedBookingId) || displayBookings[0];

  // Mode: 'calendar' or 'editor'
  const [viewMode, setViewMode] = useState('editor');

  // Form input tahapan baru
  const [namaTahapanBaru, setNamaTahapanBaru] = useState('Fitting Gaun & Busana Pengantin');
  const [tanggalTahapanBaru, setTanggalTahapanBaru] = useState(currentBooking?.tanggalAcara || '');
  const [waktuTahapanBaru, setWaktuTahapanBaru] = useState('10:00');
  const [durasiMenitTahapanBaru, setDurasiMenitTahapanBaru] = useState(DEFAULT_FITTING_DURATION_MINUTES);
  const [lokasiTahapanBaru, setLokasiTahapanBaru] = useState('Studio Busana Semoga Bridal');
  const [catatanTahapanBaru, setCatatanTahapanBaru] = useState('');

  // Conflict validation state: { isValid, errorType, conflictingWith, message, suggestedSlots }
  const [conflictError, setConflictError] = useState(null);

  // Reschedule tracking: map stageId -> { stageName, oldSchedule }
  const [rescheduleLogs, setRescheduleLogs] = useState({});

  // Decision 1 State: Validation warning if any stage missing date
  const [validationWarning, setValidationWarning] = useState(null);

  // Decision 2 State: Schedule modification dialog
  const [isRescheduleMode, setIsRescheduleMode] = useState(false);
  const [isFinalized, setIsFinalized] = useState(false);

  // Synchronize initial dates when currentBooking changes
  useEffect(() => {
    if (currentBooking?.tanggalAcara && !tanggalTahapanBaru) {
      setTanggalTahapanBaru(currentBooking.tanggalAcara);
    }
  }, [currentBooking]);

  // Kalkulasi jam selesai otomatis berdasarkan jam mulai dan durasi
  const computedJamSelesai = calculateEndTime(
    waktuTahapanBaru || '10:00',
    durasiMenitTahapanBaru || DEFAULT_FITTING_DURATION_MINUTES
  );

  // Handler: Generate 4 Tahapan Standar (Fitting gaun, Pertemuan, Briefing vendor, Hari H)
  const handleGenerateStandardStages = () => {
    if (!currentBooking) return;
    const eventDateStr = currentBooking.tanggalAcara || '2026-07-25';
    const eventDate = new Date(eventDateStr);

    const fmt = (d) => {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    // Kalkulasi perkiraan tanggal standar
    const dH = new Date(eventDate);
    const dBriefing = new Date(eventDate);
    dBriefing.setDate(dBriefing.getDate() - 3);
    const dFitting = new Date(eventDate);
    dFitting.setDate(dFitting.getDate() - 7);
    const dPertemuan = new Date(eventDate);
    dPertemuan.setDate(dPertemuan.getDate() - 14);

    const standardStages = [
      {
        id: `tl-pertemuan-${Date.now()}`,
        nama: 'Pertemuan Klien & Finalisasi Konsep',
        tanggal: fmt(dPertemuan),
        waktu: '14:00',
        jamSelesai: '15:00',
        durasiMenit: 60,
        lokasi: 'Kantor Semoga Bridal Kupang',
        catatan: 'Pembahasan rundown & konsep busana',
        status: 'Terjadwal',
        notifikasi: 'Belum'
      },
      {
        id: `tl-fitting-${Date.now()}`,
        nama: 'Fitting Gaun & Jas Pengantin',
        tanggal: fmt(dFitting),
        waktu: '10:00',
        jamSelesai: '11:00',
        durasiMenit: 60,
        lokasi: 'Studio Busana Semoga Bridal',
        catatan: 'Fitting pertama busana pengantin & pendamping',
        status: 'Terjadwal',
        notifikasi: 'Belum'
      },
      {
        id: `tl-briefing-${Date.now()}`,
        nama: 'Briefing Vendor (MUA, Dekor, MC, Foto)',
        tanggal: fmt(dBriefing),
        waktu: '16:00',
        jamSelesai: '17:00',
        durasiMenit: 60,
        lokasi: currentBooking.lokasiAcara || 'Venue Acara',
        catatan: 'Gladi kotor bersama mitra vendor',
        status: 'Terjadwal',
        notifikasi: 'Belum'
      },
      {
        id: `tl-harih-${Date.now()}`,
        nama: 'Hari H Pelaksanaan Acara',
        tanggal: fmt(dH),
        waktu: '09:00',
        jamSelesai: '17:00',
        durasiMenit: 480,
        lokasi: currentBooking.lokasiAcara || 'Grand Mutiara Hotel Kupang',
        catatan: 'Eksekusi resepsi & pemberkatan',
        status: 'Terjadwal',
        notifikasi: 'Belum'
      }
    ];

    updateTimeline(currentBooking.id, standardStages);
    setValidationWarning(null);
    setConflictError(null);
    showToast('4 Tahapan Standar (Fitting, Pertemuan, Briefing, Hari H) berhasil dibuat!', 'success');
  };

  // Handler: Tambah tahapan mandiri dengan validasi bentrok jadwal
  const handleAddStage = (e) => {
    e.preventDefault();
    if (!namaTahapanBaru.trim()) {
      showToast('Pilih atau ketik Nama Tahapan!', 'error');
      return;
    }
    if (!tanggalTahapanBaru) {
      showToast('Pilih Tanggal Pelaksanaan!', 'error');
      return;
    }

    const duration = durasiMenitTahapanBaru || DEFAULT_FITTING_DURATION_MINUTES;
    const jamSelesai = calculateEndTime(waktuTahapanBaru || '10:00', duration);

    // Jalankan validasi bentrok (aturan: jam operasional 09:00-17:00 WITA, tidak masa lalu, overlap rumus)
    const conflictResult = checkScheduleConflict({
      bookingId: currentBooking.id,
      date: tanggalTahapanBaru,
      startTime: waktuTahapanBaru || '10:00',
      durationMinutes: duration,
      stageName: namaTahapanBaru,
      bookings
    });

    if (!conflictResult.isValid) {
      // Bentrok terdeteksi! Tampilkan error & saran slot kosong, input form TETAP UTUH (tidak hilang)
      setConflictError(conflictResult);
      showToast(conflictResult.message, 'error');
      return;
    }

    // Jika lolos validasi, simpan tahapan baru
    setConflictError(null);
    const newStage = {
      id: `tl-${Date.now()}`,
      nama: namaTahapanBaru,
      tanggal: tanggalTahapanBaru,
      waktu: waktuTahapanBaru || '10:00',
      jamSelesai: jamSelesai,
      durasiMenit: duration,
      lokasi: lokasiTahapanBaru || currentBooking?.lokasiAcara || 'Studio Busana Semoga Bridal',
      catatan: catatanTahapanBaru || '',
      status: 'Terjadwal',
      notifikasi: 'Belum'
    };

    const updated = [...(currentBooking?.timeline || []), newStage];
    updateTimeline(currentBooking.id, updated);
    setCatatanTahapanBaru('');
    showToast(`Tahapan "${newStage.nama}" (${newStage.waktu}-${newStage.jamSelesai} WITA) berhasil dijadwalkan!`, 'success');
  };

  // Handler: Terapkan rekomendasi slot kosong terdekat
  const handleApplySuggestedSlot = (slot) => {
    setTanggalTahapanBaru(slot.date);
    setWaktuTahapanBaru(slot.startTime);
    setConflictError(null);
    showToast(`Slot alternatif dipilih: ${slot.date} pukul ${slot.startTime}-${slot.endTime} WITA`, 'info');
  };

  // Handler: Hapus tahapan
  const handleDeleteStage = (stageId) => {
    const updated = (currentBooking.timeline || []).filter((s) => s.id !== stageId);
    updateTimeline(currentBooking.id, updated);
    showToast('Tahapan berhasil dihapus.', 'info');
  };

  // Handler: Update tanggal atau waktu tahapan inline dengan validasi bentrok (exclude self ID)
  const handleUpdateStageField = (stageId, field, value) => {
    const stageToEdit = (currentBooking.timeline || []).find((s) => s.id === stageId);
    if (!stageToEdit) return;

    // Catat riwayat jadwal lama untuk keperluan notifikasi reschedule
    if ((field === 'tanggal' || field === 'waktu') && !rescheduleLogs[stageId]) {
      setRescheduleLogs((prev) => ({
        ...prev,
        [stageId]: {
          stageName: stageToEdit.nama,
          oldSchedule: `${stageToEdit.tanggal || 'Belum ada tanggal'} pukul ${stageToEdit.waktu || '10:00'} WITA`
        }
      }));
    }

    const testDate = field === 'tanggal' ? value : stageToEdit.tanggal;
    const testTime = field === 'waktu' ? value : (stageToEdit.waktu || '10:00');

    // Validasi bentrok jika mengedit tanggal atau waktu (exclude self stageId)
    if ((field === 'tanggal' || field === 'waktu') && testDate && testTime) {
      const conflictResult = checkScheduleConflict({
        bookingId: currentBooking.id,
        date: testDate,
        startTime: testTime,
        durationMinutes: stageToEdit.durasiMenit || DEFAULT_FITTING_DURATION_MINUTES,
        stageId: stageId, // Exclude self!
        stageName: stageToEdit.nama,
        bookings
      });

      if (!conflictResult.isValid) {
        setConflictError(conflictResult);
        showToast(conflictResult.message, 'error');
        return; // Jangan simpan perubahan jika bentrok
      } else {
        setConflictError(null);
      }
    }

    const updated = (currentBooking.timeline || []).map((s) => {
      if (s.id === stageId) {
        const next = { ...s, [field]: value };
        if (field === 'tanggal') {
          next.status = value ? 'Terjadwal' : 'Perlu Tanggal';
        }
        if (field === 'waktu') {
          next.jamSelesai = calculateEndTime(value, next.durasiMenit || DEFAULT_FITTING_DURATION_MINUTES);
        }
        return next;
      }
      return s;
    });

    updateTimeline(currentBooking.id, updated);
    setValidationWarning(null);
  };

  // ───────────────────────────────────────────────────────────────────────────
  // DECISION 1 (SISTEM): Semua tahapan ada tanggal & Bebas Bentrok?
  // ───────────────────────────────────────────────────────────────────────────
  const handleSaveAndBroadcast = async () => {
    if (!currentBooking) return;
    const stages = currentBooking.timeline || [];

    if (stages.length === 0) {
      showToast('Belum ada tahapan timeline yang dibuat. Klik tombol buat tahapan!', 'error');
      return;
    }

    // Evaluasi 1: Apakah ada tahapan yang tanggalnya kosong?
    const emptyStages = stages.filter((s) => !s.tanggal || s.tanggal.trim() === '');
    if (emptyStages.length > 0) {
      setValidationWarning({
        message: `Field tanggal wajib diisi! Masih terdapat ${emptyStages.length} tahapan yang belum memiliki tanggal pasti.`,
        emptyNames: emptyStages.map((s) => s.nama)
      });
      showToast('Peringatan: Field tanggal wajib diisi sebelum jadwal dapat disimpan dan disiarkan!', 'error');
      return;
    }

    // Evaluasi 2: Validasi bentrok menyeluruh sebelum simpan
    for (const stage of stages) {
      const conflictResult = checkScheduleConflict({
        bookingId: currentBooking.id,
        date: stage.tanggal,
        startTime: stage.waktu || '10:00',
        durationMinutes: stage.durasiMenit || DEFAULT_FITTING_DURATION_MINUTES,
        stageId: stage.id,
        stageName: stage.nama,
        bookings
      });

      if (!conflictResult.isValid) {
        setConflictError(conflictResult);
        showToast(`Gagal menyimpan: ${conflictResult.message}`, 'error');
        return; // Jadwal TIDAK disimpan dan notifikasi TIDAK dikirim
      }
    }

    setValidationWarning(null);
    setConflictError(null);

    const result = await validateAndSaveSchedule({
      bookingId: currentBooking.id,
      stages,
      isReschedule: false
    });

    if (result && result.success) {
      setIsFinalized(true);
      showToast('Timeline acara berhasil disimpan & notifikasi dikirimkan ke Pelanggan dan Vendor!', 'success');
    } else {
      showToast(result?.message || 'Gagal menyimpan jadwal.', 'error');
    }
  };

  // ───────────────────────────────────────────────────────────────────────────
  // DECISION 2 (ADMIN): Ada perubahan jadwal?
  // ───────────────────────────────────────────────────────────────────────────
  const handleConfirmNoChanges = () => {
    setIsFinalized(true);
    setIsRescheduleMode(false);
    showToast('Jadwal dan timeline telah dikonfirmasi final (Tidak ada perubahan).', 'success');
  };

  // Branch [Ya]: Memperbarui timeline & Kirim ulang notifikasi kepada semua pihak
  const handleBroadcastReschedule = async () => {
    if (!currentBooking) return;
    const stages = currentBooking.timeline || [];
    const emptyStages = stages.filter((s) => !s.tanggal || s.tanggal.trim() === '');

    if (emptyStages.length > 0) {
      setValidationWarning({
        message: `Tidak dapat menyiarkan revisi: Masih ada ${emptyStages.length} tahapan tanpa tanggal.`,
        emptyNames: emptyStages.map((s) => s.nama)
      });
      return;
    }

    // Validasi bentrok menyeluruh
    for (const stage of stages) {
      const conflictResult = checkScheduleConflict({
        bookingId: currentBooking.id,
        date: stage.tanggal,
        startTime: stage.waktu || '10:00',
        durationMinutes: stage.durasiMenit || DEFAULT_FITTING_DURATION_MINUTES,
        stageId: stage.id,
        stageName: stage.nama,
        bookings
      });

      if (!conflictResult.isValid) {
        setConflictError(conflictResult);
        showToast(`Gagal menyimpan revisi: ${conflictResult.message}`, 'error');
        return; // Jadwal TIDAK disimpan dan notifikasi TIDAK dikirim
      }
    }

    // Format rescheduleDetails (jadwal lama -> jadwal baru)
    const logEntries = Object.entries(rescheduleLogs);
    let rescheduleDetails = null;
    if (logEntries.length > 0) {
      const [stId, info] = logEntries[0];
      const editedStage = stages.find((s) => s.id === stId);
      if (editedStage) {
        rescheduleDetails = {
          stageName: info.stageName || editedStage.nama,
          oldSchedule: info.oldSchedule,
          newSchedule: `${editedStage.tanggal} pukul ${editedStage.waktu || '10:00'}-${editedStage.jamSelesai || calculateEndTime(editedStage.waktu || '10:00', 60)} WITA`
        };
      }
    }

    const result = await validateAndSaveSchedule({
      bookingId: currentBooking.id,
      stages,
      isReschedule: true,
      rescheduleDetails
    });

    if (result && result.success) {
      setRescheduleLogs({});
      setIsRescheduleMode(false);
      setIsFinalized(true);
      showToast('Perubahan timeline berhasil disimpan dan notifikasi revisi disiarkan ulang ke semua pihak!', 'success');
    } else {
      showToast(result?.message || 'Gagal menyimpan revisi jadwal.', 'error');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Top Banner (Mockup Gambar 2.23 & 2.24) */}
      <div className="bg-gradient-to-r from-[#0B1325] via-[#162A45] to-[#1B2D50] text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-[#2B3B5C] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-amber-300 text-xs uppercase font-bold tracking-widest mb-1">
            <Sparkles className="w-4 h-4" />
            <span>Penjadwalan Fitting & Timeline Acara</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white">
            Kelola Jadwal Fitting & Timeline Acara
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
            Admin • Semoga Bridal — Pengaturan jadwal fitting busana & tahapan persiapan acara dengan validasi bentrok ruang atelier (09:00 - 17:00 WITA) dan notifikasi in-app real-time.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => setViewMode(viewMode === 'calendar' ? 'editor' : 'calendar')}
            className="px-4 py-2.5 rounded-xl bg-white/10 text-white font-bold text-xs hover:bg-white/20 transition border border-white/20 flex items-center space-x-2"
          >
            <CalendarDays className="w-4 h-4" />
            <span>{viewMode === 'calendar' ? 'Buka Editor Timeline' : 'Buka Kalender'}</span>
          </button>

          <button
            onClick={handleSaveAndBroadcast}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] font-bold text-xs shadow-lg hover:brightness-105 transition flex items-center space-x-2"
          >
            <Send className="w-4 h-4" />
            <span>Simpan & Kirim Notif</span>
          </button>
        </div>
      </div>

      {/* Booking Selector & Search Bar */}
      <div className="p-4 bg-white rounded-2xl border border-[#EAE2D4] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="flex items-center space-x-2 text-xs font-bold text-slate-700 uppercase tracking-wider shrink-0">
            <Users className="w-4 h-4 text-amber-600" />
            <span>Pilih Pemesan Aktif:</span>
          </div>

          <div className="relative flex-1 max-w-md">
            <select
              value={currentBooking?.id}
              onChange={(e) => {
                setSelectedBookingId(e.target.value);
                setValidationWarning(null);
                setConflictError(null);
              }}
              className="w-full px-3.5 py-2 rounded-xl bg-[#FAF8F5] border border-[#EAE2D4] text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-400"
            >
              {filteredBookings.map((b) => (
                <option key={b.id} value={b.id}>
                  #{b.id} — {b.namaKlien || b.client_name} ({b.namaPaket}) • {b.tanggalAcara} [{b.statusAlur || 'Dikonfirmasi'}]
                </option>
              ))}
            </select>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Cari pemesan / paket..."
              value={searchClientQuery}
              onChange={(e) => setSearchClientQuery(e.target.value)}
              className="pl-8 pr-3 py-1.5 rounded-xl bg-[#FAF8F5] border border-[#EAE2D4] text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-amber-400 w-44"
            />
          </div>
        </div>

        <div className="flex items-center space-x-3 text-xs shrink-0">
          <span className="text-slate-500">Status Alur:</span>
          <StatusBadge status={currentBooking?.statusAlur || 'Dikonfirmasi'} />
          <span className="text-slate-300">|</span>
          <span className="text-slate-600 font-semibold">
            Tanggal H: <strong className="text-slate-900">{currentBooking?.tanggalAcara}</strong>
          </span>
        </div>
      </div>

      {/* OPERATIONAL PARAMETER INFO BADGE */}
      <div className="px-4 py-2.5 rounded-xl bg-amber-50/80 border border-amber-200/80 text-[11px] text-amber-900 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center space-x-2 font-semibold">
          <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0" />
          <span>
            Kebijakan Studio Fitting: <strong>09:00 - 17:00 WITA</strong> • Durasi Standar: <strong>60 Menit</strong> • Kapasitas: <strong>1 Sesi pada satu waktu</strong>
          </span>
        </div>
        <span className="text-amber-800 text-[10px] bg-amber-200/60 px-2 py-0.5 rounded-md font-bold">
          Validasi Bentrok Aktif
        </span>
      </div>

      {/* CONFLICT ALERT BANNER WITH SUGGESTED SLOTS (PERILAKU SAAT BENTROK) */}
      {conflictError && (
        <div className="p-4 sm:p-5 rounded-2xl bg-rose-50 border-2 border-rose-400 text-rose-950 shadow-lg animate-fade-in space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start space-x-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-rose-900 flex items-center space-x-2">
                  <span>Peringatan Jadwal Bentrok / Validasi Ditolak</span>
                </h4>
                <p className="text-xs sm:text-sm font-semibold text-rose-950 mt-1 leading-relaxed">
                  {conflictError.message}
                </p>
                <p className="text-[11px] text-rose-800 mt-0.5">
                  Jadwal tidak disimpan dan notifikasi tidak dikirim. Input form Anda tetap dipertahankan. Silakan pilih waktu lain atau gunakan saran slot kosong berikut:
                </p>
              </div>
            </div>
            <button
              onClick={() => setConflictError(null)}
              className="text-xs text-rose-700 hover:text-rose-900 font-bold px-2.5 py-1 rounded-lg hover:bg-rose-100 transition"
            >
              ✕
            </button>
          </div>

          {/* Saran Slot Kosong Terdekat */}
          {conflictError.suggestedSlots && conflictError.suggestedSlots.length > 0 && (
            <div className="pt-2 border-t border-rose-200/80">
              <p className="text-xs font-bold text-rose-900 mb-2 flex items-center space-x-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                <span>Saran Slot Kosong Terdekat (Klik untuk langsung menggunakan):</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {conflictError.suggestedSlots.map((slot, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleApplySuggestedSlot(slot)}
                    className="px-3.5 py-1.5 rounded-xl bg-white border border-rose-300 text-slate-800 hover:bg-amber-50 hover:border-amber-400 text-xs font-bold transition shadow-xs flex items-center space-x-1.5 hover:scale-102"
                  >
                    <Clock className="w-3.5 h-3.5 text-amber-600" />
                    <span>{slot.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* DECISION 1 SYSTEM WARNING ALERT (Node: Tampilkan peringatan field tanggal wajib diisi) */}
      {validationWarning && (
        <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 border-2 border-amber-300 text-amber-950 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md animate-fade-in">
          <div className="flex items-start space-x-3">
            <div className="w-10 h-10 rounded-xl bg-amber-200 text-amber-800 flex items-center justify-center shrink-0 mt-0.5">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-900 flex items-center space-x-2">
                <span>⚠️ Validasi Sistem: Field Tanggal Wajib Diisi</span>
              </h4>
              <p className="text-xs text-amber-800 mt-1">{validationWarning.message}</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {validationWarning.emptyNames.map((n, i) => (
                  <span
                    key={i}
                    className="px-2 py-0.5 rounded-md bg-amber-200 text-amber-900 font-bold text-[10px]"
                  >
                    • {n}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <button
            onClick={() => setValidationWarning(null)}
            className="self-end sm:self-auto px-4 py-2 rounded-xl bg-amber-800 text-white font-bold text-xs hover:bg-amber-900 transition shrink-0"
          >
            Lengkapi Tanggal
          </button>
        </div>
      )}

      {/* VIEW 1: KALENDER RESERVASI & DETEKSI BENTROK (Mockup Gambar 2.23) */}
      {viewMode === 'calendar' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EAE2D4] shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#EAE2D4]">
              <div className="flex items-center space-x-3">
                <h2 className="text-xl font-serif font-bold text-slate-900">
                  Kalender Reservasi & Jadwal Fitting Semoga Bridal
                </h2>
                <div className="flex items-center space-x-1 text-slate-500">
                  <button className="p-1 rounded-lg hover:bg-slate-100">
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button className="p-1 rounded-lg hover:bg-slate-100">
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Legend Bar */}
              <div className="flex items-center space-x-4 text-xs font-semibold">
                <div className="flex items-center space-x-1.5">
                  <span className="w-3.5 h-3.5 rounded bg-emerald-200 border border-emerald-300" />
                  <span className="text-slate-600">Terisi Acara</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <span className="w-3.5 h-3.5 rounded bg-rose-500 border border-rose-600" />
                  <span className="text-slate-600 font-bold">Jadwal Bentrok</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <span className="w-3.5 h-3.5 rounded bg-amber-200 border border-amber-300" />
                  <span className="text-slate-600">Tahapan Fitting</span>
                </div>
              </div>
            </div>

            {/* Calendar & Right Sidebar Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-8">
                <div className="grid grid-cols-7 gap-2 text-center text-xs">
                  {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((day) => (
                    <div key={day} className="py-2.5 font-bold text-slate-600 bg-slate-100 rounded-xl">
                      {day}
                    </div>
                  ))}

                  {[...Array(31)].map((_, i) => {
                    const d = i + 1;
                    const dateStr = `2026-07-${String(d).padStart(2, '0')}`;
                    const hasEvent = bookings.filter((b) => b.tanggalAcara === dateStr);
                    const isBentrok = hasEvent.length > 1;
                    const isStage = (currentBooking?.timeline || []).some((s) => s.tanggal === dateStr);

                    return (
                      <div
                        key={d}
                        className={`h-16 p-1.5 rounded-xl border flex flex-col justify-between text-left transition ${
                          isBentrok
                            ? 'border-2 border-rose-600 bg-rose-500 text-white font-extrabold shadow-md'
                            : hasEvent.length === 1
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-950 font-bold shadow-xs'
                            : isStage
                            ? 'border-amber-300 bg-amber-100 text-amber-950 font-semibold'
                            : 'border-slate-200 bg-[#FAF8F5] text-slate-400'
                        }`}
                      >
                        <span className="text-xs">{d}</span>
                        {isBentrok ? (
                          <span className="text-[9px] bg-black/40 text-amber-300 rounded px-1 py-0.5 truncate uppercase font-black">
                            ⚠️ Bentrok!
                          </span>
                        ) : hasEvent.length === 1 ? (
                          <span className="text-[9px] bg-emerald-600 text-white rounded px-1 py-0.5 truncate">
                            {hasEvent[0].namaKlien}
                          </span>
                        ) : isStage ? (
                          <span className="text-[9px] bg-amber-600 text-white rounded px-1 py-0.5 truncate">
                            Fitting
                          </span>
                        ) : null}
                      </div>
                    );
                  })}
                </div>

                <div className="mt-6 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setViewMode('editor')}
                    className="px-8 py-3 rounded-xl bg-gradient-to-r from-[#111E38] to-[#1B2D50] text-amber-300 text-xs font-extrabold hover:brightness-110 shadow-lg tracking-wider uppercase transition"
                  >
                    Atur Jadwal dan Edit Timeline
                  </button>
                </div>
              </div>

              {/* Right Column: Acara Terpilih */}
              <div className="lg:col-span-4 space-y-5">
                <div className="bg-gradient-to-br from-[#111E38] to-[#1B2D50] text-white rounded-3xl p-6 shadow-xl border border-[#2B3B5C] space-y-3">
                  <div className="flex items-center space-x-2 text-amber-300 font-bold text-xs uppercase tracking-wider border-b border-white/10 pb-2">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Acara Terpilih #{currentBooking?.id}</span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-300">Klien:</span>
                      <span className="font-bold text-white">{currentBooking?.namaKlien || currentBooking?.client_name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-300">Paket:</span>
                      <span className="font-semibold text-amber-300">{currentBooking?.namaPaket}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-300">Tanggal Acara:</span>
                      <span className="font-bold text-rose-300">{currentBooking?.tanggalAcara}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-300">Lokasi:</span>
                      <span className="text-right text-slate-200 truncate max-w-[150px]">
                        {currentBooking?.lokasiAcara}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-300">Jumlah Tahapan:</span>
                      <span className="font-bold text-amber-400">
                        {(currentBooking?.timeline || []).length} Tahapan
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: EDITOR TIMELINE TAHAPAN (Mockup Gambar 2.24) */}
      {viewMode === 'editor' && currentBooking && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EAE2D4] shadow-sm space-y-6">
            {/* Header Toolbar & Generator */}
            <div className="p-5 bg-gradient-to-r from-sky-500 via-sky-600 to-blue-700 text-white rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center font-bold text-white">
                  <CalendarDays className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif text-lg font-bold">
                    Editor Timeline & Jadwal Fitting #{currentBooking.id}
                  </h3>
                  <p className="text-xs text-sky-100">
                    Klien: {currentBooking.namaKlien || currentBooking.client_name} • {currentBooking.namaPaket} • Tanggal H: {currentBooking.tanggalAcara}
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={handleGenerateStandardStages}
                  className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-xs shadow hover:bg-amber-300 transition flex items-center space-x-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Isi 4 Tahapan Standar</span>
                </button>
              </div>
            </div>

            {/* Input Form Tambah Tahapan (Dengan Validasi Bentrok) */}
            <form
              onSubmit={handleAddStage}
              className="p-4 sm:p-5 bg-[#FAF8F5] rounded-2xl border border-[#EAE2D4] space-y-3"
            >
              <div className="flex items-center justify-between border-b border-[#EAE2D4] pb-2">
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-1.5">
                  <Plus className="w-4 h-4 text-amber-600" />
                  <span>Tambah / Atur Jadwal Tahapan Baru (Role Admin)</span>
                </span>
                <span className="text-[11px] text-slate-500">
                  Estimasi Selesai:{' '}
                  <strong className="text-indigo-900 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200">
                    {computedJamSelesai} WITA (Durasi 60 Menit)
                  </strong>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                <div className="lg:col-span-2">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Jenis Jadwal / Tahapan *
                  </label>
                  <select
                    value={namaTahapanBaru}
                    onChange={(e) => setNamaTahapanBaru(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 bg-white focus:ring-2 focus:ring-amber-400"
                  >
                    <option value="Fitting Gaun & Busana Pengantin">Fitting Gaun & Busana Pengantin (Studio)</option>
                    <option value="Fitting Kedua / Final Touch">Fitting Kedua / Final Touch (Studio)</option>
                    <option value="Pengambilan Baju & Gaun">Pengambilan Baju & Gaun (Studio)</option>
                    <option value="Pengembalian Baju & Gaun">Pengembalian Baju & Gaun (Studio)</option>
                    <option value="Pertemuan Klien & Finalisasi Konsep">Pertemuan Klien & Konsep</option>
                    <option value="Briefing Vendor & Gladi">Briefing Vendor & Gladi</option>
                    <option value="Hari H Pelaksanaan Acara">Hari H Pelaksanaan Acara</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Tanggal Pelaksanaan *
                  </label>
                  <input
                    type="date"
                    min={new Date().toISOString().split('T')[0]}
                    value={tanggalTahapanBaru}
                    onChange={(e) => setTanggalTahapanBaru(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 bg-white focus:ring-2 focus:ring-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Jam Mulai (09:00 - 17:00) *
                  </label>
                  <input
                    type="time"
                    min={OPERATIONAL_HOURS.start}
                    max={OPERATIONAL_HOURS.end}
                    value={waktuTahapanBaru}
                    onChange={(e) => setWaktuTahapanBaru(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 bg-white focus:ring-2 focus:ring-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Lokasi
                  </label>
                  <input
                    type="text"
                    value={lokasiTahapanBaru}
                    onChange={(e) => setLokasiTahapanBaru(e.target.value)}
                    placeholder="Studio Busana Semoga Bridal"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 bg-white focus:ring-2 focus:ring-amber-400"
                  />
                </div>

                <div className="flex items-end">
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-slate-900 text-amber-300 font-extrabold text-xs uppercase tracking-wider hover:bg-slate-800 shadow transition flex items-center justify-center space-x-1"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Jadwalkan</span>
                  </button>
                </div>
              </div>

              {/* Baris input opsional catatan */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Catatan Sesi (Opsional)
                </label>
                <input
                  type="text"
                  value={catatanTahapanBaru}
                  onChange={(e) => setCatatanTahapanBaru(e.target.value)}
                  placeholder="Contoh: Bawa sepatu hak / ukuran jas nomor 42 / fitting bustier gaun utama..."
                  className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs text-slate-900 bg-white focus:ring-2 focus:ring-amber-400"
                />
              </div>
            </form>

            {/* Tahapan Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#EAE2D4] text-[11px] font-bold text-slate-500 uppercase tracking-wider bg-[#FAF8F5]">
                    <th className="py-3 px-4 w-12 text-center">#</th>
                    <th className="py-3 px-4">Nama Tahapan Acara</th>
                    <th className="py-3 px-4">Tanggal Pelaksanaan</th>
                    <th className="py-3 px-4">Rentang Waktu (WITA)</th>
                    <th className="py-3 px-4">Lokasi & Catatan</th>
                    <th className="py-3 px-4">Status & Notif</th>
                    <th className="py-3 px-4 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE2D4]">
                  {(currentBooking.timeline || []).length === 0 ? (
                    <tr>
                      <td colSpan="7" className="py-8 text-center text-slate-400 italic">
                        Belum ada tahapan timeline. Klik tombol "Isi 4 Tahapan Standar" di atas untuk membuat jadwal otomatis.
                      </td>
                    </tr>
                  ) : (
                    (currentBooking.timeline || []).map((stage, idx) => {
                      const isMissingDate = !stage.tanggal || stage.tanggal.trim() === '';
                      const duration = stage.durasiMenit || 60;
                      const endTime = stage.jamSelesai || calculateEndTime(stage.waktu || '10:00', duration);

                      return (
                        <tr
                          key={stage.id || idx}
                          className={`text-slate-800 transition ${
                            isMissingDate ? 'bg-rose-50/80 border-l-4 border-rose-500' : 'hover:bg-[#FAF8F5]'
                          }`}
                        >
                          <td className="py-3.5 px-4 font-bold text-slate-500 text-center">
                            {idx + 1}
                          </td>
                          <td className="py-3.5 px-4 font-bold text-slate-900">
                            <div>{stage.nama}</div>
                            {isMissingDate && (
                              <span className="text-[10px] text-rose-600 font-semibold block">
                                ⚠️ Tanggal wajib diisi!
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <input
                              type="date"
                              value={stage.tanggal || ''}
                              onChange={(e) =>
                                handleUpdateStageField(stage.id, 'tanggal', e.target.value)
                              }
                              className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold ${
                                isMissingDate
                                  ? 'border-rose-400 bg-white ring-2 ring-rose-300'
                                  : 'border-slate-300 bg-white text-slate-800'
                              }`}
                            />
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center space-x-1.5">
                              <input
                                type="time"
                                value={stage.waktu || '10:00'}
                                onChange={(e) =>
                                  handleUpdateStageField(stage.id, 'waktu', e.target.value)
                                }
                                className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-800 bg-white w-24"
                              />
                              <span className="text-slate-500 font-medium">s/d {endTime}</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <input
                              type="text"
                              value={stage.lokasi || ''}
                              placeholder="Lokasi"
                              onChange={(e) =>
                                handleUpdateStageField(stage.id, 'lokasi', e.target.value)
                              }
                              className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-800 bg-white w-full max-w-[200px]"
                            />
                            {stage.catatan && (
                              <p className="text-[10px] text-slate-500 italic mt-0.5 truncate max-w-[200px]">
                                Catatan: {stage.catatan}
                              </p>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex flex-col space-y-1">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold w-fit ${
                                  isMissingDate
                                    ? 'bg-rose-100 text-rose-800'
                                    : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                {isMissingDate ? 'Perlu Tanggal' : 'Terjadwal'}
                              </span>
                              <span className="text-[10px] text-slate-400">
                                Notif: {stage.notifikasi === 'Terkirim' ? '✅ Terkirim' : '⏳ Belum'}
                              </span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <button
                              type="button"
                              onClick={() => handleDeleteStage(stage.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                              title="Hapus tahapan"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* DECISION 2 (ADMIN): Ada perubahan jadwal? */}
            <div className="p-5 rounded-2xl bg-gradient-to-r from-indigo-50 to-amber-50 border border-indigo-200 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center space-x-2">
                  <span className="text-xs uppercase font-extrabold text-indigo-950 tracking-wider">
                    Konfirmasi Perubahan Jadwal
                  </span>
                  <span className="text-[10px] bg-indigo-200 text-indigo-900 font-bold px-2 py-0.5 rounded-full">
                    Evaluasi Admin
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={handleConfirmNoChanges}
                    className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 text-xs font-bold transition flex items-center space-x-1.5 shadow-2xs"
                  >
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Jadwal Sudah Final</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleBroadcastReschedule}
                    className="px-5 py-2 rounded-xl bg-indigo-900 hover:bg-indigo-950 text-amber-300 text-xs font-bold transition flex items-center space-x-1.5 shadow-sm"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
                    <span>Kirim Notifikasi Perubahan</span>
                  </button>
                </div>
              </div>
              <p className="text-[11px] text-slate-600">
                Pilih <strong>Jadwal Sudah Final</strong> jika seluruh jadwal sudah disepakati. Pilih <strong>Kirim Notifikasi Perubahan</strong> jika terdapat pergeseran tanggal/waktu agar sistem memvalidasi bentrok dan segera menyiarkan revisi jadwal (lama &rarr; baru) ke Pelanggan dan seluruh Mitra Vendor terkait.
              </p>
            </div>

            {/* Bottom Actions Bar */}
            <div className="pt-4 border-t border-[#EAE2D4] flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-xs text-slate-500 flex items-center space-x-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span>
                  Pastikan seluruh field tanggal terisi dan bebas dari bentrok jadwal sebelum menyiarkan notifikasi resmi.
                </span>
              </div>

              <div className="flex items-center space-x-3 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setViewMode('calendar')}
                  className="w-full sm:w-auto px-6 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-100 transition"
                >
                  Lihat di Kalender
                </button>

                <button
                  type="button"
                  onClick={handleSaveAndBroadcast}
                  className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] font-extrabold text-xs shadow-md hover:brightness-105 transition flex items-center justify-center space-x-1.5"
                >
                  <Send className="w-4 h-4" />
                  <span>Simpan & Kirim ke Semua Pihak</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
