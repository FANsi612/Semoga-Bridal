/**
 * scheduleValidation.js — Engine Validasi Jadwal Fitting & Deteksi Bentrok
 * Sistem Informasi Semoga Bridal Kupang
 *
 * Aturan Bisnis & Parameter:
 * - Jam Operasional: 09:00 - 17:00 WITA
 * - Durasi Sesi Standar: 60 menit
 * - Kapasitas: 1 sesi fitting per slot waktu (Single fitting room / atelier capacity)
 * - Rumus Overlap: (mulai_baru < selesai_lama) && (selesai_baru > mulai_lama)
 */

export const OPERATIONAL_HOURS = {
  start: '09:00',
  end: '17:00',
  timezone: 'WITA (Asia/Makassar)',
};

export const DEFAULT_FITTING_DURATION_MINUTES = 60;

/**
 * Konversi string waktu "HH:mm" ke total menit sejak tengah malam
 */
export function timeStringToMinutes(timeStr) {
  if (!timeStr || !timeStr.includes(':')) return 0;
  const [hours, minutes] = timeStr.split(':').map(Number);
  return (hours || 0) * 60 + (minutes || 0);
}

/**
 * Konversi total menit ke string waktu "HH:mm"
 */
export function minutesToTimeString(totalMinutes) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

/**
 * Hitung jam selesai berdasarkan jam mulai dan durasi
 */
export function calculateEndTime(startTime, durationMinutes = DEFAULT_FITTING_DURATION_MINUTES) {
  const startMin = timeStringToMinutes(startTime);
  const endMin = startMin + durationMinutes;
  return minutesToTimeString(endMin);
}

/**
 * Evaluasi apakah dua rentang waktu tumpang tindih (overlap)
 * Rumus baku: (mulai_baru < selesai_lama) && (selesai_baru > mulai_lama)
 */
export function isTimeOverlapping(startA, endA, startB, endB) {
  const startAMin = timeStringToMinutes(startA);
  const endAMin = timeStringToMinutes(endA);
  const startBMin = timeStringToMinutes(startB);
  const endBMin = timeStringToMinutes(endB);

  return startAMin < endBMin && endAMin > startBMin;
}

/**
 * Validasi apakah jam mulai dan selesai berada dalam jam operasional (09:00 - 17:00 WITA)
 */
export function isWithinOperationalHours(startTime, endTime) {
  const opStart = timeStringToMinutes(OPERATIONAL_HOURS.start); // 540 min (09:00)
  const opEnd = timeStringToMinutes(OPERATIONAL_HOURS.end);     // 1020 min (17:00)

  const startMin = timeStringToMinutes(startTime);
  const endMin = timeStringToMinutes(endTime);

  return startMin >= opStart && endMin <= opEnd && startMin < endMin;
}

/**
 * Validasi apakah tanggal tidak berada di masa lalu
 */
export function isDateInPast(dateStr) {
  if (!dateStr) return true;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const targetDate = new Date(dateStr);
  targetDate.setHours(0, 0, 0, 0);

  return targetDate < today;
}

/**
 * Ambil semua jadwal fitting / studio aktif dari seluruh pesanan
 */
export function extractAllStudioSchedules(bookings = []) {
  const schedules = [];

  for (const b of bookings) {
    // Lewati pesanan yang dibatalkan
    if (b.status === 'cancelled' || b.status === 'dibatalkan' || b.statusAlur === 'Dibatalkan') {
      continue;
    }

    const stages = b.timeline || [];
    for (const s of stages) {
      // Abaikan jadwal yang berstatus dibatalkan atau selesai
      const statusLower = (s.status || '').toLowerCase();
      if (statusLower === 'dibatalkan' || statusLower === 'cancelled' || statusLower === 'selesai' || statusLower === 'completed') {
        continue;
      }

      if (!s.tanggal) continue;

      const startTime = s.waktu || '10:00';
      const duration = s.durasiMenit || DEFAULT_FITTING_DURATION_MINUTES;
      const endTime = s.jamSelesai || calculateEndTime(startTime, duration);

      schedules.push({
        stageId: s.id,
        bookingId: b.id,
        bookingCode: b.booking_code || b.id,
        clientName: b.namaKlien || b.client_name || 'Pelanggan',
        stageName: s.nama || 'Fitting Gaun',
        date: s.tanggal,
        startTime,
        endTime,
        durationMinutes: duration,
        status: s.status || 'Terjadwal',
        notes: s.catatan || '',
      });
    }
  }

  return schedules;
}

/**
 * Periksa apakah jadwal baru / yang diedit mengalami bentrok
 *
 * @param {Object} params
 * @param {string} params.bookingId - ID pemesan yang dijadwalkan
 * @param {string} params.date - Tanggal (YYYY-MM-DD)
 * @param {string} params.startTime - Jam mulai (HH:mm)
 * @param {number} [params.durationMinutes] - Durasi sesi (menit)
 * @param {string} [params.stageId] - ID tahapan jika sedang dalam mode EDIT
 * @param {string} [params.stageName] - Nama jenis jadwal
 * @param {Array} params.bookings - Seluruh data bookings aktif
 */
export function checkScheduleConflict({
  bookingId,
  date,
  startTime,
  durationMinutes = DEFAULT_FITTING_DURATION_MINUTES,
  stageId = null,
  stageName = 'Fitting Gaun & Busana',
  bookings = [],
}) {
  const endTime = calculateEndTime(startTime, durationMinutes);

  // 1. Validasi Tanggal Tidak Boleh Masa Lalu
  if (isDateInPast(date)) {
    return {
      isValid: false,
      errorType: 'PAST_DATE',
      message: 'Tanggal jadwal tidak boleh berada di masa lalu. Harap pilih tanggal hari ini atau yang akan datang.',
    };
  }

  // 2. Validasi Jam Operasional (09:00 - 17:00 WITA)
  if (!isWithinOperationalHours(startTime, endTime)) {
    return {
      isValid: false,
      errorType: 'OUTSIDE_OPERATIONAL_HOURS',
      message: `Waktu fitting harus berada dalam jam operasional (${OPERATIONAL_HOURS.start} - ${OPERATIONAL_HOURS.end} WITA). Sesi ${startTime} - ${endTime} berada di luar jam kerja studio.`,
    };
  }

  // 3. Ekstraksi Jadwal Pembanding dari Seluruh Sistem
  const allActiveSchedules = extractAllStudioSchedules(bookings);

  // Filter jadwal pada tanggal yang sama
  const sameDateSchedules = allActiveSchedules.filter((s) => s.date === date);

  // Cari apakah ada bentrok waktu
  let conflictFound = null;

  for (const existing of sameDateSchedules) {
    // Mode EDIT: Abaikan jadwal itu sendiri (exclude ID yang sedang diedit)
    if (stageId && existing.stageId === stageId) {
      continue;
    }

    // Evaluasi rumus overlap: (mulai_baru < selesai_lama) && (selesai_baru > mulai_lama)
    if (isTimeOverlapping(startTime, endTime, existing.startTime, existing.endTime)) {
      conflictFound = existing;
      break;
    }
  }

  if (conflictFound) {
    // Cari saran slot alternatif terdekat
    const suggestedSlots = findNearestAvailableSlots({
      targetDate: date,
      durationMinutes,
      bookings,
      excludeStageId: stageId,
    });

    return {
      isValid: false,
      errorType: 'CONFLICT_OVERLAP',
      conflictingWith: conflictFound,
      message: `Jadwal bentrok dengan ${conflictFound.stageName} ${conflictFound.clientName} pada ${conflictFound.date} pukul ${conflictFound.startTime}-${conflictFound.endTime} WITA. Silakan pilih waktu lain.`,
      suggestedSlots,
    };
  }

  // Cek peringatan opsional: Apakah pemesan yang sama sudah punya jadwal lain di hari yang sama?
  const sameClientSameDay = sameDateSchedules.find(
    (s) => s.bookingId === bookingId && (!stageId || s.stageId !== stageId)
  );

  return {
    isValid: true,
    startTime,
    endTime,
    durationMinutes,
    hasWarning: Boolean(sameClientSameDay),
    warningMessage: sameClientSameDay
      ? `Perhatian: Pemesan ${sameClientSameDay.clientName} sudah memiliki jadwal "${sameClientSameDay.stageName}" pada tanggal ${date} (${sameClientSameDay.startTime}-${sameClientSameDay.endTime} WITA).`
      : null,
  };
}

/**
 * Mencari slot waktu kosong terdekat pada hari yang sama atau hari berikutnya
 */
export function findNearestAvailableSlots({
  targetDate,
  durationMinutes = DEFAULT_FITTING_DURATION_MINUTES,
  bookings = [],
  excludeStageId = null,
  limit = 3,
}) {
  const standardSlots = [
    '09:00',
    '10:00',
    '11:00',
    '13:00', // istirahat 12:00-13:00
    '14:00',
    '15:00',
    '16:00',
  ];

  const allActiveSchedules = extractAllStudioSchedules(bookings);
  const suggestions = [];

  // 1. Cek pada tanggal target
  const sameDateSchedules = allActiveSchedules.filter(
    (s) => s.date === targetDate && (!excludeStageId || s.stageId !== excludeStageId)
  );

  for (const slotStart of standardSlots) {
    const slotEnd = calculateEndTime(slotStart, durationMinutes);
    if (!isWithinOperationalHours(slotStart, slotEnd)) continue;

    const isOverlap = sameDateSchedules.some((existing) =>
      isTimeOverlapping(slotStart, slotEnd, existing.startTime, existing.endTime)
    );

    if (!isOverlap) {
      suggestions.push({
        date: targetDate,
        startTime: slotStart,
        endTime: slotEnd,
        label: `Hari yang sama (${targetDate}) pukul ${slotStart} - ${slotEnd} WITA`,
      });
      if (suggestions.length >= limit) return suggestions;
    }
  }

  // 2. Jika slot hari yang sama penuh, cari pada hari berikutnya (+1 hari)
  const nextDateObj = new Date(targetDate);
  nextDateObj.setDate(nextDateObj.getDate() + 1);
  const nextDateStr = nextDateObj.toISOString().split('T')[0];

  const nextDateSchedules = allActiveSchedules.filter(
    (s) => s.date === nextDateStr && (!excludeStageId || s.stageId !== excludeStageId)
  );

  for (const slotStart of standardSlots) {
    const slotEnd = calculateEndTime(slotStart, durationMinutes);
    if (!isWithinOperationalHours(slotStart, slotEnd)) continue;

    const isOverlap = nextDateSchedules.some((existing) =>
      isTimeOverlapping(slotStart, slotEnd, existing.startTime, existing.endTime)
    );

    if (!isOverlap) {
      suggestions.push({
        date: nextDateStr,
        startTime: slotStart,
        endTime: slotEnd,
        label: `Keesokan harinya (${nextDateStr}) pukul ${slotStart} - ${slotEnd} WITA`,
      });
      if (suggestions.length >= limit) return suggestions;
    }
  }

  return suggestions;
}
