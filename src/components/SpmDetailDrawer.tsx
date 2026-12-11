import React from 'react';
import { 
  X, 
  ExternalLink, 
  Download, 
  FileText, 
  FolderGit2, 
  FileSpreadsheet, 
  CheckCircle2, 
  Paperclip,
  Calendar,
  Building,
  UserCheck,
  Edit,
  Clock
} from 'lucide-react';
import { SpmRecord } from '../types/spm';
import { 
  formatRupiah, 
  formatNumberIndo, 
  parseGoogleDriveUrl, 
  downloadStoredFile 
} from '../services/spmStorage';

interface SpmDetailDrawerProps {
  spm: SpmRecord | null;
  isOpen: boolean;
  isAdmin: boolean;
  onClose: () => void;
  onOpenUploadSpj: (spm: SpmRecord) => void;
  onEditSpm: (spm: SpmRecord) => void;
}

export const SpmDetailDrawer: React.FC<SpmDetailDrawerProps> = ({
  spm,
  isOpen,
  isAdmin,
  onClose,
  onOpenUploadSpj,
  onEditSpm,
}) => {
  if (!isOpen || !spm) return null;

  const driveInfo = parseGoogleDriveUrl(spm.linkGoogleDrive);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/30 backdrop-blur-2xs flex justify-end">
      <div className="w-full max-w-xl bg-white h-full shadow-2xl flex flex-col border-l border-slate-200">
        {/* Drawer Header */}
        <div className="p-6 border-b border-slate-200 bg-white flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-800">
                Detail Dokumen SPM
              </span>
              <span className="px-2 py-0.5 text-xs font-semibold rounded bg-slate-100 text-slate-800 border border-slate-200 font-mono">
                No. Urut: {spm.no}
              </span>
            </div>
            <h2 className="text-xl font-bold font-mono text-slate-900 mt-1">
              SPM: {spm.noSpm}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Nilai Pembayaran Summary Card */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Rincian Pembayaran
            </span>
            <div className="text-2xl font-bold font-mono text-emerald-800">
              {formatRupiah(spm.jumlahPembayaran)}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/80 text-xs font-mono">
              <div>
                <span className="text-slate-500 block">Pengeluaran:</span>
                <span className="font-semibold text-slate-900">
                  {formatRupiah(spm.jumlahPengeluaran)}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Potongan:</span>
                <span className="font-semibold text-amber-700">
                  {formatRupiah(spm.jumlahPotongan)}
                </span>
              </div>
            </div>
          </div>

          {/* Uraian */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-1">
              Uraian SPP / SPM
            </label>
            <p className="text-sm text-slate-800 bg-white p-3 rounded-lg border border-slate-200 leading-relaxed">
              {spm.uraian}
            </p>
          </div>

          {/* SPJ & Arsip Dokumen Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Paperclip className="w-4 h-4 text-blue-700" /> Dokumen & Link SPJ Terkait
              </span>
              {isAdmin && (
                <button
                  onClick={() => {
                    onOpenUploadSpj(spm);
                  }}
                  className="text-xs font-semibold text-blue-700 hover:text-blue-900 cursor-pointer"
                >
                  + Kelola Dokumen
                </button>
              )}
            </div>

            {/* Google Drive Link */}
            {spm.linkGoogleDrive ? (
              <div className="p-3 rounded-lg border border-slate-200 bg-white space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FolderGit2 className="w-4 h-4 text-blue-700" />
                    <span className="text-xs font-semibold text-slate-800">
                      Google Drive SPJ
                    </span>
                  </div>
                  <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    Tersedia
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={spm.linkGoogleDrive}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Buka Folder/File Drive (Klik)
                  </a>
                  {driveInfo.isDrive && driveInfo.fileId && !driveInfo.isFolder && (
                    <a
                      href={`https://drive.google.com/uc?export=download&id=${driveInfo.fileId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" /> Download Berkas Drive
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-lg border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-500 flex items-center justify-between">
                <span>Belum ada link Google Drive terpasang.</span>
                {isAdmin && (
                  <button
                    onClick={() => onOpenUploadSpj(spm)}
                    className="text-xs text-blue-700 font-medium hover:underline cursor-pointer"
                  >
                    Tambah Link
                  </button>
                )}
              </div>
            )}

            {/* Rekap GUP Link */}
            {spm.linkRekapGup && (
              <div className="p-3 rounded-lg border border-slate-200 bg-white space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                    <span className="text-xs font-semibold text-slate-800">
                      Link Rekap GUP
                    </span>
                  </div>
                  <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    Spreadsheet
                  </span>
                </div>
                <a
                  href={spm.linkRekapGup}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Buka Google Sheets Rekap (Klik)
                </a>
              </div>
            )}

            {/* Uploaded Local Files */}
            {spm.uploadedFiles && spm.uploadedFiles.length > 0 && (
              <div className="p-3 rounded-lg border border-slate-200 bg-white space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-800">
                    Dokumen Berkas Diupload ({spm.uploadedFiles.length})
                  </span>
                </div>
                <div className="space-y-1.5">
                  {spm.uploadedFiles.map((file) => (
                    <div
                      key={file.id}
                      className="flex items-center justify-between p-2 rounded bg-slate-50 border border-slate-100 text-xs"
                    >
                      <div className="flex items-center gap-2 truncate">
                        <FileText className="w-4 h-4 text-blue-700 shrink-0" />
                        <span className="truncate font-medium text-slate-800">{file.name}</span>
                      </div>
                      <button
                        onClick={() => downloadStoredFile(file)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded shrink-0 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" /> Unduh
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Checkbox status pills */}
            <div className="flex items-center gap-2 pt-1">
              <span
                className={`px-2.5 py-1 rounded text-xs font-medium border ${
                  spm.uploadScan
                    ? 'bg-blue-50 text-blue-800 border-blue-200'
                    : 'bg-slate-50 text-slate-400 border-slate-200'
                }`}
              >
                Scan: {spm.uploadScan ? 'Sudah Ada' : 'Belum'}
              </span>
              <span
                className={`px-2.5 py-1 rounded text-xs font-medium border ${
                  spm.fisik
                    ? 'bg-teal-50 text-teal-800 border-teal-200'
                    : 'bg-slate-50 text-slate-400 border-slate-200'
                }`}
              >
                Fisik: {spm.fisik ? 'Lengkap' : 'Belum Ada'}
              </span>
              <span
                className={`px-2.5 py-1 rounded text-xs font-medium border ${
                  spm.rekap
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-slate-50 text-slate-400 border-slate-200'
                }`}
              >
                Rekap: {spm.rekap ? 'Selesai' : 'Belum'}
              </span>
            </div>
          </div>

          {/* SP2D & Timeline Info */}
          <div className="space-y-3 pt-2 border-t border-slate-200">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
              Penerbitan SP2D & Verifikasi
            </span>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/50">
                <span className="text-slate-500 block">Nomor SP2D:</span>
                <span className="font-mono font-bold text-slate-900">{spm.noSp2d || '-'}</span>
              </div>
              <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/50">
                <span className="text-slate-500 block">Status SP2D:</span>
                <span className="font-semibold text-emerald-800">{spm.statusSp2d || '-'}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-500 block">Tanggal SPP:</span>
                <span className="font-medium text-slate-900">{spm.tanggalSpp || '-'}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Tanggal SPM:</span>
                <span className="font-medium text-slate-900">{spm.tanggalSpm || '-'}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Tanggal RPD Harian:</span>
                <span className="font-medium text-slate-900">{spm.tanggalRpd || '-'}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Tanggal SP2D:</span>
                <span className="font-medium text-slate-900">{spm.tanggalSp2d || '-'}</span>
              </div>
            </div>
          </div>

          {/* Pejabat Penandatangan */}
          <div className="space-y-3 pt-2 border-t border-slate-200 text-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
              Pejabat Perbendaharaan
            </span>
            <div>
              <span className="text-slate-500 block">PPK:</span>
              <span className="font-medium text-slate-900">{spm.ppk}</span>
            </div>
            <div>
              <span className="text-slate-500 block">PPSPM:</span>
              <span className="font-medium text-slate-900">{spm.ppspm}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Satker & KPPN:</span>
              <span className="font-medium text-slate-900">
                {spm.namaSatker} ({spm.kodeSatker}) &bull; {spm.kppn}
              </span>
            </div>
          </div>
        </div>

        {/* Drawer Footer Actions */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
          {isAdmin ? (
            <>
              <button
                onClick={() => onEditSpm(spm)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <Edit className="w-3.5 h-3.5" /> Edit Data SPM
              </button>

              <button
                onClick={() => onOpenUploadSpj(spm)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 rounded-lg transition-colors cursor-pointer shadow-xs"
              >
                <Paperclip className="w-3.5 h-3.5" /> Kelola Link / File SPJ
              </button>
            </>
          ) : (
            <>
              <span className="text-xs font-medium text-slate-500">
                Mode Lihat (Read-Only)
              </span>
              <button
                onClick={onClose}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
