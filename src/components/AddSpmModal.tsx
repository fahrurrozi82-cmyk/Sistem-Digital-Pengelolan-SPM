import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Plus,
  Calculator,
  AlertCircle,
  Loader2,
  CheckCircle2,
  FileText,
  Landmark,
  FolderGit2,
} from 'lucide-react';
import { SpmRecord } from '../types/spm';
import { formatRupiah } from '../services/spmStorage';

interface AddSpmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (newRecord: Omit<SpmRecord, 'id' | 'no'>) => Promise<void> | void;
  nextNo: number;
  fiscalYear?: number;
  availableJenisList?: string[];
}

export const JENIS_SPM_OPTIONS = [
  '111 - NON GAJI KONTRAKTUAL',
  '112 - NON GAJI KONTRAKTUAL BAST',
  '113 - NON GAJI KONTRAKTUAL TERMIN',
  '211 - GAJI INDUK',
  '212 - GAJI PPPK INDUK',
  '213 - GAJI SUSULAN',
  '214 - GAJI TERUSAN',
  '215 - UANG MAKAN',
  '216 - UANG LEMBUR',
  '217 - Penghasilan PPNPN Induk',
  '218 - Penghasilan PPNPN Lainnya',
  '221 - GAJI LAINNYA',
  '222 - KEKURANGAN GAJI',
  '226 - GAJI SUSULAN/TERUSAN PPPK',
  '227 - Penghasilan PPNPN Susulan',
  '228 - KEKURANGAN GAJI PPPK',
  '229 - GAJI LAINNYA PPPK',
  '231 - NON GAJI',
  '232 - PERJALANAN DINAS',
  '233 - PENGEMBALIAN BELANJA',
  '237 - LS-BANYAK PENERIMA',
  '251 - THR Gaji PNS/TNI/Polri',
  '252 - THR PPPK',
  '254 - THR PPNPN',
  '259 - THR Tunkin',
  '261 - GAJI KE-13 PNS/TNI/POLRI',
  '262 - Gaji Ke-13 PPPK',
  '269 - Tukin Ke-13',
  '271 - Tunjangan Kinerja Induk',
  '272 - Tunjangan Kinerja Susulan',
  '273 - Kekurangan Tunjangan Kinerja',
  '311 - UP',
  '312 - GUP',
  '313 - GUP NIHIL',
  '316 - UP-KKP',
  '317 - GUP-KKP',
  '318 - GUP-KKP NIHIL',
  '321 - TUP',
  '322 - PTUP',
  '323 - PTUP NIHIL',
];

export const PPK_OPTIONS = [
  'FABRIANSYAH ADRIANTO - 198609272010121004',
  'ADHI KURNIADI - 198607122009011003',
  'MUSLANI - 198210122006041002',
  'Pejabat Pembuat Komitmen Lainnya',
];

export const PPSPM_OPTIONS = [
  'HERI SETIAWAN - 198405212009121001',
  'HASNUL BARKI - 198108152005021001',
  'Pejabat Penandatangan SPM Lainnya',
];

export const STATUS_SP2D_OPTIONS = [
  'Sudah Dikonfirmasi Bank',
  'Proses SP2D',
  'Menunggu Penerbitan',
  'Belum SP2D',
  'Retur SP2D',
];

const CUSTOM_JENIS_VALUE = '__CUSTOM_JENIS__';
const CUSTOM_PPK_VALUE = '__CUSTOM_PPK__';

export function formatThousandDots(value: number | string): string {
  const digits = String(value).replace(/\D/g, '');
  if (!digits) return '';
  return Number(digits).toLocaleString('id-ID');
}

export function parseThousandDots(formatted: string): number {
  const digits = formatted.replace(/\D/g, '');
  return digits ? parseInt(digits, 10) : 0;
}

export function validateHttpUrl(raw: string): { valid: boolean; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { valid: true };
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return {
        valid: false,
        error: 'URL harus diawali https:// atau http://',
      };
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return {
        valid: false,
        error: 'Masukkan tautan URL lengkap (contoh: https://drive.google.com/...)',
      };
    }
    return { valid: true };
  } catch {
    return {
      valid: false,
      error: 'Format URL tidak valid (contoh: https://drive.google.com/...)',
    };
  }
}

function getDefaultDateForFiscalYear(fiscalYear: number): string {
  const now = new Date();
  if (now.getFullYear() === fiscalYear) {
    return now.toISOString().slice(0, 10);
  }
  return `${fiscalYear}-01-02`;
}

export const AddSpmModal: React.FC<AddSpmModalProps> = ({
  isOpen,
  onClose,
  onAdd,
  nextNo,
  fiscalYear = 2026,
  availableJenisList = [],
}) => {
  const defaultFormattedSpmNo = `${String(nextNo).padStart(5, '0')}T`;
  const defaultDateStr = getDefaultDateForFiscalYear(fiscalYear);

  const [noSpm, setNoSpm] = useState(defaultFormattedSpmNo);
  const [jenisSpm, setJenisSpm] = useState('231 - NON GAJI');
  const [customJenisSpm, setCustomJenisSpm] = useState('');
  const [statusSpm, setStatusSpm] = useState('Upload SP2D');
  const [tanggalSpp, setTanggalSpp] = useState(defaultDateStr);
  const [tanggalSpm, setTanggalSpm] = useState(defaultDateStr);
  const [tanggalRpd, setTanggalRpd] = useState(defaultDateStr);
  const [tanggalSp2d, setTanggalSp2d] = useState(defaultDateStr);

  const [pengeluaranInput, setPengeluaranInput] = useState<string>('');
  const [potonganInput, setPotonganInput] = useState<string>('0');

  const [noSp2d, setNoSp2d] = useState('');
  const [statusSp2d, setStatusSp2d] = useState('Sudah Dikonfirmasi Bank');
  const [uraian, setUraian] = useState('');
  const [ppk, setPpk] = useState(PPK_OPTIONS[0]);
  const [customPpk, setCustomPpk] = useState('');
  const [ppspm, setPpspm] = useState(PPSPM_OPTIONS[0]);

  const [linkGoogleDrive, setLinkGoogleDrive] = useState('');
  const [linkRekapGup, setLinkRekapGup] = useState('');
  const [uploadScan, setUploadScan] = useState(false);
  const [fisik, setFisik] = useState(false);
  const [rekap, setRekap] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const targetDate = getDefaultDateForFiscalYear(fiscalYear);
      setNoSpm(`${String(nextNo).padStart(5, '0')}T`);
      setJenisSpm('231 - NON GAJI');
      setCustomJenisSpm('');
      setStatusSpm('Upload SP2D');
      setTanggalSpp(targetDate);
      setTanggalSpm(targetDate);
      setTanggalRpd(targetDate);
      setTanggalSp2d(targetDate);
      setPengeluaranInput('');
      setPotonganInput('0');
      setNoSp2d('');
      setStatusSp2d('Sudah Dikonfirmasi Bank');
      setUraian('');
      setPpk(PPK_OPTIONS[0]);
      setCustomPpk('');
      setPpspm(PPSPM_OPTIONS[0]);
      setLinkGoogleDrive('');
      setLinkRekapGup('');
      setUploadScan(false);
      setFisik(false);
      setRekap(false);
      setError(null);
      setIsSubmitting(false);
    }
  }, [isOpen, nextNo, fiscalYear]);

  const mergedJenisOptions = useMemo(() => {
    const map = new Map<string, string>();
    [...JENIS_SPM_OPTIONS, ...availableJenisList].forEach((item) => {
      const trimmed = item.trim();
      if (!trimmed || trimmed === '-') return;
      if (!map.has(trimmed.toLowerCase())) {
        map.set(trimmed.toLowerCase(), trimmed);
      }
    });
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b, 'id'));
  }, [availableJenisList]);

  if (!isOpen) return null;

  const numPengeluaran = parseThousandDots(pengeluaranInput);
  const numPotongan = parseThousandDots(potonganInput);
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
      setError('Uraian Kegiatan / SPM wajib diisi.');
      return;
    }
    if (numPengeluaran <= 0) {
      setError('Nilai Pengeluaran Kotor harus lebih besar dari Rp 0.');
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
      await onAdd({
        kppn: '137 - KPPN BATAM',
        kodeSatker: '325156',
        namaSatker: 'PANGKALAN PSDKP BATAM KELAS II BATAM',
        noSpm: noSpm.trim(),
        jenisSpm: resolvedJenisSpm,
        statusSpm,
        tanggalSpp,
        tanggalSpm,
        tanggalRpd,
        tanggalSp2d,
        jumlahPengeluaran: numPengeluaran,
        jumlahPotongan: numPotongan,
        jumlahPembayaran: numPembayaran,
        noSp2d: noSp2d.trim() || '-',
        statusSp2d,
        uraian: uraian.trim(),
        ppk: resolvedPpk,
        ppspm,
        spmKoreksi: '-',
        jenisSpmKoreksi: '-',
        jumlahPenerimaRetur: '-',
        linkGoogleDrive: linkGoogleDrive.trim(),
        linkRekapGup: linkRekapGup.trim(),
        uploadScan,
        fisik,
        rekap,
        uploadedFiles: [],
      });
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Gagal menyimpan data SPM baru. Silakan coba lagi.');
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
            <span className="text-[11px] font-bold tracking-wider uppercase text-blue-800 block">
              Formulir Penatausahaan SPM
            </span>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Tambah SPM Baru (TA {fiscalYear})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Tutup formulir"
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-40"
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
                    placeholder="Contoh: 00814T"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Nomor urut sistem berikutnya: #{nextNo}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal SPM <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={tanggalSpm}
                    onChange={(e) => {
                      setTanggalSpm(e.target.value);
                      setTanggalSpp(e.target.value);
                      setTanggalRpd(e.target.value);
                    }}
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
                    required
                    rows={3}
                    value={uraian}
                    onChange={(e) => setUraian(e.target.value)}
                    placeholder="Contoh: Pembayaran belanja barang operasional pemeliharaan sarana pengawasan Pangkalan PSDKP Batam Kelas II..."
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
                    Nilai Pengeluaran Kotor (Rp) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono font-semibold text-slate-500 pointer-events-none">
                      Rp
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      value={pengeluaranInput}
                      onChange={(e) => setPengeluaranInput(formatThousandDots(e.target.value))}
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
                      value={potonganInput}
                      onChange={(e) => setPotonganInput(formatThousandDots(e.target.value))}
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
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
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
                    {STATUS_SP2D_OPTIONS.map((opt) => (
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
                      Opsional &mdash; dapat diisi atau dilengkapi kemudian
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
              className="px-4 py-2 text-xs font-medium text-slate-700 hover:text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 active:bg-blue-950 disabled:opacity-70 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer shadow-2xs"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Menyimpan Data...</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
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
