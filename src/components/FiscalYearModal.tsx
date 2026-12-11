import React, { useState, useEffect } from 'react';
import { X, CalendarRange, Plus, CheckCircle2, AlertCircle } from 'lucide-react';

interface FiscalYearModalProps {
  isOpen: boolean;
  onClose: () => void;
  availableYears: number[];
  activeYear: number;
  isAdmin: boolean;
  onSelectOrAddYear: (year: number) => Promise<void>;
}

export const FiscalYearModal: React.FC<FiscalYearModalProps> = ({
  isOpen,
  onClose,
  availableYears,
  activeYear,
  isAdmin,
  onSelectOrAddYear,
}) => {
  const maxExisting = availableYears.length > 0 ? Math.max(...availableYears) : 2026;
  const [yearInput, setYearInput] = useState(String(maxExisting + 1));
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      const nextSuggested =
        availableYears.length > 0 ? Math.max(...availableYears) + 1 : 2027;
      setYearInput(String(Math.min(2099, nextSuggested)));
      setError(null);
    }
  }, [isOpen, availableYears]);

  if (!isOpen) return null;

  const quickSuggestions = [maxExisting + 1, maxExisting + 2, 2025].filter(
    (y, idx, arr) =>
      y >= 2000 &&
      y <= 2099 &&
      !availableYears.includes(y) &&
      arr.indexOf(y) === idx
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(yearInput.trim(), 10);
    if (!Number.isInteger(parsed) || parsed < 2000 || parsed > 2099) {
      setError('Masukkan tahun anggaran yang valid (antara 2000 dan 2099).');
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      await onSelectOrAddYear(parsed);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Gagal membuka tahun anggaran baru.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-white">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-800 border border-blue-200 flex items-center justify-center">
              <CalendarRange className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-blue-800 block">
                Tahun Anggaran Berkelanjutan
              </span>
              <h2 className="text-base font-bold text-slate-900">
                Kelola &amp; Tambah Tahun Anggaran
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

        <form onSubmit={handleSubmit}>
          <div className="p-6 space-y-5 bg-white">
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-xs text-red-700">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
                Tahun Anggaran Tersedia
              </span>
              <div className="flex flex-wrap gap-2">
                {availableYears.map((yr) => {
                  const isActive = yr === activeYear;
                  return (
                    <button
                      key={yr}
                      type="button"
                      onClick={async () => {
                        setIsSaving(true);
                        try {
                          await onSelectOrAddYear(yr);
                          onClose();
                        } finally {
                          setIsSaving(false);
                        }
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-blue-800 text-white border-blue-800 shadow-2xs'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {isActive && <CheckCircle2 className="w-3.5 h-3.5 text-blue-200" />}
                      <span>TA {yr}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 space-y-3">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Buka / Tambah Tahun Anggaran Baru
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={2000}
                  max={2099}
                  step={1}
                  required
                  value={yearInput}
                  onChange={(e) => setYearInput(e.target.value)}
                  placeholder="Contoh: 2027"
                  className="flex-1 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                />
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 disabled:opacity-60 rounded-lg cursor-pointer shadow-2xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isSaving ? 'Membuka...' : 'Buka TA'}</span>
                </button>
              </div>

              {quickSuggestions.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                  <span>Saran cepat:</span>
                  {quickSuggestions.map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => setYearInput(String(yr))}
                      className="px-2 py-0.5 font-mono font-semibold text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded cursor-pointer"
                    >
                      {yr}
                    </button>
                  ))}
                </div>
              )}

              <p className="text-[11px] text-slate-500 leading-relaxed">
                Setiap Tahun Anggaran memiliki arsip SPM, statistik, ekspor CSV, dan berkas SPJ yang terpisah rapi tanpa menghapus data tahun sebelumnya.{' '}
                {isAdmin
                  ? 'Sebagai Administrator, penambahan tahun anggaran akan otomatis dipublikasikan ke semua pengguna.'
                  : 'Pengguna umum dapat membuka tahun anggaran secara lokal; Administrator dapat mempublikasikan spreadsheet master per tahun anggaran.'}
              </p>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
