// Layer Model & Data Katalog Tunggal (Single Source of Truth)
// Siap dimigrasikan ke database relasional (PostgreSQL / Supabase)
// Standarisasi harga integer Rupiah (bebas floating point) & pelabelan DEMO

export const VERIFIED_COMPANY_PROFILE = {
  nama: "Semoga Bridal",
  lokasi: "Kota Kupang, Nusa Tenggara Timur",
  berdiri: "Tahun 2000-an",
  timResmi: "Tahun 2017",
  filosofi: "Nama 'Semoga' adalah doa dan harapan agar setiap keluarga memperoleh pelayanan pernikahan yang baik, indah, dan terjangkau.",
  kapasitas: "Maksimal 1 acara per hari demi totalitas mutu dan ketepatan koordinasi.",
  aturanPelunasan: "Pelunasan diselesaikan maksimal 3 hari sebelum hari H (H-3)."
};

export const JENIS_ACARA = [
  { id: 'ja-wedding', nama: 'Pernikahan (Wedding Ceremony)', deskripsi: 'Pemberkatan gereja/pinangan dan resepsi pernikahan' },
  { id: 'ja-wisuda', nama: 'Dekorasi Wisuda', deskripsi: 'Dekorasi panggung & foto kelulusan/wisuda' },
  { id: 'ja-syukuran', nama: 'Syukuran & Pesta Keluarga', deskripsi: 'Ulang tahun, arisan, syukuran rumah baru' },
  { id: 'ja-duka', nama: 'Dekorasi Acara Duka', deskripsi: 'Dekorasi persemayaman dan penghormatan terakhir' }
];

export const WEDDING_PACKAGES = [
  {
    id: "silver",
    nama: "Paket Silver",
    tagline: "Paket pernikahan esensial & intimate",
    hargaDasar: 7500000, // Rp 7.500.000 sesuai daftar harga resmi
    standardHpp: 3800000, // Standar HPP v1.5 disepakati
    minMarginPct: 35,
    kategori: "Pernikahan",
    coverImage: "/images/portfolio/pelaminan-hijau-karpet.jpg",
    deskripsi: "Paket dasar komprehensif untuk calon mempelai yang menginginkan prosesi sakral yang hangat, rapi, dan berkesan.",
    isInitialAcuan: true,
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
    ketentuan: [
      "Saat mencoba pakaian pengantin wajib memberikan DP minimal Rp 1.000.000",
      "Biaya angkut Pergi Pulang di tanggung Klien",
      "Apabila terjadi pembatalan dari klien maka DP di nyatakan hangus",
      "Pelunasan tiga hari sebelum hari H (H-3)"
    ]
  },
  {
    id: "gold",
    nama: "Paket Gold",
    tagline: "Paket pernikahan komprehensif dengan prewedding lengkap",
    hargaDasar: 10000000, // Rp 10.000.000 sesuai daftar harga resmi
    standardHpp: 5200000, // Standar HPP v1.5 disepakati
    minMarginPct: 35,
    kategori: "Pernikahan",
    coverImage: "/images/portfolio/pelaminan-malam-love.jpg",
    deskripsi: "Pilihan paling populer mencakup sesi prewedding berbusana lengkap, make up orang tua & saksi, 2 jas pria, serta video liputan.",
    isInitialAcuan: true,
    prewedding: [
      "1 Jas + Gaun",
      "Aksesories"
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
    ketentuan: [
      "Saat mencoba pakaian pengantin wajib memberikan DP minimal Rp 1.000.000",
      "Biaya angkut Pergi Pulang di tanggung Klien",
      "Apabila terjadi pembatalan dari klien maka DP di nyatakan hangus",
      "Pelunasan tiga hari sebelum hari H (H-3)"
    ]
  },
  {
    id: "platinum",
    nama: "Paket Platinum",
    tagline: "Paket istimewa mewah dengan photobooth & kue tamu 100 potong",
    hargaDasar: 12500000, // Rp 12.500.000 sesuai daftar harga resmi
    standardHpp: 6800000, // Standar HPP v1.5 disepakati
    minMarginPct: 35,
    kategori: "Pernikahan",
    coverImage: "/images/portfolio/pelaminan-hijau-malam.jpg",
    deskripsi: "Solusi pernikahan agung terlengkap dengan photobooth tamu, video liputan pernikahan, kue tamu 100 potong, dan undangan 200 pcs.",
    isInitialAcuan: true,
    prewedding: [
      "1 Jas + 1 Gaun",
      "Aksesories"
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
    ketentuan: [
      "Saat mencoba pakaian pengantin wajib memberikan DP minimal Rp 1.000.000",
      "Biaya angkut Pergi Pulang di tanggung Klien",
      "Apabila terjadi pembatalan dari klien maka DP di nyatakan hangus",
      "Pelunasan tiga hari sebelum hari H (H-3)"
    ]
  },
  {
    id: "diamond",
    nama: "Paket Diamond",
    tagline: "Paket termewah & terlengkap: Free 2 Jas Ortu, 7 Kebaya Dulang, Souvenir & Video ME",
    hargaDasar: 15000000, // Rp 15.000.000 sesuai daftar harga resmi paket baru
    standardHpp: 8500000, // Standar HPP v1.5 disepakati
    minMarginPct: 35,
    kategori: "Pernikahan",
    coverImage: "/images/portfolio/pelaminan-biru-malam.jpg",
    deskripsi: "Paket mahakarya paling eksklusif dan lengkap dari Semoga Bridal. Menghadirkan fasilitas premium istimewa: Free 2 Jas Orang Tua, Free 7 Kebaya Dulang, Free Souvenir 150 Pcs, hingga Video ME.",
    isInitialAcuan: true,
    prewedding: [
      "1 Jas + 1 Gaun",
      "Aksesories"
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
    ketentuan: [
      "Saat mencoba pakaian pengantin wajib memberikan DP minimal Rp 1.000.000",
      "Biaya angkut Pergi Pulang di tanggung Klien",
      "Apabila terjadi pembatalan dari klien maka DP di nyatakan hangus",
      "Pelunasan tiga hari sebelum hari H (H-3)"
    ]
  }
];

export const OTHER_SERVICES = [
  {
    id: "dekor-wisuda",
    nama: "Paket Dekorasi Wisuda",
    kategori: "Dekorasi",
    hargaDasar: 1500000,
    satuan: "1 Set Acara",
    deskripsi: "Panggung dan backdrop foto wisuda bernuansa modern, rapi, dan estetis untuk perayaan kelulusan universitas.",
    fasilitas: ["Backdrop Bunga & Balon Custom", "Lighting Panggung", "Properti Wisuda", "Karpet", "Bongkar Pasang"],
    isDemo: true
  },
  {
    id: "dekor-syukuran",
    nama: "Paket Dekorasi Syukuran",
    kategori: "Dekorasi",
    hargaDasar: 1800000,
    satuan: "1 Set Acara",
    deskripsi: "Dekorasi hangat dan fleksibel untuk perayaan syukuran rumah baru, ulang tahun, atau arisan keluarga.",
    fasilitas: ["Backdrop Custom Tema", "Standing Flower", "Meja Prasmanan", "Welcome Board"],
    isDemo: true
  },
  {
    id: "dekor-duka",
    nama: "Paket Dekorasi Acara Duka",
    kategori: "Dekorasi",
    hargaDasar: 2200000,
    satuan: "1 Set Acara",
    deskripsi: "Dekorasi persemayaman dan penghormatan terakhir yang agung, rapi, tenang, dan tertata khidmat.",
    fasilitas: ["Kain Penutup Dinding & Peti", "Rangkaian Bunga Segar Salib", "Lilin & Pencahayaan Khidmat", "Tenda Pendukung"],
    isDemo: true
  },
  {
    id: "makeup-reguler",
    nama: "Tata Rias / Make Up Reguler",
    kategori: "Tata Rias",
    hargaDasar: 750000,
    satuan: "1 Orang",
    deskripsi: "Make up profesional tahan lama untuk wisuda, pesta keluarga, atau sesi pemotretan studio.",
    fasilitas: ["Make up HD tahan air & minyak", "Hairdo / Hijab styling", "Softlens & Bulu Mata Kualitas Tinggi"],
    isDemo: true
  }
];

export const ADDON_COMPONENTS = [
  { id: "extra-gaun", nama: "Extra Gaun Pengantin Wanita", hargaSatuan: 2000000, kategori: "Busana", satuan: "1 Gaun" },
  { id: "extra-jas", nama: "Jas Pengantin Pria Tambahan", hargaSatuan: 750000, kategori: "Busana", satuan: "1 Jas" },
  { id: "extra-dekorasi", nama: "Dekorasi Lorong / Entrance Gate Bunga", hargaSatuan: 1200000, kategori: "Dekorasi", satuan: "1 Set" },
  { id: "extra-mua-keluarga", nama: "Make Up Keluarga (2 Orang)", hargaSatuan: 800000, kategori: "Tata Rias", satuan: "2 Orang" },
  { id: "extra-dokumentasi", nama: "Dokumentasi Foto & Video Cinematic", hargaSatuan: 1500000, kategori: "Dokumentasi", satuan: "Tim Liputan" },
  { id: "extra-mc", nama: "MC Acara Profesional Tambahan", hargaSatuan: 1000000, kategori: "MC", satuan: "1 MC" },
  { id: "catering-premium", nama: "Catering Tambahan (+100 Porsi)", hargaSatuan: 2500000, kategori: "Catering", satuan: "100 Porsi" },
  { id: "sound-band", nama: "Sound System & Acoustic Live Band", hargaSatuan: 1000000, kategori: "Hiburan", satuan: "1 Sesi Acara" }
];

export const GALLERY_ITEMS = [
  { id: 1, title: "Pelaminan Emerald & Tirai Champagne", category: "Dekorasi", isPlaceholder: false, url: "/images/portfolio/pelaminan-hijau-emerald.jpg" },
  { id: 2, title: "Sentuhan Tata Rias Adat Pengantin", category: "Tata Rias", isPlaceholder: false, isPortrait: true, url: "/images/portfolio/mua-pengantin-adat.jpg" },
  { id: 3, title: "Prewedding Adat Tenun Ikat & Ti'i Langga", category: "Busana", isPlaceholder: false, isPortrait: true, url: "/images/portfolio/prewedding-tenun-ntt.jpg" },
  { id: 4, title: "Pelaminan Tenda Putih Emas & Mawar Merah", category: "Dekorasi", isPlaceholder: false, url: "/images/portfolio/pelaminan-tenda-merah.jpg" },
  { id: 5, title: "Prewedding Gaun Putih & Tuxedo Klasik", category: "Busana", isPlaceholder: false, isPortrait: true, url: "/images/portfolio/prewedding-gaun-putih.jpg" },
  { id: 6, title: "Dekorasi Kamar Pengantin Luxury Floral", category: "Dekorasi", isPlaceholder: false, url: "/images/portfolio/kamar-pengantin-mewah.jpg" },
  { id: 7, title: "Pelaminan Malam Hijau Emerald & Kue Bertingkat", category: "Resepsi", isPlaceholder: false, url: "/images/portfolio/pelaminan-hijau-malam.jpg" },
  { id: 8, title: "Pelaminan Biru Royal & Cahaya Love", category: "Resepsi", isPlaceholder: false, url: "/images/portfolio/pelaminan-biru-malam.jpg" },
  { id: 9, title: "Pelaminan Malam Elegan Lampu Love", category: "Dekorasi", isPlaceholder: false, url: "/images/portfolio/pelaminan-malam-love.jpg" },
  { id: 10, title: "Pasangan Adat Merah Berlatar Taman Bunga", category: "Resepsi", isPlaceholder: false, isPortrait: true, url: "/images/portfolio/pasangan-adat-bunga.jpg" },
  { id: 11, title: "Pesona Rias Mahkota & Kebaya Navy", category: "Tata Rias", isPlaceholder: false, isPortrait: true, url: "/images/portfolio/pengantin-adat-portrait.jpg" },
  { id: 12, title: "Panggung Pelaminan Merah Satin & Emas", category: "Dekorasi", isPlaceholder: false, url: "/images/portfolio/pelaminan-merah-panggung.jpg" },
  { id: 13, title: "Pelaminan Arch Mawar Merah & Lampu Love", category: "Dekorasi", isPlaceholder: false, url: "/images/portfolio/pelaminan-merah-arch.jpg" },
  { id: 14, title: "Prewedding Adat Ikat Nuansa Hijau Klasik", category: "Busana", isPlaceholder: false, isPortrait: true, url: "/images/portfolio/prewedding-adat-hijau.jpg" },
  { id: 15, title: "Pelaminan Emerald & Kue Pengantin Taman", category: "Resepsi", isPlaceholder: false, url: "/images/portfolio/pelaminan-hijau-karpet.jpg" },
  { id: 16, title: "Pelaminan Putih Aksen Tirai Merah", category: "Dekorasi", isPlaceholder: false, url: "/images/portfolio/pelaminan-putih-merah.jpg" },
  { id: 17, title: "Detail Rias & Henna Pengantin Adat", category: "Tata Rias", isPlaceholder: false, isPortrait: true, url: "/images/portfolio/pengantin-adat-duduk.jpg" },
  { id: 18, title: "Momen Persiapan Pengantin di Kamar Dekorasi", category: "Acara Lain", isPlaceholder: false, isPortrait: true, url: "/images/portfolio/pengantin-kamar-adat.jpg" }
];

// Model Entitas Tambahan (Poin Keputusan 5)
export const INITIAL_NOTIFIKASI = [
  {
    id: "notif-001",
    id_booking: "SB-2026-001",
    penerima: "Pelanggan",
    peran: "pelanggan",
    jenis: "Jadwal Persiapan",
    pesan: "Jadwal Fitting Gaun telah ditetapkan pada 6 Juli 2026 pukul 10:00 di Studio Semoga Bridal.",
    tanggal: "2026-06-25",
    status_baca: false
  },
  {
    id: "notif-002",
    id_booking: "SB-2026-001",
    penerima: "Ayu Salon (MUA)",
    peran: "vendor",
    jenis: "Penugasan Acara",
    pesan: "Anda ditugaskan sebagai MUA untuk acara Sarah & Michael pada 17 Juli 2026 di Grand Mutiara Hotel.",
    tanggal: "2026-06-25",
    status_baca: true
  }
];

export const INITIAL_PEMBAYARAN_VENDOR = [
  {
    id_pembayaran_vendor: "PV-001",
    id_booking: "SB-2026-001",
    id_vendor: "vnd-01",
    nama_vendor: "Ayu Salon",
    jenis_layanan: "MUA",
    nominal_bayar: 1000000,
    tanggal_bayar: "2026-07-12",
    status_lunas: true,
    bukti_transfer: "TRF-BCA-123882",
    catatan: "Honorarium MUA pengantin utama & perbaikan rias"
  },
  {
    id_pembayaran_vendor: "PV-002",
    id_booking: "SB-2026-001",
    id_vendor: "vnd-02",
    nama_vendor: "Capture Studio",
    jenis_layanan: "Dokumentasi",
    nominal_bayar: 2000000,
    tanggal_bayar: "2026-07-12",
    status_lunas: true,
    bukti_transfer: "TRF-BRI-123882",
    catatan: "Honorarium tim fotografer & video liputan"
  }
];

// Master Kategori Akun Pengeluaran Resmi (PRD v1.5 — HPP Event vs OpEx Studio)
export const EXPENSE_CATEGORIES = [
  // DIRECT_EVENT_COST (HPP Acara — Wajib terikat booking_id)
  { id: "cat-hpp-mua", code: "HPP-MUA", nama: "Fee MUA & Hairstylist", costType: "DIRECT_EVENT_COST", deskripsi: "Honorarium penata rias pengantin, orang tua, dan saksi" },
  { id: "cat-hpp-dokum", code: "HPP-DOKUM", nama: "Fee Fotografer, Videografer & Video ME", costType: "DIRECT_EVENT_COST", deskripsi: "Honorarium tim foto/video prewedding, liputan resepsi, dan video ME" },
  { id: "cat-hpp-dekor", code: "HPP-DEKOR", nama: "Dekorasi Pelaminan, Gereja & Mobil", costType: "DIRECT_EVENT_COST", deskripsi: "Bunga segar, properti dekorasi pinangan, gereja, kamar & resepsi" },
  { id: "cat-hpp-mc", code: "HPP-MC", nama: "Fee MC & Sound System Acara", costType: "DIRECT_EVENT_COST", deskripsi: "Honorarium pembawa acara dan sewa perangkat audio resepsi" },
  { id: "cat-hpp-laundry", code: "HPP-LAUNDRY", nama: "Laundry & Perbaikan Gaun/Jas Pengantin", costType: "DIRECT_EVENT_COST", deskripsi: "Dry cleaning gaun/jas dan perbaikan payet khusus acara terkait" },
  { id: "cat-hpp-material", code: "HPP-MATERIAL", nama: "Cetak Undangan, Souvenir & Kue Acara", costType: "DIRECT_EVENT_COST", deskripsi: "Pengadaan kue pengantin, kue tamu, cetak undangan fisik & souvenir" },
  { id: "cat-hpp-kru", code: "HPP-KRU", nama: "Transportasi & Fee Kru Lapangan Acara", costType: "DIRECT_EVENT_COST", deskripsi: "Akomodasi, bensin antar-jemput properti & uang makan tim lapangan" },

  // OPERATIONAL_COST (OpEx Studio — Tanpa booking_id)
  { id: "cat-opx-sewa", code: "OPX-SEWA", nama: "Sewa Galeri / Studio Bridal", costType: "OPERATIONAL_COST", deskripsi: "Biaya sewa ruang kerja, fitting room, dan gudang gaun bulanan" },
  { id: "cat-opx-util", code: "OPX-UTIL", nama: "Listrik, Air, Internet & Kebersihan", costType: "OPERATIONAL_COST", deskripsi: "Tagihan utilitas rutin operasional studio Semoga Bridal" },
  { id: "cat-opx-gaji", code: "OPX-GAJI", nama: "Gaji Staf Tetap & Kasir Studio", costType: "OPERATIONAL_COST", deskripsi: "Gaji bulanan pegawai admin, kasir, dan staf fitting tetap" },
  { id: "cat-opx-mkt", code: "OPX-MKT", nama: "Pemasaran & Iklan Digital", costType: "OPERATIONAL_COST", deskripsi: "Biaya promosi media sosial, cetak brosur, dan pameran wedding" },
  { id: "cat-opx-inv", code: "OPX-INV", nama: "Belanja Inventaris & Kosmetik Umum", costType: "OPERATIONAL_COST", deskripsi: "Pembelian stok makeup umum, jarum, manekin, dan perlengkapan studio" },
  { id: "cat-opx-lain", code: "OPX-LAIN", nama: "Operasional Kantor & Pajak/Perizinan", costType: "OPERATIONAL_COST", deskripsi: "Biaya administrasi umum, alat tulis kantor, dan retribusi" }
];
