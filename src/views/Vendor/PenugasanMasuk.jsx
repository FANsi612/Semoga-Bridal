import React, { useState } from 'react';
import { useBridal } from '../../context/BridalContext';
import { useAuth } from '../../context/AuthContext';
import {
  Inbox,
  Calendar,
  Clock,
  MapPin,
  CheckCircle2,
  Sparkles,
  Users,
  CalendarDays,
  X,
  AlertCircle,
  Bell,
  Lock,
  ArrowRight,
  UserCheck,
  Phone,
  ShieldCheck
} from 'lucide-react';

export default function PenugasanMasuk({ onNavigateTab, activeVendor: propActiveVendor, isVendorRole: propIsVendorRole }) {
  const { bookings, confirmVendorTask, currentVendorId, vendors, showToast } = useBridal();
  const { role } = useAuth();
  const [selectedBookingForSchedule, setSelectedBookingForSchedule] = useState(null);

  const isVendorAccount = propIsVendorRole ?? (role === 'vendor');
  const activeVendor = propActiveVendor || vendors.find(v => v.id === currentVendorId) || vendors[0];

  // Filter bookings where this vendor has an assignment (menerima notifikasi penugasan)
  const myAssignments = bookings.filter(b => {
    if (!b.alokasiVendor) return false;
    return Object.values(b.alokasiVendor).some(
      a => a?.vendorId === activeVendor?.id ||
           a?.vendorId === activeVendor?.vendor_code ||
           (activeVendor?.rawId && a?.vendorId === activeVendor.rawId)
    );
  });

  // PRD GAP-06: Untuk role vendor, HANYA tampilkan tugas milik vendor ini (tanpa fallback yang membocorkan data klien lain)
  const displayBookings = isVendorAccount
    ? myAssignments
    : (myAssignments.length > 0 ? myAssignments : bookings);

  const getRoleForBooking = (booking) => {
    if (!booking.alokasiVendor) return null;
    for (const [roleKey, alloc] of Object.entries(booking.alokasiVendor)) {
      if (
        alloc?.vendorId === activeVendor?.id ||
        alloc?.vendorId === activeVendor?.vendor_code ||
        (activeVendor?.rawId && alloc?.vendorId === activeVendor.rawId)
      ) {
        return roleKey;
      }
    }
    return null;
  };

  const pendingConfirmCount = myAssignments.filter(b => {
    const r = getRoleForBooking(b);
    return r && b.alokasiVendor?.[r]?.statusKerja !== 'Vendor Terkonfirmasi';
  }).length;

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-[#0B1325] via-[#162A45] to-[#1B2D50] text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-[#2B3B5C] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-amber-300 text-xs uppercase font-bold tracking-widest mb-1">
            <Sparkles className="w-4 h-4" />
            <span>Portal Mitra • Penugasan Masuk</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white">
            Penugasan Masuk
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Portal Mitra: <strong className="text-amber-300">{activeVendor?.nama}</strong> ({activeVendor?.jenisLayanan}) • Semoga Bridal — Terima mandat tugas pelaksanaan acara dan konfirmasi kesiapan Anda.
          </p>
        </div>
      </div>

      {/* NODE: MENERIMA NOTIFIKASI PENUGASAN */}
      <div className={`p-4 rounded-2xl border flex items-start space-x-3 text-xs transition ${
        pendingConfirmCount > 0
          ? 'bg-amber-50 border-amber-300 text-amber-900 shadow-xs'
          : 'bg-indigo-50 border-indigo-200 text-indigo-900'
      }`}>
        <Bell className={`w-5 h-5 shrink-0 mt-0.5 ${pendingConfirmCount > 0 ? 'text-amber-600 animate-bounce' : 'text-indigo-600'}`} />
        <div>
          <span className="font-bold block">
            Penugasan Masuk dari Admin
            {pendingConfirmCount > 0 && (
              <span className="ml-2 px-2 py-0.5 rounded-full bg-amber-200 text-amber-900 font-bold text-[10px]">
                {pendingConfirmCount} Menunggu Konfirmasi Kesiapan
              </span>
            )}
          </span>
          <span className={pendingConfirmCount > 0 ? 'text-amber-800' : 'text-indigo-700'}>
            {pendingConfirmCount > 0
              ? `Anda memiliki ${pendingConfirmCount} penugasan acara baru dari Admin Semoga Bridal. Mohon tinjau detail dan segera klik tombol "Konfirmasi Kesiapan" di bawah.`
              : 'Sistem telah menyinkronkan penugasan resmi dari Admin Semoga Bridal. Semua tugas saat ini telah Anda konfirmasi atau belum ada penugasan baru.'}
          </span>
        </div>
      </div>

      {/* Penugasan Table Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EAE2D4] shadow-sm space-y-6">
        <div>
          <div className="flex items-center space-x-2 text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">
            <span>Daftar Penugasan Acara Klien</span>
          </div>
          <h2 className="text-lg font-serif font-bold text-slate-900">
            Daftar Penugasan Acara Klien
          </h2>
          <p className="text-xs text-slate-500">
            Pastikan Anda mengonfirmasi kesiapan penugasan sebelum timeline briefing dimulai.
          </p>
        </div>

        {displayBookings.length === 0 ? (
          <div className="py-12 px-4 text-center rounded-2xl bg-[#FAF8F5] border border-dashed border-[#EAE2D4]">
            <Inbox className="w-12 h-12 mx-auto text-slate-300 mb-3" />
            <h3 className="font-serif font-bold text-slate-800 text-base mb-1">
              Belum Ada Penugasan Masuk
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Admin Semoga Bridal belum mengalokasikan penugasan acara untuk mitra <strong>{activeVendor?.nama}</strong>. Notifikasi dan rincian acara akan muncul di sini saat Anda ditugaskan.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#EAE2D4] text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-[#FAF8F5]">
                  <th className="py-3 px-4 rounded-l-xl">Nama Klien</th>
                  <th className="py-3 px-4">Tanggal</th>
                  <th className="py-3 px-4">Lokasi Tugas</th>
                  <th className="py-3 px-4">Tugas Layanan</th>
                  <th className="py-3 px-4 rounded-r-xl text-center">Konfirmasi Vendor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE2D4]">
              {displayBookings.map((booking) => {
                const mua = booking.alokasiVendor?.mua;
                const dok = booking.alokasiVendor?.dokumentasi;
                const cat = booking.alokasiVendor?.catering;
                const mc = booking.alokasiVendor?.mc;
                const myRole = getRoleForBooking(booking);
                const myAlloc = myRole ? booking.alokasiVendor[myRole] : mua;
                const isConfirmed = myAlloc?.statusKerja === 'Vendor Terkonfirmasi';
                const hasNotification = booking.alokasiVendor && Object.keys(booking.alokasiVendor).length > 0;

                return (
                  <tr
                    key={booking.id}
                    className="text-slate-800 hover:bg-[#FCF8EE]/60 transition"
                  >
                    <td className="py-4 px-4 font-bold text-slate-900">
                      <div>{booking.namaKlien}</div>
                      <span className="text-[10px] text-slate-400">#{booking.id}</span>
                      {hasNotification && (
                        <div className="mt-1 flex items-center space-x-1 text-[10px] text-indigo-700 font-semibold">
                          <Bell className="w-3 h-3 text-indigo-500" />
                          <span>Notifikasi penugasan diterima</span>
                        </div>
                      )}
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center space-x-1.5 font-medium text-slate-700">
                        <Calendar className="w-3.5 h-3.5 text-amber-600" />
                        <span className="font-bold">{booking.tanggalAcara}</span>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center space-x-1.5 text-slate-700">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{booking.lokasiAcara}</span>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-slate-700 leading-relaxed">
                      {mua && (
                        <div className="flex items-center space-x-1">
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-pink-100 text-pink-800 font-bold">MUA</span>
                          <span>{mua.nama}</span>
                          {mua.isReplacement && <span className="text-[9px] text-sky-700 font-bold">(Pengganti)</span>}
                        </div>
                      )}
                      {dok && (
                        <div className="flex items-center space-x-1">
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-blue-100 text-blue-800 font-bold">DOK</span>
                          <span>{dok.nama}</span>
                          {dok.isReplacement && <span className="text-[9px] text-sky-700 font-bold">(Pengganti)</span>}
                        </div>
                      )}
                      {cat && (
                        <div className="flex items-center space-x-1">
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-orange-100 text-orange-800 font-bold">CAT</span>
                          <span>{cat.nama}</span>
                          {cat.isReplacement && <span className="text-[9px] text-sky-700 font-bold">(Pengganti)</span>}
                        </div>
                      )}
                      {mc && (
                        <div className="flex items-center space-x-1">
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-purple-100 text-purple-800 font-bold">MC</span>
                          <span>{mc.nama}</span>
                        </div>
                      )}
                      {!mua && !dok && !cat && !mc && (
                        <span className="text-slate-400 italic text-[11px]">Belum ada alokasi vendor</span>
                      )}
                    </td>
                    <td className="py-4 px-4 text-center">
                      <div className="flex items-center justify-center space-x-2">
                        <button
                          type="button"
                          onClick={() => setSelectedBookingForSchedule(booking)}
                          className="px-3 py-1.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 font-bold text-xs transition flex items-center space-x-1"
                          title="Lihat Jadwal Briefing & Hari H"
                        >
                          <CalendarDays className="w-3.5 h-3.5 text-slate-500" />
                          <span>Jadwal Tugas</span>
                        </button>

                        {/* NODE: MENGONFIRMASI KESIAPAN → Final Node */}
                        {isConfirmed ? (
                          <span className="px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 font-bold text-xs border border-emerald-300 shadow-2xs inline-flex items-center">
                            <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                            Terkonfirmasi
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              const roleToConfirm = myRole || 'mua';
                              confirmVendorTask(booking.id, roleToConfirm, activeVendor?.id);
                            }}
                            className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:brightness-105 text-white font-bold text-xs shadow transition flex items-center space-x-1"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>Konfirmasi Kesiapan</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        )}

      </div>

      {/* MODAL: Jadwal Tugas & Timeline Penugasan (UC-03: Vendor) */}
      {selectedBookingForSchedule && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full p-6 sm:p-8 border border-[#EAE2D4] space-y-6">
            <div className="flex items-center justify-between border-b border-[#EAE2D4] pb-4">
              <div>
                <div className="flex items-center space-x-2 text-indigo-700 text-[10px] uppercase font-bold tracking-widest mb-1">
                  <span>Rincian Penugasan & Timeline Acara</span>
                </div>
                <h3 className="text-lg font-serif font-bold text-slate-900">
                  Jadwal Tugas & Timeline #{selectedBookingForSchedule.id}
                </h3>
                <p className="text-xs text-slate-500">
                  Klien: <strong>{selectedBookingForSchedule.namaKlien}</strong> ({selectedBookingForSchedule.namaPaket}) • Tanggal Acara: {selectedBookingForSchedule.tanggalAcara}
                </p>
              </div>
              <button
                onClick={() => setSelectedBookingForSchedule(null)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Notification Banner */}
            <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-900 flex items-start space-x-3">
              <CheckCircle2 className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold">Penugasan Resmi Telah Dikunci oleh Admin</h4>
                <p className="text-[11px] text-indigo-800/90 mt-0.5">
                  Admin Semoga Bridal telah mengunci penugasan resmi dan menyiarkan jadwal acara kepada Anda sebagai Mitra Vendor bertugas. Pastikan hadir pada sesi Briefing Vendor dan Hari H Pelaksanaan.
                </p>
              </div>
            </div>

            {/* Stages List */}
            <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
              {(selectedBookingForSchedule.timeline || []).length === 0 ? (
                <div className="py-8 text-center text-slate-400 italic bg-[#FAF8F5] rounded-2xl border border-slate-200">
                  Jadwal tahapan sedang disiapkan oleh Admin.
                </div>
              ) : (
                (selectedBookingForSchedule.timeline || []).map((tl, index) => {
                  const isBriefing = tl.nama.toLowerCase().includes('briefing') || tl.nama.toLowerCase().includes('vendor');
                  const isHariH = tl.nama.toLowerCase().includes('hari h');

                  return (
                    <div
                      key={tl.id || index}
                      className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isBriefing || isHariH
                          ? 'bg-amber-50/70 border-amber-300 shadow-2xs'
                          : 'bg-[#FAF8F5] border-[#EAE2D4]'
                      }`}
                    >
                      <div className="flex items-start space-x-3">
                        <div className={`w-8 h-8 rounded-full font-bold text-xs flex items-center justify-center shrink-0 ${
                          isBriefing || isHariH
                            ? 'bg-amber-200 text-amber-900 font-extrabold'
                            : 'bg-slate-200 text-slate-700'
                        }`}>
                          {index + 1}
                        </div>
                        <div>
                          <div className="flex items-center space-x-2">
                            <h4 className="text-xs font-bold text-slate-900">{tl.nama}</h4>
                            {(isBriefing || isHariH) && (
                              <span className="text-[9px] px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 font-bold uppercase tracking-wider">
                                Wajib Hadir
                              </span>
                            )}
                          </div>
                          <div className="flex items-center space-x-3 text-[11px] text-slate-600 mt-1">
                            <span className="flex items-center">
                              <Calendar className="w-3.5 h-3.5 mr-1 text-slate-400" />
                              {tl.tanggal || 'Belum diisi'}
                            </span>
                            <span className="flex items-center">
                              <Clock className="w-3.5 h-3.5 mr-1 text-slate-400" />
                              {tl.waktu}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 flex items-center">
                            <MapPin className="w-3 h-3 mr-1 text-slate-400 shrink-0" />
                            <span>{tl.lokasi}</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          {tl.status}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="pt-4 border-t border-[#EAE2D4] flex items-center justify-between">
              <button
                type="button"
                onClick={() => setSelectedBookingForSchedule(null)}
                className="px-6 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-100 transition"
              >
                Tutup
              </button>

              {/* NODE: MENGONFIRMASI KESIAPAN (Final Action before Final Node ●) */}
              {(() => {
                const myRole = getRoleForBooking(selectedBookingForSchedule);
                const myAlloc = myRole ? selectedBookingForSchedule.alokasiVendor?.[myRole] : selectedBookingForSchedule.alokasiVendor?.mua;
                const isConfirmed = myAlloc?.statusKerja === 'Vendor Terkonfirmasi';
                const roleToConfirm = myRole || 'mua';

                return isConfirmed ? (
                  <span className="px-6 py-2.5 rounded-xl bg-emerald-100 text-emerald-800 font-bold text-xs border border-emerald-300 inline-flex items-center">
                    <CheckCircle2 className="w-4 h-4 mr-1.5" />
                    Kesiapan Dikonfirmasi — Final Node ●
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      confirmVendorTask(selectedBookingForSchedule.id, roleToConfirm, activeVendor?.id);
                      setSelectedBookingForSchedule(null);
                    }}
                    className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] text-xs font-bold hover:brightness-105 shadow transition flex items-center space-x-2"
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>Konfirmasi Kesiapan → Final Node ●</span>
                  </button>
                );
              })()}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
