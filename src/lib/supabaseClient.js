import { createClient } from '@supabase/supabase-js';

// Kredensial Supabase Live Project Semoga Bridal Kupang
// Kunci anon/publishable aman digunakan di client-side karena seluruh akses database dilindungi oleh RLS (Row Level Security).
const DEFAULT_SUPABASE_URL = 'https://euicmruujmojvskobtjx.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_1Tw3t3Vt4gGecn4YBREX0g_49HU-pTx';

const rawUrl =
  typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_URL
    ? import.meta.env.VITE_SUPABASE_URL
    : (typeof process !== 'undefined' && process.env?.VITE_SUPABASE_URL ? process.env.VITE_SUPABASE_URL : undefined);

const rawAnonKey =
  typeof import.meta !== 'undefined' && (import.meta.env?.VITE_SUPABASE_ANON_KEY || import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY)
    ? (import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY)
    : (typeof process !== 'undefined' && (process.env?.VITE_SUPABASE_ANON_KEY || process.env?.VITE_SUPABASE_PUBLISHABLE_KEY)
        ? (process.env.VITE_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY)
        : undefined);

const supabaseUrl = rawUrl && !rawUrl.includes('placeholder') && rawUrl.trim() !== '' ? rawUrl : DEFAULT_SUPABASE_URL;
const supabaseAnonKey = rawAnonKey && !rawAnonKey.includes('placeholder') && rawAnonKey.trim() !== '' ? rawAnonKey : DEFAULT_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = () => {
  // Dalam lingkungan Node.js (test runner), gunakan mock offline agar pengujian unit tidak bergantung pada jaringan/database langsung
  const isNodeTest = typeof process !== 'undefined' && Boolean(process.versions?.node) && !process.env.VITE_TEST_WITH_SUPABASE;
  if (isNodeTest) return false;

  return (
    typeof supabaseUrl === 'string' &&
    typeof supabaseAnonKey === 'string' &&
    supabaseUrl.trim() !== '' &&
    supabaseAnonKey.trim() !== '' &&
    !supabaseUrl.includes('placeholder') &&
    !supabaseAnonKey.includes('placeholder')
  );
};

export const supabase = isSupabaseConfigured()
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true
      }
    })
  : null;

/**
 * Client terpisah tanpa persistSession untuk membuat akun vendor dari sesi Admin
 * tanpa menimpa/mengganti sesi login Admin yang sedang aktif.
 */
export const createEphemeralSupabaseClient = () => {
  if (!isSupabaseConfigured()) return null;
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });
};
