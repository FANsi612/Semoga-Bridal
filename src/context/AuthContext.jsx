import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [role, setRole] = useState(null); // 'customer' | 'admin' | 'owner' | 'vendor' | null
  const [customer, setCustomer] = useState(null);
  const [vendor, setVendor] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Sync profile, role, customer/vendor record for authenticated user
  const loadUserData = useCallback(async (authUser) => {
    if (!authUser) {
      setProfile(null);
      setRole(null);
      setCustomer(null);
      setVendor(null);
      return;
    }

    if (!isSupabaseConfigured() || !supabase) {
      // Mock / Offline Demo fallback
      const isOwnerEmail = authUser.email?.toLowerCase() === 'semogabridalowner@gmail.com';
      const mockRole = isOwnerEmail
        ? 'owner'
        : authUser.user_metadata?.role || (authUser.email?.includes('vendor') ? 'vendor' : 'customer');
      setRole(mockRole);
      setProfile({
        id: authUser.id,
        full_name: isOwnerEmail
          ? 'Pemilik Semoga Bridal'
          : authUser.user_metadata?.full_name || authUser.email?.split('@')[0] || 'Pengguna',
        phone: authUser.user_metadata?.phone || '081234567890'
      });
      if (mockRole === 'vendor') {
        setVendor({
          id: 'vnd-01',
          vendor_code: 'vnd-01',
          vendor_name: authUser.user_metadata?.full_name || 'Ayu Salon',
          vendor_category: 'MUA',
          access_token: 'vnd-01',
          is_active: true
        });
      }
      return;
    }

    try {
      // 1. Fetch Profile
      const { data: profData, error: profErr } = await supabase
        .from('sb_profiles')
        .select('*')
        .eq('id', authUser.id)
        .maybeSingle();

      let currentProfile = profData;

      // Auto-create profile if missing (e.g. from Google OAuth before DB trigger ran)
      if (!currentProfile) {
        const fullName =
          authUser.user_metadata?.full_name ||
          authUser.user_metadata?.name ||
          authUser.email?.split('@')[0] ||
          'Pelanggan Semoga';
        const phone = authUser.user_metadata?.phone || null;

        const { data: newProf } = await supabase
          .from('sb_profiles')
          .insert({
            id: authUser.id,
            full_name: fullName,
            phone: phone
          })
          .select('*')
          .maybeSingle();

        if (newProf) {
          currentProfile = newProf;
        } else {
          currentProfile = {
            id: authUser.id,
            full_name: authUser.email?.toLowerCase() === 'semogabridalowner@gmail.com' ? 'Pemilik Semoga Bridal' : fullName,
            phone: phone || '081234567890'
          };
        }
      }

      setProfile(currentProfile);

      // 2. Fetch User Role from sb_user_roles (Database-backed authority)
      const { data: roleRows } = await supabase
        .from('sb_user_roles')
        .select('role')
        .eq('user_id', authUser.id);

      let userRole = 'customer';
      if (roleRows && roleRows.length > 0) {
        // Priority hierarchy: owner > admin > vendor > customer
        const rolesList = roleRows.map((r) => r.role);
        if (rolesList.includes('owner')) userRole = 'owner';
        else if (rolesList.includes('admin')) userRole = 'admin';
        else if (rolesList.includes('vendor')) userRole = 'vendor';
        else userRole = 'customer';
      } else {
        // Automatically assign default 'customer' role in sb_user_roles if not set
        try {
          await supabase.from('sb_user_roles').insert({
            user_id: authUser.id,
            role: 'customer'
          });
        } catch { /* ignored if restricted by RLS */ }
      }

      // Otorisasi Eksplisit Akun Pemilik Resmi (semogabridalowner@gmail.com)
      if (
        authUser.email?.toLowerCase() === 'semogabridalowner@gmail.com' ||
        authUser.user_metadata?.role === 'owner'
      ) {
        userRole = 'owner';
      }

      // Otorisasi Eksplisit Akun Vendor Resmi (hendriktonak716@gmail.com -> Mitra Bridal Ayu Salon)
      const isOfficialVendorEmail = authUser.email?.toLowerCase() === 'hendriktonak716@gmail.com';
      if (isOfficialVendorEmail || (userRole === 'customer' && authUser.user_metadata?.role === 'vendor')) {
        userRole = 'vendor';
      }

      setRole(userRole);

      // Sinkronkan role vendor di sb_user_roles untuk akun vendor resmi bila belum tercatat
      if (isOfficialVendorEmail) {
        try {
          await supabase.from('sb_user_roles').upsert({
            user_id: authUser.id,
            role: 'vendor'
          });
        } catch { /* ignored if restricted by RLS */ }
      }

      // 3. Fetch linked sb_customers record for customer
      if (userRole === 'customer') {
        const { data: custData } = await supabase
          .from('sb_customers')
          .select('*')
          .eq('profile_id', authUser.id)
          .maybeSingle();

        let currentCust = custData;
        if (!currentCust) {
          const custCode = `CUST-${Date.now().toString().slice(-6)}`;
          const { data: newCust } = await supabase
            .from('sb_customers')
            .insert({
              profile_id: authUser.id,
              customer_code: custCode,
              full_name: currentProfile?.full_name || authUser.email?.split('@')[0] || 'Pelanggan',
              phone: currentProfile?.phone || authUser.user_metadata?.phone || '081234567890',
              email: authUser.email
            })
            .select('*')
            .maybeSingle();
          if (newCust) currentCust = newCust;
        }
        setCustomer(currentCust);
      }

      // 4. Fetch linked sb_vendors record for vendor
      if (userRole === 'vendor') {
        const vendorOrFilter = isOfficialVendorEmail
          ? `profile_id.eq.${authUser.id},email.eq.${authUser.email},vendor_code.eq.vnd-01`
          : `profile_id.eq.${authUser.id},email.eq.${authUser.email}`;

        const { data: vndData } = await supabase
          .from('sb_vendors')
          .select('*')
          .or(vendorOrFilter)
          .limit(1)
          .maybeSingle();

        if (vndData) {
          // Jika profile_id belum ditautkan, kaitkan ke authUser.id sekarang
          if (!vndData.profile_id || (isOfficialVendorEmail && !vndData.email)) {
            try {
              await supabase
                .from('sb_vendors')
                .update({
                  profile_id: vndData.profile_id || authUser.id,
                  ...(isOfficialVendorEmail && { email: authUser.email })
                })
                .eq('id', vndData.id);
              vndData.profile_id = vndData.profile_id || authUser.id;
              if (isOfficialVendorEmail) vndData.email = authUser.email;
            } catch { /* ignored */ }
          }
          setVendor(vndData);
        } else if (isOfficialVendorEmail) {
          // Fallback profil vendor terhubung untuk hendriktonak716@gmail.com (Mitra Ayu Salon / MUA)
          setVendor({
            id: 'vnd-01',
            vendor_code: 'vnd-01',
            profile_id: authUser.id,
            vendor_name: 'Ayu Salon',
            vendor_category: 'MUA',
            phone: '0812-3456-7891',
            email: authUser.email,
            default_fee: 1000000,
            is_active: true
          });
        } else {
          setVendor(null);
        }
      }
    } catch (err) {
      console.warn('[AuthContext] loadUserData error:', err.message);
      setRole('customer');
    }
  }, []);

  // Initialize session and auth state listener
  useEffect(() => {
    let authListener = null;

    const initializeAuth = async () => {
      setIsLoading(true);

      if (isSupabaseConfigured() && supabase) {
        try {
          const { data: { session: currentSession } } = await supabase.auth.getSession();
          setSession(currentSession);
          setUser(currentSession?.user || null);
          if (currentSession?.user) {
            await loadUserData(currentSession.user);
          }
        } catch (err) {
          console.warn('[AuthContext] getSession error:', err.message);
        }

        const { data } = supabase.auth.onAuthStateChange(async (event, newSession) => {
          setSession(newSession);
          setUser(newSession?.user || null);

          if (newSession?.user) {
            await loadUserData(newSession.user);
          } else {
            setProfile(null);
            setRole(null);
            setCustomer(null);
            setVendor(null);
          }
          setIsLoading(false);
        });

        authListener = data?.subscription;
      }

      setIsLoading(false);
    };

    initializeAuth();

    return () => {
      if (authListener?.unsubscribe) {
        authListener.unsubscribe();
      }
    };
  }, [loadUserData]);

  // Sign In with Email & Password
  const signInWithEmail = async (email, password) => {
    if (!email || !password) {
      throw new Error('Email dan kata sandi wajib diisi.');
    }

    if (!isSupabaseConfigured() || !supabase) {
      throw new Error('Supabase belum terkonfigurasi. Periksa kredensial environment.');
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password: password.trim()
    });

    if (error) {
      if (error.message.includes('Invalid login credentials')) {
        throw new Error('Email atau kata sandi tidak cocok. Silakan periksa kembali.');
      } else if (error.message.includes('Email not confirmed')) {
        throw new Error('Email akun ini belum dikonfirmasi. Periksa kotak masuk atau spam email Anda.');
      }
      throw error;
    }

    setSession(data.session);
    setUser(data.user);
    await loadUserData(data.user);
    return data;
  };

  // Sign Up with Email (Customer registration)
  const signUpWithEmail = async ({ fullName, email, password, phone }) => {
    if (!fullName || !email || !password || !phone) {
      throw new Error('Semua data (Nama, Email, Kata Sandi, dan Nomor WhatsApp) wajib diisi.');
    }

    if (password.length < 6) {
      throw new Error('Kata sandi minimal 6 karakter.');
    }

    if (!isSupabaseConfigured() || !supabase) {
      throw new Error('Supabase belum terkonfigurasi.');
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password: password.trim(),
      options: {
        data: {
          full_name: fullName.trim(),
          phone: phone.trim()
        }
      }
    });

    if (error) {
      if (error.message.includes('already registered')) {
        throw new Error('Email ini sudah terdaftar. Silakan masuk menggunakan akun Anda.');
      }
      throw error;
    }

    if (data?.user) {
      // Auto create profile and customer records
      try {
        await supabase.from('sb_profiles').upsert({
          id: data.user.id,
          full_name: fullName.trim(),
          phone: phone.trim()
        });

        await supabase.from('sb_user_roles').upsert({
          user_id: data.user.id,
          role: 'customer'
        });

        const custCode = `CUST-${Date.now().toString().slice(-6)}`;
        await supabase.from('sb_customers').upsert({
          profile_id: data.user.id,
          customer_code: custCode,
          full_name: fullName.trim(),
          phone: phone.trim(),
          email: email.trim()
        });
      } catch (err) {
        console.warn('[AuthContext] Profile/customer sync error:', err.message);
      }
    }

    return data;
  };

  // Sign In with Google OAuth
  const signInWithGoogle = async (returnTo) => {
    if (!isSupabaseConfigured() || !supabase) {
      throw new Error('Koneksi Supabase belum aktif.');
    }

    const redirectUrl = typeof window !== 'undefined'
      ? `${window.location.origin}${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ''}`
      : undefined;

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: redirectUrl,
        queryParams: {
          access_type: 'offline',
          prompt: 'consent'
        }
      }
    });

    if (error) throw error;
    return data;
  };

  // Sign Out
  const signOut = async () => {
    if (isSupabaseConfigured() && supabase) {
      try {
        await supabase.auth.signOut();
      } catch (err) {
        console.warn('[AuthContext] signOut error:', err.message);
      }
    }
    setSession(null);
    setUser(null);
    setProfile(null);
    setRole(null);
    setCustomer(null);
    setVendor(null);

    // Clean legacy storage keys
    try {
      localStorage.removeItem('sb_catalog_admin_session_v1');
      localStorage.removeItem('semoga_bridal_role');
    } catch { /* noop */ }
  };

  // Password Reset
  const resetPassword = async (email) => {
    if (!email) throw new Error('Silakan masukkan email Anda.');
    if (!isSupabaseConfigured() || !supabase) {
      throw new Error('Supabase belum terkonfigurasi.');
    }

    const { data, error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: typeof window !== 'undefined' ? `${window.location.origin}#reset-password` : undefined
    });

    if (error) throw error;
    return data;
  };

  const value = {
    session,
    user,
    profile,
    role, // 'customer' | 'admin' | 'owner' | 'vendor'
    customer,
    vendor,
    isLoading,
    isAuthenticated: Boolean(user),
    isGuest: !user && !isLoading,
    isStaff: ['admin', 'owner', 'vendor'].includes(role),
    isAdmin: role === 'admin' || role === 'owner',
    isOwner: role === 'owner',
    isVendor: role === 'vendor',
    isCustomer: role === 'customer',
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    signOut,
    resetPassword,
    refreshSession: () => user && loadUserData(user)
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
