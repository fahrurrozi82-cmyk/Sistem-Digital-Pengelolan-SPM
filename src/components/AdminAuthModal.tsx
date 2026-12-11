import React, { useState, useEffect } from 'react';
import {
  X,
  ShieldCheck,
  ShieldAlert,
  LogIn,
  LogOut,
  UserCheck,
  Lock,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import { signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../services/spreadsheetParser';

interface AdminAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
  isAdmin: boolean;
  onToast: (msg: string) => void;
}

export const AdminAuthModal: React.FC<AdminAuthModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  isAdmin,
  onToast,
}) => {
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showNewTabHint, setShowNewTabHint] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setError(null);
      setShowNewTabHint(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleGoogleLogin = async () => {
    if (isLoggingIn) return;
    setIsLoggingIn(true);
    setError(null);
    setShowNewTabHint(false);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const email = result.user?.email || '';
      if (
        result.user?.emailVerified &&
        email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
      ) {
        onToast(`Selamat datang Administrator (${email}).`);
        onClose();
      } else {
        onToast(`Masuk sebagai ${email} (Mode Umum).`);
      }
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError(
          'Jendela login Google ditutup sebelum selesai. Jika jendela tertutup otomatis di dalam pratinjau, izinkan pop-up atau buka aplikasi di tab baru.'
        );
        setShowNewTabHint(true);
      } else if (code === 'auth/popup-blocked') {
        setError(
          'Pop-up login diblokir oleh browser. Silakan izinkan pop-up untuk situs ini atau buka aplikasi di tab baru.'
        );
        setShowNewTabHint(true);
      } else if (code === 'auth/unauthorized-domain') {
        setError(
          'Domain saat ini belum diizinkan untuk login pop-up. Silakan buka aplikasi di tab utama.'
        );
        setShowNewTabHint(true);
      } else {
        setError(err?.message || 'Gagal melakukan login Administrator.');
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      onToast('Anda telah keluar ke Mode Lihat (Read-Only).');
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Gagal keluar dari akun.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden my-8">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-white">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                isAdmin ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-800'
              }`}
            >
              {isAdmin ? <ShieldCheck className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-blue-800 block">
                Kontrol Akses Sistem
              </span>
              <h2 className="text-base font-bold text-slate-900">
                Login Administrator
              </h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 bg-white">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg space-y-2 text-xs text-red-700">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
              {showNewTabHint && typeof window !== 'undefined' && (
                <div className="pl-6">
                  <a
                    href={window.location.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-blue-800 bg-white hover:bg-blue-50 border border-blue-200 rounded-md transition-colors"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>Buka Aplikasi di Tab Baru</span>
                  </a>
                </div>
              )}
            </div>
          )}

          {/* Case 1: Not signed in (Umum) */}
          {!currentUser && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Status Saat Ini
                  </span>
                  <span className="px-2 py-0.5 text-[11px] font-semibold rounded bg-slate-200 text-slate-700">
                    Mode Lihat (Read-Only)
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Akses publik berada dalam <strong>Mode Lihat (Read-Only)</strong>: dapat melihat daftar SPM lintas Tahun Anggaran, membuka rincian serta link Google Drive SPJ, dan mengekspor CSV. Menu <strong>Tambah SPM Baru</strong>, <strong>Edit SPM</strong>, <strong>Upload Link Drive</strong>, dan <strong>Sumber Spreadsheet</strong> hanya dapat diakses oleh akun Administrator <span className="font-mono font-semibold text-slate-800">{BOOTSTRAPPED_ADMIN_EMAIL}</span>.
                </p>
              </div>

              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={isLoggingIn}
                className="w-full flex items-center justify-center gap-2.5 px-4 py-3 text-sm font-semibold text-white bg-blue-800 hover:bg-blue-900 disabled:opacity-60 rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>
                  {isLoggingIn ? 'Menghubungkan ke Google...' : 'Login Administrator dengan Google'}
                </span>
              </button>
            </div>
          )}

          {/* Case 2: Signed in, NOT fahrurrozi82@gmail.com */}
          {currentUser && !isAdmin && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/60 space-y-2.5">
                <div className="flex items-center gap-2 text-amber-800 font-bold text-xs uppercase tracking-wider">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>Akses Ditolak — Bukan Akun Administrator</span>
                </div>
                <div className="text-xs text-slate-700 space-y-1.5">
                  <p>
                    Masuk sebagai: <strong>{currentUser.displayName || currentUser.email}</strong> (
                    <span className="font-mono">{currentUser.email}</span>)
                  </p>
                  <p className="text-slate-600">
                    Hanya akun <strong className="font-mono">{BOOTSTRAPPED_ADMIN_EMAIL}</strong> yang memiliki akses Administrator untuk mengubah data dan mengelola menu <strong>Sumber Spreadsheet</strong>. Akun ini hanya mendapat akses Mode Lihat (Read-Only).
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={isLoggingIn}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Ganti Akun Admin</span>
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Keluar ke Read-Only</span>
                </button>
              </div>
            </div>
          )}

          {/* Case 3: Signed in AS fahrurrozi82@gmail.com */}
          {currentUser && isAdmin && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-800">
                    <UserCheck className="w-4 h-4" /> Administrator Terverifikasi
                  </span>
                  <span className="px-2 py-0.5 text-[10px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200 rounded">
                    Akses Penuh
                  </span>
                </div>
                <div className="text-xs text-slate-700">
                  <p className="font-semibold text-slate-900">
                    {currentUser.displayName || 'Administrator'}
                  </p>
                  <p className="font-mono text-[11px] text-slate-600">{currentUser.email}</p>
                </div>
                <p className="text-[11px] text-emerald-800 pt-1">
                  Anda memiliki akses penuh ke menu <strong>Sumber Spreadsheet</strong> serta pengelolaan dan pembaruan seluruh data SPM lintas Tahun Anggaran.
                </p>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-xl cursor-pointer transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Keluar (Kembali ke Mode Lihat)</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
