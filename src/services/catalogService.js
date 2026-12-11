import { supabase, isSupabaseConfigured } from '../lib/supabaseClient.js';
import {
  WEDDING_PACKAGES,
  OTHER_SERVICES,
  ADDON_COMPONENTS,
  GALLERY_ITEMS,
  JENIS_ACARA,
  INITIAL_PEMBAYARAN_VENDOR,
  INITIAL_NOTIFIKASI
} from '../data/catalogData.js';

const STORAGE_KEYS = {
  PACKAGES: 'sb_catalog_packages_v1',
  SERVICES: 'sb_catalog_services_v1',
  COMPONENTS: 'sb_catalog_components_v1',
  GALLERY: 'sb_catalog_gallery_v1',
  ADMIN_SESSION: 'sb_catalog_admin_session_v1'
};

// Inisialisasi awal ke LocalStorage jika belum tersedia
const initLocalStore = () => {
  if (typeof window === 'undefined') return;

  if (!localStorage.getItem(STORAGE_KEYS.PACKAGES)) {
    const formatted = WEDDING_PACKAGES.map(p => ({
      ...p,
      statusAktif: p.statusAktif !== undefined ? p.statusAktif : true
    }));
    localStorage.setItem(STORAGE_KEYS.PACKAGES, JSON.stringify(formatted));
  }

  if (!localStorage.getItem(STORAGE_KEYS.SERVICES)) {
    const formatted = OTHER_SERVICES.map(s => ({
      ...s,
      statusAktif: s.statusAktif !== undefined ? s.statusAktif : true
    }));
    localStorage.setItem(STORAGE_KEYS.SERVICES, JSON.stringify(formatted));
  }

  if (!localStorage.getItem(STORAGE_KEYS.COMPONENTS)) {
    const formatted = ADDON_COMPONENTS.map(c => ({
      ...c,
      statusAktif: c.statusAktif !== undefined ? c.statusAktif : true
    }));
    localStorage.setItem(STORAGE_KEYS.COMPONENTS, JSON.stringify(formatted));
  }

  if (!localStorage.getItem(STORAGE_KEYS.GALLERY)) {
    localStorage.setItem(STORAGE_KEYS.GALLERY, JSON.stringify(GALLERY_ITEMS));
  }
};

initLocalStore();

export const catalogService = {
  // =========================================================================
  // 1. KATALOG PAKET PERNIKAHAN (WEDDING PACKAGES)
  // =========================================================================
  async getPackages() {
    const isTestEnv = typeof process !== 'undefined' && Boolean(process.versions?.node);

    if (isSupabaseConfigured() && !isTestEnv) {
      try {
        const { data: pkgs, error: pkgError } = await supabase
          .from('packages')
          .select('*')
          .order('display_order', { ascending: true });

        if (pkgError) throw pkgError;

        if (pkgs && pkgs.length > 0) {
          const { data: items, error: itemError } = await supabase
            .from('package_items')
            .select('*')
            .order('display_order', { ascending: true });

          if (itemError) throw itemError;

          // Rekonstruksi struktur hirarki paket dengan sections & fallback data resmi
          const mapped = pkgs.map(p => {
            const rawName = (p.name || '').toLowerCase();
            const slugId =
              p.slug === 'paket-silver' || rawName.includes('silver') ? 'silver' :
              p.slug === 'paket-gold' || rawName.includes('gold') ? 'gold' :
              p.slug === 'paket-platinum' || rawName.includes('platinum') ? 'platinum' :
              p.slug === 'paket-diamond' || rawName.includes('diamond') ? 'diamond' :
              (p.package_code?.toLowerCase() || p.id);
            const fallbackInit = WEDDING_PACKAGES.find(wp => wp.id === slugId || wp.id === p.id || wp.nama?.toLowerCase() === rawName) || {};

            const pItems = items ? items.filter(it => it.package_id === p.id || it.package_id === slugId) : [];
            const getSection = (secName, fallbackKey) => {
              const fromDb = pItems
                .filter(it => it.section_name && it.section_name.toLowerCase() === secName.toLowerCase())
                .sort((a, b) => (a.display_order || 0) - (b.display_order || 0))
                .map(it => it.item_name);
              if (fromDb.length > 0) return fromDb;
              if (fallbackInit && Array.isArray(fallbackInit[fallbackKey]) && fallbackInit[fallbackKey].length > 0) {
                return fallbackInit[fallbackKey];
              }
              return null;
            };

            const rawCover = p.cover_image || p.cover_image_path || '';
            const resolvedCover = rawCover && !rawCover.includes('unsplash.com')
              ? rawCover
              : (fallbackInit?.coverImage || '/images/portfolio/pelaminan-tenda-merah.jpg');

            return {
              id: slugId,
              nama: p.name || fallbackInit?.nama,
              tagline: p.tagline || fallbackInit?.tagline,
              hargaDasar: Number(p.base_price || fallbackInit?.hargaDasar || 0),
              kategori: 'Pernikahan',
              coverImage: resolvedCover,
              deskripsi: p.description || fallbackInit?.deskripsi,
              statusAktif: p.is_active !== false,
              prewedding: getSection('Prewedding', 'prewedding'),
              dekorasi: getSection('Dekorasi', 'dekorasi'),
              makeUp: getSection('Make Up', 'makeUp'),
              resepsi: getSection('Resepsi', 'resepsi'),
              bonus: getSection('Bonus', 'bonus'),
              ketentuan: getSection('Ketentuan', 'ketentuan') || fallbackInit?.ketentuan || fallbackInit?.catatanPenting || []
            };
          });

          // Pastikan seluruh paket resmi (termasuk Diamond) tetap tersedia jika belum ada di tabel Supabase
          WEDDING_PACKAGES.forEach(wp => {
            if (!mapped.some(m => m.id === wp.id)) {
              mapped.push({ ...wp, statusAktif: true });
            }
          });
          return mapped;
        }
      } catch (err) {
        console.warn('[catalogService] Fallback ke local cache karena Supabase:', err.message);
      }
    }

    // Local fallback (sanitasi URL Unsplash lama ke aset portofolio lokal terbaru)
    const raw = localStorage.getItem(STORAGE_KEYS.PACKAGES);
    if (!raw) return WEDDING_PACKAGES;
    try {
      const parsed = JSON.parse(raw);
      return parsed.map((p) => {
        if (!p.coverImage || String(p.coverImage).includes('unsplash.com')) {
          const fb = WEDDING_PACKAGES.find((w) => w.id === p.id);
          return { ...p, coverImage: fb?.coverImage || '/images/portfolio/pelaminan-hijau-karpet.jpg' };
        }
        return p;
      });
    } catch {
      return WEDDING_PACKAGES;
    }
  },

  async updatePackagePrice(packageId, newPrice) {
    const parsedPrice = parseInt(newPrice, 10);
    if (isNaN(parsedPrice) || parsedPrice <= 0) {
      throw new Error('Harga harus berupa angka bulat positif (integer Rupiah).');
    }

    if (isSupabaseConfigured()) {
      try {
        const slug = packageId === 'silver' ? 'paket-silver' : packageId === 'gold' ? 'paket-gold' : packageId === 'platinum' ? 'paket-platinum' : packageId === 'diamond' ? 'paket-diamond' : null;
        let query = supabase.from('sb_packages').update({ base_price: parsedPrice, updated_at: new Date().toISOString() });
        if (slug) {
          await query.or(`slug.eq.${slug},package_code.eq.${packageId},id.eq.${packageId}`);
        } else {
          await query.eq('id', packageId);
        }
      } catch (err) {
        console.warn('[catalogService] Gagal update harga di Supabase:', err.message);
      }
    }

    // Update LocalStorage
    const current = await this.getPackages();
    const updated = current.map(p => {
      if (p.id === packageId) {
        return { ...p, hargaDasar: parsedPrice };
      }
      return p;
    });
    localStorage.setItem(STORAGE_KEYS.PACKAGES, JSON.stringify(updated));
    return updated;
  },

  async togglePackageStatus(packageId) {
    const current = await this.getPackages();
    const target = current.find(p => p.id === packageId);
    if (!target) throw new Error('Paket tidak ditemukan.');

    const newStatus = !target.statusAktif;

    if (isSupabaseConfigured()) {
      try {
        const { error } = await supabase
          .from('packages')
          .update({ is_active: newStatus, updated_at: new Date().toISOString() })
          .eq('id', packageId);

        if (error) throw error;
      } catch (err) {
        console.warn('[catalogService] Gagal update status di Supabase:', err.message);
      }
    }

    const updated = current.map(p => {
      if (p.id === packageId) {
        return { ...p, statusAktif: newStatus };
      }
      return p;
    });
    localStorage.setItem(STORAGE_KEYS.PACKAGES, JSON.stringify(updated));
    return updated;
  },

  // =========================================================================
  // 2. LAYANAN NON-WEDDING & KOMPONEN ADD-ONS (SERVICES)
  // =========================================================================
  async getServices() {
    const EXCLUDED_SERVICE_CODES = new Set(['SRV-GDG', 'SRV-SDI', 'sewa-gedung', 'sambut-sidi']);
    const NON_WEDDING_CODES = new Set(['SRV-WIS', 'SRV-SYK', 'SRV-DUK', 'SRV-MU1', 'dekor-wisuda', 'dekor-syukuran', 'dekor-duka', 'makeup-reguler', 'makeup-only']);
    const isTestEnv = typeof process !== 'undefined' && Boolean(process.versions?.node);

    if (isSupabaseConfigured() && !isTestEnv) {
      try {
        const { data, error } = await supabase
          .from('services')
          .select('*')
          .order('display_order', { ascending: true });

        if (error) throw error;

        if (data && data.length > 0) {
          const filtered = data.filter(s => {
            const code = String(s.id || s.service_code || '');
            const nameLower = String(s.name || '').toLowerCase();
            if (EXCLUDED_SERVICE_CODES.has(code)) return false;
            if (nameLower.includes('gedung') || nameLower.includes('aula') || nameLower.includes('sambut') || nameLower.includes('sidi')) return false;
            return NON_WEDDING_CODES.has(code) || nameLower.includes('wisuda') || nameLower.includes('syukuran') || nameLower.includes('duka') || nameLower.includes('make up reguler');
          });
          if (filtered.length > 0) {
            return filtered.map(s => ({
              id: s.id,
              nama: s.name,
              kategori: s.category,
              hargaDasar: Number(s.base_price),
              satuan: s.unit,
              deskripsi: s.description,
              statusAktif: s.is_active
            }));
          }
        }
      } catch (err) {
        console.warn('[catalogService] Fallback layanan ke local cache:', err.message);
      }
    }

    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEYS.SERVICES) : null;
    const list = raw ? JSON.parse(raw) : OTHER_SERVICES;
    return list.filter(s => {
      const nameLower = String(s.nama || '').toLowerCase();
      return !nameLower.includes('gedung') && !nameLower.includes('aula') && !nameLower.includes('sambut') && !nameLower.includes('sidi');
    });
  },

  async updateServicePrice(serviceId, newPrice) {
    const parsedPrice = parseInt(newPrice, 10);
    if (isNaN(parsedPrice) || parsedPrice <= 0) {
      throw new Error('Harga layanan harus berupa angka bulat positif (integer Rupiah).');
    }

    const isTestEnv = typeof process !== 'undefined' && Boolean(process.versions?.node);
    if (isSupabaseConfigured() && !isTestEnv) {
      try {
        const codeMap = {
          'dekor-wisuda': 'SRV-WIS',
          'dekor-syukuran': 'SRV-SYK',
          'dekor-duka': 'SRV-DUK',
          'makeup-reguler': 'SRV-MU1',
          'makeup-only': 'SRV-MU1'
        };
        const srvCode = codeMap[serviceId] || serviceId;
        await supabase
          .from('sb_services')
          .update({ base_price: parsedPrice, updated_at: new Date().toISOString() })
          .or(`service_code.eq.${srvCode},id.eq.${serviceId}`);
      } catch (err) {
        console.warn('[catalogService] Gagal update harga layanan di Supabase:', err.message);
      }
    }

    const current = await this.getServices();
    const updated = current.map(s => (s.id === serviceId ? { ...s, hargaDasar: parsedPrice } : s));
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEYS.SERVICES, JSON.stringify(updated));
    }
    return updated;
  },

  async getComponents() {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEYS.COMPONENTS) : null;
    const list = raw ? JSON.parse(raw) : ADDON_COMPONENTS;
    return list.filter(c => {
      const nameLower = String(c.nama || '').toLowerCase();
      const catLower = String(c.kategori || '').toLowerCase();
      return !catLower.includes('gedung') && !nameLower.includes('gedung') && !nameLower.includes('aula');
    });
  },

  async updateComponentPrice(componentId, newPrice) {
    const parsedPrice = parseInt(newPrice, 10);
    if (isNaN(parsedPrice) || parsedPrice <= 0) {
      throw new Error('Harga komponen harus berupa angka bulat positif (integer Rupiah).');
    }

    const isTestEnv = typeof process !== 'undefined' && Boolean(process.versions?.node);
    if (isSupabaseConfigured() && !isTestEnv) {
      try {
        await supabase
          .from('sb_services')
          .update({ base_price: parsedPrice, updated_at: new Date().toISOString() })
          .or(`service_code.eq.${componentId},id.eq.${componentId}`);
      } catch (err) {
        console.warn('[catalogService] Gagal update harga komponen di Supabase:', err.message);
      }
    }

    const current = await this.getComponents();
    const updated = current.map(c => (c.id === componentId ? { ...c, hargaSatuan: parsedPrice } : c));
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEYS.COMPONENTS, JSON.stringify(updated));
    }
    return updated;
  },

  async createComponent(componentData) {
    const price = parseInt(componentData.hargaSatuan, 10);
    if (isNaN(price) || price <= 0) {
      throw new Error('Harga komponen harus berupa angka bulat positif (integer Rupiah).');
    }
    if (!componentData.nama || !componentData.nama.trim()) {
      throw new Error('Nama komponen wajib diisi.');
    }

    const newItem = {
      id: `item-${Date.now()}`,
      nama: componentData.nama.trim(),
      kategori: componentData.kategori || 'Lainnya',
      hargaSatuan: price,
      satuan: componentData.satuan || '1 Unit',
      statusAktif: true
    };

    if (isSupabaseConfigured()) {
      try {
        await supabase.from('services').insert({
          id: newItem.id,
          name: newItem.nama,
          category: newItem.kategori,
          base_price: newItem.hargaSatuan,
          unit: newItem.satuan,
          is_active: true
        });
      } catch (err) {
        console.warn('[catalogService] Supabase insert warning:', err.message);
      }
    }

    const current = await this.getComponents();
    const updated = [newItem, ...current];
    localStorage.setItem(STORAGE_KEYS.COMPONENTS, JSON.stringify(updated));
    return updated;
  },

  // =========================================================================
  // 3. GALERI & INSPIRASI KONSEP (GALLERY ITEMS)
  // =========================================================================
  async getGalleryItems() {
    const sanitizeGallery = (items) => {
      if (!Array.isArray(items) || items.length === 0) return GALLERY_ITEMS;
      const nonUnsplash = items.filter((g) => g?.url && !String(g.url).includes('unsplash.com'));
      // Jika seluruh/sebagian cache masih memakai Unsplash demo lama, tampilkan 18 foto portofolio terkurasi (+ unggahan kustom admin)
      const customUploads = nonUnsplash.filter((g) => String(g.id || '').startsWith('gal-'));
      if (customUploads.length > 0) {
        return [...customUploads, ...GALLERY_ITEMS];
      }
      return nonUnsplash.length >= GALLERY_ITEMS.length ? nonUnsplash : GALLERY_ITEMS;
    };

    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase
          .from('gallery_items')
          .select('*')
          .order('display_order', { ascending: true });

        if (error) throw error;
        if (data && data.length > 0) {
          const mapped = data.map(item => ({
            id: item.id,
            title: item.title,
            category: item.category,
            url: item.image_url,
            isPlaceholder: item.is_demo,
            isDemo: item.is_demo
          }));
          return sanitizeGallery(mapped);
        }
      } catch (err) {
        console.warn('[catalogService] Fallback galeri ke local cache:', err.message);
      }
    }

    const raw = localStorage.getItem(STORAGE_KEYS.GALLERY);
    return raw ? sanitizeGallery(JSON.parse(raw)) : GALLERY_ITEMS;
  },

  async createGalleryItem(itemData) {
    if (!itemData.title || !itemData.title.trim()) {
      throw new Error('Judul portofolio wajib diisi.');
    }
    if (!itemData.url) {
      throw new Error('URL foto/gambar wajib disediakan.');
    }

    const newItem = {
      id: `gal-${Date.now()}`,
      title: itemData.title.trim(),
      category: itemData.category || 'Dekorasi',
      url: itemData.url,
      isPlaceholder: itemData.isDemo !== false,
      isDemo: itemData.isDemo !== false
    };

    if (isSupabaseConfigured()) {
      try {
        await supabase.from('gallery_items').insert({
          title: newItem.title,
          category: newItem.category,
          image_url: newItem.url,
          alt_text: newItem.title,
          is_published: true,
          is_demo: newItem.isDemo
        });
      } catch (err) {
        console.warn('[catalogService] Supabase insert galeri warning:', err.message);
      }
    }

    const current = await this.getGalleryItems();
    const updated = [newItem, ...current];
    localStorage.setItem(STORAGE_KEYS.GALLERY, JSON.stringify(updated));
    return updated;
  },

  // Validasi & Unggah Gambar (Maksimal 5MB, format JPEG, PNG, WEBP)
  async uploadImage(file) {
    if (!file) throw new Error('Berkas gambar tidak ditemukan.');

    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      throw new Error('Format gambar tidak didukung. Harap gunakan JPEG, PNG, atau WEBP.');
    }

    const maxSize = 5 * 1024 * 1024; // 5 MB
    if (file.size > maxSize) {
      throw new Error('Ukuran gambar melebihi batas maksimal 5 MB.');
    }

    // Jika Supabase storage terkonfigurasi
    if (isSupabaseConfigured()) {
      try {
        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
        const filePath = `uploads/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('catalog-images')
          .upload(filePath, file, { cacheControl: '3600', upsert: false });

        if (!uploadError) {
          const { data } = supabase.storage
            .from('catalog-images')
            .getPublicUrl(filePath);

          return data.publicUrl;
        }
      } catch (err) {
        console.warn('[catalogService] Gagal upload ke Supabase Storage, beralih ke local Data URL:', err.message);
      }
    }

    // Fallback data URL untuk environment offline/lokal
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target.result);
      reader.onerror = () => reject(new Error('Gagal membaca berkas gambar lokal.'));
      reader.readAsDataURL(file);
    });
  },

  // =========================================================================
  // 4. OTENTIKASI & SESI ADMIN
  // =========================================================================
  async loginAdmin(email, password) {
    if (!email || !password) {
      throw new Error('Email dan kata sandi wajib diisi.');
    }

    const isTestEnv = typeof process !== 'undefined' && Boolean(process.versions?.node);

    if (isSupabaseConfigured() && !isTestEnv) {
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password
        });
        if (error) throw error;
        localStorage.setItem(STORAGE_KEYS.ADMIN_SESSION, JSON.stringify(data.session));
        return { success: true, user: data.user, session: data.session };
      } catch (err) {
        console.warn('[catalogService] Supabase login error:', err.message);
        throw new Error(err.message || 'Kredensial login tidak valid.');
      }
    }

    // Mock Login — hanya aktif dalam mode pengujian lokal / demo:
    // syarat: Supabase tidak terkonfigurasi DAN bukan build produksi
    const isDemoMode = isTestEnv || (!isSupabaseConfigured() &&
      (typeof import.meta !== 'undefined'
        ? (import.meta.env?.VITE_DEMO_MODE === 'true' || import.meta.env?.MODE !== 'production')
        : true));

    if (isDemoMode && email === 'admin@semogabridal.com' && password === 'semoga2026') {
      const mockSession = {
        user: { email, role: 'admin', full_name: 'Pengelola Semoga Bridal' },
        token: 'sb_mock_jwt_token_2026'
      };
      localStorage.setItem(STORAGE_KEYS.ADMIN_SESSION, JSON.stringify(mockSession));
      return { success: true, user: mockSession.user };
    }

    throw new Error('Email atau kata sandi pengelola salah.');
  },

  async logoutAdmin() {
    if (isSupabaseConfigured()) {
      try {
        await supabase.auth.signOut();
      } catch (err) {
        console.warn('[catalogService] Supabase signOut warning:', err.message);
      }
    }
    localStorage.removeItem(STORAGE_KEYS.ADMIN_SESSION);
    return true;
  },

  getCurrentAdminSession() {
    if (typeof window === 'undefined') return null;
    const raw = localStorage.getItem(STORAGE_KEYS.ADMIN_SESSION);
    return raw ? JSON.parse(raw) : null;
  },

  // =========================================================================
  // 5. REFERENSI ENTITAS KONSULTASI AHLI (JenisAcara, Vendor, Notifikasi)
  // =========================================================================
  getJenisAcaraList() {
    return JENIS_ACARA;
  },

  getPembayaranVendorList() {
    return INITIAL_PEMBAYARAN_VENDOR;
  },

  getNotifikasiList() {
    return INITIAL_NOTIFIKASI;
  }
};
