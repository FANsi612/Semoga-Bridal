# Sistem Informasi Katalog Semoga Bridal (Kupang, NTT)

> **Repositori Resmi Dokumen & Kode Sumber MVP**  
> Proyek Rekayasa Perangkat Lunak / Kerja Praktik — Universitas Nusa Cendana (UNDANA) Kupang  
> Mitra Usaha: **Semoga Bridal** (Wedding & Event Organizer Kupang, Nusa Tenggara Timur)

---

## 1. Tujuan dan Ruang Lingkup MVP

Aplikasi ini merupakan **Minimum Viable Product (MVP) Sistem Informasi Katalog Publik & Panel Admin Pengelola** untuk Semoga Bridal Kupang. 

### Ruang Lingkup MVP:
1. **Katalog Publik Terbuka**:
   - Eksplorasi 3 paket pernikahan standar: **Paket Silver** (Rp 7.000.000), **Paket Gold** (Rp 10.000.000), dan **Paket Platinum** (Rp 12.500.000).
   - Layanan khusus non-wedding: Dekorasi Wisuda, Sambut Baru / Sidi, Syukuran Keluarga, dan Acara Duka.
   - Fasilitas sewa & rekomendasi aula gedung serbaguna (kapasitas 300–800 undangan).
   - Komponen modular kustomisasi (add-ons) dengan harga acuan integer Rupiah.
   - Galeri inspirasi konsep visual & tata rias dengan pelabelan transparan `[ILUSTRASI DEMO]`.
   - Profil terverifikasi: Sejarah (berdiri 2000-an, tim resmi 2017), filosofi nama, aturan kapasitas (1 acara/hari), dan batas pelunasan (H-3).
   - Kanal konsultasi langsung terarah ke WhatsApp admin.
2. **Panel Admin Pengelola Katalog**:
   - Autentikasi sesi admin terlindungi (Supabase Auth / Local Persistent Session).
   - Pengelolaan harga acuan paket pernikahan (validasi bilangan bulat positif tanpa floating point).
   - Pengaturan status ketersediaan paket (Aktif / Nonaktif).
   - Penambahan komponen layanan baru (termasuk kategori Gedung).
   - Pengunggahan foto galeri inspirasi (validasi MIME JPEG/PNG/WEBP, maksimal 5MB, pelabelan wajib `is_demo`).
   - Pratinjau entitas hasil keputusan ahli: `JenisAcara`, `PembayaranVendor`, dan `Notifikasi`.

---

## 2. Arsitektur & Teknologi (Tech Stack)

```
[ Frontend: React 18 + Vite + Tailwind CSS ]
                     │
         [ catalogService.js ]  (Unified Data Layer)
          /                 \
[ Mode Online ]       [ Mode Offline / Local ]
Supabase PostgreSQL   LocalStorage Cache (catalogData.js)
  (RLS Enabled)       (In-Memory + Web Storage Fallback)
```

- **Frontend Core**: React 18 (SPA), Vite 6, Tailwind CSS 3
- **Komponen & Ikon**: Lucide React
- **Penyimpanan & Database**: Supabase (PostgreSQL 15) dengan Row Level Security (RLS)
- **Desain & Tipografi**: Editorial Luxury Bridal Atelier (Playfair Display + Plus Jakarta Sans)
  - Warna Primer: *Royal Midnight Sapphire* (`#0B1325`, `#162A45`)
  - Warna Sekunder: *Vintage Champagne Gold* (`#D8B26E`, `#C8A23A`)
  - Warna Latar: *Soft Pearl Ivory* (`#FAF8F5`, `#FFFFFF`)

---

## 3. Prasyarat Perangkat Lunak

Pastikan perangkat telah terpasang:
- **Node.js**: v18.0.0 atau yang lebih baru (Disarankan Node.js LTS v20.x / v22.x)
- **NPM**: v9.0.0 atau yang lebih baru
- **Web Browser**: Google Chrome, Mozilla Firefox, Microsoft Edge, atau Safari (versi modern)

---

## 4. Panduan Menjalankan Proyek Secara Bersih

### Langkah 1: Buka Folder Proyek
```bash
cd "Semoga Bridal (1.1)"
```

### Langkah 2: Instalasi Dependensi
```bash
npm install
```

### Langkah 3: Konfigurasi Environment (Opsional untuk Database Supabase)
Salin berkas template environment:
```bash
cp .env.example .env
```
> **Catatan**: Jika berkas `.env` dibiarkan kosong atau menggunakan placeholder, sistem akan secara otomatis dan anggun (*graceful fallback*) beralih ke mode **LocalStorage Persistent Cache**, sehingga aplikasi tetap dapat diuji coba 100% tanpa kendala koneksi internet.

### Langkah 4: Menjalankan Server Pengembangan Lokal
```bash
npm run dev
```
Buka browser pada alamat yang ditampilkan di terminal (biasanya `http://localhost:5173`).

---

## 5. Konfigurasi Database Supabase & Akun Admin Pertama

Jika ingin menghubungkan aplikasi ke backend PostgreSQL Supabase:

1. Buat proyek baru di [Supabase Dashboard](https://supabase.com).
2. Masuk ke menu **SQL Editor**, buka berkas migration lokal [`supabase/migrations/20261027_init_catalog_schema.sql`](supabase/migrations/20261027_init_catalog_schema.sql), salin seluruh isinya, dan klik **Run**.
3. Daftarkan akun admin pertama pada menu **Authentication > Users > Add User**:
   - Email: `admin@semogabridal.com`
   - Sandi: `semoga2026` (atau sandi kuat pilihan Anda)
4. Masukkan profil admin ke tabel `public.admin_profiles` melalui SQL Editor:
   ```sql
   INSERT INTO public.admin_profiles (id, email, full_name, role)
   VALUES (
     '<UUID-USER-DARI-AUTH-USERS>',
     'admin@semogabridal.com',
     'Pengelola Semoga Bridal',
     'admin'
   );
   ```
5. Buka berkas `.env` dan masukkan kredensial:
   ```env
   VITE_SUPABASE_URL=https://<project-id>.supabase.co
   VITE_SUPABASE_ANON_KEY=<anon-public-key>
   ```
6. Simpan berkas dan muat ulang aplikasi. Indikator di halaman admin akan menunjukkan `Supabase PostgreSQL Terhubung`.

---

## 6. Struktur Direktori Proyek

```
Semoga Bridal (1.1)/
├── .env.example                    # Template konfigurasi aman bebas credential
├── .gitignore                      # Proteksi kebocoran secrets & build artifacts
├── index.html                      # HTML root template dengan font Playfair & Sans
├── package.json                    # Script & dependensi proyek
├── vite.config.js                  # Konfigurasi bundler Vite
├── tailwind.config.js              # Palet warna Royal Sapphire & Vintage Gold
├── src/
│   ├── main.jsx                    # Entry point React
│   ├── App.jsx                     # Router tampilan publik & proteksi admin
│   ├── components/
│   │   └── layout/
│   │       ├── Header.jsx          # Navigasi publik & tombol portal admin
│   │       └── Footer.jsx          # Informasi kontak & hak cipta
│   ├── data/
│   │   └── catalogData.js          # Single source of truth (Data terverifikasi)
│   ├── lib/
│   │   └── supabaseClient.js       # Client Supabase & deteksi mode fallback
│   ├── services/
│   │   └── catalogService.js       # Service layer terpadu (CRUD, validasi, auth)
│   ├── pages/
│   │   ├── HomePage.jsx            # Beranda atelier & sorotan paket
│   │   ├── PackagesPage.jsx        # Katalog paket pernikahan & filter harga
│   │   ├── ServicesPage.jsx        # Layanan non-wedding, gedung & add-ons
│   │   ├── GalleryPage.jsx         # Galeri konsep & lightbox pratinjau
│   │   ├── AboutPage.jsx           # Sejarah & profil terverifikasi
│   │   ├── ContactPage.jsx         # Informasi kontak & konsultasi WhatsApp
│   │   ├── NotFoundPage.jsx        # Halaman 404 penanganan rute
│   │   └── admin/
│   │       ├── AdminLoginPage.jsx      # Form login admin terlindungi
│   │       └── AdminDashboardPage.jsx  # Panel CRUD paket, komponen & galeri
│   └── views/
│       └── KatalogPublik/
│           └── PaketDetailPublicModal.jsx # Modal aksesibel rincian 4 pilar
├── supabase/
│   └── migrations/
│       └── 20261027_init_catalog_schema.sql # DDL skema DB, RLS, Storage & Seed
└── tests/
    ├── test-catalog-service.mjs    # Test suite integritas data (TC-01 s/d TC-15)
    └── test-service-layer.mjs      # Test suite logika service (TC-16 s/d TC-28)
```

---

## 7. Pengujian (Testing & Build)

Proyek dilengkapi dengan test suite otomatis yang dapat dijalankan langsung:

### Menjalankan Seluruh Automated Tests:
```bash
npm test
```
*Output: 28 pengujian otomatis (integritas harga, skema pilar, penolakan input negatif, validasi upload, dan sesi autentikasi) dijalankan tanpa browser.*

### Membangun Paket Produksi (Build):
```bash
npm run build
```
*Output build akan dikompilasi ke folder `dist/` dalam waktu < 20 detik tanpa error.*

### Pratinjau Hasil Build Produksi:
```bash
npm run preview
```

---

## 8. Panduan Penggantian Data Demo Menjadi Data Resmi

Untuk menjaga integritas data saat sistem diserahkan ke pihak Semoga Bridal:

1. **Harga Paket**:
   - Masuk ke Panel Admin (`/admin-login`).
   - Pada tab **Paket Pernikahan**, klik tombol **Ubah Harga**.
   - Masukkan nominal baru dalam format bilangan bulat Rupiah murni (misal: `7500000`).
2. **Foto Portofolio Riil**:
   - Pada tab **Galeri & Portofolio**, pilih foto dokumentasi asli pernikahan klien Kupang.
   - Hilangkan centang pada opsi **Tandai sebagai [Ilustrasi Konsep Demo]**.
   - Klik **Unggah ke Galeri**. Badge foto di galeri publik akan berubah otomatis menjadi `[PORTOFOLIO RIIL]`.
3. **Nomor Kontak & WhatsApp**:
   - Buka berkas [`src/pages/ContactPage.jsx`](src/pages/ContactPage.jsx) dan [`src/data/catalogData.js`](src/data/catalogData.js).
   - Perbarui tautan WhatsApp placeholder `https://wa.me/?text=...` dengan nomor telepon resmi Semoga Bridal (misal: `https://wa.me/6281234567890?text=...`).

---

## 9. Pengelolaan Foto & Izin Hak Cipta Gambar

- **Status Gambar Saat Ini**: Menggunakan stock photo berlisensi gratis Unsplash dengan atribusi dan tanda **`[ILUSTRASI DEMO]`**.
- **Kode Etik Keterbukaan**: Sesuai Peta Jalan 00, dilarang menampilkan stock photo seolah-olah portofolio asli Semoga Bridal sebelum dokumentasi resmi diserahkan oleh pemilik usaha.
- **Ketentuan File Upload**:
  - Ukuran file maksimal: **5 MB**
  - Ekstensi yang diizinkan: **JPEG, PNG, WEBP** (format SVG dan eksekusi skrip ditolak di sisi client dan server).

---

## 10. Batasan MVP & Daftar Modul Lanjutan

MVP ini difokuskan secara murni dan stabil pada **Katalog Informasi Publik & Panel Pengelolaan Data Acuan**. Modul-modul lanjutan berikut **sengaja diisolasi** dan disiapkan untuk tahap implementasi berikutnya:

| Modul Lanjutan | Status Saat Ini | Keterangan |
|---|---|---|
| **Booking & Kustomisasi Dinamis** | Terisolasi | Tersedia model data; formulir pemesanan publik saat ini diarahkan ke WhatsApp konsultasi admin. |
| **Negosiasi & Chat Interaktif** | Terisolasi | Disiapkan pada tahap berikutnya menggunakan WebSocket / Supabase Realtime. |
| **Kalender Reservasi & Penjadwalan** | Terisolasi | Aturan "Maksimal 1 Acara/Hari" telah didefinisikan pada data acuan dan validasi database. |
| **Verifikasi Pembayaran & Piutang** | Terisolasi | Aturan "Pelunasan H-3" telah tertera pada ketentuan paket; payment gateway belum diintegrasikan. |
| **Panel Mitra Vendor** | Terisolasi | Entitas `PembayaranVendor` dan penugasan telah dimodelkan pada skema DB. |
| **Laporan Keuangan Eksekutif Pemilik** | Terisolasi | Perhitungan laba rugi disiapkan untuk fase pasca-pelunasan. |

---

## 11. Opsi Deployment Produksi

Jika aplikasi hendak dipublikasikan secara daring:
1. **Platform Rekomendasi**: Vercel atau Netlify.
2. **Langkah Singkat**:
   - Hubungkan repositori Git ke Vercel/Netlify.
   - Atur *Build Command*: `npm run build`
   - Atur *Output Directory*: `dist`
   - Tambahkan Environment Variables: `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`.
3. **Tanpa Supabase**: Aplikasi tetap dapat dideploy secara statis dan akan berjalan penuh dengan penyimpanan `localStorage`.
