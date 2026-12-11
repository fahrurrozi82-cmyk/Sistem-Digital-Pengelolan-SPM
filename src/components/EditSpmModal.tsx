import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Save,
  AlertCircle,
  Calculator,
  Loader2,
  CheckCircle2,
  FileText,
  Landmark,
  FolderGit2,
} from 'lucide-react';
import { SpmRecord } from '../types/spm';
import { formatRupiah } from '../services/spmStorage';
import {
  JENIS_SPM_OPTIONS,
  PPK_OPTIONS,
  PPSPM_OPTIONS,
  STATUS_SP2D_OPTIONS,
  formatThousandDots,
  parseThousandDots,
  validateHttpUrl,
} from './AddSpmModal';

interface EditSpmModalProps {
  spm: SpmRecord | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updated: SpmRecord) => Promise<void> | void;
  availableJenisList?: string[];
}

const CUSTOM_JENIS_VALUE = '__CUSTOM_JENIS__';
const CUSTOM_PPK_VALUE = '__CUSTOM_PPK__';

export const EditSpmModal: React.FC<EditSpmModalProps> = ({
  spm,
  isOpen,
  onClose,
  onSave,
  availableJenisList = [],
}) => {
  const [noSpm, setNoSpm] = useState(spm?.noSpm ?? '');
  const [jenisSpm, setJenisSpm] = useState(spm?.jenisSpm ?? '231 - NON GAJI');
  const [customJenisSpm, setCustomJenisSpm] = useState('');
  const [uraian, setUraian] = useState(spm?.uraian ?? '');
  const [pengeluaran, setPengeluaran] = useState(
    formatThousandDots(spm?.jumlahPengeluaran ?? 0)
  );
  const [potongan, setPotongan] = useState(
    formatThousandDots(spm?.jumlahPotongan ?? 0)
  );
  const [tanggalSpm, setTanggalSpm] = useState(spm?.tanggalSpm ?? '');
  const [tanggalSp2d, setTanggalSp2d] = useState(spm?.tanggalSp2d ?? '');
  const [noSp2d, setNoSp2d] = useState(spm?.noSp2d ?? '');
  const [statusSp2d, setStatusSp2d] = useState(
    spm?.statusSp2d || 'Sudah Dikonfirmasi Bank'
  );
  const [ppk, setPpk] = useState(spm?.ppk ?? PPK_OPTIONS[0]);
  const [customPpk, setCustomPpk] = useState('');
  const [ppspm, setPpspm] = useState(spm?.ppspm ?? PPSPM_OPTIONS[0]);

  const [linkGoogleDrive, setLinkGoogleDrive] = useState(spm?.linkGoogleDrive ?? '');
  const [linkRekapGup, setLinkRekapGup] = useState(spm?.linkRekapGup ?? '');
  const [fisik, setFisik] = useState(Boolean(spm?.fisik));
  const [uploadScan, setUploadScan] = useState(Boolean(spm?.uploadScan));
  const [rekap, setRekap] = useState(Boolean(spm?.rekap));

  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const mergedJenisOptions = useMemo(() => {
    const map = new Map<string, string>();
    [...JENIS_SPM_OPTIONS, ...availableJenisList, spm?.jenisSpm || ''].forEach((item) => {
      const trimmed = item.trim();
      if (!trimmed || trimmed === '-') return;
      if (!map.has(trimmed.toLowerCase())) {
        map.set(trimmed.toLowerCase(), trimmed);
      }
    });
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b, 'id'));
  }, [availableJenisList, spm?.jenisSpm]);

  const mergedStatusSp2dOptions = useMemo(() => {
    const base = [...STATUS_SP2D_OPTIONS];
    const current = (spm?.statusSp2d || '').trim();
    if (current && current !== '-' && !base.includes(current)) {
      base.unshift(current);
    }
    return base;
  }, [spm?.statusSp2d]);

  useEffect(() => {
    if (isOpen && spm) {
      setNoSpm(spm.noSpm);
      setJenisSpm(spm.jenisSpm || '231 - NON GAJI');
      setCustomJenisSpm('');
      setUraian(spm.uraian);
      setPengeluaran(formatThousandDots(spm.jumlahPengeluaran));
      setPotongan(formatThousandDots(spm.jumlahPotongan) || '0');
      setTanggalSpm(spm.tanggalSpm);
      setTanggalSp2d(spm.tanggalSp2d);
      setNoSp2d(spm.noSp2d);
      setStatusSp2d(spm.statusSp2d && spm.statusSp2d !== '-' ? spm.statusSp2d : 'Sudah Dikonfirmasi Bank');
      setPpk(spm.ppk || PPK_OPTIONS[0]);
      setCustomPpk('');
      setPpspm(spm.ppspm || PPSPM_OPTIONS[0]);
      setLinkGoogleDrive(spm.linkGoogleDrive || '');
      setLinkRekapGup(spm.linkRekapGup || '');
      setFisik(Boolean(spm.fisik));
      setUploadScan(Boolean(spm.uploadScan));
      setRekap(Boolean(spm.rekap));
      setError(null);
      setIsSubmitting(false);
    }
  }, [isOpen, spm]);

  if (!isOpen || !spm) return null;

  const numPengeluaran = parseThousandDots(pengeluaran);
  const numPotongan = parseThousandDots(potongan);
  const numPembayaran = Math.max(0, numPengeluaran - numPotongan);

  const resolvedJenisSpm =
    jenisSpm === CUSTOM_JENIS_VALUE ? customJenisSpm.trim() : jenisSpm;
  const resolvedPpk =
    ppk === CUSTOM_PPK_VALUE ? customPpk.trim() : ppk;

  const driveValidation = validateHttpUrl(linkGoogleDrive);
  const rekapValidation = validateHttpUrl(linkRekapGup);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!noSpm.trim()) {
      setError('Nomor SPM wajib diisi.');
      return;
    }
    if (!resolvedJenisSpm) {
      setError('Jenis SPP / SPM wajib dipilih atau diisi.');
      return;
    }
    if (!uraian.trim()) {
      setError('Uraian SPM wajib diisi.');
      return;
    }
    if (numPotongan > numPengeluaran) {
      setError('Nilai Potongan tidak boleh melebihi Nilai Pengeluaran Kotor.');
      return;
    }
    if (!resolvedPpk) {
      setError('Nama & NIP PPK wajib dipilih atau diisi.');
      return;
    }
    if (!driveValidation.valid) {
      setError(driveValidation.error || 'Format Link Google Drive SPJ tidak valid.');
      return;
    }
    if (!rekapValidation.valid) {
      setError(rekapValidation.error || 'Format Link Rekap GUP tidak valid.');
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      await onSave({
        ...spm,
        noSpm: noSpm.trim(),
        jenisSpm: resolvedJenisSpm,
        uraian: uraian.trim(),
        jumlahPengeluaran: numPengeluaran,
        jumlahPotongan: numPotongan,
        jumlahPembayaran: numPembayaran,
        tanggalSpm,
        tanggalSp2d,
        noSp2d: noSp2d.trim() || '-',
        statusSp2d,
        ppk: resolvedPpk,
        ppspm,
        linkGoogleDrive: linkGoogleDrive.trim(),
        linkRekapGup: linkRekapGup.trim(),
        fisik,
        uploadScan,
        rekap,
        updatedAt: new Date().toISOString(),
      });
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Gagal menyimpan perubahan SPM. Silakan coba lagi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="relative w-full max-w-3xl max-h-[90vh] bg-white rounded-2xl shadow-xl border border-slate-200 flex flex-col overflow-hidden">
        {/* Sticky Header */}
        <div className="shrink-0 flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-200 bg-white">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-blue-800 block">
              Ubah Data SPM
            </span>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Edit SPM No: {spm.noSpm}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Tutup modal edit"
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body + Sticky Footer */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 py-5 space-y-6 bg-white">
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2 text-xs text-red-700">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Bagian 1: Identitas SPM */}
            <section className="space-y-3.5">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-200">
                <span className="w-6 h-6 rounded-md bg-blue-800 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  1
                </span>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-blue-700" />
                  <span>Identitas SPM</span>
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nomor SPM <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={noSpm}
                    onChange={(e) => setNoSpm(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal SPM
                  </label>
                  <input
                    type="date"
                    value={tanggalSpm}
                    onChange={(e) => setTanggalSpm(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Jenis SPP / SPM <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={jenisSpm}
                    onChange={(e) => setJenisSpm(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700 cursor-pointer"
                  >
                    {mergedJenisOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                    <option value={CUSTOM_JENIS_VALUE}>
                      + Lainnya (Ketik Manual)...
                    </option>
                  </select>
                  {jenisSpm === CUSTOM_JENIS_VALUE && (
                    <input
                      type="text"
                      required
                      value={customJenisSpm}
                      onChange={(e) => setCustomJenisSpm(e.target.value)}
                      placeholder="Contoh: 241 - KONTRAKTUAL"
                      className="mt-2 w-full px-3 py-2 text-sm bg-white border border-blue-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                    />
                  )}
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Uraian Kegiatan / Keperluan Belanja <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={uraian}
                    onChange={(e) => setUraian(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                  />
                </div>
              </div>
            </section>

            {/* Bagian 2: Rincian Keuangan */}
            <section className="space-y-3.5">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-200">
                <span className="w-6 h-6 rounded-md bg-blue-800 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  2
                </span>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                  <Calculator className="w-3.5 h-3.5 text-blue-700" />
                  <span>Rincian Keuangan</span>
                </h3>
              </div>

              <div className="p-4 bg-slate-50/80 border border-slate-200 rounded-xl grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nilai Pengeluaran Kotor (Rp)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono font-semibold text-slate-500 pointer-events-none">
                      Rp
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={pengeluaran}
                      onChange={(e) => setPengeluaran(formatThousandDots(e.target.value))}
                      placeholder="0"
                      className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nilai Potongan (Rp)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono font-semibold text-slate-500 pointer-events-none">
                      Rp
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={potongan}
                      onChange={(e) => setPotongan(formatThousandDots(e.target.value))}
                      placeholder="0"
                      className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                    />
                  </div>
                </div>

                <div className="md:col-span-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 bg-emerald-50 border border-emerald-200 rounded-lg">
                  <div>
                    <span className="text-xs font-bold text-emerald-900 block">
                      Nilai Pembayaran Bersih (Otomatis)
                    </span>
                    <span className="text-[11px] text-emerald-700">
                      Dihitung otomatis: Pengeluaran Kotor &minus; Potongan
                    </span>
                  </div>
                  <div className="text-lg sm:text-xl font-bold font-mono tabular-nums text-emerald-900 whitespace-nowrap">
                    {formatRupiah(numPembayaran)}
                  </div>
                </div>
              </div>
            </section>

            {/* Bagian 3: Status SP2D & PPK */}
            <section className="space-y-3.5">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-200">
                <span className="w-6 h-6 rounded-md bg-blue-800 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  3
                </span>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                  <Landmark className="w-3.5 h-3.5 text-blue-700" />
                  <span>Status SP2D &amp; PPK</span>
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nomor SP2D
                  </label>
                  <input
                    type="text"
                    value={noSp2d}
                    onChange={(e) => setNoSp2d(e.target.value)}
                    placeholder="Contoh: 261370000000936"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal SP2D
                  </label>
                  <input
                    type="date"
                    value={tanggalSp2d}
                    onChange={(e) => setTanggalSp2d(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Status Konfirmasi Bank / SP2D
                  </label>
                  <select
                    value={statusSp2d}
                    onChange={(e) => setStatusSp2d(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700 cursor-pointer"
                  >
                    {mergedStatusSp2dOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Pejabat Penandatangan SPM (PPSPM)
                  </label>
                  <select
                    value={ppspm}
                    onChange={(e) => setPpspm(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700 cursor-pointer"
                  >
                    {PPSPM_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                    {!PPSPM_OPTIONS.includes(ppspm) && ppspm && (
                      <option value={ppspm}>{ppspm}</option>
                    )}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama &amp; NIP PPK (Pejabat Pembuat Komitmen)
                  </label>
                  <select
                    value={ppk}
                    onChange={(e) => setPpk(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700 cursor-pointer"
                  >
                    {PPK_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                    {!PPK_OPTIONS.includes(ppk) && ppk && ppk !== CUSTOM_PPK_VALUE && (
                      <option value={ppk}>{ppk}</option>
                    )}
                    <option value={CUSTOM_PPK_VALUE}>
                      + Ketik Nama &amp; NIP PPK Manual...
                    </option>
                  </select>
                  {ppk === CUSTOM_PPK_VALUE && (
                    <input
                      type="text"
                      required
                      value={customPpk}
                      onChange={(e) => setCustomPpk(e.target.value)}
                      placeholder="Contoh: NAMA PPK - 198501012010011001"
                      className="mt-2 w-full px-3 py-2 text-sm bg-white border border-blue-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                    />
                  )}
                </div>
              </div>
            </section>

            {/* Bagian 4: Kelengkapan SPJ */}
            <section className="space-y-3.5">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-200">
                <span className="w-6 h-6 rounded-md bg-blue-800 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  4
                </span>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                  <FolderGit2 className="w-3.5 h-3.5 text-blue-700" />
                  <span>Kelengkapan SPJ</span>
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Link Google Drive SPJ
                  </label>
                  <input
                    type="url"
                    value={linkGoogleDrive}
                    onChange={(e) => setLinkGoogleDrive(e.target.value)}
                    placeholder="https://drive.google.com/drive/folders/..."
                    className={`w-full px-3 py-2 text-xs bg-white border rounded-lg font-mono text-slate-900 focus:outline-none focus:ring-2 ${
                      !driveValidation.valid
                        ? 'border-red-400 focus:ring-red-500/20 focus:border-red-500'
                        : 'border-slate-300 focus:ring-blue-700/20 focus:border-blue-700'
                    }`}
                  />
                  {!driveValidation.valid ? (
                    <p className="text-[11px] text-red-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{driveValidation.error}</span>
                    </p>
                  ) : linkGoogleDrive.trim() ? (
                    <p className="text-[11px] text-emerald-700 mt-1 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 shrink-0" />
                      <span>Format tautan Google Drive valid</span>
                    </p>
                  ) : (
                    <p className="text-[11px] text-slate-400 mt-1">
                      Kosongkan jika belum ada tautan Drive
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Link Rekap GUP (Opsional)
                  </label>
                  <input
                    type="url"
                    value={linkRekapGup}
                    onChange={(e) => setLinkRekapGup(e.target.value)}
                    placeholder="https://docs.google.com/spreadsheets/..."
                    className={`w-full px-3 py-2 text-xs bg-white border rounded-lg font-mono text-slate-900 focus:outline-none focus:ring-2 ${
                      !rekapValidation.valid
                        ? 'border-red-400 focus:ring-red-500/20 focus:border-red-500'
                        : 'border-slate-300 focus:ring-blue-700/20 focus:border-blue-700'
                    }`}
                  />
                  {!rekapValidation.valid && (
                    <p className="text-[11px] text-red-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>{rekapValidation.error}</span>
                    </p>
                  )}
                </div>

                <div className="md:col-span-2 flex flex-wrap items-center gap-x-6 gap-y-2.5 pt-1">
                  <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-800">
                    <input
                      type="checkbox"
                      checked={fisik}
                      onChange={(e) => setFisik(e.target.checked)}
                      className="w-4 h-4 text-blue-800 rounded border-slate-300 focus:ring-blue-700"
                    />
                    <span>SPJ Fisik Sudah Ada</span>
                  </label>

                  <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={uploadScan}
                      onChange={(e) => setUploadScan(e.target.checked)}
                      className="w-4 h-4 text-blue-800 rounded border-slate-300 focus:ring-blue-700"
                    />
                    <span>Upload Scan</span>
                  </label>

                  <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={rekap}
                      onChange={(e) => setRekap(e.target.checked)}
                      className="w-4 h-4 text-blue-800 rounded border-slate-300 focus:ring-blue-700"
                    />
                    <span>Rekap GUP Selesai</span>
                  </label>
                </div>
              </div>
            </section>
          </div>

          {/* Sticky Footer */}
          <div className="shrink-0 flex items-center justify-end gap-3 px-5 sm:px-6 py-3.5 border-t border-slate-200 bg-slate-50">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 disabled:opacity-70 disabled:cursor-not-allowed rounded-lg cursor-pointer shadow-2xs transition-colors"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Menyimpan Data...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Simpan Data SPM</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
