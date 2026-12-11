import React from 'react';
import { useBridal } from '../../context/BridalContext';
import { useAuth } from '../../context/AuthContext';
import {
  Calendar,
  CheckCircle2,
  DollarSign,
  Building,
  Sparkles,
  Inbox
} from 'lucide-react';

export default function RiwayatKerjaVendor({ activeVendor: propActiveVendor, isVendorRole: propIsVendorRole }) {
  const { bookings, vendors, currentVendorId } = useBridal();
  const { role } = useAuth();

  const isVendorAccount = propIsVendorRole ?? (role === 'vendor');
  const activeVendor = propActiveVendor || vendors.find(v => v.id === currentVendorId) || vendors[0];

  const myBookings = bookings.filter(b => {
    if (!b.alokasiVendor) return false;
    return Object.values(b.alokasiVendor).some(
      a => a?.vendorId === activeVendor?.id ||
           a?.vendorId === activeVendor?.vendor_code ||
           (activeVendor?.rawId && a?.vendorId === activeVendor.rawId)
    );
  });

  const displayBookings = isVendorAccount ? myBookings : (myBookings.length > 0 ? myBookings : bookings);

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      
      {/* Top Banner (Mockup Gambar 2.29) */}
      <div className="bg-gradient-to-r from-[#0B1325] via-[#162A45] to-[#1B2D50] text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-[#2B3B5C] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-amber-300 text-xs uppercase font-bold tracking-widest mb-1">
            <Sparkles className="w-4 h-4" />
            <span>Rekam Jejak Kemitraan • {activeVendor.nama}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white">
            Riwayat Kerja Selesai
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Vendor • Semoga Bridal — Pantau portofolio pekerjaan yang telah diselesaikan serta status pencairan honorarium.
          </p>
        </div>
      </div>

      {/* Main Table Card (Mockup Gambar 2.29) */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EAE2D4] shadow-sm space-y-6">
        <div>
          <h2 className="text-lg font-serif font-bold text-slate-900">
            Riwayat Pekerjaan Selesai
          </h2>
          <p className="text-xs text-slate-500">
            Daftar tugas yang telah dikonfirmasi dan status pembayaran honor dari Semoga Bridal
          </p>
        </div>

        {displayBookings.length === 0 ? (
          <div className="py-12 px-4 text-center rounded-2xl bg-[#FAF8F5] border border-dashed border-[#EAE2D4]">
            <Inbox className="w-12 h-12 mx-auto text-slate-300 mb-3" />
            <h3 className="font-serif font-bold text-slate-800 text-base mb-1">
              Belum Ada Riwayat Pekerjaan
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Rekam jejak pekerjaan dan riwayat pencairan honorarium untuk mitra <strong>{activeVendor?.nama}</strong> akan tercatat di sini setelah acara selesai dilaksanakan.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#EAE2D4] text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-[#FAF8F5]">
                  <th className="py-3 px-4 rounded-l-xl">Nama Klien</th>
                  <th className="py-3 px-4 text-center">Konfirmasi Vendor</th>
                  <th className="py-3 px-4 rounded-r-xl text-center">Pembayaran Vendor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE2D4]">
                {displayBookings.map((booking) => {
                  const myRole = booking.alokasiVendor
                    ? Object.keys(booking.alokasiVendor).find(
                        k => booking.alokasiVendor[k]?.vendorId === activeVendor?.id ||
                             booking.alokasiVendor[k]?.vendorId === activeVendor?.vendor_code ||
                             (activeVendor?.rawId && booking.alokasiVendor[k]?.vendorId === activeVendor.rawId)
                      )
                    : null;
                  const myAlloc = myRole ? booking.alokasiVendor[myRole] : (booking.alokasiVendor?.mua || {});
                  const isConfirmed = myAlloc?.statusKerja === 'Vendor Terkonfirmasi';
                  const isPaid = myAlloc?.statusBayar === 'Lunas';

                  return (
                    <tr
                      key={booking.id}
                      className="text-slate-800 hover:bg-[#FCF8EE]/60 transition"
                    >
                      <td className="py-4 px-4 font-bold text-slate-900">
                        <div>{booking.namaKlien}</div>
                        <div className="flex items-center space-x-2 text-[11px] text-slate-500 font-normal mt-1">
                          <span className="flex items-center">
                            <Calendar className="w-3 h-3 mr-1 text-amber-600" />
                            {booking.tanggalAcara}
                          </span>
                          <span>•</span>
                          <span>{booking.lokasiAcara}</span>
                          {myAlloc?.jenisLayanan && (
                            <>
                              <span>•</span>
                              <span className="font-semibold text-indigo-700">{myAlloc.jenisLayanan}</span>
                            </>
                          )}
                        </div>
                      </td>

                      {/* Konfirmasi Vendor Pill (Mockup Gambar 2.29: ✓ Terkonfirmasi) */}
                      <td className="py-4 px-4 text-center">
                        <span className={`px-4 py-1.5 rounded-full font-bold text-xs border inline-flex items-center shadow-xs ${
                          isConfirmed
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : 'bg-amber-50 text-amber-800 border-amber-300'
                        }`}>
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                          {isConfirmed ? 'Terkonfirmasi' : 'Menunggu Konfirmasi'}
                        </span>
                      </td>

                      {/* Pembayaran Vendor Pill (Mockup Gambar 2.29: Lunas) */}
                      <td className="py-4 px-4 text-center">
                        <span className={`px-4 py-1.5 rounded-full text-xs font-bold ${
                          isPaid
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-amber-100 text-amber-800 border border-amber-300'
                        }`}>
                          {isPaid ? 'Lunas' : 'Menunggu Pencairan'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

      </div>

    </div>
  );
}
