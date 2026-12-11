import React, { useState, useMemo } from 'react';
import {
  UserPlus,
  X,
  CheckCircle2,
  Link as LinkIcon,
  Copy,
  Phone,
  RefreshCw,
  AlertTriangle,
  PlusCircle,
} from 'lucide-react';
import {
  buildMagicLinkUrl,
  getPublicBaseUrl,
  setPublicBaseUrl,
  isLocalOriginUrl,
} from '../../utils/vendorMagicLink';

export const PRESET_VENDOR_CATEGORIES = [
  { value: 'MUA', label: 'Make Up Artist (MUA)' },
  { value: 'Dokumentasi', label: 'Fotografer & Dokumentasi (Foto/Video)' },
  { value: 'Catering', label: 'Catering / Rumah Makan' },
  { value: 'MC', label: 'Master of Ceremony (MC)' },
  { value: 'Dekorasi', label: 'Dekorasi Acara' },
  { value: 'Kebersihan', label: 'Kebersihan' },
  { value: 'Keamanan', label: 'Keamanan' },
  { value: 'Rental Mobil', label: 'Rental Mobil / Transportasi' },
  { value: 'Sound System', label: 'Sound System & Hiburan' },
];

const CUSTOM_CATEGORY_VALUE = '__custom__';

const INITIAL_FORM = {
  vendorName: '',
  categorySelect: 'MUA',
  customCategory: '',
  phone: '',
  email: '',
  password: '',
  defaultFee: '',
  isReplacement: false,
  rekeningInfo: '',
};

/**
 * Modal fleksibel untuk mendaftarkan vendor/mitra baru (dapat dipakai di Admin maupun Portal Vendor).
 * Mendukung pemilihan kategori yang sudah ada maupun pengisian kategori baru secara bebas
 * (mis. Kebersihan, Keamanan, Rental Mobil, dll.) serta menghasilkan Magic Link lintas perangkat.
 */
export default function AddVendorModal({
  isOpen,
  onClose,
  vendors = [],
  createVendorAccount,
  showToast,
  titleLabel = 'Daftarkan Akun Mitra Vendor Baru',
  subtitleLabel = 'Provisi Akun Mitra Vendor',
}) {
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdResult, setCreatedResult] = useState(null);
  const [publicDomainInput, setPublicDomainInput] = useState(() => getPublicBaseUrl());

  // Gabungkan kategori preset dengan kategori kustom yang sudah ada pada daftar vendor
  const categoryOptions = useMemo(() => {
    const map = new Map();
    PRESET_VENDOR_CATEGORIES.forEach((opt) => map.set(opt.value.toLowerCase(), opt));
    (vendors || []).forEach((v) => {
      const cat = v?.jenisLayanan?.trim();
      if (cat && !map.has(cat.toLowerCase())) {
        map.set(cat.toLowerCase(), { value: cat, label: cat });
      }
    });
    return Array.from(map.values());
  }, [vendors]);

  if (!isOpen) return null;

  const isCustomMode = formData.categorySelect === CUSTOM_CATEGORY_VALUE;
  const resolvedCategory = (isCustomMode ? formData.customCategory : formData.categorySelect).trim();

  const handleClose = () => {
    setCreatedResult(null);
    setFormData(INITIAL_FORM);
    if (onClose) onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!resolvedCategory) {
      if (showToast) showToast('Kategori / tipe vendor wajib diisi.', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await createVendorAccount({
        vendorName: formData.vendorName,
        category: resolvedCategory,
        phone: formData.phone,
        email: formData.email,
        password: formData.password,
        defaultFee: Number(formData.defaultFee || 0),
        isReplacement: Boolean(formData.isReplacement),
        rekeningInfo: formData.rekeningInfo,
      });
      setCreatedResult(res);
    } catch {
      // Toast error sudah ditangani context/service
    } finally {
      setIsSubmitting(false);
    }
  };

  const shareableLink = createdResult?.accessToken
    ? buildMagicLinkUrl(createdResult.accessToken)
    : createdResult?.specialLink || '';

  const isLocalShareLink = isLocalOriginUrl(shareableLink);

  const handleApplyPublicDomain = () => {
    const saved = setPublicBaseUrl(publicDomainInput);
    setPublicDomainInput(saved || getPublicBaseUrl());
    if (showToast) {
      showToast(
        saved
          ? `Domain publik tautan diatur ke ${saved}`
          : 'Domain publik direset ke domain aktif saat ini.',
        'success'
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 sm:p-8 border border-[#EAE2D4] space-y-5 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EAE2D4] pb-4">
          <div>
            <div className="flex items-center space-x-2 text-amber-700 text-[10px] uppercase font-bold tracking-widest mb-1">
              <UserPlus className="w-3.5 h-3.5 text-amber-600" />
              <span>{subtitleLabel}</span>
            </div>
            <h3 className="text-lg font-serif font-bold text-slate-900">
              {createdResult ? 'Mitra Vendor Berhasil Didaftarkan' : titleLabel}
            </h3>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="w-8 h-8 rounded-full bg-slate-100 text-slate-400 hover:text-slate-600 flex items-center justify-center transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {createdResult ? (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-2">
              <div className="flex items-center space-x-2 font-bold text-emerald-950">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Data Vendor &amp; Link Akses Siap Digunakan</span>
              </div>
              <p className="text-[11px] text-emerald-800 leading-relaxed">
                Mitra <strong>{createdResult.vendor.nama}</strong> telah terdaftar pada kategori{' '}
                <strong>{createdResult.vendor.jenisLayanan}</strong> ({createdResult.vendor.tier}).
              </p>
            </div>

            {isLocalShareLink && (
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-xs text-amber-900 space-y-2">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <span className="font-bold block">Sedang Berjalan di Localhost</span>
                    <p className="text-[11px] text-amber-800 leading-relaxed">
                      Link <code className="bg-amber-100 px-1 rounded">localhost</code> hanya dapat dibuka di perangkat ini.
                      Jika ingin dibagikan ke perangkat lain, buka web melalui domain online (hosting) atau isi URL domain publik Anda di bawah:
                    </p>
                  </div>
                </div>
                <div className="flex gap-2 pt-1">
                  <input
                    type="url"
                    placeholder="https://domain-website-anda.com"
                    value={publicDomainInput}
                    onChange={(e) => setPublicDomainInput(e.target.value)}
                    className="flex-1 px-3 py-1.5 rounded-xl border border-amber-300 bg-white text-[11px] text-slate-800 focus:outline-none focus:border-amber-500"
                  />
                  <button
                    type="button"
                    onClick={handleApplyPublicDomain}
                    className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold shrink-0"
                  >
                    Terapkan
                  </button>
                </div>
              </div>
            )}

            <div className="p-4 bg-[#FAF8F5] rounded-2xl border border-[#EAE2D4] text-xs space-y-2">
              <div className="font-bold text-slate-800 flex items-center space-x-1.5">
                <LinkIcon className="w-3.5 h-3.5 text-amber-600" />
                <span>Tautan Akses Portal Vendor (Langsung Buka Tanpa Login):</span>
              </div>
              <div className="p-2.5 bg-white rounded-xl border border-slate-200 font-mono text-[11px] text-slate-700 break-all select-all">
                {shareableLink}
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(shareableLink);
                    if (showToast) showToast('Tautan akses vendor berhasil disalin!', 'success');
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs flex items-center space-x-1.5 transition shadow"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin Tautan Akses</span>
                </button>
                {createdResult.vendor.kontak && (
                  <a
                    href={`https://api.whatsapp.com/send?phone=${createdResult.vendor.kontak.replace(/[^0-9]/g, '')}&text=${encodeURIComponent(
                      `Halo ${createdResult.vendor.nama}, berikut tautan akses khusus Anda ke Portal Vendor Semoga Bridal:\n\n${shareableLink}\n\nEmail: ${createdResult.vendor.email}`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center space-x-1.5 transition shadow"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Kirim via WhatsApp</span>
                  </a>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-[#EAE2D4] flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => {
                  setCreatedResult(null);
                  setFormData(INITIAL_FORM);
                }}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-100"
              >
                Tambah Vendor Lainnya
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="px-5 py-2 rounded-xl bg-slate-900 text-amber-300 text-xs font-bold hover:bg-slate-800"
              >
                Selesai
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Nama Studio / Vendor *
              </label>
              <input
                type="text"
                required
                placeholder="misal: Rias Mutiara / Rental Jaya Kupang"
                value={formData.vendorName}
                onChange={(e) => setFormData({ ...formData, vendorName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-amber-500 bg-[#FAF8F5]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Kategori / Tipe Vendor *
                </label>
                <select
                  value={formData.categorySelect}
                  onChange={(e) => setFormData({ ...formData, categorySelect: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-amber-500 bg-[#FAF8F5] font-semibold"
                >
                  {categoryOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                  <option value={CUSTOM_CATEGORY_VALUE}>+ Tambah Tipe Vendor Baru...</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nomor WhatsApp *
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  required
                  placeholder="0812xxxxxxxx"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value.replace(/\D/g, '') })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-amber-500 bg-[#FAF8F5]"
                />
              </div>
            </div>

            {isCustomMode ? (
              <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-2">
                <label className="block font-bold text-amber-950">
                  Nama Tipe / Kategori Vendor Baru *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Kebersihan, Keamanan, Rental Mobil, Florist..."
                  value={formData.customCategory}
                  onChange={(e) => setFormData({ ...formData, customCategory: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-amber-300 text-xs focus:outline-none focus:border-amber-500 bg-white"
                />
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {['Kebersihan', 'Keamanan', 'Rental Mobil', 'Lighting', 'Tenda'].map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => setFormData({ ...formData, customCategory: suggestion })}
                      className="px-2 py-0.5 rounded-lg bg-white border border-amber-200 hover:bg-amber-100 text-[10px] font-semibold text-amber-900"
                    >
                      + {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
                <span>Kategori belum ada di daftar?</span>
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, categorySelect: CUSTOM_CATEGORY_VALUE })}
                  className="inline-flex items-center space-x-1 text-amber-700 hover:text-amber-800 font-bold"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Isi Kategori Baru</span>
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Email Akun / Kontak *
                </label>
                <input
                  type="email"
                  required
                  placeholder="vendor@semogabridal.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-amber-500 bg-[#FAF8F5]"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Kata Sandi Akun <span className="text-slate-400 font-normal">(Opsional)</span>
                </label>
                <input
                  type="password"
                  minLength={6}
                  placeholder="Min 6 karakter / pakai Magic Link"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-amber-500 bg-[#FAF8F5]"
                />
              </div>
            </div>

            <div className="p-3.5 bg-[#FAF8F5] rounded-2xl border border-[#EAE2D4] space-y-2">
              <span className="block font-bold text-slate-800">Tipe Kemitraan:</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <label
                  className={`p-2.5 rounded-xl border flex items-start space-x-2 cursor-pointer transition ${
                    !formData.isReplacement ? 'bg-emerald-50 border-emerald-300' : 'bg-white border-slate-200'
                  }`}
                >
                  <input
                    type="radio"
                    name="tipeMitra"
                    checked={!formData.isReplacement}
                    onChange={() => setFormData({ ...formData, isReplacement: false })}
                    className="mt-0.5 text-emerald-600 focus:ring-emerald-500"
                  />
                  <div>
                    <span className="font-bold text-slate-900 block">Mitra Utama</span>
                    <span className="text-[10px] text-slate-500">Diprioritaskan sebagai pilihan utama</span>
                  </div>
                </label>

                <label
                  className={`p-2.5 rounded-xl border flex items-start space-x-2 cursor-pointer transition ${
                    formData.isReplacement ? 'bg-sky-50 border-sky-300' : 'bg-white border-slate-200'
                  }`}
                >
                  <input
                    type="radio"
                    name="tipeMitra"
                    checked={formData.isReplacement}
                    onChange={() => setFormData({ ...formData, isReplacement: true })}
                    className="mt-0.5 text-sky-600 focus:ring-sky-500"
                  />
                  <div>
                    <span className="font-bold text-slate-900 block">Mitra Cadangan / Pengganti</span>
                    <span className="text-[10px] text-slate-500">Dipilih sebagai opsi pengganti/cadangan</span>
                  </div>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Honor Standar / Default Fee (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  placeholder="misal: 1500000"
                  value={formData.defaultFee}
                  onChange={(e) => setFormData({ ...formData, defaultFee: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-amber-500 bg-[#FAF8F5]"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Info Rekening Bank <span className="text-slate-400 font-normal">(Opsional)</span>
                </label>
                <input
                  type="text"
                  placeholder="BCA 123456 a.n Nama"
                  value={formData.rekeningInfo}
                  onChange={(e) => setFormData({ ...formData, rekeningInfo: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-amber-500 bg-[#FAF8F5]"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-[#EAE2D4] flex justify-end space-x-2">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-100"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-md transition flex items-center space-x-1.5 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Simpan &amp; Buat Link Akses</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
