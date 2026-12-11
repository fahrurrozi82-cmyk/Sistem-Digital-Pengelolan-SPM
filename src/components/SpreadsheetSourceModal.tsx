import React, { useState, useEffect } from 'react';
import {
  X,
  FileSpreadsheet,
  Link2,
  Upload,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  Lock,
  AlertCircle,
  ShieldCheck,
  Database,
  LogIn,
  Clock,
  User as UserIcon,
} from 'lucide-react';
import { SpmRecord } from '../types/spm';
import {
  SpreadsheetSourceConfig,
} from '../services/firestoreSync';
import {
  fetchSpreadsheetCsvText,
  parseSpreadsheetCsvToRecords,
  SpreadsheetParseResult,
} from '../services/spreadsheetParser';
import { formatRupiah } from '../services/spmStorage';

interface SpreadsheetSourceModalProps {
  isOpen: boolean;
  onClose: () => void;
  fiscalYear: number;
  isAdmin: boolean;
  onOpenAdminLogin: () => void;
  currentSource: SpreadsheetSourceConfig | null;
  currentRecords: SpmRecord[];
  onApplySpreadsheetUpdate: (
    newRecords: SpmRecord[],
    meta: {
      sourceName: string;
      sourceType: 'google_sheets' | 'csv_upload' | 'default';
      spreadsheetUrl: string;
    }
  ) => Promise<void>;
}

export const SpreadsheetSourceModal: React.FC<SpreadsheetSourceModalProps> = ({
  isOpen,
  onClose,
  fiscalYear,
  isAdmin,
  onOpenAdminLogin,
  currentSource,
  currentRecords,
  onApplySpreadsheetUpdate,
}) => {
  const [activeTab, setActiveTab] = useState<'url' | 'file'>('url');
  const [sourceName, setSourceName] = useState(
    currentSource?.sourceName || 'Spreadsheet Master SPM'
  );
  const [spreadsheetUrl, setSpreadsheetUrl] = useState(
    currentSource?.spreadsheetUrl || ''
  );
  const [preserveExistingSpj, setPreserveExistingSpj] = useState(true);

  const [isFetching, setIsFetching] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewResult, setPreviewResult] = useState<SpreadsheetParseResult | null>(null);
  const [pendingSourceType, setPendingSourceType] = useState<'google_sheets' | 'csv_upload'>('google_sheets');

  useEffect(() => {
    if (isOpen) {
      setSourceName(currentSource?.sourceName || 'Spreadsheet Master SPM');
      setSpreadsheetUrl(currentSource?.spreadsheetUrl || '');
      setPreviewResult(null);
      setError(null);
    }
  }, [isOpen, currentSource, fiscalYear]);

  if (!isOpen) return null;

  const handleFetchFromUrl = async () => {
    if (!spreadsheetUrl.trim()) {
      setError('Masukkan URL Google Sheets atau URL file CSV terlebih dahulu.');
      return;
    }
    setIsFetching(true);
    setError(null);
    setPreviewResult(null);

    try {
      const csvText = await fetchSpreadsheetCsvText(spreadsheetUrl);
      const parsed = parseSpreadsheetCsvToRecords(csvText, currentRecords, preserveExistingSpj);
      setPendingSourceType('google_sheets');
      setPreviewResult(parsed);
    } catch (err: any) {
      console.error('Fetch spreadsheet error:', err);
      setError(
        err?.message ||
          'Gagal membaca spreadsheet dari URL. Pastikan link Google Sheets bersifat publik ("Siapa saja yang memiliki link dapat melihat") atau gunakan tab Upload File CSV.'
      );
    } finally {
      setIsFetching(false);
    }
  };

  const handleCsvFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsFetching(true);
    setError(null);
    setPreviewResult(null);

    try {
      const text = await file.text();
      const parsed = parseSpreadsheetCsvToRecords(text, currentRecords, preserveExistingSpj);
      setPendingSourceType('csv_upload');
      if (!sourceName.trim() || sourceName === currentSource?.sourceName) {
        setSourceName(file.name.replace(/\.[^/.]+$/, '') || `Upload CSV SPM ${fiscalYear}`);
      }
      setPreviewResult(parsed);
    } catch (err: any) {
      console.error('CSV parse error:', err);
      setError(err?.message || `Gagal membaca file CSV. Pastikan format kolom sesuai dengan template SPM ${fiscalYear}.`);
    } finally {
      setIsFetching(false);
      e.target.value = '';
    }
  };

  const handleApplyUpdate = async () => {
    if (!previewResult || !isAdmin) return;
    setIsApplying(true);
    setError(null);
    try {
      await onApplySpreadsheetUpdate(previewResult.records, {
        sourceName: sourceName.trim() || `Spreadsheet SPM ${fiscalYear}`,
        sourceType: pendingSourceType,
        spreadsheetUrl: pendingSourceType === 'google_sheets' ? spreadsheetUrl.trim() : currentSource?.spreadsheetUrl || '',
      });
      setPreviewResult(null);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Gagal menyimpan pembaruan data ke database.');
    } finally {
      setIsApplying(false);
    }
  };

  const activeSourceLabel =
    currentSource?.sourceType === 'google_sheets'
      ? 'Google Sheets Tersinkronisasi'
      : currentSource?.sourceType === 'csv_upload'
      ? 'Upload File Spreadsheet (CSV)'
      : 'Dataset Spreadsheet Terintegrasi';

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="relative w-full max-w-3xl bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden my-8">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-800 border border-blue-200 flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-blue-800 block">
                Menu Sumber Data
              </span>
              <h2 className="text-lg font-bold text-slate-900">
                Sumber Spreadsheet SPM TA {fiscalYear}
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
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto bg-white">
          {/* Active Spreadsheet Source Status (Visible to ALL: Admin & Umum) */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Database className="w-4 h-4 text-blue-700" /> Sumber Data Aktif TA {fiscalYear}
              </span>
              <span className="px-2.5 py-0.5 text-[11px] font-semibold rounded bg-blue-50 text-blue-800 border border-blue-200">
                {activeSourceLabel}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                <span className="text-slate-500 block text-[11px]">Nama Sumber</span>
                <span className="font-semibold text-slate-900 line-clamp-1">
                  {currentSource?.sourceName || `SPM ${fiscalYear} - KPPN 137 Batam`}
                </span>
              </div>
              <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                <span className="text-slate-500 block text-[11px]">Total Data SPM</span>
                <span className="font-mono font-bold text-slate-900">
                  {currentRecords.length} Baris
                </span>
              </div>
              <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                <span className="text-slate-500 block text-[11px]">Terakhir Diupdate</span>
                <span className="font-medium text-slate-900 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-slate-400" />
                  {currentSource?.updatedAt
                    ? new Date(currentSource.updatedAt).toLocaleString('id-ID', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })
                    : 'Bawaan Sistem'}
                </span>
              </div>
            </div>

            {currentSource?.updatedByEmail && (
              <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                <UserIcon className="w-3.5 h-3.5 text-slate-400" />
                <span>
                  Diperbarui oleh Administrator:{' '}
                  <strong className="text-slate-700">
                    {currentSource.updatedByName || currentSource.updatedByEmail}
                  </strong>{' '}
                  (<span className="font-mono">{currentSource.updatedByEmail}</span>)
                </span>
              </div>
            )}

            {currentSource?.spreadsheetUrl && (
              <div className="pt-1">
                <a
                  href={currentSource.spreadsheetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Buka Tautan Sumber Spreadsheet</span>
                </a>
              </div>
            )}
          </div>

          {/* Admin-only Update Spreadsheet Section */}
          {!isAdmin ? (
            <div className="p-5 rounded-xl border border-amber-200 bg-amber-50/50 text-center space-y-3">
              <div className="w-11 h-11 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center mx-auto">
                <Lock className="w-5 h-5" />
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <h3 className="text-sm font-bold text-slate-900">
                  Update Data Spreadsheet Terkunci (Khusus Administrator)
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Pengguna umum tidak memiliki akses untuk mengubah sumber atau memperbarui data spreadsheet. Silakan masuk menggunakan akun <strong>Administrator</strong> untuk menyinkronkan atau mengunggah data spreadsheet terbaru.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAdminLogin();
                }}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 rounded-lg shadow-xs transition-colors cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Login Administrator</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4 pt-2 border-t border-slate-200">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" /> Panel Update Data Spreadsheet (Administrator)
                </span>
              </div>

              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2 text-xs text-red-700">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Source Name Input */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Label / Nama Sumber Spreadsheet
                </label>
                <input
                  type="text"
                  value={sourceName}
                  onChange={(e) => setSourceName(e.target.value)}
                  placeholder={`Contoh: SPM ${fiscalYear} Update KPPN Batam`}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                />
              </div>

              {/* Mode Tabs */}
              <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('url');
                    setError(null);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
                    activeTab === 'url'
                      ? 'bg-blue-800 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>Link Google Sheets / CSV URL</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('file');
                    setError(null);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
                    activeTab === 'file'
                      ? 'bg-blue-800 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload File CSV Spreadsheet</span>
                </button>
              </div>

              {activeTab === 'url' ? (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      URL Google Sheets atau Tautan CSV Langsung
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="url"
                        value={spreadsheetUrl}
                        onChange={(e) => setSpreadsheetUrl(e.target.value)}
                        placeholder="https://docs.google.com/spreadsheets/d/.../edit?usp=sharing"
                        className="flex-1 px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                      />
                      <button
                        type="button"
                        onClick={handleFetchFromUrl}
                        disabled={isFetching}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 disabled:opacity-60 rounded-lg cursor-pointer shrink-0"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
                        <span>{isFetching ? 'Mengambil Data...' : 'Ambil & Preview Data'}</span>
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1.5">
                      Pastikan akses berbagi Google Sheets disetel ke <strong>&ldquo;Siapa saja yang memiliki link dapat melihat&rdquo;</strong>.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="relative flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-300 hover:border-blue-700 rounded-xl cursor-pointer bg-slate-50/50 hover:bg-blue-50/20 transition-colors">
                    <Upload className="w-7 h-7 text-blue-700 mb-2" />
                    <span className="text-xs font-semibold text-slate-800">
                      Pilih file CSV hasil ekspor Spreadsheet (.csv)
                    </span>
                    <span className="text-[11px] text-slate-500 mt-0.5">
                      Mendukung format kolom SPM {fiscalYear} KPPN 137 Batam
                    </span>
                    <input
                      type="file"
                      accept=".csv,text/csv"
                      onChange={handleCsvFileUpload}
                      disabled={isFetching}
                      className="hidden"
                    />
                  </label>
                </div>
              )}

              {/* Preserve existing SPJ option */}
              <label className="flex items-start gap-2.5 p-3 rounded-lg border border-slate-200 bg-slate-50/60 cursor-pointer text-xs">
                <input
                  type="checkbox"
                  checked={preserveExistingSpj}
                  onChange={(e) => setPreserveExistingSpj(e.target.checked)}
                  className="w-4 h-4 mt-0.5 text-blue-700 rounded border-slate-300"
                />
                <div>
                  <span className="font-semibold text-slate-800 block">
                    Pertahankan link &amp; dokumen SPJ yang sudah tersimpan jika kolom di spreadsheet baru kosong
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Disarankan agar link Google Drive, Rekap GUP, atau lampiran berkas SPM sebelumnya tidak tertimpa kosong.
                  </span>
                </div>
              </label>

              {/* Preview Box */}
              {previewResult && (
                <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/40 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-emerald-800 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> Preview Data Siap Diupdate
                    </span>
                    <div className="flex items-center gap-2 text-[11px] font-mono">
                      <span className="px-2 py-0.5 bg-white border border-emerald-200 rounded text-slate-800">
                        Total: <strong>{previewResult.records.length}</strong> SPM
                      </span>
                      <span className="px-2 py-0.5 bg-blue-50 border border-blue-200 rounded text-blue-800">
                        Baru: <strong>+{previewResult.newCount}</strong>
                      </span>
                      <span className="px-2 py-0.5 bg-emerald-100 border border-emerald-200 rounded text-emerald-800">
                        Diperbarui: <strong>{previewResult.updatedCount}</strong>
                      </span>
                    </div>
                  </div>

                  {/* Mini Sample Table */}
                  <div className="overflow-x-auto bg-white border border-slate-200 rounded-lg">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <tr>
                          <th className="py-1.5 px-2.5">No SPM</th>
                          <th className="py-1.5 px-2.5">Tanggal</th>
                          <th className="py-1.5 px-2.5">Uraian</th>
                          <th className="py-1.5 px-2.5 text-right">Pembayaran</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {previewResult.records.slice(0, 3).map((rec) => (
                          <tr key={rec.noSpm}>
                            <td className="py-1.5 px-2.5 font-mono font-semibold text-blue-900">{rec.noSpm}</td>
                            <td className="py-1.5 px-2.5 font-mono text-slate-600">{rec.tanggalSpm}</td>
                            <td className="py-1.5 px-2.5 text-slate-700 truncate max-w-[240px]">{rec.uraian}</td>
                            <td className="py-1.5 px-2.5 font-mono text-right text-emerald-800">
                              {formatRupiah(rec.jumlahPembayaran)}
                            </td>
                          </tr>
                        ))}
                        {previewResult.records.length > 4 && (
                          <tr>
                            <td colSpan={4} className="py-1 px-2.5 text-center text-slate-400 italic">
                              ... ({previewResult.records.length - 4} baris lainnya) ...
                            </td>
                          </tr>
                        )}
                        {previewResult.records.length > 3 && (
                          <tr>
                            <td className="py-1.5 px-2.5 font-mono font-semibold text-blue-900">
                              {previewResult.records[previewResult.records.length - 1].noSpm}
                            </td>
                            <td className="py-1.5 px-2.5 font-mono text-slate-600">
                              {previewResult.records[previewResult.records.length - 1].tanggalSpm}
                            </td>
                            <td className="py-1.5 px-2.5 text-slate-700 truncate max-w-[240px]">
                              {previewResult.records[previewResult.records.length - 1].uraian}
                            </td>
                            <td className="py-1.5 px-2.5 font-mono text-right text-emerald-800">
                              {formatRupiah(previewResult.records[previewResult.records.length - 1].jumlahPembayaran)}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  <button
                    type="button"
                    onClick={handleApplyUpdate}
                    disabled={isApplying}
                    className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg shadow-xs cursor-pointer transition-colors"
                  >
                    {isApplying
                      ? 'Menyimpan & Mempublikasikan Data...'
                      : `Simpan & Terapkan ${previewResult.records.length} Data SPM ke Database`}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50/50 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
