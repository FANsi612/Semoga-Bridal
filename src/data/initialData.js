// Initial Seed Data for Semoga Bridal System
// Diselaraskan dengan Dokumen Konsultasi KP & Peta Jalan Vibe Coding (00)
// Catatan: Seluruh data contoh diberi label [DEMO] sampai data resmi pemilik tersedia.

export const INITIAL_PAKET_WEDDING = [
  {
    id: "silver",
    nama: "Paket Silver",
    tagline: "Layanan pernikahan intim & esensial",
    hargaDasar: 7500000, // Rp 7.500.000 sesuai daftar harga resmi
    standardHpp: 3800000,
    minMarginPct: 35,
    kategori: "Pernikahan",
    coverImage: "/images/portfolio/pelaminan-hijau-karpet.jpg",
    deskripsi: "Paket dasar komprehensif untuk calon mempelai yang menginginkan prosesi sakral yang hangat, rapi, dan berkesan.",
    isDemo: true,
    dekorasi: [
      "Pinangan",
      "Kamar Pengantin",
      "Gereja",
      "Resepsi",
      "Hias Mobil Pengantin",
      "Dulang 5-7"
    ],
    makeUp: [
      "Pinangan",
      "Gereja",
      "Resepsi",
      "Perbaikan"
    ],
    resepsi: [
      "2 Gaun Bebas Pilih",
      "1 Jas Pria Bebas Pilih",
      "MC & Fotografer"
    ],
    bonus: [
      "Wedding",
      "Air Mancur",
      "Anggur Love",
      "Kotak Amplop",
      "Buku Tamu",
      "Kue Pengantin",
      "Gabus + Kue Suap",
      "Undangan"
    ],
    catatanPenting: [
      "Saat mencoba pakaian pengantin wajib memberikan DP minimal Rp 1.000.000",
      "Biaya angkut Pergi Pulang di tanggung Klien",
      "Apabila terjadi pembatalan dari klien maka DP di nyatakan hangus",
      "Pelunasan tiga hari sebelum hari H (H-3)"
    ],
    ketentuan: [
      "Saat mencoba pakaian pengantin wajib memberikan DP minimal Rp 1.000.000",
      "Biaya angkut Pergi Pulang di tanggung Klien",
      "Apabila terjadi pembatalan dari klien maka DP di nyatakan hangus",
      "Pelunasan tiga hari sebelum hari H (H-3)"
    ],
    statusTersedia: true
  },
  {
    id: "gold",
    nama: "Paket Gold",
    tagline: "Solusi pernikahan lengkap dan koordinasi terpadu",
    hargaDasar: 10000000, // Rp 10.000.000 sesuai daftar harga resmi
    standardHpp: 5200000,
    minMarginPct: 35,
    kategori: "Pernikahan",
    coverImage: "/images/portfolio/pelaminan-malam-love.jpg",
    deskripsi: "Pilihan paling populer mencakup sesi prewedding berbusana lengkap, make up orang tua & saksi, 2 jas pria, serta video liputan.",
    isDemo: true,
    prewedding: [
      "1 Jas + Gaun",
      "Aksesories"
    ],
    dekorasi: [
      "Pinangan",
      "Kamar Pengantin",
      "Gereja",
      "Resepsi",
      "Hias Mobil Pengantin",
      "Dulang"
    ],
    resepsi: [
      "2 Gaun Bebas Pilih",
      "2 Jas Pria Bebas Pilih",
      "Aksesories",
      "MC",
      "Fotografer"
    ],
    makeUp: [
      "Prewedding",
      "Pinangan",
      "Pemberkatan",
      "Resepsi",
      "Perbaikan",
      "2 Orang Tua",
      "Saksi"
    ],
    bonus: [
      "Wedding Kiss",
      "Air Mancur",
      "Anggur Love",
      "Wedding Toast",
      "Kotak Amplop",
      "Buku Tamu",
      "Kue Pengantin",
      "Gabus + Kue Suap",
      "Kue Tamu 50 + Aqua 2 Dus",
      "Video Liputan Pernikahan",
      "Undangan (150 Pcs)"
    ],
    catatanPenting: [
      "Saat mencoba pakaian pengantin wajib memberikan DP minimal Rp 1.000.000",
      "Biaya angkut Pergi Pulang di tanggung Klien",
      "Apabila terjadi pembatalan dari klien maka DP di nyatakan hangus",
      "Pelunasan tiga hari sebelum hari H (H-3)"
    ],
    ketentuan: [
      "Saat mencoba pakaian pengantin wajib memberikan DP minimal Rp 1.000.000",
      "Biaya angkut Pergi Pulang di tanggung Klien",
      "Apabila terjadi pembatalan dari klien maka DP di nyatakan hangus",
      "Pelunasan tiga hari sebelum hari H (H-3)"
    ],
    statusTersedia: true
  },
  {
    id: "platinum",
    nama: "Paket Platinum",
    tagline: "Paket istimewa mewah dengan photobooth & kue tamu 100 potong",
    hargaDasar: 12500000, // Rp 12.500.000 sesuai daftar harga resmi
    standardHpp: 6800000,
    minMarginPct: 35,
    kategori: "Pernikahan",
    coverImage: "/images/portfolio/pelaminan-hijau-malam.jpg",
    deskripsi: "Solusi pernikahan agung terlengkap dengan photobooth tamu, video liputan pernikahan, kue tamu 100 potong, dan undangan 200 pcs.",
    isDemo: true,
    prewedding: [
      "1 Jas + 1 Gaun",
      "Aksesories"
    ],
    dekorasi: [
      "Pinangan",
      "Kamar Pengantin",
      "Gereja",
      "Resepsi",
      "Hias Mobil Pengantin",
      "Dulang 7"
    ],
    resepsi: [
      "2 Gaun Bebas Pilih",
      "2 Jas Pria Bebas Pilih",
      "Aksesories",
      "MC",
      "Fotografer"
    ],
    makeUp: [
      "Prewedding",
      "Pinangan",
      "Pemberkatan",
      "Resepsi",
      "Perbaikan",
      "2 Orang Tua",
      "Saksi"
    ],
    bonus: [
      "Wedding Kiss",
      "Air Mancur",
      "Anggur Love",
      "Wedding Toast",
      "Kotak Amplop",
      "Buku Tamu",
      "Kue Pengantin",
      "Gabus + Kue Suap",
      "Kue Tamu 100 Potong",
      "Undangan (200 Pcs)",
      "Photobooth",
      "Video Liputan Pernikahan"
    ],
    catatanPenting: [
      "Saat mencoba pakaian pengantin wajib memberikan DP minimal Rp 1.000.000",
      "Biaya angkut Pergi Pulang di tanggung Klien",
      "Apabila terjadi pembatalan dari klien maka DP di nyatakan hangus",
      "Pelunasan tiga hari sebelum hari H (H-3)"
    ],
    ketentuan: [
      "Saat mencoba pakaian pengantin wajib memberikan DP minimal Rp 1.000.000",
      "Biaya angkut Pergi Pulang di tanggung Klien",
      "Apabila terjadi pembatalan dari klien maka DP di nyatakan hangus",
      "Pelunasan tiga hari sebelum hari H (H-3)"
    ],
    statusTersedia: true
  },
  {
    id: "diamond",
    nama: "Paket Diamond",
    tagline: "Paket termewah & terlengkap: Free 2 Jas Ortu, 7 Kebaya Dulang, Souvenir & Video ME",
    hargaDasar: 15000000, // Rp 15.000.000 sesuai daftar harga resmi paket baru
    standardHpp: 8500000,
    minMarginPct: 35,
    kategori: "Pernikahan",
    coverImage: "/images/portfolio/pelaminan-biru-malam.jpg",
    deskripsi: "Paket mahakarya paling eksklusif dan lengkap dari Semoga Bridal. Menghadirkan fasilitas premium istimewa: Free 2 Jas Orang Tua, Free 7 Kebaya Dulang, Free Souvenir 150 Pcs, hingga Video ME.",
    isDemo: true,
    prewedding: [
      "1 Jas + 1 Gaun",
      "Aksesories"
    ],
    dekorasi: [
      "Pinangan",
      "Kamar Pengantin",
      "Gereja",
      "Resepsi",
      "Hias Mobil Pengantin",
      "Dulang 7"
    ],
    resepsi: [
      "2 Gaun Bebas Pilih",
      "2 Jas Pria Bebas Pilih",
      "Aksesories",
      "MC",
      "Fotografer"
    ],
    makeUp: [
      "Prewedding",
      "Pinangan",
      "Pemberkatan",
      "Resepsi",
      "Perbaikan",
      "2 Orang Tua",
      "Saksi"
    ],
    bonus: [
      "Wedding Kiss",
      "Free 2 Jas Orang Tua",
      "Free 7 Kebaya Pemegang Dulang",
      "Bonus Make Up 2 Orang Tua",
      "Air Mancur",
      "Anggur Love",
      "Wedding Toast",
      "Kotak Amplop",
      "Buku Tamu",
      "Kue Pengantin",
      "Gabus + Kue Suap",
      "Kue Tamu 100 Potong",
      "Undangan (200 Pcs)",
      "Free Souvenir 150 Pcs",
      "Video Liputan Pernikahan",
      "Video ME (Laptop & Proyektor di sediakan Klien)"
    ],
    catatanPenting: [
      "Saat mencoba pakaian pengantin wajib memberikan DP minimal Rp 1.000.000",
      "Biaya angkut Pergi Pulang di tanggung Klien",
      "Apabila terjadi pembatalan dari klien maka DP di nyatakan hangus",
      "Pelunasan tiga hari sebelum hari H (H-3)"
    ],
    ketentuan: [
      "Saat mencoba pakaian pengantin wajib memberikan DP minimal Rp 1.000.000",
      "Biaya angkut Pergi Pulang di tanggung Klien",
      "Apabila terjadi pembatalan dari klien maka DP di nyatakan hangus",
      "Pelunasan tiga hari sebelum hari H (H-3)"
    ],
    statusTersedia: true
  }
];

export const INITIAL_NON_WEDDING_PACKAGES = [
  {
    id: "dekor-wisuda",
    nama: "Paket Dekor Wisuda",
    hargaDasar: 1500000,
    deskripsi: "Backdrop foto dan panggung wisuda bernuansa akademis modern",
    fasilitas: ["Backdrop Bunga & Balon Tema", "Lighting Spotlight", "Properti Wisuda", "Karpet", "Bongkar Pasang"],
    kategori: "Acara Lain",
    isDemo: true
  },
  {
    id: "dekor-syukuran",
    nama: "Paket Dekor Syukuran",
    hargaDasar: 1800000,
    deskripsi: "Dekorasi fleksibel untuk syukuran rumah, ulang tahun, atau arisan keluarga",
    fasilitas: ["Backdrop Custom Tema Acara", "Standing Flower", "Meja Prasmanan", "Welcome Board"],
    kategori: "Acara Lain",
    isDemo: true
  },
  {
    id: "dekor-duka",
    nama: "Paket Dekor Acara Duka",
    hargaDasar: 2200000,
    deskripsi: "Dekorasi penghormatan terakhir yang agung, rapi, dan syahdu",
    fasilitas: ["Kain Penutup Dinding & Peti", "Rangkaian Bunga Segar Salib", "Lilin & Pencahayaan Khidmat", "Tenda Pendukung"],
    kategori: "Acara Lain",
    isDemo: true
  },
  {
    id: "makeup-only",
    nama: "Layanan Make Up Reguler",
    hargaDasar: 750000,
    deskripsi: "Tata rias wajah profesional untuk wisuda, pesta keluarga, atau foto studio",
    fasilitas: ["Make up HD tahan lama", "Hairdo / Hijab styling", "Softlens & Bulu Mata Kualitas Tinggi"],
    kategori: "Make Up & Busana",
    isDemo: true
  }
];

export const INITIAL_KATALOG_LAYANAN = [
  { id: "extra-gaun", nama: "Extra Gaun Pengantin", hargaSatuan: 2000000, kategori: "Gaun", aktif: true, isDemo: true },
  { id: "extra-dokumentasi", nama: "Dokumentasi Foto & Video Tambahan", hargaSatuan: 1500000, kategori: "Dokumentasi", aktif: true, isDemo: true },
  { id: "catering-premium", nama: "Catering Tambahan (+100 porsi)", hargaSatuan: 2500000, kategori: "Catering", aktif: true, isDemo: true },
  { id: "sound-band", nama: "Sound System & Live Band", hargaSatuan: 1000000, kategori: "Hiburan", aktif: true, isDemo: true },
  { id: "extra-mua-keluarga", nama: "MUA Keluarga (2 Orang)", hargaSatuan: 800000, kategori: "MUA", aktif: true, isDemo: true },
  { id: "extra-jas", nama: "Jas Pengantin Pria Tambahan", hargaSatuan: 750000, kategori: "Jas", aktif: true, isDemo: true }
];

// Portofolio resmi Semoga Bridal Kupang (foto terkurasi)
export const INITIAL_GALERI = [
  { id: 1, title: "Pelaminan Emerald & Tirai Champagne", category: "Dekorasi", isPlaceholder: false, url: "/images/portfolio/pelaminan-hijau-emerald.jpg" },
  { id: 2, title: "Sentuhan Tata Rias Adat Pengantin", category: "Make Up", isPlaceholder: false, isPortrait: true, url: "/images/portfolio/mua-pengantin-adat.jpg" },
  { id: 3, title: "Prewedding Adat Tenun Ikat & Ti'i Langga", category: "Gaun", isPlaceholder: false, isPortrait: true, url: "/images/portfolio/prewedding-tenun-ntt.jpg" },
  { id: 4, title: "Pelaminan Tenda Putih Emas & Mawar Merah", category: "Dekorasi", isPlaceholder: false, url: "/images/portfolio/pelaminan-tenda-merah.jpg" },
  { id: 5, title: "Prewedding Gaun Putih & Tuxedo Klasik", category: "Gaun", isPlaceholder: false, isPortrait: true, url: "/images/portfolio/prewedding-gaun-putih.jpg" },
  { id: 6, title: "Dekorasi Kamar Pengantin Luxury Floral", category: "Dekorasi", isPlaceholder: false, url: "/images/portfolio/kamar-pengantin-mewah.jpg" },
  { id: 7, title: "Pelaminan Malam Hijau Emerald & Kue Bertingkat", category: "Resepsi", isPlaceholder: false, url: "/images/portfolio/pelaminan-hijau-malam.jpg" },
  { id: 8, title: "Pelaminan Biru Royal & Cahaya Love", category: "Resepsi", isPlaceholder: false, url: "/images/portfolio/pelaminan-biru-malam.jpg" },
  { id: 9, title: "Pelaminan Malam Elegan Lampu Love", category: "Dekorasi", isPlaceholder: false, url: "/images/portfolio/pelaminan-malam-love.jpg" },
  { id: 10, title: "Pasangan Adat Merah Berlatar Taman Bunga", category: "Resepsi", isPlaceholder: false, isPortrait: true, url: "/images/portfolio/pasangan-adat-bunga.jpg" },
  { id: 11, title: "Pesona Rias Mahkota & Kebaya Navy", category: "Make Up", isPlaceholder: false, isPortrait: true, url: "/images/portfolio/pengantin-adat-portrait.jpg" },
  { id: 12, title: "Panggung Pelaminan Merah Satin & Emas", category: "Dekorasi", isPlaceholder: false, url: "/images/portfolio/pelaminan-merah-panggung.jpg" },
  { id: 13, title: "Pelaminan Arch Mawar Merah & Lampu Love", category: "Dekorasi", isPlaceholder: false, url: "/images/portfolio/pelaminan-merah-arch.jpg" },
  { id: 14, title: "Prewedding Adat Ikat Nuansa Hijau Klasik", category: "Gaun", isPlaceholder: false, isPortrait: true, url: "/images/portfolio/prewedding-adat-hijau.jpg" },
  { id: 15, title: "Pelaminan Emerald & Kue Pengantin Taman", category: "Resepsi", isPlaceholder: false, url: "/images/portfolio/pelaminan-hijau-karpet.jpg" },
  { id: 16, title: "Pelaminan Putih Aksen Tirai Merah", category: "Dekorasi", isPlaceholder: false, url: "/images/portfolio/pelaminan-putih-merah.jpg" },
  { id: 17, title: "Detail Rias & Henna Pengantin Adat", category: "Make Up", isPlaceholder: false, isPortrait: true, url: "/images/portfolio/pengantin-adat-duduk.jpg" },
  { id: 18, title: "Momen Persiapan Pengantin di Kamar Dekorasi", category: "Acara Lain", isPlaceholder: false, isPortrait: true, url: "/images/portfolio/pengantin-kamar-adat.jpg" }
];

export const INITIAL_VENDORS = [
  { id: "vnd-01", nama: "Ayu Salon", jenisLayanan: "MUA", email: "hendriktonak716@gmail.com", statusAktif: true, isDemo: true, fee: 1000000, kontak: "0812-3456-7891", tier: "Mitra Utama" },
  { id: "vnd-02", nama: "Capture Studio", jenisLayanan: "Dokumentasi", statusAktif: true, isDemo: true, fee: 2000000, kontak: "0812-3456-7892", tier: "Mitra Utama" },
  { id: "vnd-03", nama: "Sari Rasa", jenisLayanan: "Catering", statusAktif: true, isDemo: true, fee: 3000000, kontak: "0812-3456-7893", tier: "Mitra Utama" },
  { id: "vnd-04", nama: "Dion MC", jenisLayanan: "MC", statusAktif: true, isDemo: true, fee: 1500000, kontak: "0812-3456-7894", tier: "Mitra Utama" },
  // Mitra Pengganti / Rekanan Cadangan untuk Branch [Tidak]
  { id: "vnd-05", nama: "Gita MUA Professional", jenisLayanan: "MUA", statusAktif: true, isReplacement: true, fee: 1200000, kontak: "0812-3456-7895", tier: "Mitra Pengganti" },
  { id: "vnd-06", nama: "Lensa Kupang Photography", jenisLayanan: "Dokumentasi", statusAktif: true, isReplacement: true, fee: 2200000, kontak: "0812-3456-7896", tier: "Mitra Pengganti" },
  { id: "vnd-07", nama: "Dapur Melati Catering", jenisLayanan: "Catering", statusAktif: true, isReplacement: true, fee: 3200000, kontak: "0812-3456-7897", tier: "Mitra Pengganti" },
  { id: "vnd-08", nama: "Tiara Master Ceremony", jenisLayanan: "MC", statusAktif: true, isReplacement: true, fee: 1500000, kontak: "0812-3456-7898", tier: "Mitra Pengganti" }
];

export const INITIAL_VENDOR_AVAILABILITY = {
  "vnd-01": { "2026-07-15": "Booked", "2026-07-16": "Tersedia", "2026-07-17": "Booked", "2026-07-25": "Tidak Tersedia" },
  "vnd-02": { "2026-07-15": "Booked", "2026-07-16": "Tersedia", "2026-07-17": "Booked", "2026-07-25": "Tidak Tersedia" },
  "vnd-03": { "2026-07-15": "Booked", "2026-07-16": "Tersedia", "2026-07-17": "Booked", "2026-07-25": "Tersedia" },
  "vnd-04": { "2026-07-15": "Tersedia", "2026-07-16": "Tersedia", "2026-07-17": "Tersedia", "2026-07-25": "Tersedia" },
  "vnd-05": { "2026-07-15": "Tersedia", "2026-07-16": "Tersedia", "2026-07-17": "Tersedia", "2026-07-25": "Tersedia" },
  "vnd-06": { "2026-07-15": "Tersedia", "2026-07-16": "Tersedia", "2026-07-17": "Tersedia", "2026-07-25": "Tersedia" },
  "vnd-07": { "2026-07-15": "Tersedia", "2026-07-16": "Tersedia", "2026-07-17": "Tersedia", "2026-07-25": "Tersedia" },
  "vnd-08": { "2026-07-15": "Tersedia", "2026-07-16": "Tersedia", "2026-07-17": "Tersedia", "2026-07-25": "Tersedia" }
};

export const INITIAL_BOOKINGS = [
  {
    id: "SB-2026-001",
    namaKlien: "Sarah & Michael [Data Contoh]",
    isDemo: true,
    jenisAcara: "Pernikahan (Wedding Ceremony)",
    paketId: "gold",
    namaPaket: "Paket Gold",
    hargaDasar: 10000000,
    komponenTambahan: [
      { id: "extra-gaun", nama: "Extra Gaun Pengantin", harga: 2000000 },
      { id: "extra-dokumentasi", nama: "Dokumentasi Foto & Video Tambahan", harga: 1500000 }
    ],
    totalBiaya: 13500000,
    tanggalBooking: "2026-06-10",
    tanggalAcara: "2026-07-17",
    lokasiAcara: "Grand Mutiara Hotel, Kupang",
    skemaPembayaran: "cicil",
    status: "approved",
    statusAlur: "Persiapan",
    statusTahapNum: 5,
    pembayaran: [
      { id: "PAY-001", jenis: "DP 1 (Booking Fee)", nominal: 500000, tanggal: "2026-06-15", status: "Valid" },
      { id: "PAY-002", jenis: "DP 2", nominal: 4500000, tanggal: "2026-07-01", status: "Valid" }
    ],
    totalSudahDibayar: 5000000,
    sisaPiutang: 8500000,
    timeline: [
      { id: "tl-1", nama: "Fitting Gaun", tanggal: "2026-07-06", waktu: "10:00", status: "Terjadwal", notifikasi: "Terkirim", lokasi: "Studio Semoga Bridal" },
      { id: "tl-2", nama: "Pertemuan Klien", tanggal: "2026-07-09", waktu: "14:00", status: "Terjadwal", notifikasi: "Terkirim", lokasi: "Kantor Semoga Bridal" },
      { id: "tl-3", nama: "Briefing Vendor", tanggal: "2026-07-15", waktu: "09:00", status: "Terjadwal", notifikasi: "Belum", lokasi: "Grand Mutiara Hotel" },
      { id: "tl-4", nama: "Hari H Acara", tanggal: "2026-07-17", waktu: "07:00", status: "Terjadwal", notifikasi: "Terkirim", lokasi: "Grand Mutiara Hotel" }
    ],
    alokasiVendor: {
      mua: { vendorId: "vnd-01", nama: "Ayu Salon", fee: 1000000, statusKerja: "Vendor Terkonfirmasi", statusBayar: "Lunas" },
      dokumentasi: { vendorId: "vnd-02", nama: "Capture Studio", fee: 2000000, statusKerja: "Vendor Terkonfirmasi", statusBayar: "Lunas" },
      catering: { vendorId: "vnd-03", nama: "Sari Rasa", fee: 3000000, statusKerja: "Vendor Terkonfirmasi", statusBayar: "Lunas" }
    },
    chatNegosiasi: [
      { sender: "pelanggan", text: "Halo Admin Semoga Bridal, kami tertarik dengan Paket Gold tapi ada penambahan gaun kedua dan dokumentasi ya.", time: "10:15" },
      { sender: "admin", text: "Halo Sarah & Michael! Tentu bisa, kami buatkan rincian invoice penambahan Extra Gaun (2jt) dan Dokumentasi Video (1,5jt) sehingga total menjadi Rp 13.500.000.", time: "10:20" }
    ],
    vendorNegotiations: [
      {
        id: "vn-001",
        vendorId: "vnd-01",
        senderRole: "admin",
        senderName: "Admin Semoga Bridal",
        statusTag: "Penawaran Honor",
        proposedFee: 1000000,
        text: "Penawaran tugas MUA utama & perbaikan rias untuk acara Sarah & Michael di Grand Mutiara Hotel (17 Juli 2026) dengan honor acuan Rp 1.000.000.",
        time: "09:30",
        created_at: "2026-06-22T09:30:00Z"
      },
      {
        id: "vn-002",
        vendorId: "vnd-01",
        senderRole: "vendor",
        senderName: "Ayu Salon (hendriktonak716@gmail.com)",
        statusTag: "Siap & Setuju",
        proposedFee: 1000000,
        text: "Kami siap bertugas untuk tanggal 17 Juli 2026 di Grand Mutiara Hotel. Honor Rp 1.000.000 disetujui.",
        time: "09:45",
        created_at: "2026-06-22T09:45:00Z"
      }
    ]
  },
  {
    id: "SB-2026-002",
    namaKlien: "Jessica & David",
    isDemo: true,
    jenisAcara: "Pernikahan (Wedding Ceremony)",
    paketId: "platinum",
    namaPaket: "Paket Platinum",
    hargaDasar: 15000000,
    komponenTambahan: [],
    totalBiaya: 15000000,
    tanggalBooking: "2026-06-20",
    tanggalAcara: "2026-07-25",
    lokasiAcara: "Aston Hotel Ballroom, Kupang",
    skemaPembayaran: "cicil",
    status: "approved",
    statusAlur: "Alokasi Vendor",
    statusTahapNum: 3,
    pembayaran: [
      { id: "PAY-003", jenis: "DP 1 (Booking Fee)", nominal: 4500000, tanggal: "2026-06-21", status: "Valid" }
    ],
    totalSudahDibayar: 4500000,
    sisaPiutang: 10500000,
    timeline: [
      { id: "tl-201", nama: "Fitting Gaun", tanggal: "2026-07-18", waktu: "10:00", status: "Terjadwal", notifikasi: "Terkirim", lokasi: "Studio Semoga Bridal" },
      { id: "tl-202", nama: "Pertemuan Klien", tanggal: "2026-07-20", waktu: "13:00", status: "Terjadwal", notifikasi: "Terkirim", lokasi: "Kantor Semoga Bridal" },
      { id: "tl-203", nama: "Briefing Vendor", tanggal: "2026-07-23", waktu: "10:00", status: "Terjadwal", notifikasi: "Belum", lokasi: "Aston Hotel Ballroom" },
      { id: "tl-204", nama: "Hari H Acara", tanggal: "2026-07-25", waktu: "08:00", status: "Terjadwal", notifikasi: "Terkirim", lokasi: "Aston Hotel Ballroom" }
    ],
    alokasiVendor: {},
    chatNegosiasi: [
      { sender: "pelanggan", text: "Pesanan Paket Platinum telah disetujui, kami siap untuk alokasi vendor.", time: "11:00" },
      { sender: "admin", text: "Terima kasih! Kami segera mengalokasikan mitra vendor terbaik untuk hari bahagia Anda.", time: "11:05" }
    ],
    vendorNegotiations: [
      {
        id: "vn-003",
        vendorId: "vnd-01",
        senderRole: "admin",
        senderName: "Admin Semoga Bridal",
        statusTag: "Penawaran Honor",
        proposedFee: 1200000,
        text: "Mohon konfirmasi kesediaan MUA Paket Platinum (Prewedding + Pinangan + Pemberkatan + Resepsi + 2 Orang Tua) tanggal 25 Juli 2026 di Aston Hotel Ballroom.",
        time: "11:10",
        created_at: "2026-06-23T11:10:00Z"
      }
    ]
  }
];

export const INITIAL_FINANCIAL_TRANSACTIONS = [
  { id: "TRX-001", tanggal: "2026-07-15", keterangan: "Pemasukan Kontrak Acara Klien (Sarah & Michael)", jenisKas: "Masuk (Revenue)", nominal: 13500000, kodeBooking: "SB-2026-001" },
  { id: "TRX-002", tanggal: "2026-07-15", keterangan: "Beban Biaya Produksi Vendor Utama", jenisKas: "Keluar (Beban)", nominal: 8500000, kodeBooking: "SB-2026-001" },
  { id: "TRX-003", tanggal: "2026-08-01", keterangan: "Pembayaran DP Booking Paket Platinum (David & Jessica)", jenisKas: "Masuk (Revenue)", nominal: 5000000, kodeBooking: "SB-2026-002" },
  { id: "TRX-004", tanggal: "2026-08-05", keterangan: "Honorarium Vendor Dokumentasi (Lensa Abadi Studio)", jenisKas: "Keluar (Beban)", nominal: 2500000, kodeBooking: "SB-2026-002" },
  { id: "TRX-005", tanggal: "2026-09-10", keterangan: "Pelunasan Tagihan Acara Pernikahan (Sarah & Michael)", jenisKas: "Masuk (Revenue)", nominal: 5000000, kodeBooking: "SB-2026-001" }
];

export const INITIAL_SYSTEM_SETTINGS = {
  minMarginPct: 35,
  allowAdminViewMargin: true,
  minimalDpRupiah: 1000000
};

export const INITIAL_CASH_OUTFLOWS = [
  {
    id: "BKK-202607-0001",
    voucherNumber: "BKK-202607-0001",
    costType: "DIRECT_EVENT_COST",
    bookingId: "SB-2026-001",
    categoryId: "cat-hpp-mua",
    categoryCode: "HPP-MUA",
    categoryName: "Fee MUA & Hairstylist",
    expenseDate: "2026-07-12",
    vendorPayee: "Ayu Salon (MUA Utama)",
    description: "Honorarium MUA pengantin utama, ibu & perbaikan rias acara Sarah & Michael",
    amount: 1500000,
    paymentMethod: "TRANSFER_BCA",
    receiptUrl: "",
    approvalStatus: "APPROVED",
    createdByRole: "admin",
    approvedBy: "Pemilik Semoga Bridal",
    approvedAt: "2026-07-12T10:30:00Z"
  },
  {
    id: "BKK-202607-0002",
    voucherNumber: "BKK-202607-0002",
    costType: "DIRECT_EVENT_COST",
    bookingId: "SB-2026-001",
    categoryId: "cat-hpp-dokum",
    categoryCode: "HPP-DOKUM",
    categoryName: "Fee Fotografer, Videografer & Video ME",
    expenseDate: "2026-07-15",
    vendorPayee: "Capture Studio Kupang",
    description: "Fee fotografer & video liputan acara pernikahan Sarah & Michael",
    amount: 2500000,
    paymentMethod: "REKENING_OPERASIONAL",
    receiptUrl: "",
    approvalStatus: "APPROVED",
    createdByRole: "admin",
    approvedBy: "Pemilik Semoga Bridal",
    approvedAt: "2026-07-15T14:00:00Z"
  },
  {
    id: "BKK-202607-0003",
    voucherNumber: "BKK-202607-0003",
    costType: "DIRECT_EVENT_COST",
    bookingId: "SB-2026-001",
    categoryId: "cat-hpp-dekor",
    categoryCode: "HPP-DEKOR",
    categoryName: "Dekorasi Pelaminan, Gereja & Mobil",
    expenseDate: "2026-07-16",
    vendorPayee: "Florist & Dekor Tim",
    description: "Bunga segar gereja, kamar pengantin, dan pelaminan Grand Mutiara",
    amount: 2500000,
    paymentMethod: "KAS_TUNAI",
    receiptUrl: "",
    approvalStatus: "PAID",
    createdByRole: "admin",
    approvedBy: "Pemilik Semoga Bridal",
    approvedAt: "2026-07-16T09:15:00Z"
  },
  {
    id: "BKK-202607-0004",
    voucherNumber: "BKK-202607-0004",
    costType: "OPERATIONAL_COST",
    bookingId: null,
    categoryId: "cat-opx-util",
    categoryCode: "OPX-UTIL",
    categoryName: "Listrik, Air, Internet & Kebersihan",
    expenseDate: "2026-07-10",
    vendorPayee: "PLN & Telkom Kupang",
    description: "Pembayaran tagihan listrik, AC ruang fitting & Wi-Fi Studio Juli 2026",
    amount: 1200000,
    paymentMethod: "REKENING_OPERASIONAL",
    receiptUrl: "",
    approvalStatus: "APPROVED",
    createdByRole: "owner",
    approvedBy: "Pemilik Semoga Bridal",
    approvedAt: "2026-07-10T11:00:00Z"
  },
  {
    id: "BKK-202607-0005",
    voucherNumber: "BKK-202607-0005",
    costType: "DIRECT_EVENT_COST",
    bookingId: "SB-2026-002",
    categoryId: "cat-hpp-laundry",
    categoryCode: "HPP-LAUNDRY",
    categoryName: "Laundry & Perbaikan Gaun/Jas Pengantin",
    expenseDate: "2026-07-22",
    vendorPayee: "Royal Dry Clean Kupang",
    description: "Pengajuan laundry premium & pasang payet 2 gaun pengantin Jessica",
    amount: 650000,
    paymentMethod: "KAS_TUNAI",
    receiptUrl: "",
    approvalStatus: "SUBMITTED",
    createdByRole: "admin",
    approvedBy: null,
    approvedAt: null
  }
];

export const INITIAL_FINANCIAL_AUDIT_LOGS = [
  {
    id: "AUD-202607-01",
    tableName: "sb_expenses",
    recordId: "BKK-202607-0001",
    actionType: "APPROVE",
    oldData: { approvalStatus: "SUBMITTED" },
    newData: { approvalStatus: "APPROVED", amount: 1500000 },
    reason: "Sesuai rincian invoice MUA acara Sarah & Michael",
    actorName: "Pemilik Semoga Bridal",
    actorRole: "owner",
    createdAt: "2026-07-12T10:30:00Z"
  }
];
