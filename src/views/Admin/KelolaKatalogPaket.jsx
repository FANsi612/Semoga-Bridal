/**
 * KelolaKatalogPaket.jsx — UC-06 KELOLA KATALOG & PAKET
 *
 * Activity Diagram swimlanes: Admin | Sistem
 * Nodes implemented:
 *   ● → Membuka halaman → <<decisionInput>> Memilih Objek yang dikelola [Paket|Layanan]
 *   [Paket]  → Memilih tindakan → <<decisionInput>> Jenis tindakan [Tambah|Ubah|Nonaktif]
 *   [Layanan]→ Memilih tindakan → <<decisionInput>> Jenis tindakan [Tambah|Ubah|Nonaktif]
 *   Validation loop: <<decisionInput>> Data lengkap & harga valid? [Ya|Tidak]
 *     [Tidak] → "Harga Tidak Valid" banner + tandai field kosong → Melengkapi data
 *     [Ya]    → Menyimpan ke katalog → Memperbarui tampilan halaman booking pelanggan → ●
 *   Nonaktif path: Konfirmasi → Sistem mengubah status → Memperbarui tampilan → ●
 */

import React, { useState } from 'react';
import { useBridal } from '../../context/BridalContext';
import {
  Layers,
  Package,
  Wrench,
  Plus,
  Edit2,
  EyeOff,
  CheckCircle,
  XCircle,
  AlertTriangle,
  ChevronRight,
  ArrowLeft,
  Upload,
} from 'lucide-react';

// ── Validation Decision Node ───────────────────────────────────────────────
// <<decisionInput>> Data lengkap & harga valid?
// Returns: {} = [Ya branch], {field: msg} = [Tidak branch]
function validateForm(formData, type) {
  const errors = {};
  if (!formData.nama?.trim()) errors.nama = 'Wajib diisi';
  if (type === 'paket') {
    if (!formData.jenisAcara) errors.jenisAcara = 'Wajib dipilih';
    if (!formData.hargaDasar || Number(formData.hargaDasar) <= 0)
      errors.hargaDasar = 'Harga tidak valid';
  }
  if (type === 'layanan') {
    if (!formData.hargaSatuan || Number(formData.hargaSatuan) <= 0)
      errors.hargaSatuan = 'Harga tidak valid';
  }
  return errors; // empty → [Ya], non-empty → [Tidak]
}

const KATEGORI_OPTIONS = [
  'MUA', 'Gaun', 'Jas', 'Dekorasi', 'Dokumentasi', 'Catering', 'Hiburan', 'Lainnya',
];

const INPUT_CLS = (err) =>
  `w-full px-3.5 py-2.5 rounded-xl border text-slate-800 text-xs focus:outline-none focus:ring-2 transition ${
    err
      ? 'border-rose-400 bg-rose-50 focus:ring-rose-300'
      : 'border-slate-300 bg-white focus:ring-amber-400'
  }`;

export default function KelolaKatalogPaket({ initialObjek = null, initialTindakan = null }) {
  const {
    paketWedding,
    nonWeddingPackages = [],
    katalogLayanan,
    addPaket,
    updatePaket,
    updateNonWeddingPackage,
    addCatalogItem,
    updateCatalogItem,
    togglePackageStatus,
    toggleCatalogItem,
    showToast,
  } = useBridal();

  // ── UC-06 Node: <<decisionInput>> Memilih Objek yang dikelola ─────────────
  const [selectedObjek, setSelectedObjek] = useState(initialObjek); // 'paket' | 'layanan'
  // ── UC-06 Node: <<decisionInput>> Jenis tindakan ──────────────────────────
  const [selectedTindakan, setSelectedTindakan] = useState(initialTindakan); // 'tambah'|'ubah'|'nonaktif'

  React.useEffect(() => {
    if (initialObjek) setSelectedObjek(initialObjek);
    if (initialTindakan) setSelectedTindakan(initialTindakan);
  }, [initialObjek, initialTindakan]);

  // Form state (Tambah/Ubah)
  const [formData, setFormData] = useState({});
  // Validation [Tidak] branch: field-level errors + global banner
  const [formErrors, setFormErrors] = useState({});
  const [showHargaTidakValid, setShowHargaTidakValid] = useState(false);

  // For [Ubah] — which item is selected to edit
  const [selectedItemId, setSelectedItemId] = useState(null);

  // For [Nonaktif] — confirmation modal item
  const [confirmNonaktifItem, setConfirmNonaktifItem] = useState(null);

  const [isSaving, setIsSaving] = useState(false);

  // ── Helpers ───────────────────────────────────────────────────────────────
  const resetFlow = () => {
    setSelectedObjek(null);
    setSelectedTindakan(null);
    setFormData({});
    setFormErrors({});
    setShowHargaTidakValid(false);
    setSelectedItemId(null);
    setConfirmNonaktifItem(null);
  };

  const goBackToTindakan = () => {
    setSelectedTindakan(null);
    setFormData({});
    setFormErrors({});
    setShowHargaTidakValid(false);
    setSelectedItemId(null);
  };

  const handleField = (key, value) => {
    setFormData(prev => ({ ...prev, [key]: value }));
    // Clear individual error on change
    if (formErrors[key]) {
      setFormErrors(prev => { const e = { ...prev }; delete e[key]; return e; });
      if (Object.keys(formErrors).length <= 1) setShowHargaTidakValid(false);
    }
  };

  // For komponen layanan checklist (Tambah/Ubah Paket)
  const toggleKomponen = (itemId) => {
    const current = formData.komponenLayanan || [];
    const next = current.includes(itemId)
      ? current.filter(k => k !== itemId)
      : [...current, itemId];
    handleField('komponenLayanan', next);
  };

  // ── Populate form for [Ubah] ──────────────────────────────────────────────
  const handleSelectForUbah = (item, type) => {
    setSelectedItemId(item.id);
    if (type === 'paket') {
      const isNonWedding = nonWeddingPackages.some(nw => nw.id === item.id);
      setFormData({
        nama:            item.nama,
        jenisAcara:      item.jenisAcara || (isNonWedding ? 'Non-Wedding' : 'Wedding'),
        hargaDasar:      String(item.hargaDasar),
        tagline:         item.tagline || item.deskripsi || '',
        komponenLayanan: item.komponenLayanan || [],
        isNonWedding,
      });
    } else {
      setFormData({
        nama:           item.nama,
        kategori:       item.kategori || 'MUA',
        hargaSatuan:    String(item.hargaSatuan),
        deskripsi:      item.deskripsi || '',
        bundelKomponen: item.fasilitas ? item.fasilitas.join(', ') : (item.bundelKomponen || ''),
        foto:           item.foto || '',
      });
    }
    setFormErrors({});
    setShowHargaTidakValid(false);
  };

  // ── Submit handler (Tambah + Ubah) ────────────────────────────────────────
  const handleSubmit = async (type) => {
    // Validation Decision Node: <<decisionInput>> Data lengkap & harga valid?
    const errors = validateForm(formData, type);
    if (Object.keys(errors).length > 0) {
      // [Tidak] branch: tampilkan pesan "Harga Tidak Valid" + tandai field kosong
      setFormErrors(errors);
      setShowHargaTidakValid(true);
      return;
    }
    // [Ya] branch: menyimpan perubahan ke katalog
    setShowHargaTidakValid(false);
    setFormErrors({});
    setIsSaving(true);
    try {
      if (type === 'paket') {
        if (selectedTindakan === 'tambah') {
          await addPaket({
            nama:            formData.nama.trim(),
            jenisAcara:      formData.jenisAcara,
            hargaDasar:      Number(formData.hargaDasar),
            tagline:         formData.tagline?.trim() || '',
            komponenLayanan: formData.komponenLayanan || [],
          });
        } else if (formData.isNonWedding && updateNonWeddingPackage) {
          await updateNonWeddingPackage(selectedItemId, {
            nama:       formData.nama.trim(),
            hargaDasar: Number(formData.hargaDasar),
            deskripsi:  formData.tagline?.trim(),
          });
        } else {
          await updatePaket(selectedItemId, {
            nama:            formData.nama.trim(),
            jenisAcara:      formData.jenisAcara,
            hargaDasar:      Number(formData.hargaDasar),
            tagline:         formData.tagline?.trim(),
            komponenLayanan: formData.komponenLayanan || [],
          });
        }
      } else {
        const fasilitasArray = formData.bundelKomponen
          ? formData.bundelKomponen.split(',').map(s => s.trim()).filter(Boolean)
          : [];
        const payload = {
          nama:           formData.nama.trim(),
          kategori:       formData.kategori || 'MUA',
          hargaSatuan:    Number(formData.hargaSatuan),
          deskripsi:      formData.deskripsi?.trim() || '',
          bundelKomponen: formData.bundelKomponen?.trim() || '',
          fasilitas:      fasilitasArray,
          foto:           formData.foto || '',
        };
        if (selectedTindakan === 'tambah') {
          await addCatalogItem(payload);
        } else {
          await updateCatalogItem(selectedItemId, payload);
        }
      }
      // Memperbarui tampilan halaman booking pelanggan (via React context state) → ●
      setFormData({});
      setSelectedItemId(null);
      setSelectedTindakan(null);
    } finally {
      setIsSaving(false);
    }
  };

  // ── Nonaktif confirmation handler ─────────────────────────────────────────
  const handleKonfirmasiNonaktif = async (type) => {
    if (!confirmNonaktifItem) return;
    setIsSaving(true);
    try {
      if (type === 'paket') {
        // Sistem: Mengubah status paket menjadi Nonaktif
        await togglePackageStatus(confirmNonaktifItem.id);
        showToast(
          `Status paket "${confirmNonaktifItem.nama}" diubah. Tampilan halaman booking telah diperbarui!`,
          'info'
        );
      } else {
        // Sistem: Mengubah status item menjadi Nonaktif
        await toggleCatalogItem(confirmNonaktifItem.id);
        showToast(
          `Status layanan "${confirmNonaktifItem.nama}" diubah. Tampilan halaman booking telah diperbarui!`,
          'info'
        );
      }
      // Memperbarui tampilan halaman booking → ●
      setConfirmNonaktifItem(null);
      setSelectedTindakan(null);
    } finally {
      setIsSaving(false);
    }
  };

  // ── Derived data ──────────────────────────────────────────────────────────
  const aktifLayanan = katalogLayanan.filter(i => i.aktif);
  const selectedPaket = paketWedding.find(p => p.id === selectedItemId) || nonWeddingPackages.find(p => p.id === selectedItemId);
  const selectedLayanan = katalogLayanan.find(i => i.id === selectedItemId);

  // ── Render: Object Selector ───────────────────────────────────────────────
  const renderObjectSelector = () => (
    <div className="space-y-6 animate-fade-in">
      <div className="text-center space-y-1 mb-2">
        <p className="text-xs text-slate-500 font-medium tracking-wide uppercase">
          Pilih Objek Katalog
        </p>
        <p className="text-sm text-slate-600">Pilih kategori yang ingin dikelola:</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        {/* Paket branch */}
        <button
          type="button"
          onClick={() => setSelectedObjek('paket')}
          className="group flex flex-col items-center gap-4 p-6 sm:p-8 rounded-3xl border-2 border-dashed border-[#D8B26E] bg-gradient-to-br from-amber-50 to-white hover:border-amber-500 hover:shadow-lg transition-all w-full"
        >
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-[#D8B26E] to-[#C8A23A] flex items-center justify-center shadow-md group-hover:scale-105 transition-transform shrink-0">
            <Package size={28} className="text-white" />
          </div>
          <div className="text-center">
            <p className="font-serif font-bold text-slate-900 text-base sm:text-lg">Paket Acara</p>
            <p className="text-xs text-slate-500 mt-1">Tambah, ubah harga, atau nonaktifkan paket pernikahan &amp; non-wedding</p>
          </div>
          <ChevronRight size={16} className="text-amber-500 group-hover:translate-x-1 transition-transform" />
        </button>

        {/* Layanan branch */}
        <button
          type="button"
          onClick={() => setSelectedObjek('layanan')}
          className="group flex flex-col items-center gap-4 p-6 sm:p-8 rounded-3xl border-2 border-dashed border-slate-300 bg-gradient-to-br from-slate-50 to-white hover:border-slate-500 hover:shadow-lg transition-all w-full"
        >
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-slate-600 to-slate-800 flex items-center justify-center shadow-md group-hover:scale-105 transition-transform shrink-0">
            <Wrench size={28} className="text-white" />
          </div>
          <div className="text-center">
            <p className="font-serif font-bold text-slate-900 text-base sm:text-lg">Komponen Layanan</p>
            <p className="text-xs text-slate-500 mt-1">Tambah, ubah harga, atau nonaktifkan item kustomisasi layanan</p>
          </div>
          <ChevronRight size={16} className="text-slate-400 group-hover:translate-x-1 transition-transform" />
        </button>
      </div>
    </div>
  );

  // ── Render: Tindakan Selector ─────────────────────────────────────────────
  const renderTindakanSelector = (type) => (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center gap-3 mb-2">
        <button onClick={resetFlow} className="p-2 rounded-xl hover:bg-slate-100 transition">
          <ArrowLeft size={16} className="text-slate-500" />
        </button>
        <div>
          <p className="text-xs text-slate-500 font-medium tracking-wide uppercase">
            Pilih Tindakan Pengelolaan
          </p>
          <p className="text-sm font-bold text-slate-800">
            Kategori: {type === 'paket' ? '📦 Paket Acara' : '🔧 Komponen Layanan'} — pilih jenis tindakan:
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { key: 'tambah', label: 'Tambah Baru', desc: 'Buat item baru', icon: Plus, color: 'emerald' },
          { key: 'ubah',   label: 'Ubah / Edit Harga', desc: 'Edit detail & harga item', icon: Edit2, color: 'amber' },
          { key: 'nonaktif', label: 'Nonaktifkan', desc: 'Atur status aktif/nonaktif', icon: EyeOff, color: 'rose' },
        ].map(({ key, label, desc, icon: Icon, color }) => (
          <button
            key={key}
            type="button"
            onClick={() => setSelectedTindakan(key)}
            className={`flex flex-col items-center gap-3 p-6 rounded-2xl border-2 transition-all hover:shadow-md
              ${color === 'emerald' ? 'border-emerald-200 hover:border-emerald-400 bg-emerald-50' :
                color === 'amber'   ? 'border-amber-200 hover:border-amber-400 bg-amber-50' :
                                      'border-rose-200 hover:border-rose-400 bg-rose-50'}
            `}
          >
            <Icon size={22} className={
              color === 'emerald' ? 'text-emerald-600' :
              color === 'amber'   ? 'text-amber-600' :
                                    'text-rose-600'
            } />
            <div className="text-center">
              <p className="font-bold text-slate-800 text-sm">{label}</p>
              <p className="text-[11px] text-slate-500">{desc}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );

  // ── Render: Validation Banner ([Tidak] branch) ────────────────────────────
  // Sistem: Tampilkan pesan "Harga Tidak Valid" + Tandai field kosong
  const renderValidationBanner = () => showHargaTidakValid && (
    <div className="flex items-start gap-3 p-4 rounded-2xl bg-rose-50 border border-rose-300 text-rose-800 text-xs animate-fade-in shadow-sm">
      <AlertTriangle size={18} className="mt-0.5 shrink-0 text-rose-600" />
      <div>
        <p className="font-extrabold text-sm text-rose-900">
          Pesan Sistem: "Harga Tidak Valid"
        </p>
        <p className="text-rose-700 mt-0.5">
          Data belum lengkap atau harga tidak valid. Harap lengkapi field yang ditandai merah:
        </p>
        <ul className="mt-1.5 list-disc ml-4 space-y-0.5 font-semibold text-rose-800">
          {Object.entries(formErrors).map(([k, v]) => (
            <li key={k}>
              <span className="capitalize">{k === 'nama' ? 'Nama Item' : k === 'jenisAcara' ? 'Jenis Acara' : k === 'hargaDasar' || k === 'hargaSatuan' ? 'Nominal Harga' : k}</span>: {v}
            </li>
          ))}
        </ul>
        <p className="text-[10px] text-rose-500 mt-1 italic">
          Admin: Silakan melengkapi data yang kurang di form bawah ini.
        </p>
      </div>
    </div>
  );

  // ── Render: Form Tambah/Ubah PAKET ───────────────────────────────────────
  const renderFormPaket = () => {
    const isUbah = selectedTindakan === 'ubah';
    return (
      <div className="space-y-5 animate-fade-in">
        <div className="flex items-center gap-3 mb-1">
          <button onClick={goBackToTindakan} className="p-2 rounded-xl hover:bg-slate-100 transition">
            <ArrowLeft size={16} className="text-slate-500" />
          </button>
          <div>
            <p className="text-xs text-slate-500 uppercase font-medium tracking-wide">
              {isUbah ? 'Edit nama, harga, atau komponen paket' : 'Isi nama paket, jenis acara, komponen layanan, dan harga dasar'}
            </p>
            <p className="text-sm font-bold text-slate-800">
              {isUbah ? `✏️ Ubah Paket ${selectedPaket ? `: "${selectedPaket.nama}"` : ''}` : '➕ Tambah Paket Baru'}
            </p>
          </div>
        </div>

        {/* [Ubah] — select paket first */}
        {isUbah && !selectedItemId && (
          <div className="space-y-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-700">
                Pilih Paket Pernikahan yang akan diubah:
              </p>
              <div className="space-y-2">
                {paketWedding.map(pkg => (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => handleSelectForUbah(pkg, 'paket')}
                    className="w-full text-left flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 sm:p-4 rounded-2xl border border-slate-200 hover:border-amber-400 hover:bg-amber-50 transition text-sm"
                  >
                    <div>
                      <span className="font-bold text-slate-900">{pkg.nama}</span>
                      <span className="block sm:inline sm:ml-2 text-slate-500 text-xs">
                        Rp {pkg.hargaDasar.toLocaleString('id-ID')}
                      </span>
                    </div>
                    <span className={`self-start sm:self-auto text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${pkg.statusTersedia ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-500'}`}>
                      {pkg.statusTersedia ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {nonWeddingPackages.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-700">
                  Pilih Paket Non-Wedding yang akan diubah:
                </p>
                <div className="space-y-2">
                  {nonWeddingPackages.map(pkg => (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => handleSelectForUbah(pkg, 'paket')}
                      className="w-full text-left flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 sm:p-4 rounded-2xl border border-slate-200 hover:border-amber-400 hover:bg-amber-50 transition text-sm"
                    >
                      <div>
                        <span className="font-bold text-slate-900">{pkg.nama}</span>
                        <span className="block sm:inline sm:ml-2 text-slate-500 text-xs">
                          Rp {Number(pkg.hargaDasar || 0).toLocaleString('id-ID')}
                        </span>
                      </div>
                      <span className="self-start sm:self-auto text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 bg-amber-100 text-amber-800">
                        Non-Wedding
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Form fields (shown after item is selected for Ubah, or always for Tambah) */}
        {(selectedTindakan === 'tambah' || selectedItemId) && (
          <div className="space-y-4">
            {renderValidationBanner()}

            {/* Nama Paket */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Paket <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={formData.nama || ''}
                onChange={e => handleField('nama', e.target.value)}
                placeholder="Contoh: Paket Platinum Premium"
                className={INPUT_CLS(formErrors.nama)}
              />
              {formErrors.nama && <p className="text-rose-500 text-[10px] mt-1">{formErrors.nama}</p>}
            </div>

            {/* Jenis Acara */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Jenis Acara <span className="text-rose-500">*</span>
              </label>
              <select
                value={formData.jenisAcara || 'Wedding'}
                onChange={e => handleField('jenisAcara', e.target.value)}
                className={INPUT_CLS(formErrors.jenisAcara)}
              >
                <option value="Wedding">Wedding</option>
                <option value="Non-Wedding">Non-Wedding</option>
              </select>
              {formErrors.jenisAcara && <p className="text-rose-500 text-[10px] mt-1">{formErrors.jenisAcara}</p>}
            </div>

            {/* Harga Dasar */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Harga Dasar (Rp) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min="0"
                value={formData.hargaDasar || ''}
                onChange={e => handleField('hargaDasar', e.target.value)}
                placeholder="Contoh: 25000000"
                className={INPUT_CLS(formErrors.hargaDasar)}
              />
              {formErrors.hargaDasar && <p className="text-rose-500 text-[10px] mt-1">{formErrors.hargaDasar}</p>}
            </div>

            {/* Tagline */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tagline / Deskripsi Singkat
              </label>
              <input
                type="text"
                value={formData.tagline || ''}
                onChange={e => handleField('tagline', e.target.value)}
                placeholder="Contoh: Paket lengkap untuk hari istimewa Anda"
                className={INPUT_CLS(false)}
              />
            </div>

            {/* Komponen Layanan */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Komponen Layanan (checklist dari katalog aktif)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                {aktifLayanan.map(item => {
                  const checked = (formData.komponenLayanan || []).includes(item.id);
                  return (
                    <label
                      key={item.id}
                      className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer transition text-xs ${
                        checked ? 'border-amber-400 bg-amber-50' : 'border-slate-200 hover:border-amber-300'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleKomponen(item.id)}
                        className="accent-amber-500"
                      />
                      <span className="text-slate-700 font-medium leading-tight">{item.nama}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Submit */}
            <button
              type="button"
              onClick={() => handleSubmit('paket')}
              disabled={isSaving}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] font-extrabold text-xs shadow-md hover:brightness-105 transition disabled:opacity-60 mt-1"
            >
              {isSaving ? 'Menyimpan...' : (isUbah ? '✓ Simpan Perubahan Paket' : '✓ Simpan Paket Baru')}
            </button>
          </div>
        )}
      </div>
    );
  };

  // ── Render: Form Tambah/Ubah LAYANAN ─────────────────────────────────────
  const renderFormLayanan = () => {
    const isUbah = selectedTindakan === 'ubah';
    return (
      <div className="space-y-5 animate-fade-in">
        <div className="flex items-center gap-3 mb-1">
          <button onClick={goBackToTindakan} className="p-2 rounded-xl hover:bg-slate-100 transition">
            <ArrowLeft size={16} className="text-slate-500" />
          </button>
          <div>
            <p className="text-xs text-slate-500 uppercase font-medium tracking-wide">
              {isUbah
                ? 'Edit nama, harga satuan, deskripsi atau komponen layanan'
                : 'Isi nama layanan, harga satuan, deskripsi, dan bundel komponen baru'}
            </p>
            <p className="text-sm font-bold text-slate-800">
              {isUbah ? `✏️ Ubah Layanan ${selectedLayanan ? `: "${selectedLayanan.nama}"` : ''}` : '➕ Tambah Layanan Baru'}
            </p>
          </div>
        </div>

        {/* [Ubah] — select layanan first */}
        {isUbah && !selectedItemId && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700">
              Pilih komponen layanan yang akan diubah:
            </p>
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {katalogLayanan.map(item => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectForUbah(item, 'layanan')}
                  className="w-full text-left flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 sm:p-4 rounded-2xl border border-slate-200 hover:border-amber-400 hover:bg-amber-50 transition text-sm"
                >
                  <div>
                    <span className="font-bold text-slate-900">{item.nama}</span>
                    <span className="ml-1.5 text-slate-400 text-[10px] px-1.5 py-0.5 bg-slate-100 rounded-full">{item.kategori}</span>
                    <span className="block sm:inline sm:ml-2 text-slate-500 text-xs">
                      Rp {item.hargaSatuan.toLocaleString('id-ID')}
                    </span>
                  </div>
                  <span className={`self-start sm:self-auto text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${item.aktif ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                    {item.aktif ? 'Aktif' : 'Nonaktif'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Form fields */}
        {(selectedTindakan === 'tambah' || selectedItemId) && (
          <div className="space-y-4">
            {renderValidationBanner()}

            {/* Nama Layanan */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Layanan <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={formData.nama || ''}
                onChange={e => handleField('nama', e.target.value)}
                placeholder="MUA, Gaun, Fotografer, dll"
                className={INPUT_CLS(formErrors.nama)}
              />
              {formErrors.nama && <p className="text-rose-500 text-[10px] mt-1">{formErrors.nama}</p>}
            </div>

            {/* Kategori */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kategori Layanan
              </label>
              <select
                value={formData.kategori || 'MUA'}
                onChange={e => handleField('kategori', e.target.value)}
                className={INPUT_CLS(false)}
              >
                {KATEGORI_OPTIONS.map(k => (
                  <option key={k} value={k}>{k}</option>
                ))}
              </select>
            </div>

            {/* Harga Satuan */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Harga Satuan (Rp) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min="0"
                value={formData.hargaSatuan || ''}
                onChange={e => handleField('hargaSatuan', e.target.value)}
                placeholder="Contoh: 1500000"
                className={INPUT_CLS(formErrors.hargaSatuan)}
              />
              {formErrors.hargaSatuan && <p className="text-rose-500 text-[10px] mt-1">{formErrors.hargaSatuan}</p>}
            </div>

            {/* Deskripsi */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Deskripsi Layanan
              </label>
              <textarea
                rows={3}
                value={formData.deskripsi || ''}
                onChange={e => handleField('deskripsi', e.target.value)}
                placeholder="Deskripsi singkat spesifikasi layanan ini..."
                className={INPUT_CLS(false) + ' resize-none'}
              />
            </div>

            {/* Bundel Komponen Baru */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Bundel Komponen Layanan (opsional)
              </label>
              <input
                type="text"
                value={formData.bundelKomponen || ''}
                onChange={e => handleField('bundelKomponen', e.target.value)}
                placeholder="Contoh: Gaun Utama, Aksesoris Mahkota, Sarung Tangan, Veil (pisahkan dengan koma)"
                className={INPUT_CLS(false)}
              />
              <p className="text-[10px] text-slate-400 mt-1">
                Rincian fasilitas atau item bundel komponen yang termasuk dalam layanan ini.
              </p>
            </div>

            {/* Upload Foto Layanan */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Upload Foto Layanan (opsional)
              </label>
              <div className="space-y-2">
                <label className="flex items-center gap-3 p-3 rounded-xl border-2 border-dashed border-slate-300 hover:border-amber-400 cursor-pointer transition text-xs text-slate-500">
                  <Upload size={16} className="text-slate-400" />
                  <span>{formData.foto ? 'Ganti foto terpilih' : 'Klik untuk pilih berkas gambar'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={e => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onload = ev => {
                          handleField('foto', ev.target?.result);
                          showToast('Foto berhasil dimuat!', 'success');
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                  />
                </label>
                {formData.foto && (
                  <div className="flex items-center gap-2 p-2 bg-slate-50 rounded-xl border border-slate-200">
                    <img src={formData.foto} alt="Preview" className="w-12 h-12 object-cover rounded-lg" />
                    <div className="flex-1 text-[11px] text-slate-600 truncate">Foto terlampir siap disimpan</div>
                    <button
                      type="button"
                      onClick={() => handleField('foto', '')}
                      className="text-rose-500 hover:text-rose-700 text-xs font-bold px-2 py-1"
                    >
                      Hapus
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Submit */}
            <button
              type="button"
              onClick={() => handleSubmit('layanan')}
              disabled={isSaving}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#D8B26E] to-[#C8A23A] text-[#0B1325] font-extrabold text-xs shadow-md hover:brightness-105 transition disabled:opacity-60 mt-1"
            >
              {isSaving ? 'Menyimpan...' : (isUbah ? '✓ Simpan Perubahan Layanan' : '✓ Simpan Layanan Baru')}
            </button>
          </div>
        )}
      </div>
    );
  };

  // ── Render: Nonaktif flow ─────────────────────────────────────────────────
  const renderNonaktif = (type) => {
    const list = type === 'paket' ? paketWedding : katalogLayanan;
    return (
      <div className="space-y-4 animate-fade-in">
        <div className="flex items-center gap-3 mb-1">
          <button onClick={goBackToTindakan} className="p-2 rounded-xl hover:bg-slate-100 transition">
            <ArrowLeft size={16} className="text-slate-500" />
          </button>
          <div>
            <p className="text-xs text-slate-500 uppercase font-medium tracking-wide">
              Pilih {type === 'paket' ? 'paket' : 'layanan'} yang akan diatur statusnya
            </p>
            <p className="text-sm font-bold text-slate-800">
              🚫 Nonaktifkan {type === 'paket' ? 'Paket' : 'Layanan'}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          {list.map(item => {
            const isActive = type === 'paket' ? item.statusTersedia : item.aktif;
            return (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 sm:p-4 rounded-2xl border border-slate-200 bg-white hover:border-slate-300 transition"
              >
                <div>
                  <p className="font-semibold text-slate-900 text-sm">{item.nama}</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {type === 'paket'
                      ? `Rp ${item.hargaDasar.toLocaleString('id-ID')}`
                      : `${item.kategori} — Rp ${item.hargaSatuan.toLocaleString('id-ID')}`
                    }
                  </p>
                </div>
                <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                    isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                  }`}>
                    {isActive ? 'Aktif' : 'Nonaktif'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setConfirmNonaktifItem(item)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition shrink-0 ${
                      isActive
                        ? 'bg-rose-100 text-rose-700 hover:bg-rose-200'
                        : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                    }`}
                  >
                    {isActive ? 'Nonaktifkan' : 'Aktifkan'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Confirmation Modal — Node: Konfirmasi nonaktifkan */}
        {confirmNonaktifItem && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl p-6 shadow-2xl max-w-sm w-full space-y-5 animate-fade-in">
              <div className="text-center">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-100 flex items-center justify-center mb-3">
                  <AlertTriangle size={24} className="text-rose-500" />
                </div>
                <h3 className="font-serif text-base font-bold text-slate-900">
                  Konfirmasi Ubah Status
                </h3>
                <p className="text-sm text-slate-600 mt-2">
                  Ubah status <span className="font-bold text-slate-900">"{confirmNonaktifItem.nama}"</span>?
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Sistem akan mengubah status {type === 'paket' ? 'paket' : 'item'} dan memperbarui tampilan halaman booking.
                </p>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmNonaktifItem(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50 transition"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => handleKonfirmasiNonaktif(type)}
                  disabled={isSaving}
                  className="flex-1 py-2.5 rounded-xl bg-rose-500 text-white text-xs font-bold hover:bg-rose-600 transition disabled:opacity-60"
                >
                  {isSaving ? 'Memproses...' : 'Ya, Konfirmasi'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // ── Render: Summary Table (always visible) ────────────────────────────────
  const renderSummaryTable = () => (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8 pt-8 border-t border-[#EAE2D4]">
      {/* Paket summary */}
      <div className="bg-white rounded-3xl p-5 border border-[#EAE2D4] shadow-sm overflow-hidden">
        <h4 className="font-serif font-bold text-sm text-slate-900 mb-3">📦 Inventori Paket ({paketWedding.length + nonWeddingPackages.length})</h4>
        <div className="space-y-2 overflow-x-auto max-h-56 overflow-y-auto pr-1">
          {paketWedding.map(pkg => (
            <div key={pkg.id} className="flex items-center justify-between text-xs py-1 border-b border-slate-50 last:border-b-0 gap-2">
              <span className="font-medium text-slate-800 truncate">{pkg.nama}</span>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-slate-500 whitespace-nowrap">Rp {pkg.hargaDasar.toLocaleString('id-ID')}</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                  pkg.statusTersedia ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                }`}>
                  {pkg.statusTersedia ? 'Aktif' : 'Nonaktif'}
                </span>
              </div>
            </div>
          ))}
          {nonWeddingPackages.map(pkg => (
            <div key={pkg.id} className="flex items-center justify-between text-xs py-1 border-b border-slate-50 last:border-b-0 gap-2">
              <span className="font-medium text-slate-800 truncate">{pkg.nama}</span>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-slate-500 whitespace-nowrap">Rp {Number(pkg.hargaDasar || 0).toLocaleString('id-ID')}</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 bg-amber-100 text-amber-800">
                  Non-Wedding
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Layanan summary */}
      <div className="bg-white rounded-3xl p-5 border border-[#EAE2D4] shadow-sm overflow-hidden">
        <h4 className="font-serif font-bold text-sm text-slate-900 mb-3">🔧 Inventori Layanan ({katalogLayanan.length})</h4>
        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
          {katalogLayanan.map(item => (
            <div key={item.id} className="flex items-center justify-between text-xs py-1 border-b border-slate-50 last:border-b-0 gap-2">
              <span className="font-medium text-slate-800 truncate">{item.nama}</span>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-slate-500 whitespace-nowrap">Rp {Number(item.hargaSatuan || 0).toLocaleString('id-ID')}</span>
                <span className="text-slate-400 text-[10px] px-1.5 py-0.5 bg-slate-100 rounded-full shrink-0">{item.kategori}</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                  item.aktif ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                }`}>
                  {item.aktif ? 'Aktif' : 'Nonaktif'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  // ── Main render ───────────────────────────────────────────────────────────
  return (
    <div className="space-y-6 animate-fade-in pb-16">

      {/* Top Banner */}
      <div className="bg-gradient-to-r from-[#0B1325] via-[#162A45] to-[#1B2D50] text-white p-6 sm:p-8 rounded-3xl shadow-xl border border-[#2B3B5C] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-bold bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full border border-amber-500/30">
              Manajemen Katalog
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white">
            Kelola Katalog &amp; Paket
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Admin • Semoga Bridal — Tambah, ubah harga, dan nonaktifkan paket acara serta komponen layanan
          </p>
        </div>
        {selectedObjek && (
          <button
            type="button"
            onClick={resetFlow}
            className="shrink-0 flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition"
          >
            <ArrowLeft size={14} /> Mulai ulang
          </button>
        )}
      </div>

      {/* Breadcrumb indicator */}
      {selectedObjek && (
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span className="text-amber-600 font-medium">Kategori: {selectedObjek === 'paket' ? '📦 Paket' : '🔧 Layanan'}</span>
          {selectedTindakan && (
            <>
              <ChevronRight size={12} />
              <span className="text-slate-700 font-medium capitalize">
                {selectedTindakan}
              </span>
            </>
          )}
        </div>
      )}

      {/* Main Workflow Panel */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#EAE2D4] shadow-sm min-h-[320px]">
        {/* ● Initial node → Memilih Objek yang dikelola */}
        {!selectedObjek && renderObjectSelector()}

        {/* [Paket] branch */}
        {selectedObjek === 'paket' && !selectedTindakan && renderTindakanSelector('paket')}
        {selectedObjek === 'paket' && selectedTindakan === 'tambah' && renderFormPaket()}
        {selectedObjek === 'paket' && selectedTindakan === 'ubah'   && renderFormPaket()}
        {selectedObjek === 'paket' && selectedTindakan === 'nonaktif' && renderNonaktif('paket')}

        {/* [Layanan] branch */}
        {selectedObjek === 'layanan' && !selectedTindakan && renderTindakanSelector('layanan')}
        {selectedObjek === 'layanan' && selectedTindakan === 'tambah' && renderFormLayanan()}
        {selectedObjek === 'layanan' && selectedTindakan === 'ubah'   && renderFormLayanan()}
        {selectedObjek === 'layanan' && selectedTindakan === 'nonaktif' && renderNonaktif('layanan')}
      </div>

      {/* Summary Table — always visible for reference */}
      {renderSummaryTable()}
    </div>
  );
}
