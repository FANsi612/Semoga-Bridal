import React from 'react';

export default function StatusBadge({ status }) {
  const getStyle = () => {
    switch (status) {
      case 'Dikonfirmasi':
      case 'Disetujui':
        return 'bg-emerald-50 text-emerald-800 border-emerald-300 ring-1 ring-emerald-400/20';
      case 'Pembayaran Valid':
      case 'Lunas':
      case 'Sudah Dibayar':
      case 'Vendor Terkonfirmasi':
        return 'bg-[#EBF7EE] text-[#137333] border-[#A8DAB5] font-bold';
      case 'Menunggu Negosiasi':
        return 'bg-[#FEF7E0] text-[#B06000] border-[#FAD68A] font-semibold';
      case 'Menunggu Pembayaran':
      case 'Menunggu Verifikasi Admin':
      case 'Menunggu Upload':
      case 'Belum dibayar':
      case 'Belum Bayar':
        return 'bg-amber-50 text-amber-800 border-amber-300';
      case 'Persiapan':
        return 'bg-sky-50 text-sky-800 border-sky-300';
      case 'Bentrok':
      case 'Dibatalkan':
      case 'Ditolak':
        return 'bg-rose-50 text-rose-800 border-rose-300 font-bold';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-300';
    }
  };

  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${getStyle()}`}>
      <span className="w-1.5 h-1.5 rounded-full mr-1.5 bg-current opacity-70" />
      {status}
    </span>
  );
}
