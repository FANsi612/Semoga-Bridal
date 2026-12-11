import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { EXPENSE_CATEGORIES } from '../data/catalogData';
import {
  INITIAL_PAKET_WEDDING,
  INITIAL_NON_WEDDING_PACKAGES,
  INITIAL_KATALOG_LAYANAN,
  INITIAL_GALERI,
  INITIAL_VENDORS,
  INITIAL_VENDOR_AVAILABILITY,
  INITIAL_BOOKINGS,
  INITIAL_FINANCIAL_TRANSACTIONS,
  INITIAL_CASH_OUTFLOWS,
  INITIAL_SYSTEM_SETTINGS,
  INITIAL_FINANCIAL_AUDIT_LOGS
} from '../data/initialData';
import { bridalSupabaseService } from '../lib/bridalSupabaseService';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

const BridalContext = createContext(null);

export const BridalProvider = ({ children }) => {
  // Active Role switcher: 'pelanggan' | 'admin' | 'vendor' | 'pemilik'
  const [currentRole, setCurrentRole] = useState(() => {
    return localStorage.getItem('semoga_bridal_role') || 'pelanggan';
  });

  // Current active booking being viewed by client/admin
  const [activeBookingId, setActiveBookingId] = useState('SB-2026-001');

  // Active vendor for vendor role demo: default to 'vnd-01' (Ayu Salon)
  const [currentVendorId, setCurrentVendorId] = useState('vnd-01');

  // Loading / syncing state
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);

  // System State — initialized from service (Supabase or localStorage)
  const [paketWedding, setPaketWedding] = useState(INITIAL_PAKET_WEDDING);
  const [nonWeddingPackages, setNonWeddingPackages] = useState(INITIAL_NON_WEDDING_PACKAGES);
  const [katalogLayanan, setKatalogLayanan] = useState(INITIAL_KATALOG_LAYANAN);
  const [bookings, setBookings] = useState([]);
  const [vendors, setVendors] = useState(INITIAL_VENDORS);
  const [vendorAvailability, setVendorAvailability] = useState(INITIAL_VENDOR_AVAILABILITY);
  const [transactions, setTransactions] = useState(INITIAL_FINANCIAL_TRANSACTIONS);
  const [expenseCategories, setExpenseCategories] = useState(EXPENSE_CATEGORIES);
  const [cashOutflows, setCashOutflows] = useState(INITIAL_CASH_OUTFLOWS);
  const [systemSettings, setSystemSettings] = useState(INITIAL_SYSTEM_SETTINGS);
  const [financialAuditLogs, setFinancialAuditLogs] = useState(INITIAL_FINANCIAL_AUDIT_LOGS);
  const [bookedDates, setBookedDates] = useState(['2026-07-25', '2026-07-17']);

  // Notifications state
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToastMessage({ message, type, id: Date.now() });
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  }, []);

  // ── Initial data load from Supabase / localStorage ────────────────────────
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setIsLoading(true);
      try {
        const [pkgs, nonWedPkgs, katalog, bks, vnds, avail, trxs, bDates, expCats, outflows, settings, auditLogs] = await Promise.all([
          bridalSupabaseService.getPackages(),
          bridalSupabaseService.getNonWeddingPackages(),
          bridalSupabaseService.getKatalogLayanan(),
          bridalSupabaseService.getBookings(),
          bridalSupabaseService.getVendors(),
          bridalSupabaseService.getVendorAvailability(),
          bridalSupabaseService.getTransactions(),
          bridalSupabaseService.getBookedDates(),
          bridalSupabaseService.getExpenseCategories(),
          bridalSupabaseService.getCashOutflows(),
          bridalSupabaseService.getSystemSettings(),
          bridalSupabaseService.getFinancialAuditLogs(),
        ]);

        if (!cancelled) {
          if (pkgs && pkgs.length > 0)   setPaketWedding(pkgs);
          if (nonWedPkgs && nonWedPkgs.length > 0) setNonWeddingPackages(nonWedPkgs);
          if (katalog && katalog.length > 0) setKatalogLayanan(katalog);
          setBookings(bks || []); // Always update: empty array for new users, real data for existing
          if (vnds && vnds.length > 0)   setVendors(vnds);
          if (avail)                     setVendorAvailability(avail);
          if (trxs && trxs.length > 0)  setTransactions(trxs);
          if (bDates && bDates.length > 0) setBookedDates(bDates);
          if (expCats && expCats.length > 0) setExpenseCategories(expCats);
          if (outflows)                  setCashOutflows(outflows);
          if (settings)                  setSystemSettings(settings);
          if (auditLogs)                 setFinancialAuditLogs(auditLogs);
        }
      } catch (err) {
        console.warn('[BridalContext] Initial load error, using localStorage:', err.message);
        // State already initialised from initialData — keep as-is
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, []);

  // ── Persist role to localStorage ─────────────────────────────────────────
  useEffect(() => {
    localStorage.setItem('semoga_bridal_role', currentRole);
  }, [currentRole]);

  // ── Re-fetch bookings saat user sign-in / sign-out ───────────────────────
  // Memastikan BookingSaya selalu menampilkan data fresh milik user yang aktif.
  useEffect(() => {
    if (!isSupabaseConfigured() || !supabase) return;

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event) => {
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        // Delay kecil agar AuthContext selesai load role lebih dulu
        setTimeout(async () => {
          try {
            const bks = await bridalSupabaseService.getBookings();
            setBookings(bks || []);
          } catch { /* silent */ }
        }, 800);
      } else if (event === 'SIGNED_OUT') {
        setBookings([]);
      }
    });

    return () => { subscription?.unsubscribe(); };
  }, []);

  // ── Realtime subscription untuk pelacakan progres pesanan (PRD v1.1 AC-2) ─
  useEffect(() => {
    if (!isSupabaseConfigured() || !supabase) return;

    let channel = null;
    try {
      channel = supabase
        .channel('realtime_booking_progress')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'sb_bookings' },
          async (payload) => {
            console.log('[BridalContext Realtime] sb_bookings changed:', payload);
            try {
              const refreshed = await bridalSupabaseService.getBookings();
              if (refreshed) setBookings(refreshed);
            } catch { /* silent */ }
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'sb_booking_progress_logs' },
          async (payload) => {
            console.log('[BridalContext Realtime] sb_booking_progress_logs changed:', payload);
            try {
              const refreshed = await bridalSupabaseService.getBookings();
              if (refreshed) setBookings(refreshed);
            } catch { /* silent */ }
          }
        )
        .subscribe((status) => {
          console.log('[BridalContext Realtime] Status channel:', status);
        });
    } catch { /* silent */ }

    // ── Auto-polling fallback multi-device: sinkronisasi otomatis tiap 4 detik ──
    // Memastikan pengajuan booking dari HP langsung muncul di Laptop Admin
    // sekalipun koneksi WebSocket realtime terkendala oleh jaringan seluler
    const pollInterval = setInterval(async () => {
      try {
        const refreshed = await bridalSupabaseService.getBookings();
        if (refreshed && refreshed.length > 0) {
          setBookings(refreshed);
        }
      } catch { /* silent */ }
    }, 4000);

    return () => {
      if (channel) supabase.removeChannel(channel);
      clearInterval(pollInterval);
    };
  }, []);

  // ─────────────────────────────────────────────────────────────────────────
  // UC-01: Create Booking
  // ─────────────────────────────────────────────────────────────────────────
  const createBooking = async (bookingData) => {
    setIsSyncing(true);
    try {
      const newId = await bridalSupabaseService.createBooking(bookingData);
      // Simpan referensi ke activeBookingId & localStorage untuk pelacakan langsung
      setActiveBookingId(newId);
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem('sb_last_booking_id', newId);
        }
      } catch { /* ignore */ }

      // Reload bookings from service so state reflects what was persisted
      const refreshed = await bridalSupabaseService.getBookings();
      setBookings(refreshed);
      await refreshBookedDates();
      showToast(`Pengajuan Booking ${newId} berhasil dikirim! Menunggu respon Admin.`, 'success');
      return newId;
    } catch (err) {
      console.error('[BridalContext] createBooking error:', err);
      showToast('Gagal membuat booking. Silakan coba lagi.', 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // PRD v1.1: Update Booking Progress Stage
  // ─────────────────────────────────────────────────────────────────────────
  const updateBookingProgress = async (bookingId, newStage, note) => {
    setIsSyncing(true);
    try {
      const res = await bridalSupabaseService.updateBookingProgress(bookingId, newStage, note);

      // ── Optimistic update: langsung pakai updatedBookings dari service ──
      // Ini mencegah UI kembali ke tahap lama saat getBookings() dipanggil
      // dan Supabase masih mengembalikan data kosong (booking hanya di localStorage).
      if (res?.updatedBookings && res.updatedBookings.length > 0) {
        setBookings(res.updatedBookings);
      }

      // Sinkronisasi ulang dengan Supabase/localStorage (merge cerdas)
      // Karena merge sudah menjaga local progress yang lebih baru, ini aman.
      try {
        const refreshed = await bridalSupabaseService.getBookings();
        if (refreshed && refreshed.length > 0) {
          setBookings(refreshed);
        }
      } catch { /* silent: optimistic state sudah benar */ }

      showToast(`Progres pesanan #${bookingId} berhasil diperbarui ke Tahap ${newStage}`, 'success');
      return res;
    } catch (err) {
      console.error('[BridalContext] updateBookingProgress error:', err);
      showToast(err.message || 'Gagal memperbarui progres pesanan', 'error');
      throw err;
    } finally {
      setIsSyncing(false);
    }
  };


  // ─────────────────────────────────────────────────────────────────────────
  // Refresh bookings (called after login/logout to prevent data leakage)
  // ─────────────────────────────────────────────────────────────────────────
  const refreshBookedDates = async () => {
    try {
      const dates = await bridalSupabaseService.getBookedDates();
      if (dates && dates.length > 0) setBookedDates(dates);
      return dates;
    } catch {
      return bookedDates;
    }
  };

  const refreshBookings = async () => {
    try {
      const bks = await bridalSupabaseService.getBookings();
      setBookings(bks || []);
    } catch (err) {
      setBookings([]);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // UC-02: Send Negotiation Chat Message
  // ─────────────────────────────────────────────────────────────────────────
  const sendChatMessage = async (bookingId, text, sender = currentRole) => {
    try {
      const updated = await bridalSupabaseService.sendChatMessage(bookingId, text, sender);
      if (updated && Array.isArray(updated)) {
        setBookings(updated);
      }
      return updated;
    } catch (err) {
      console.error('[BridalContext] sendChatMessage error:', err);
      showToast('Gagal mengirim pesan chat. Silakan coba lagi.', 'error');
      throw err;
    }
  };

  // Koordinasi, Penawaran & Umpan Balik Dua Arah Vendor <-> Admin
  const sendVendorNegotiationMessage = async (bookingId, payload) => {
    try {
      const res = await bridalSupabaseService.sendVendorNegotiationMessage(bookingId, payload);
      if (res?.updatedBookings && Array.isArray(res.updatedBookings)) {
        setBookings(res.updatedBookings);
      }
      showToast(
        payload?.senderRole === 'vendor'
          ? 'Penawaran / umpan balik berhasil dikirim ke Admin!'
          : 'Tanggapan koordinasi berhasil dikirim ke Mitra Vendor!',
        'success'
      );
      return res;
    } catch (err) {
      console.error('[BridalContext] sendVendorNegotiationMessage error:', err);
      showToast(err.message || 'Gagal mengirim umpan balik koordinasi.', 'error');
      throw err;
    }
  };

  const respondVendorOffer = async (bookingId, roleKey, payload) => {
    try {
      const updated = await bridalSupabaseService.respondVendorOffer(bookingId, roleKey, payload);
      if (updated && Array.isArray(updated)) {
        setBookings(updated);
      }
      showToast(`Penawaran honor vendor pada #${bookingId} disetujui!`, 'success');
      return updated;
    } catch (err) {
      console.error('[BridalContext] respondVendorOffer error:', err);
      showToast('Gagal memproses penawaran vendor.', 'error');
      throw err;
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // UC-02: Admin Confirms & Approves Negotiation / Invoice
  // ─────────────────────────────────────────────────────────────────────────
  const approveBookingAndInvoice = async (bookingId, adjustedTotal) => {
    setIsSyncing(true);
    try {
      const updated = await bridalSupabaseService.approveBookingAndInvoice(bookingId, adjustedTotal);
      setBookings(updated);
      showToast(`Pesanan #${bookingId} berhasil disetujui & invoice dikunci!`, 'success');
    } catch (err) {
      console.error('[BridalContext] approveBookingAndInvoice error:', err);
    } finally {
      setIsSyncing(false);
    }
  };

  // UC-02: Admin Cancels Booking (Activity Diagram UC-02 Branch [Tidak])
  const cancelBooking = async (bookingId, reason) => {
    setIsSyncing(true);
    try {
      const updated = await bridalSupabaseService.cancelBooking(bookingId, reason);
      setBookings(updated);
      showToast(`Pesanan #${bookingId} telah dibatalkan.`, 'info');
    } catch (err) {
      console.error('[BridalContext] cancelBooking error:', err);
      showToast('Gagal membatalkan booking.', 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  // UC-02: Admin Sends Negotiation Notification to Customer
  const sendNegotiationNotification = async (bookingId) => {
    try {
      await bridalSupabaseService.sendNegotiationNotification(bookingId);
      showToast(`Notifikasi negosiasi telah dikirimkan ke pelanggan #${bookingId}!`, 'success');
    } catch (err) {
      console.error('[BridalContext] sendNegotiationNotification error:', err);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // UC-04: Submit Payment Proof (Pelanggan — Mendukung Transfer & Cash Studio)
  // ─────────────────────────────────────────────────────────────────────────
  const submitPaymentProof = async (bookingId, { jenis, nominal, buktiUrl, catatan, file, metode = 'transfer', isCash = false }) => {
    setIsSyncing(true);
    try {
      const cashFlag = Boolean(isCash || metode === 'cash' || buktiUrl === 'CASH_PAYMENT');
      let finalProofUrl = buktiUrl;
      if (!cashFlag && file && bridalSupabaseService.uploadPaymentProof) {
        finalProofUrl = await bridalSupabaseService.uploadPaymentProof(file, bookingId);
      }
      const updated = await bridalSupabaseService.submitPaymentProof(bookingId, {
        jenis,
        nominal,
        buktiUrl: cashFlag ? 'CASH_PAYMENT' : finalProofUrl,
        catatan,
        file: cashFlag ? null : file,
        metode: cashFlag ? 'cash' : 'transfer',
        isCash: cashFlag
      });
      setBookings(updated);
      showToast(
        cashFlag
          ? `Pengajuan verifikasi bayar tunai ${jenis} sebesar Rp ${Number(nominal).toLocaleString('id-ID')} berhasil dikirim! Kasir/Admin akan memeriksa fisik uang.`
          : `Bukti transfer ${jenis} sebesar Rp ${Number(nominal).toLocaleString('id-ID')} berhasil diunggah! Menunggu verifikasi admin.`,
        'info'
      );
      return updated;
    } catch (err) {
      console.error('[BridalContext] submitPaymentProof error:', err);
      showToast(err.message || 'Gagal mengirim pembayaran.', 'error');
      throw err;
    } finally {
      setIsSyncing(false);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // UC-04: Verify Payment (Admin)
  // ─────────────────────────────────────────────────────────────────────────
  const verifyPayment = async (bookingId, paymentId, isApproved, rejectReason) => {
    setIsSyncing(true);
    try {
      const { updatedBookings, newTrx } = await bridalSupabaseService.verifyPayment(bookingId, paymentId, isApproved, rejectReason);
      setBookings(updatedBookings);
      if (newTrx) {
        setTransactions(prev => [newTrx, ...prev]);
      }
      const auditLogs = await bridalSupabaseService.getFinancialAuditLogs();
      setFinancialAuditLogs(auditLogs);
      showToast(
        isApproved
          ? 'Pembayaran berhasil diverifikasi! Kwitansi digital resmi diterbitkan & tercatat di Kas Masuk.'
          : `Pembayaran ditolak. Alasan: ${rejectReason || 'Bukti transfer tidak sesuai'}. Status kembali ke Menunggu Pembayaran.`,
        isApproved ? 'success' : 'error'
      );
    } catch (err) {
      console.error('[BridalContext] verifyPayment error:', err);
    } finally {
      setIsSyncing(false);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // UC-03: Update Timeline Stages (Admin)
  // ─────────────────────────────────────────────────────────────────────────
  const updateTimeline = async (bookingId, updatedStages) => {
    setIsSyncing(true);
    try {
      const updated = await bridalSupabaseService.updateTimeline(bookingId, updatedStages);
      setBookings(updated);
      showToast(`Timeline persiapan acara #${bookingId} berhasil diperbarui!`, 'success');
    } catch (err) {
      console.error('[BridalContext] updateTimeline error:', err);
    } finally {
      setIsSyncing(false);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // UC-03: Send Notification to Parties (Prioritas 3)
  // ─────────────────────────────────────────────────────────────────────────
  const sendTimelineNotification = async (bookingId, isReschedule = false, rescheduleDetails = null) => {
    try {
      const updated = await bridalSupabaseService.sendTimelineNotification(bookingId, isReschedule, rescheduleDetails);
      if (Array.isArray(updated)) {
        setBookings(updated);
      }
    } catch (err) {
      console.warn('[BridalContext] sendTimelineNotification error:', err);
    }
    setBookings(prev => prev.map(b => {
      if (b.id === bookingId) {
        const notifStages = (b.timeline || []).map(stage => ({
          ...stage,
          notifikasi: 'Terkirim'
        }));
        return { ...b, timeline: notifStages };
      }
      return b;
    }));
    showToast(
      isReschedule
        ? 'Perubahan jadwal berhasil diperbarui dan disiarkan ulang ke Pelanggan dan seluruh Vendor!'
        : 'Notifikasi jadwal telah otomatis dikirimkan ke Pelanggan dan seluruh Vendor bertugas!',
      'success'
    );
  };

  const validateAndSaveSchedule = async (params) => {
    setIsSyncing(true);
    try {
      const result = await bridalSupabaseService.validateAndSaveSchedule(params);
      if (result.success && result.updatedBookings) {
        setBookings(result.updatedBookings);
      }
      return result;
    } catch (err) {
      console.error('[BridalContext] validateAndSaveSchedule error:', err);
      return { success: false, message: err.message };
    } finally {
      setIsSyncing(false);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // UC-05: Update Vendor Availability
  // ─────────────────────────────────────────────────────────────────────────
  const toggleVendorDate = async (vendorId, dateStr, currentStatus) => {
    try {
      const updated = await bridalSupabaseService.toggleVendorDate(vendorId, dateStr, currentStatus);
      setVendorAvailability(updated);
      const nextStatus = currentStatus === 'Tersedia' ? 'Tidak Tersedia' : 'Tersedia';
      showToast(`Ketersediaan jadwal pada ${dateStr} diubah menjadi: ${nextStatus}`, 'info');
    } catch (err) {
      console.error('[BridalContext] toggleVendorDate error:', err);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // UC-05: Vendor Confirms Assignment
  // ─────────────────────────────────────────────────────────────────────────
  const confirmVendorTask = async (bookingId, roleKey, vendorId) => {
    try {
      const res = await bridalSupabaseService.confirmVendorTask(bookingId, roleKey, vendorId);
      const bks = res?.updatedBookings || res;
      setBookings(bks);
      showToast(`Kesiapan tugas untuk acara #${bookingId} berhasil dikonfirmasi!`, 'success');
    } catch (err) {
      console.error('[BridalContext] confirmVendorTask error:', err);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // UC-05: Admin Assigns & Locks Vendor Allocation
  // ─────────────────────────────────────────────────────────────────────────
  const assignVendorToEvent = async (bookingId, roleKey, vendor, options = {}) => {
    try {
      const res = await bridalSupabaseService.assignVendorToEvent(bookingId, roleKey, vendor, options);
      const bks = res?.updatedBookings || res;
      setBookings(bks);
      if (res?.updatedAvail) {
        setVendorAvailability(res.updatedAvail);
      }
      const isRep = options?.isReplacement || vendor.isReplacement;
      showToast(
        isRep
          ? `Mitra pengganti ${vendor.nama} berhasil dipilih dan dikunci untuk pesanan #${bookingId}!`
          : `Mitra ${vendor.nama} berhasil ditugaskan dan jadwal dikunci untuk pesanan #${bookingId}!`,
        'success'
      );
    } catch (err) {
      console.error('[BridalContext] assignVendorToEvent error:', err);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // UC-05 & UC-07: Pay Vendor (Admin pays honor, records in Owner Ledger)
  // ─────────────────────────────────────────────────────────────────────────
  const payVendor = async (bookingId, roleKey, nominal) => {
    setIsSyncing(true);
    try {
      const { updatedBookings, newTrx, newOutflow } = await bridalSupabaseService.payVendor(bookingId, roleKey, nominal);
      setBookings(updatedBookings);
      setTransactions(prev => [newTrx, ...prev]);
      if (newOutflow) {
        setCashOutflows(prev => [newOutflow, ...prev]);
      }
      showToast('Honor vendor berhasil dibayarkan dan dicatat ke beban operasional & Buku Kas Keluar!', 'success');
    } catch (err) {
      console.error('[BridalContext] payVendor error:', err);
    } finally {
      setIsSyncing(false);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // UC-06: Catalog & Package Management (Admin)
  // ─────────────────────────────────────────────────────────────────────────
  const updatePackagePrice = async (packageId, newPrice) => {
    try {
      const updated = await bridalSupabaseService.updatePackagePrice(packageId, newPrice);
      setPaketWedding(updated);
      showToast(`Harga paket ${packageId.toUpperCase()} berhasil diperbarui menjadi Rp ${Number(newPrice).toLocaleString('id-ID')}`, 'success');
    } catch (err) {
      console.error('[BridalContext] updatePackagePrice error:', err);
      showToast(err.message || 'Gagal memperbarui harga paket.', 'error');
    }
  };

  const togglePackageStatus = async (packageId) => {
    try {
      const updated = await bridalSupabaseService.togglePackageStatus(packageId);
      setPaketWedding(updated);
      showToast('Status paket berhasil diubah.', 'info');
    } catch (err) {
      console.error('[BridalContext] togglePackageStatus error:', err);
    }
  };

  const updateCatalogItemPrice = async (itemId, newPrice) => {
    try {
      const updated = await bridalSupabaseService.updateCatalogItemPrice(itemId, newPrice);
      setKatalogLayanan(updated);
      showToast('Harga item katalog berhasil diperbarui!', 'success');
    } catch (err) {
      console.error('[BridalContext] updateCatalogItemPrice error:', err);
      showToast(err.message || 'Gagal memperbarui harga item.', 'error');
    }
  };

  const toggleCatalogItem = async (itemId) => {
    try {
      const updated = await bridalSupabaseService.toggleCatalogItem(itemId);
      setKatalogLayanan(updated);
      showToast('Status keaktifan item diubah.', 'info');
    } catch (err) {
      console.error('[BridalContext] toggleCatalogItem error:', err);
    }
  };

  const addCatalogItem = async (newItem) => {
    try {
      const { updated } = await bridalSupabaseService.addCatalogItem(newItem);
      setKatalogLayanan(updated);
      showToast(`Item katalog baru "${newItem.nama}" berhasil ditambahkan!`, 'success');
    } catch (err) {
      console.error('[BridalContext] addCatalogItem error:', err);
      showToast(err.message || 'Gagal menambahkan item katalog.', 'error');
    }
  };

  // UC-06: Tambah paket baru
  const addPaket = async (newPaket) => {
    try {
      const { updated } = await bridalSupabaseService.addPaket(newPaket);
      setPaketWedding(updated);
      showToast(`Paket "${newPaket.nama}" berhasil disimpan & tampilan booking diperbarui!`, 'success');
    } catch (err) {
      console.error('[BridalContext] addPaket error:', err);
      showToast(err.message || 'Gagal menambahkan paket.', 'error');
    }
  };

  // UC-06: Ubah paket (nama, hargaDasar, komponen, jenisAcara)
  const updatePaket = async (packageId, updates) => {
    try {
      const updated = await bridalSupabaseService.updatePaket(packageId, updates);
      setPaketWedding(updated);
      showToast('Paket berhasil diperbarui & tampilan booking pelanggan diperbarui!', 'success');
    } catch (err) {
      console.error('[BridalContext] updatePaket error:', err);
      showToast(err.message || 'Gagal memperbarui paket.', 'error');
    }
  };

  // UC-06: Ubah item katalog layanan (nama, kategori, hargaSatuan, deskripsi)
  const updateCatalogItem = async (itemId, updates) => {
    try {
      const updated = await bridalSupabaseService.updateCatalogItem(itemId, updates);
      setKatalogLayanan(updated);
      showToast('Layanan berhasil diperbarui & tampilan booking pelanggan diperbarui!', 'success');
    } catch (err) {
      console.error('[BridalContext] updateCatalogItem error:', err);
      showToast(err.message || 'Gagal memperbarui item layanan.', 'error');
    }
  };

  const updateNonWeddingPackagePrice = async (packageId, newPrice) => {
    try {
      const updated = await bridalSupabaseService.updateNonWeddingPackagePrice(packageId, newPrice);
      setNonWeddingPackages(updated);
      showToast(`Harga paket non-wedding berhasil diperbarui menjadi Rp ${Number(newPrice).toLocaleString('id-ID')}`, 'success');
      return updated;
    } catch (err) {
      console.error('[BridalContext] updateNonWeddingPackagePrice error:', err);
      showToast(err.message || 'Gagal memperbarui harga paket non-wedding.', 'error');
    }
  };

  const updateNonWeddingPackage = async (packageId, updates) => {
    try {
      const updated = await bridalSupabaseService.updateNonWeddingPackage(packageId, updates);
      setNonWeddingPackages(updated);
      showToast('Paket non-wedding berhasil diperbarui!', 'success');
      return updated;
    } catch (err) {
      console.error('[BridalContext] updateNonWeddingPackage error:', err);
      showToast(err.message || 'Gagal memperbarui paket non-wedding.', 'error');
    }
  };

  // UC-05 / FR-V01: Provisi Akun Vendor Baru
  const createVendorAccount = async (vendorData) => {
    try {
      const res = await bridalSupabaseService.createVendorAccount(vendorData);
      if (res?.updatedVendors) {
        setVendors(res.updatedVendors);
      }
      showToast('Akun mitra vendor berhasil didaftarkan!', 'success');
      return res;
    } catch (err) {
      console.error('[BridalContext] createVendorAccount error:', err);
      showToast(err.message || 'Gagal mendaftarkan akun vendor.', 'error');
      throw err;
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // UC-07 v1.5: Production Financial Ledger Actions (Kas Keluar, Approval, Margin Settings)
  // ─────────────────────────────────────────────────────────────────────────
  const refreshFinancialLedger = async () => {
    try {
      const [outflows, trxs, cats, settings, logs] = await Promise.all([
        bridalSupabaseService.getCashOutflows(),
        bridalSupabaseService.getTransactions(),
        bridalSupabaseService.getExpenseCategories(),
        bridalSupabaseService.getSystemSettings(),
        bridalSupabaseService.getFinancialAuditLogs(),
      ]);
      if (outflows) setCashOutflows(outflows);
      if (trxs) setTransactions(trxs);
      if (cats) setExpenseCategories(cats);
      if (settings) setSystemSettings(settings);
      if (logs) setFinancialAuditLogs(logs);
    } catch (err) {
      console.warn('[BridalContext] refreshFinancialLedger error:', err.message);
    }
  };

  const addCashOutflow = async (payload) => {
    setIsSyncing(true);
    try {
      const { newOutflow, updatedOutflows } = await bridalSupabaseService.addCashOutflow(payload);
      setCashOutflows(updatedOutflows);
      await refreshFinancialLedger();
      const isApproved = newOutflow.approvalStatus === 'APPROVED' || newOutflow.approvalStatus === 'PAID';
      showToast(
        isApproved
          ? `Voucher Kas Keluar ${newOutflow.voucherNumber} disahkan & dicatat ke buku pembukuan!`
          : `Pengajuan pengeluaran ${newOutflow.voucherNumber} dikirim untuk persetujuan Pemilik Bridal.`,
        'success'
      );
      return newOutflow;
    } catch (err) {
      console.error('[BridalContext] addCashOutflow error:', err);
      showToast(err.message || 'Gagal mencatat pengeluaran kas keluar.', 'error');
      throw err;
    } finally {
      setIsSyncing(false);
    }
  };

  const updateCashOutflowStatus = async (outflowId, newStatus, reason, actorInfo) => {
    setIsSyncing(true);
    try {
      const { updatedOutflows } = await bridalSupabaseService.updateCashOutflowStatus(outflowId, newStatus, reason, actorInfo);
      setCashOutflows(updatedOutflows);
      await refreshFinancialLedger();
      showToast(
        newStatus === 'APPROVED' || newStatus === 'PAID'
          ? `Pengeluaran #${outflowId} disetujui & resmi memotong pembukuan!`
          : `Pengeluaran #${outflowId} diubah statusnya menjadi ${newStatus}.`,
        newStatus === 'REJECTED' ? 'error' : 'success'
      );
    } catch (err) {
      console.error('[BridalContext] updateCashOutflowStatus error:', err);
      showToast(err.message || 'Gagal memperbarui status pengeluaran.', 'error');
      throw err;
    } finally {
      setIsSyncing(false);
    }
  };

  const updateSystemSettings = async (updates, actorInfo) => {
    setIsSyncing(true);
    try {
      const next = await bridalSupabaseService.updateSystemSettings(updates, actorInfo);
      setSystemSettings(next);
      const logs = await bridalSupabaseService.getFinancialAuditLogs();
      setFinancialAuditLogs(logs);
      showToast(`Pengaturan margin (${next.minMarginPct}%) & kebijakan akses berhasil disimpan!`, 'success');
      return next;
    } catch (err) {
      console.error('[BridalContext] updateSystemSettings error:', err);
      showToast(err.message || 'Gagal menyimpan pengaturan.', 'error');
      throw err;
    } finally {
      setIsSyncing(false);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // Reset to default
  // ─────────────────────────────────────────────────────────────────────────
  const resetToDefaultData = () => {
    localStorage.clear();
    setPaketWedding(INITIAL_PAKET_WEDDING);
    setNonWeddingPackages(INITIAL_NON_WEDDING_PACKAGES);
    setKatalogLayanan(INITIAL_KATALOG_LAYANAN);
    setBookings(INITIAL_BOOKINGS);
    setVendors(INITIAL_VENDORS);
    setVendorAvailability(INITIAL_VENDOR_AVAILABILITY);
    setTransactions(INITIAL_FINANCIAL_TRANSACTIONS);
    setExpenseCategories(EXPENSE_CATEGORIES);
    setCashOutflows(INITIAL_CASH_OUTFLOWS);
    setSystemSettings(INITIAL_SYSTEM_SETTINGS);
    setFinancialAuditLogs(INITIAL_FINANCIAL_AUDIT_LOGS);
    setActiveBookingId('SB-2026-001');
    showToast('Semua data berhasil direset ke pengaturan awal blueprint!', 'info');
  };

  const value = {
    currentRole,
    setCurrentRole,
    activeBookingId,
    setActiveBookingId,
    currentVendorId,
    setCurrentVendorId,
    isLoading,
    isSyncing,
    paketWedding,
    nonWeddingPackages,
    katalogLayanan,
    galeri: INITIAL_GALERI,
    bookings,
    bookedDates,
    refreshBookedDates,
    vendors,
    vendorAvailability,
    transactions,
    expenseCategories,
    cashOutflows,
    systemSettings,
    financialAuditLogs,
    toastMessage,
    showToast,
    createBooking,
    refreshBookings,
    updateBookingProgress,
    sendChatMessage,
    sendVendorNegotiationMessage,
    respondVendorOffer,
    approveBookingAndInvoice,
    cancelBooking,
    sendNegotiationNotification,
    submitPaymentProof,
    uploadPaymentProof: bridalSupabaseService.uploadPaymentProof,
    verifyPayment,
    updateTimeline,
    sendTimelineNotification,
    validateAndSaveSchedule,
    toggleVendorDate,
    confirmVendorTask,
    assignVendorToEvent,
    payVendor,
    createVendorAccount,
    updatePackagePrice,
    togglePackageStatus,
    updateCatalogItemPrice,
    toggleCatalogItem,
    addCatalogItem,
    addPaket,
    updatePaket,
    updateCatalogItem,
    updateNonWeddingPackagePrice,
    updateNonWeddingPackage,
    addCashOutflow,
    updateCashOutflowStatus,
    updateSystemSettings,
    refreshFinancialLedger,
    getCashInflows: (bks) => bridalSupabaseService.getCashInflows(bks || bookings),
    getEventProfitability: (opts = {}) =>
      bridalSupabaseService.getEventProfitability({
        bookings: opts.bookings || bookings,
        cashOutflows: opts.cashOutflows || cashOutflows,
        packages: opts.packages || paketWedding,
        minMarginPct: opts.minMarginPct ?? systemSettings.minMarginPct,
      }),
    getFinancialSummary: (opts = {}) => {
      const bks = opts.bookings || bookings;
      const outflows = opts.cashOutflows || cashOutflows;
      const inflows = opts.cashInflows || bridalSupabaseService.getCashInflows(bks);
      return bridalSupabaseService.getFinancialSummary({
        bookings: bks,
        cashInflows: inflows,
        cashOutflows: outflows,
        packages: opts.packages || paketWedding,
        minMarginPct: opts.minMarginPct ?? systemSettings.minMarginPct,
      });
    },
    evaluateMarginGuardrail: (netPrice, estCost) =>
      bridalSupabaseService.evaluateMarginGuardrail(netPrice, estCost, systemSettings.minMarginPct),
    filterTransactionsByPeriod: (params) => bridalSupabaseService.filterTransactionsByPeriod(transactions, params),
    calculateFinancialMetrics: (trxs) => bridalSupabaseService.calculateFinancialMetrics(trxs || transactions),
    getPiutangKonsumen: () => bridalSupabaseService.getPiutangKonsumen(bookings),
    getInventory: () => bridalSupabaseService.getInventory(),
    addInventoryItem: (item) => bridalSupabaseService.addInventoryItem(item),
    updateInventoryStatus: (id, status, note) => bridalSupabaseService.updateInventoryStatus(id, status, note),
    getNotifications: () => bridalSupabaseService.getNotifications(),
    markNotificationRead: (id) => bridalSupabaseService.markNotificationRead(id),
    markAllNotificationsRead: () => bridalSupabaseService.markAllNotificationsRead(),
    resetToDefaultData
  };

  return (
    <BridalContext.Provider value={value}>
      {children}
    </BridalContext.Provider>
  );
};

export const useBridal = () => {
  const context = useContext(BridalContext);
  if (!context) {
    throw new Error('useBridal must be used within a BridalProvider');
  }
  return context;
};
