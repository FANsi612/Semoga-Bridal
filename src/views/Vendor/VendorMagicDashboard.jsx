import React, { useState, useEffect, useCallback } from 'react';
import { useBridal } from '../../context/BridalContext';
import { validateToken, buildMagicLinkUrl } from '../../utils/vendorMagicLink';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import {
  Sparkles,
  Calendar,
  MapPin,
  Clock,
  CheckCircle2,
  AlertCircle,
  User,
  Phone,
  Briefcase,
  Star,
  Loader2,
  LogIn,
  RefreshCw,
  CheckSquare,
  XCircle,
  Info
} from 'lucide-react';

/**
 * VendorMagicDashboard — Dashboard vendor yang diakses via Magic Link.
 * TIDAK memerlukan login. Token dibaca dari URL param `?vendor-akses=1&token=xxx`.
 * Setelah validasi berhasil, URL dibersihkan (history.replaceState) agar token
 * tidak tersimpan di browser history.
 *
 * PRD UC-08 Vendor Magic Link (FR-V02)
 */
export default function VendorMagicDashboard({ onNavigate, token: propToken }) {
  const { vendors, bookings, confirmVendorTask } = useBridal();

  // ── State ─────────────────────────────────────────────────────────────────
  const [status, setStatus] = useState('validating'); // validating | valid | invalid | rate_limited
  const [validatedVendorId, setValidatedVendorId] = useState(null);
  const [remoteVendorRecord, setRemoteVendorRecord] = useState(null);
  const [vendorData, setVendorData] = useState(null);
  const [assignedEvents, setAssignedEvents] = useState([]);
  const [upcomingSchedules, setUpcomingSchedules] = useState([]);

  // Konfirmasi kehadiran
  const [confirmations, setConfirmations] = useState({}); // { eventId: 'hadir' | 'tidak_hadir' }
  const [confirmLoading, setConfirmLoading] = useState({});
  const [confirmMessage, setConfirmMessage] = useState({});

  // ── Token Validation on Mount ─────────────────────────────────────────────
  useEffect(() => {
    async function validate() {
      const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
      const token = propToken || params?.get('token');

      if (!token) {
        setStatus('invalid');
        return;
      }

      const result = await validateToken(token);

      if (result.valid) {
        // Bersihkan token dari URL (PRD: jangan simpan token di history)
        if (typeof window !== 'undefined') {
          const cleanUrl = window.location.pathname;
          window.history.replaceState({}, document.title, cleanUrl);
        }

        // Simpan vendorId & record fallback di sessionStorage untuk navigasi ulang tanpa token
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.setItem('vendor_magic_id', result.vendorId);
          sessionStorage.setItem('vendor_magic_link_id', result.linkId || '');
          if (result.vendorRecord) {
            sessionStorage.setItem('vendor_magic_record', JSON.stringify(result.vendorRecord));
          }
        }
        if (result.vendorRecord) {
          setRemoteVendorRecord(result.vendorRecord);
        }
        setValidatedVendorId(result.vendorId);
      } else if (result.reason === 'too_many_attempts') {
        setStatus('rate_limited');
      } else {
        // Cek apakah masih ada session aktif (vendor sudah buka tadi)
        const cachedId = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('vendor_magic_id') : null;
        if (cachedId) {
          setValidatedVendorId(cachedId);
        } else {
          setStatus('invalid');
        }
      }
    }

    // Juga coba session cache dulu (untuk reload tanpa token di URL)
    const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const hasToken = propToken || params?.get('token');
    const cachedId = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('vendor_magic_id') : null;

    if (!hasToken && cachedId) {
      try {
        const cachedRec = sessionStorage.getItem('vendor_magic_record');
        if (cachedRec) setRemoteVendorRecord(JSON.parse(cachedRec));
      } catch { /* noop */ }
      setValidatedVendorId(cachedId);
    } else {
      validate();
    }
  }, [propToken]);

  // ── Load Vendor Data (reaktif terhadap pembaruan Supabase / BridalContext) ──
  const loadVendorData = useCallback(async (vendorId) => {
    if (!vendorId) return;

    let vendor =
      vendors?.find((v) => v.id === vendorId || v.rawId === vendorId || v.vendor_code === vendorId) ||
      remoteVendorRecord;

    if (!vendor && typeof sessionStorage !== 'undefined') {
      try {
        const cachedRec = sessionStorage.getItem('vendor_magic_record');
        if (cachedRec) {
          const parsed = JSON.parse(cachedRec);
          if (parsed && (parsed.id === vendorId || parsed.rawId === vendorId)) {
            vendor = parsed;
          }
        }
      } catch { /* noop */ }
    }

    if (!vendor && isSupabaseConfigured() && supabase) {
      try {
        const { data: sbVnd } = await supabase
          .from('sb_vendors')
          .select('*')
          .eq('vendor_code', vendorId)
          .maybeSingle();
        if (sbVnd) {
          vendor = {
            id: sbVnd.vendor_code || sbVnd.id,
            rawId: sbVnd.id,
            nama: sbVnd.vendor_name,
            jenisLayanan: sbVnd.vendor_category || 'Mitra Vendor',
            kontak: sbVnd.phone || '',
            email: sbVnd.email || '',
            fee: Number(sbVnd.default_fee || 0),
            statusAktif: sbVnd.is_active !== false,
          };
        }
      } catch { /* noop */ }
    }

    if (!vendor) {
      setStatus('invalid');
      return;
    }

    setVendorData(vendor);

    // Cari event/booking yang melibatkan vendor ini
    const events = (bookings || []).filter((b) => {
      const alokasi = b.alokasiVendor || {};
      return Object.values(alokasi).some(
        (a) => a?.vendorId === vendorId || a?.vendorId === vendor.id || a?.nama === vendor.nama
      );
    });

    setAssignedEvents(events);

    // Ambil jadwal dari timeline
    const schedules = events.flatMap((b) => {
      const tahapan = b.tahapanTimeline || b.timeline || [];
      return tahapan
        .filter((t) => t.tanggal && t.status !== 'Selesai' && t.status !== 'Dibatalkan')
        .map((t) => ({
          ...t,
          bookingId: b.id,
          namaKlien: b.namaLengkap || b.namaPemesan || b.namaKlien || b.nama || 'Klien',
          lokasiAcara: b.lokasiAcara || b.event_location || '-',
          tanggalAcara: b.tanggalAcara || b.event_date || '-',
        }));
    });

    // Sort by tanggal
    schedules.sort((a, b) => new Date(a.tanggal) - new Date(b.tanggal));
    setUpcomingSchedules(schedules);

    // Load konfirmasi kehadiran tersimpan
    try {
      const savedConf = JSON.parse(
        sessionStorage.getItem(`vendor_confirmations_${vendorId}`) || '{}'
      );
      setConfirmations(savedConf);
    } catch { /* noop */ }

    setStatus('valid');
  }, [vendors, bookings, remoteVendorRecord]);

  useEffect(() => {
    if (validatedVendorId) {
      loadVendorData(validatedVendorId);
    }
  }, [validatedVendorId, loadVendorData]);

  // ── Konfirmasi Kehadiran ─────────────────────────────────────────────────
  const handleConfirmAttendance = async (eventId, namaKlien, decision) => {
    const vendorId = validatedVendorId || sessionStorage.getItem('vendor_magic_id');
    if (!vendorId) return;

    setConfirmLoading((prev) => ({ ...prev, [eventId]: true }));

    try {
      // Sinkronkan konfirmasi ke Supabase/BridalContext bila role cocok dan keputusan 'hadir'
      if (decision === 'hadir' && confirmVendorTask) {
        const matchedBooking = (bookings || []).find((b) => b.id === eventId);
        const matchedRole = matchedBooking?.alokasiVendor
          ? Object.entries(matchedBooking.alokasiVendor).find(
              ([, a]) => a?.vendorId === vendorId || a?.nama === vendorData?.nama
            )?.[0]
          : null;
        if (matchedRole) {
          await confirmVendorTask(eventId, matchedRole, vendorId);
        }
      }

      const updated = {
        ...confirmations,
        [eventId]: {
          decision,       // 'hadir' | 'tidak_hadir'
          confirmedAt: new Date().toISOString(),
          vendorId,
        }
      };
      setConfirmations(updated);

      // Simpan ke sessionStorage (persisten selama tab terbuka)
      sessionStorage.setItem(
        `vendor_confirmations_${vendorId}`,
        JSON.stringify(updated)
      );

      // Simpan ke localStorage agar admin bisa baca
      const lsKey = 'semoga_vendor_attendance';
      const existing = JSON.parse(localStorage.getItem(lsKey) || '{}');
      existing[`${vendorId}_${eventId}`] = {
        vendorId,
        eventId,
        namaKlien,
        decision,
        confirmedAt: new Date().toISOString(),
      };
      localStorage.setItem(lsKey, JSON.stringify(existing));

      setConfirmMessage((prev) => ({
        ...prev,
        [eventId]: decision === 'hadir' ? '✅ Kehadiran dikonfirmasi!' : '❌ Ketidakhadiran dicatat.'
      }));

      showToast(
        decision === 'hadir'
          ? `Kehadiran untuk acara ${namaKlien} berhasil dikonfirmasi!`
          : `Ketidakhadiran untuk acara ${namaKlien} telah dicatat.`,
        decision === 'hadir' ? 'success' : 'info'
      );
    } catch {
      showToast('Gagal menyimpan konfirmasi. Coba lagi.', 'error');
    } finally {
      setConfirmLoading((prev) => ({ ...prev, [eventId]: false }));
    }
  };

  // ── Status Screens ────────────────────────────────────────────────────────
  if (status === 'validating') {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 text-slate-500">
        <Loader2 className="w-10 h-10 animate-spin text-amber-500" />
        <p className="text-sm font-medium">Memverifikasi akses vendor...</p>
      </div>
    );
  }

  if (status === 'rate_limited') {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 max-w-md mx-auto text-center px-4">
        <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center">
          <AlertCircle className="w-8 h-8 text-orange-500" />
        </div>
        <h2 className="text-xl font-serif font-bold text-slate-900">Terlalu Banyak Percobaan</h2>
        <p className="text-sm text-slate-500 leading-relaxed">
          Terlalu banyak percobaan akses dalam waktu singkat. Silakan tunggu beberapa menit
          lalu klik link Anda kembali.
        </p>
      </div>
    );
  }

  if (status === 'invalid') {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 max-w-md mx-auto text-center px-4">
        <div className="w-16 h-16 bg-rose-100 rounded-full flex items-center justify-center">
          <XCircle className="w-8 h-8 text-rose-500" />
        </div>
        <h2 className="text-xl font-serif font-bold text-slate-900">Link Tidak Valid</h2>
        <p className="text-sm text-slate-500 leading-relaxed">
          Link akses vendor tidak valid atau sudah kedaluwarsa.
          Silakan hubungi admin Semoga Bridal untuk mendapatkan link baru.
        </p>
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-800 w-full">
          <div className="flex items-center gap-2 font-bold mb-1">
            <Info className="w-3.5 h-3.5" />
            <span>Butuh bantuan?</span>
          </div>
          <p>Hubungi Admin Semoga Bridal untuk meminta link akses baru.</p>
        </div>
      </div>
    );
  }

  // ── Dashboard Valid ───────────────────────────────────────────────────────
  const vendor = vendorData;
  const today = new Date().toISOString().split('T')[0];
  const todaySchedules = upcomingSchedules.filter((s) => s.tanggal === today);
  const futureSchedules = upcomingSchedules.filter((s) => s.tanggal > today);

  return (
    <div className="space-y-6 pb-12 animate-fade-in">

      {/* ── Header ── */}
      <div className="bg-gradient-to-r from-[#0B1325] via-[#162A45] to-[#1B2D50] text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-[#2B3B5C]">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 text-amber-300 text-xs uppercase font-bold tracking-widest mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Portal Mitra • Semoga Bridal Kupang</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white">
              {vendor.nama}
            </h1>
            <p className="text-xs text-slate-300 mt-1 flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5 text-amber-400" />
              <span>{vendor.jenisLayanan || vendor.kategori || 'Mitra Vendor'}</span>
            </p>
            {vendor.kontak && (
              <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
                <Phone className="w-3 h-3" />
                <span>{vendor.kontak}</span>
              </p>
            )}
          </div>
          <div className="flex flex-col items-end gap-2">
            <div className="flex items-center gap-2 flex-wrap justify-end">
              <span className="px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-bold">
                ✓ Akses Terverifikasi
              </span>
            </div>
            {vendor.rating && (
              <div className="flex items-center gap-1 text-amber-300 text-xs">
                <Star className="w-3 h-3 fill-amber-300" />
                <span className="font-bold">{vendor.rating}</span>
                <span className="text-slate-400">/ 5.0</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Jadwal Hari Ini ── */}
      {todaySchedules.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
          <h2 className="text-sm font-bold text-amber-900 mb-3 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-amber-600" />
            Jadwal Hari Ini ({new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })})
          </h2>
          <div className="space-y-2">
            {todaySchedules.map((s) => (
              <ScheduleCard
                key={`${s.bookingId}-${s.id || s.nama}`}
                schedule={s}
                confirmations={confirmations}
                confirmLoading={confirmLoading}
                confirmMessage={confirmMessage}
                onConfirm={handleConfirmAttendance}
              />
            ))}
          </div>
        </div>
      )}

      {/* ── Acara yang Ditugaskan ── */}
      <div className="bg-white rounded-2xl border border-[#EAE2D4] shadow-sm p-5 space-y-4">
        <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
          <Briefcase className="w-4 h-4 text-amber-500" />
          Acara yang Ditugaskan ({assignedEvents.length})
        </h2>

        {assignedEvents.length === 0 ? (
          <div className="text-center py-8 text-slate-400">
            <Calendar className="w-8 h-8 mx-auto mb-2 opacity-30" />
            <p className="text-xs">Belum ada acara yang ditugaskan</p>
          </div>
        ) : (
          <div className="space-y-3">
            {assignedEvents.map((event) => {
              const alokasi = event.alokasiVendor || {};
              const myRole = Object.entries(alokasi).find(
                ([, a]) => a?.vendorId === vendor.id || a?.nama === vendor.nama
              );
              const attendance = confirmations[event.id];

              return (
                <div
                  key={event.id}
                  className="p-4 rounded-xl border border-[#EAE2D4] bg-[#FAF8F5] space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {event.namaLengkap || event.namaPemesan || event.nama || 'Klien'}
                      </p>
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                        <Calendar className="w-3 h-3" />
                        {event.tanggalAcara || event.event_date
                          ? new Date(event.tanggalAcara || event.event_date).toLocaleDateString('id-ID', {
                              weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
                            })
                          : 'Tanggal belum ditentukan'}
                      </p>
                      {(event.lokasiAcara || event.event_location) && (
                        <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3" />
                          {event.lokasiAcara || event.event_location}
                        </p>
                      )}
                    </div>

                    {myRole && (
                      <span className="px-2 py-0.5 rounded-lg bg-amber-100 text-amber-800 text-[11px] font-bold capitalize">
                        {myRole[0].toUpperCase() + myRole[0].slice(1)}
                      </span>
                    )}
                  </div>

                  {/* Konfirmasi Kehadiran */}
                  <div className="pt-2 border-t border-[#EAE2D4]">
                    {attendance ? (
                      <div className={`flex items-center gap-2 text-xs font-semibold ${
                        attendance.decision === 'hadir' ? 'text-emerald-700' : 'text-rose-700'
                      }`}>
                        {attendance.decision === 'hadir'
                          ? <CheckCircle2 className="w-4 h-4" />
                          : <XCircle className="w-4 h-4" />
                        }
                        <span>
                          {attendance.decision === 'hadir' ? 'Kehadiran dikonfirmasi' : 'Ketidakhadiran dicatat'}
                          {' · '}
                          {new Date(attendance.confirmedAt).toLocaleDateString('id-ID', {
                            day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
                          })}
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs text-slate-500 flex-1">Konfirmasi kehadiran Anda:</span>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleConfirmAttendance(
                              event.id,
                              event.namaLengkap || event.namaPemesan || 'Klien',
                              'hadir'
                            )}
                            disabled={confirmLoading[event.id]}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition disabled:opacity-50"
                          >
                            {confirmLoading[event.id]
                              ? <Loader2 className="w-3 h-3 animate-spin" />
                              : <CheckSquare className="w-3 h-3" />
                            }
                            Hadir
                          </button>
                          <button
                            onClick={() => handleConfirmAttendance(
                              event.id,
                              event.namaLengkap || event.namaPemesan || 'Klien',
                              'tidak_hadir'
                            )}
                            disabled={confirmLoading[event.id]}
                            className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 transition disabled:opacity-50"
                          >
                            {confirmLoading[event.id]
                              ? <Loader2 className="w-3 h-3 animate-spin" />
                              : <XCircle className="w-3 h-3" />
                            }
                            Tidak Hadir
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Jadwal Mendatang ── */}
      {futureSchedules.length > 0 && (
        <div className="bg-white rounded-2xl border border-[#EAE2D4] shadow-sm p-5 space-y-3">
          <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-500" />
            Jadwal Mendatang ({futureSchedules.length})
          </h2>
          <div className="space-y-2">
            {futureSchedules.map((s) => (
              <ScheduleCard
                key={`${s.bookingId}-${s.id || s.nama}`}
                schedule={s}
                confirmations={confirmations}
                confirmLoading={confirmLoading}
                confirmMessage={confirmMessage}
                onConfirm={handleConfirmAttendance}
              />
            ))}
          </div>
        </div>
      )}

      {/* ── Info Keamanan ── */}
      <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-500 flex items-start gap-2">
        <Info className="w-3.5 h-3.5 mt-0.5 shrink-0 text-slate-400" />
        <p>
          Dashboard ini khusus untuk Anda. Jangan bagikan link akses ke pihak lain.
          Jika link Anda bocor, hubungi admin untuk mendapatkan link baru.
        </p>
      </div>
    </div>
  );
}

// ── Sub-component: ScheduleCard ───────────────────────────────────────────────
function ScheduleCard({ schedule, confirmations, confirmLoading, confirmMessage, onConfirm }) {
  const attendance = confirmations[schedule.bookingId];
  const isLoading = confirmLoading[schedule.bookingId];
  const msg = confirmMessage[schedule.bookingId];

  return (
    <div className="p-3 rounded-xl bg-white border border-[#EAE2D4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="space-y-0.5">
        <p className="text-sm font-bold text-slate-900">{schedule.nama}</p>
        <p className="text-xs text-slate-500 flex items-center gap-1">
          <User className="w-3 h-3" /> {schedule.namaKlien}
        </p>
        <p className="text-xs text-slate-500 flex items-center gap-1">
          <Clock className="w-3 h-3" />
          {schedule.tanggal} · {schedule.waktu || schedule.jamMulai || '-'}
          {schedule.jamSelesai ? ` – ${schedule.jamSelesai}` : ''}
        </p>
        {schedule.lokasi && (
          <p className="text-xs text-slate-500 flex items-center gap-1">
            <MapPin className="w-3 h-3" /> {schedule.lokasi}
          </p>
        )}
        {schedule.catatan && (
          <p className="text-xs text-amber-700 italic mt-1">{schedule.catatan}</p>
        )}
      </div>

      <div className="shrink-0">
        {msg ? (
          <span className="text-xs font-semibold text-emerald-700">{msg}</span>
        ) : attendance ? (
          <span className={`text-xs font-semibold ${attendance.decision === 'hadir' ? 'text-emerald-600' : 'text-rose-600'}`}>
            {attendance.decision === 'hadir' ? '✓ Hadir' : '✗ Tidak Hadir'}
          </span>
        ) : (
          <div className="flex gap-1.5">
            <button
              onClick={() => onConfirm(schedule.bookingId, schedule.namaKlien, 'hadir')}
              disabled={isLoading}
              className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold hover:bg-emerald-500 disabled:opacity-50 flex items-center gap-1 transition"
            >
              {isLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckSquare className="w-3 h-3" />}
              Hadir
            </button>
            <button
              onClick={() => onConfirm(schedule.bookingId, schedule.namaKlien, 'tidak_hadir')}
              disabled={isLoading}
              className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold hover:bg-rose-500 disabled:opacity-50 flex items-center gap-1 transition"
            >
              {isLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <XCircle className="w-3 h-3" />}
              Absen
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
