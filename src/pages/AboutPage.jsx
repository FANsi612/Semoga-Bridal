import React from 'react';
import { Sparkles, Heart, Shield, Users, Clock, Building } from 'lucide-react';

export default function AboutPage({ onNavigate }) {
  return (
    <div className="space-y-16 pb-20">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#0B1325] via-[#162A45] to-[#1B2D50] text-white p-8 sm:p-12 rounded-3xl shadow-xl border border-[#2B3B5C] space-y-3">
        <div className="flex items-center space-x-2 text-amber-300 text-xs uppercase font-bold tracking-widest">
          <Sparkles className="w-4 h-4" />
          <span>Profil Terverifikasi • Semoga Bridal</span>
        </div>
        <h1 className="font-serif text-3xl sm:text-5xl font-bold">
          Tentang Semoga Bridal
        </h1>
        <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
          Dedikasi tulus mendampingi momen sakral pernikahan dan perayaan keluarga di Kota Kupang sejak tahun 2000-an.
        </p>
      </div>

      {/* 1. Filosofi & Makna Nama */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-4">
          <span className="text-xs font-bold uppercase tracking-widest text-amber-700">
            Filosofi Identitas
          </span>
          <h2 className="font-serif text-3xl font-bold text-[#0B1325]">
            Makna di Balik Nama "Semoga"
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Nama <strong>“Semoga Bridal”</strong> dipilih karena memiliki makna harapan dan doa yang tulus agar usaha yang dibangun dapat senantiasa berkembang dengan baik, dikenal masyarakat luas, dan mampu membantu setiap keluarga memperoleh layanan pernikahan yang baik, anggun, dan terjangkau.
          </p>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Filosofi tersebut mencerminkan semangat pemilik usaha yang mengawali langkah dari modal sederhana, namun teguh memegang keyakinan untuk terus berkembang melalui kerja keras, kejujuran, dan sinergi tim yang solid.
          </p>
        </div>

        <div className="lg:col-span-5 bg-gradient-to-br from-[#FAF8F5] to-white p-8 rounded-3xl border border-[#EAE2D4] shadow-sm space-y-4">
          <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center text-amber-800">
            <Heart className="w-5 h-5" />
          </div>
          <h3 className="font-serif text-lg font-bold text-[#0B1325]">
            Prinsip Pelayanan Utama
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            "Memberikan kepastian rasa tenang bagi calon pengantin bahwa seluruh dekorasi, busana, tata rias, dan kebutuhan acara berada di tangan tim yang berpengalaman."
          </p>
        </div>
      </div>

      {/* 2. Jejak Langkah (Timeline Sejarah Terverifikasi) */}
      <div className="bg-white rounded-3xl p-8 sm:p-12 border border-[#EAE2D4] shadow-sm space-y-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-amber-700">
            Perjalanan Kami
          </span>
          <h2 className="font-serif text-3xl font-bold text-[#0B1325] mt-1">
            Sejarah & Pertumbuhan Usaha
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-xs">
          {/* 2000-an */}
          <div className="p-6 rounded-2xl bg-[#FAF8F5] border border-[#EAE2D4] space-y-3">
            <span className="font-serif text-2xl font-bold text-[#0B1325]">Tahun 2000-an</span>
            <h4 className="font-bold text-slate-800 text-sm">Salon Kecil Rumahan</h4>
            <p className="text-slate-600 leading-relaxed">
              Semoga Bridal berawal dari salon kecil mandiri yang dijalankan oleh pemilik usaha untuk melayani tata rias keluarga dan lingkungan sekitar di Kota Kupang.
            </p>
          </div>

          {/* 2017 */}
          <div className="p-6 rounded-2xl bg-[#FAF8F5] border border-[#EAE2D4] space-y-3">
            <span className="font-serif text-2xl font-bold text-[#0B1325]">Tahun 2017</span>
            <h4 className="font-bold text-slate-800 text-sm">Pembentukan Tim Tetap</h4>
            <p className="text-slate-600 leading-relaxed">
              Meningkatnya kepercayaan masyarakat mendorong Semoga Bridal membentuk tim kerja tetap, mencakup kerja sama profesional bersama dekorator, MUA, MC, dan fotografer.
            </p>
          </div>

          {/* Hari Ini */}
          <div className="p-6 rounded-2xl bg-[#FCF8EE] border border-amber-300 space-y-3">
            <span className="font-serif text-2xl font-bold text-amber-900">Masa Kini</span>
            <h4 className="font-bold text-slate-900 text-sm">Digitalisasi Katalog</h4>
            <p className="text-slate-700 leading-relaxed">
              Bekerja sama melalui proyek Kerja Praktik Ilmu Komputer Universitas Nusa Cendana (UNDANA) untuk menghadirkan Sistem Informasi Katalog Website yang mudah diakses masyarakat luas.
            </p>
          </div>
        </div>
      </div>

      {/* 3. Komitmen Operasional & Batasan Mutu */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
        <div className="p-6 rounded-3xl bg-[#0B1325] text-white border border-[#2B3B5C] space-y-3">
          <div className="flex items-center space-x-2 text-amber-300 font-bold">
            <Clock className="w-4 h-4" />
            <span>Kapasitas 1 Acara Per Hari</span>
          </div>
          <p className="text-slate-300 leading-relaxed">
            Demi menjaga ketepatan waktu make up subuh, kerapian panggung pelaminan, serta kesiapan gaun pengantin, Semoga Bridal menerapkan kebijakan kuota <strong>maksimal 1 acara per hari</strong>. Hal ini meminimalisasi bentrok jadwal dan kelalaian koordinasi.
          </p>
        </div>

        <div className="p-6 rounded-3xl bg-white border border-[#EAE2D4] space-y-3">
          <div className="flex items-center space-x-2 text-slate-900 font-bold">
            <Shield className="w-4 h-4 text-amber-600" />
            <span>Ketentuan Pelunasan H-3</span>
          </div>
          <p className="text-slate-600 leading-relaxed">
            Seluruh rincian biaya disepakati bersama dan diwajibkan melakukan pelunasan <strong>3 hari sebelum hari H (H-3)</strong> agar distribusi honorarium mitra vendor (MUA, dekor, fotografer, MC) dapat dicairkan tepat waktu sebelum pelaksanaan acara dimulai.
          </p>
        </div>
      </div>

    </div>
  );
}
