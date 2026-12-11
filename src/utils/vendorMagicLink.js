/**
 * vendorMagicLink.js
 * Utility untuk membuat, memvalidasi, dan mengelola Vendor Magic Link.
 * Implementasi pure-client (browser) tanpa Supabase Edge Functions,
 * menggunakan Web Crypto API (SubtleCrypto) untuk hashing token.
 *
 * Desain Keamanan:
 * - Token: 32-byte random, URL-safe base64 (via crypto.getRandomValues)
 * - Penyimpanan: SHA-256 hash di localStorage / sb_vendor_links
 * - Token asli HANYA tampil sekali (saat generate/regenerate)
 * - Satu link aktif per vendor (regenerate nonaktifkan yang lama)
 */

import { supabase, isSupabaseConfigured } from '../lib/supabaseClient.js';
import { INITIAL_VENDORS } from '../data/initialData.js';

// ─── LocalStorage key untuk vendor magic links ─────────────────────────────
export const LS_VENDOR_LINKS = 'semoga_vendor_magic_links';
export const LS_VENDOR_ACCESS_LOGS = 'semoga_vendor_access_logs';
export const LS_PUBLIC_BASE_URL = 'semoga_public_base_url';

// ─── Konfigurasi ────────────────────────────────────────────────────────────
export const MAGIC_LINK_DEFAULT_EXPIRY_DAYS = null; // null = tanpa batas
export const TOKEN_BYTES = 32; // 32 byte → 43 karakter base64url
const MAGIC_LINK_PREFIX = 'ml1|';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function serializeMagicLinkAccessToken(linkRecord) {
  if (!linkRecord?.tokenHash) return null;
  return [
    'ml1',
    linkRecord.status || 'aktif',
    linkRecord.tokenHash,
    linkRecord.expiresAt || '',
    linkRecord.createdAt || new Date().toISOString()
  ].join('|');
}

export function parseMagicLinkAccessToken(rawValue) {
  if (typeof rawValue !== 'string' || !rawValue.startsWith(MAGIC_LINK_PREFIX)) return null;
  const [, status, tokenHash, expiresAt, createdAt] = rawValue.split('|');
  if (!tokenHash) return null;
  return {
    status: status || 'aktif',
    tokenHash,
    expiresAt: expiresAt || null,
    createdAt: createdAt || null,
  };
}

export function getPublicBaseUrl() {
  try {
    const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(LS_PUBLIC_BASE_URL) : '';
    if (saved && /^https?:\/\/.+/i.test(saved.trim())) {
      return saved.trim().replace(/\/+$/, '');
    }
  } catch { /* noop */ }

  const envUrl =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_PUBLIC_SITE_URL
      ? import.meta.env.VITE_PUBLIC_SITE_URL
      : '';
  if (envUrl && /^https?:\/\/.+/i.test(envUrl.trim())) {
    return envUrl.trim().replace(/\/+$/, '');
  }

  return typeof window !== 'undefined' && window.location?.origin ? window.location.origin : '';
}

export function setPublicBaseUrl(url) {
  try {
    if (!url || !url.trim()) {
      localStorage.removeItem(LS_PUBLIC_BASE_URL);
      return '';
    }
    const normalized = url.trim().replace(/\/+$/, '');
    localStorage.setItem(LS_PUBLIC_BASE_URL, normalized);
    return normalized;
  } catch {
    return '';
  }
}

export function isLocalOriginUrl(url) {
  const target = url || getPublicBaseUrl();
  return /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|192\.168\.|10\.)/i.test(target || '');
}

// ─── Helpers ────────────────────────────────────────────────────────────────

/**
 * Generate token acak kriptografis (URL-safe base64, tanpa padding).
 * Contoh hasil: "aB3x9Kp2nQ7mLvW0jRdYcHfT5sEuZoNi4gCbX1A6yM8"
 */
export function generateRawToken() {
  const bytes = new Uint8Array(TOKEN_BYTES);
  crypto.getRandomValues(bytes);
  // Convert to URL-safe base64 (RFC 4648)
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/**
 * Hash token menggunakan SHA-256 (browser Web Crypto API).
 * Returns hex string.
 */
export async function hashToken(rawToken) {
  const encoder = new TextEncoder();
  const data = encoder.encode(rawToken);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Build URL lengkap untuk magic link (lintas perangkat menggunakan public base URL).
 */
export function buildMagicLinkUrl(rawToken) {
  const base = getPublicBaseUrl();
  return `${base}/?vendor-akses=1&token=${encodeURIComponent(rawToken)}`;
}

// ─── LocalStorage CRUD ──────────────────────────────────────────────────────

function lsGet(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function lsSet(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch { /* noop */ }
}

/** Ambil semua link records */
export function getAllVendorLinks() {
  return lsGet(LS_VENDOR_LINKS, []);
}

/** Ambil link aktif untuk vendorId tertentu */
export function getActiveLinkForVendor(vendorId) {
  const links = getAllVendorLinks();
  return links.find(
    (l) => l.vendorId === vendorId && l.status === 'aktif'
  ) || null;
}

/** Simpan/update semua links */
function saveAllLinks(links) {
  lsSet(LS_VENDOR_LINKS, links);
}

// ─── Supabase Sync Helpers (Lintas Perangkat) ───────────────────────────────

function mapSupabaseVendorRow(row) {
  if (!row) return null;
  return {
    id: row.vendor_code || row.id,
    rawId: row.id,
    profileId: row.profile_id || null,
    nama: row.vendor_name,
    jenisLayanan: row.vendor_category || '',
    statusAktif: row.is_active !== false,
    kontak: row.phone || '',
    email: row.email || '',
    fee: Number(row.default_fee || 0),
    isReplacement: Boolean(row.is_replacement),
    tier: row.is_replacement ? 'Mitra Pengganti' : 'Mitra Utama',
    accessToken: row.access_token || '',
    rekeningInfo: row.rekening_info || '',
  };
}

async function findSupabaseVendorRow(vendorId) {
  if (!isSupabaseConfigured() || !supabase || !vendorId) return null;
  try {
    const { data: byCode } = await supabase
      .from('sb_vendors')
      .select('*')
      .eq('vendor_code', vendorId)
      .maybeSingle();
    if (byCode) return byCode;

    if (UUID_REGEX.test(vendorId)) {
      const { data: byId } = await supabase
        .from('sb_vendors')
        .select('*')
        .eq('id', vendorId)
        .maybeSingle();
      if (byId) return byId;
    }
  } catch (err) {
    console.warn('[vendorMagicLink] findSupabaseVendorRow warning:', err.message);
  }
  return null;
}

export async function syncMagicLinkToSupabase(vendorId, linkRecord) {
  if (!isSupabaseConfigured() || !supabase || !vendorId || !linkRecord) return false;
  const serialized = serializeMagicLinkAccessToken(linkRecord);
  if (!serialized) return false;

  try {
    const existing = await findSupabaseVendorRow(vendorId);
    if (existing) {
      const { error } = await supabase
        .from('sb_vendors')
        .update({
          access_token: serialized,
          updated_at: new Date().toISOString(),
        })
        .eq('id', existing.id);
      if (error) {
        console.warn('[vendorMagicLink] update sb_vendors access_token warning:', error.message);
        return false;
      }
      return true;
    }

    // Jika vendor belum ada di sb_vendors (mis. data awal/demo), insert sekaligus agar link aktif di perangkat lain
    const cachedVendors = lsGet('bridal_vendors', INITIAL_VENDORS);
    const localVendor = [...cachedVendors, ...INITIAL_VENDORS].find(
      (v) => v.id === vendorId || v.rawId === vendorId
    );
    if (!localVendor) return false;

    const { error: insErr } = await supabase.from('sb_vendors').insert({
      vendor_code: localVendor.id || vendorId,
      vendor_name: localVendor.nama || 'Mitra Vendor',
      vendor_category: localVendor.jenisLayanan || 'Mitra',
      phone: localVendor.kontak || '-',
      email: localVendor.email || null,
      default_fee: Number(localVendor.fee || 0),
      is_replacement: Boolean(localVendor.isReplacement),
      rekening_info: localVendor.rekeningInfo || null,
      is_active: localVendor.statusAktif !== false,
      access_token: serialized,
    });
    if (insErr) {
      console.warn('[vendorMagicLink] insert missing sb_vendors warning:', insErr.message);
      return false;
    }
    return true;
  } catch (err) {
    console.warn('[vendorMagicLink] syncMagicLinkToSupabase warning:', err.message);
    return false;
  }
}

/**
 * Sinkronkan status link dari daftar vendors Supabase ke localStorage agar UI Admin konsisten antar sesi.
 */
export function syncVendorLinksFromSupabase(vendorsList = []) {
  if (!Array.isArray(vendorsList) || vendorsList.length === 0) return;
  const currentLinks = getAllVendorLinks();
  let changed = false;

  vendorsList.forEach((v) => {
    const rawAccess = v?.accessToken || v?.access_token;
    const parsed = parseMagicLinkAccessToken(rawAccess);
    if (!parsed) return;

    const vendorId = v.id || v.vendor_code;
    const existingIdx = currentLinks.findIndex(
      (l) => l.vendorId === vendorId && l.tokenHash === parsed.tokenHash
    );
    if (existingIdx >= 0) {
      if (currentLinks[existingIdx].status !== parsed.status) {
        currentLinks[existingIdx] = {
          ...currentLinks[existingIdx],
          status: parsed.status,
          expiresAt: parsed.expiresAt || currentLinks[existingIdx].expiresAt || null,
        };
        changed = true;
      }
    } else {
      // Nonaktifkan link lokal lama agar status mengikuti record terbaru dari Supabase
      for (let i = 0; i < currentLinks.length; i++) {
        if (currentLinks[i].vendorId === vendorId && currentLinks[i].status === 'aktif') {
          currentLinks[i] = { ...currentLinks[i], status: 'nonaktif' };
        }
      }
      currentLinks.push({
        id: `vl-sb-${parsed.tokenHash.slice(0, 10)}`,
        vendorId,
        tokenHash: parsed.tokenHash,
        status: parsed.status,
        expiresAt: parsed.expiresAt || null,
        lastAccessedAt: null,
        createdBy: 'admin',
        createdAt: parsed.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      changed = true;
    }
  });

  if (changed) {
    saveAllLinks(currentLinks);
  }
}

/**
 * Daftarkan rawToken yang dibuat oleh createVendorAccount ke penyimpanan magic link.
 */
export async function registerRawTokenForVendor(vendorId, rawToken, adminId = 'admin', expiryDays = null) {
  const tokenHash = await hashToken(rawToken);
  const expiresAt = expiryDays
    ? new Date(Date.now() + expiryDays * 24 * 60 * 60 * 1000).toISOString()
    : null;

  const links = getAllVendorLinks().map((l) =>
    l.vendorId === vendorId && l.status === 'aktif'
      ? { ...l, status: 'nonaktif', deactivatedAt: new Date().toISOString() }
      : l
  );

  const newLink = {
    id: `vl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    vendorId,
    tokenHash,
    status: 'aktif',
    expiresAt,
    lastAccessedAt: null,
    createdBy: adminId,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  links.push(newLink);
  saveAllLinks(links);

  return { rawToken, tokenHash, linkRecord: newLink, serialized: serializeMagicLinkAccessToken(newLink) };
}

// ─── Core Operations ────────────────────────────────────────────────────────

/**
 * Generate magic link baru untuk vendorId.
 * Nonaktifkan link lama yang masih aktif, lalu sinkronkan ke Supabase agar bisa dibuka di perangkat lain.
 * Returns { rawToken, linkRecord } — rawToken HANYA tersedia sekali.
 */
export async function generateMagicLink(vendorId, adminId = 'admin', expiryDays = null) {
  const rawToken = generateRawToken();
  const { linkRecord } = await registerRawTokenForVendor(vendorId, rawToken, adminId, expiryDays);
  await syncMagicLinkToSupabase(vendorId, linkRecord);
  return { rawToken, linkRecord };
}

/**
 * Regenerate link (sama dengan generate, nonaktifkan yang lama).
 * Alias untuk generateMagicLink.
 */
export async function regenerateMagicLink(vendorId, adminId = 'admin') {
  return generateMagicLink(vendorId, adminId);
}

/**
 * Toggle status link: aktif ↔ nonaktif.
 */
export function toggleLinkStatus(linkId) {
  let targetRecord = null;
  const links = getAllVendorLinks().map((l) => {
    if (l.id !== linkId) return l;
    const newStatus = l.status === 'aktif' ? 'nonaktif' : 'aktif';
    targetRecord = { ...l, status: newStatus, updatedAt: new Date().toISOString() };
    return targetRecord;
  });
  saveAllLinks(links);
  if (targetRecord) {
    syncMagicLinkToSupabase(targetRecord.vendorId, targetRecord);
  }
  return targetRecord;
}

/**
 * Nonaktifkan semua link untuk vendorId (dipanggil saat vendor dihapus/dinonaktifkan).
 */
export function deactivateAllLinksForVendor(vendorId) {
  let latest = null;
  const links = getAllVendorLinks().map((l) => {
    if (l.vendorId !== vendorId) return l;
    latest = { ...l, status: 'nonaktif', deactivatedAt: new Date().toISOString() };
    return latest;
  });
  saveAllLinks(links);
  if (latest) {
    syncMagicLinkToSupabase(vendorId, latest);
  }
}

// ─── Token Validation ───────────────────────────────────────────────────────

/**
 * Validasi rawToken dari URL dan return { valid, vendorId, linkId, vendorRecord, reason }.
 * Memeriksa localStorage dan Supabase sb_vendors agar tautan berfungsi lintas perangkat/browser.
 */
export async function validateToken(rawToken) {
  // Rate-limit check (sederhana, client-side)
  const logs = lsGet(LS_VENDOR_ACCESS_LOGS, []);
  const oneMinuteAgo = Date.now() - 60_000;
  const recentFails = logs.filter(
    (l) => l.hasil === 'gagal' && new Date(l.createdAt).getTime() > oneMinuteAgo
  );
  if (recentFails.length >= 10) {
    appendAccessLog({ vendorId: null, linkId: null, hasil: 'gagal', reason: 'rate_limit' });
    return { valid: false, reason: 'too_many_attempts', vendorId: null };
  }

  if (!rawToken) {
    appendAccessLog({ vendorId: null, linkId: null, hasil: 'gagal', reason: 'no_token' });
    return { valid: false, reason: 'invalid', vendorId: null };
  }

  const cleanToken = String(rawToken).trim();
  const tokenHash = await hashToken(cleanToken);
  const links = getAllVendorLinks();
  const localLink = links.find((l) => l.tokenHash === tokenHash);

  // 1. Cek Supabase sb_vendors lebih dulu jika online/terkonfigurasi (mendukung buka di perangkat/browser lain)
  if (isSupabaseConfigured() && supabase) {
    try {
      const { data: sbRows, error } = await supabase
        .from('sb_vendors')
        .select('*')
        .eq('is_active', true);

      if (!error && Array.isArray(sbRows)) {
        const matchedRow = sbRows.find((row) => {
          const parsed = parseMagicLinkAccessToken(row.access_token);
          if (parsed && parsed.tokenHash === tokenHash) return true;
          if (row.access_token === cleanToken) return true;
          return false;
        });

        if (matchedRow) {
          const parsed = parseMagicLinkAccessToken(matchedRow.access_token);
          const remoteStatus = parsed ? parsed.status : 'aktif';
          const remoteExpiresAt = parsed ? parsed.expiresAt : null;
          const mappedVendor = mapSupabaseVendorRow(matchedRow);

          if (remoteStatus !== 'aktif') {
            appendAccessLog({ vendorId: mappedVendor.id, linkId: matchedRow.id, hasil: 'gagal', reason: 'inactive' });
            return { valid: false, reason: 'invalid', vendorId: null };
          }

          if (remoteExpiresAt && new Date(remoteExpiresAt) < new Date()) {
            appendAccessLog({ vendorId: mappedVendor.id, linkId: matchedRow.id, hasil: 'gagal', reason: 'expired' });
            return { valid: false, reason: 'invalid', vendorId: null };
          }

          appendAccessLog({ vendorId: mappedVendor.id, linkId: localLink?.id || matchedRow.id, hasil: 'berhasil', reason: 'ok' });
          return {
            valid: true,
            vendorId: mappedVendor.id,
            linkId: localLink?.id || matchedRow.id,
            vendorRecord: mappedVendor,
          };
        }

        // Jika token ada secara lokal, pastikan tidak sudah diganti/dinonaktifkan di Supabase
        if (localLink) {
          const remoteOwner = sbRows.find(
            (r) => r.vendor_code === localLink.vendorId || r.id === localLink.vendorId
          );
          if (remoteOwner) {
            const remoteParsed = parseMagicLinkAccessToken(remoteOwner.access_token);
            if (remoteParsed && (remoteParsed.tokenHash !== tokenHash || remoteParsed.status !== 'aktif')) {
              appendAccessLog({ vendorId: localLink.vendorId, linkId: localLink.id, hasil: 'gagal', reason: 'revoked_remotely' });
              return { valid: false, reason: 'invalid', vendorId: null };
            }
          }
        }
      }
    } catch (err) {
      console.warn('[vendorMagicLink] Supabase validation fallback to local:', err.message);
    }
  }

  // 2. Fallback / Offline Validation (localStorage)
  const link = localLink;
  if (!link) {
    appendAccessLog({ vendorId: null, linkId: null, hasil: 'gagal', reason: 'not_found' });
    return { valid: false, reason: 'invalid', vendorId: null };
  }

  if (link.status !== 'aktif') {
    appendAccessLog({ vendorId: link.vendorId, linkId: link.id, hasil: 'gagal', reason: 'inactive' });
    return { valid: false, reason: 'invalid', vendorId: null };
  }

  if (link.expiresAt && new Date(link.expiresAt) < new Date()) {
    // Tandai kedaluwarsa
    const updated = getAllVendorLinks().map((l) =>
      l.id === link.id ? { ...l, status: 'kedaluwarsa' } : l
    );
    saveAllLinks(updated);
    appendAccessLog({ vendorId: link.vendorId, linkId: link.id, hasil: 'gagal', reason: 'expired' });
    return { valid: false, reason: 'invalid', vendorId: null };
  }

  // Sukses: update lastAccessedAt
  const updated = getAllVendorLinks().map((l) =>
    l.id === link.id ? { ...l, lastAccessedAt: new Date().toISOString() } : l
  );
  saveAllLinks(updated);

  appendAccessLog({ vendorId: link.vendorId, linkId: link.id, hasil: 'berhasil', reason: 'ok' });

  return { valid: true, vendorId: link.vendorId, linkId: link.id };
}

// ─── Access Log ─────────────────────────────────────────────────────────────

function appendAccessLog({ vendorId, linkId, hasil, reason }) {
  const logs = lsGet(LS_VENDOR_ACCESS_LOGS, []);
  logs.push({
    id: `vlog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    vendorId,
    linkId,
    hasil,         // 'berhasil' | 'gagal'
    reason,
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 100) : '',
    createdAt: new Date().toISOString(),
  });
  // Simpan hanya 500 log terakhir
  lsSet(LS_VENDOR_ACCESS_LOGS, logs.slice(-500));
}

/** Ambil log akses untuk vendorId (untuk tampilan admin "terakhir diakses") */
export function getAccessLogsForVendor(vendorId) {
  const logs = lsGet(LS_VENDOR_ACCESS_LOGS, []);
  return logs.filter((l) => l.vendorId === vendorId).slice(-20);
}

// ─── Status Label Helpers ───────────────────────────────────────────────────

/**
 * Hitung status tampilan link (untuk kolom di AlokasiVendor).
 * Returns: 'belum_dibuat' | 'aktif' | 'nonaktif' | 'kedaluwarsa'
 */
export function getLinkDisplayStatus(vendorId) {
  const link = getActiveLinkForVendor(vendorId);
  if (!link) {
    // Cek apakah pernah ada link yang dinonaktifkan
    const anyLink = getAllVendorLinks().find((l) => l.vendorId === vendorId);
    return anyLink ? anyLink.status : 'belum_dibuat';
  }
  if (link.expiresAt && new Date(link.expiresAt) < new Date()) return 'kedaluwarsa';
  return link.status; // 'aktif' | 'nonaktif'
}

export function getLinkRecord(vendorId) {
  // Cari link terbaru (apapun statusnya) untuk vendor ini
  const links = getAllVendorLinks().filter((l) => l.vendorId === vendorId);
  return links.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0] || null;
}
