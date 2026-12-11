import React, { useState } from 'react';
import { 
  ExternalLink, 
  Download, 
  FolderGit2, 
  FileSpreadsheet, 
  Paperclip, 
  Eye, 
  Edit3, 
  Trash2, 
  Check, 
  ChevronLeft, 
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  FileText,
  AlertCircle
} from 'lucide-react';
import { SpmRecord } from '../types/spm';
import { 
  formatRupiah, 
  parseGoogleDriveUrl, 
  downloadStoredFile 
} from '../services/spmStorage';

interface SpmTableProps {
  records: SpmRecord[];
  isAdmin: boolean;
  onOpenUploadSpj: (spm: SpmRecord) => void;
  onOpenDetail: (spm: SpmRecord) => void;
  onOpenEdit: (spm: SpmRecord) => void;
  onOpenRekap: (spm: SpmRecord) => void;
  onDeleteSpm: (id: string, noSpm: string) => void;
}

export const SpmTable: React.FC<SpmTableProps> = ({
  records,
  isAdmin,
  onOpenUploadSpj,
  onOpenDetail,
  onOpenEdit,
  onOpenRekap,
  onDeleteSpm,
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const totalPages = Math.max(1, Math.ceil(records.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const currentRecords = records.slice(startIndex, startIndex + pageSize);

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  return (
    <div className="w-full max-w-full bg-white border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
      {/* Table Top Toolbar */}
      <div className="px-4 sm:px-5 py-3 border-b border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
        <div className="text-slate-600">
          Menampilkan baris <strong className="font-mono tabular-nums text-slate-900">{records.length > 0 ? startIndex + 1 : 0}</strong> &ndash;{' '}
          <strong className="font-mono tabular-nums text-slate-900">{Math.min(startIndex + pageSize, records.length)}</strong> dari{' '}
          <strong className="font-mono tabular-nums text-slate-900">{records.length}</strong> data
        </div>

        <div className="flex items-center gap-2 shrink-0 pr-1">
          <span className="text-slate-600 whitespace-nowrap">Tampilkan per halaman:</span>
          <select
            aria-label="Tampilkan per halaman"
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setCurrentPage(1);
            }}
            className="py-1 px-2.5 border border-slate-300 rounded-md bg-white text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-700 cursor-pointer shrink-0"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </div>
      </div>

      {/* Main Responsive Table */}
      <div className="w-full max-w-full overflow-x-auto overscroll-x-contain">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold tracking-wide text-[11px] uppercase">
              <th className="py-3 px-2.5 w-11 text-center align-middle whitespace-nowrap">No</th>
              <th className="py-3 px-2.5 min-w-[112px] align-middle whitespace-nowrap">No &amp; Jenis SPM</th>
              <th className="py-3 px-2.5 min-w-[112px] align-middle whitespace-nowrap">Tanggal</th>
              <th className="py-3 px-2.5 w-[220px] min-w-[185px] max-w-[245px] align-middle">Uraian SPP/SPM &amp; PPK</th>
              <th className="py-3 px-2.5 min-w-[148px] text-right align-middle whitespace-nowrap">Nilai Pembayaran (Rp)</th>
              <th className="py-3 px-2.5 min-w-[145px] align-middle whitespace-nowrap">SP2D &amp; Status</th>
              <th className="py-3 px-2.5 min-w-[175px] align-middle whitespace-nowrap">Dokumen &amp; Link SPJ</th>
              <th
                className={`py-3 pl-3 pr-5 ${
                  isAdmin ? 'min-w-[148px]' : 'min-w-[78px]'
                } text-center align-middle whitespace-nowrap max-lg:sticky max-lg:right-0 max-lg:z-10 max-lg:bg-slate-50 max-lg:shadow-[-6px_0_12px_-6px_rgba(15,23,42,0.08)]`}
              >
                Aksi
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {currentRecords.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-slate-400">
                  <AlertCircle className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                  <p className="text-sm font-medium text-slate-600">Tidak ada data SPM yang sesuai.</p>
                  <p className="text-xs text-slate-400 mt-1">Coba sesuaikan kata kunci pencarian atau filter.</p>
                </td>
              </tr>
            ) : (
              currentRecords.map((spm) => {
                const driveInfo = parseGoogleDriveUrl(spm.linkGoogleDrive);
                const hasUploadedFiles = spm.uploadedFiles && spm.uploadedFiles.length > 0;

                return (
                  <tr
                    key={spm.id || `spm-${spm.no}`}
                    className="hover:bg-blue-50/20 transition-colors group"
                  >
                    {/* No */}
                    <td className="py-3.5 px-2.5 text-center align-top font-mono font-medium text-slate-500 tabular-nums">
                      {spm.no}
                    </td>

                    {/* No & Jenis SPM */}
                    <td className="py-3.5 px-2.5 align-top max-w-[135px]">
                      <div className="font-mono font-bold text-blue-900 text-sm leading-snug whitespace-nowrap">
                        {spm.noSpm}
                      </div>
                      <div className="text-[11px] text-slate-600 font-medium truncate max-w-[125px] mt-0.5 leading-snug" title={spm.jenisSpm}>
                        {spm.jenisSpm}
                      </div>
                    </td>

                    {/* Tanggal */}
                    <td className="py-3.5 px-2.5 align-top text-slate-600 whitespace-nowrap">
                      <div className="font-medium text-slate-800 leading-snug">
                        SPM: <span className="font-mono tabular-nums">{spm.tanggalSpm || '-'}</span>
                      </div>
                      <div className="text-[10px] text-slate-500 mt-1 leading-snug">
                        SP2D: <span className="font-mono tabular-nums">{spm.tanggalSp2d || '-'}</span>
                      </div>
                    </td>

                    {/* Uraian & PPK */}
                    <td className="py-3.5 px-2.5 align-top w-[220px] max-w-[245px]">
                      <p className="text-slate-800 font-normal line-clamp-2 leading-snug max-w-[230px]" title={spm.uraian}>
                        {spm.uraian}
                      </p>
                      <div className="text-[10px] text-slate-500 font-medium mt-1 truncate max-w-[230px] leading-snug" title={spm.ppk}>
                        PPK: {spm.ppk}
                      </div>
                    </td>

                    {/* Nilai Pembayaran */}
                    <td className="py-3.5 px-2.5 align-top text-right font-mono tabular-nums whitespace-nowrap">
                      <div className="text-sm font-bold text-emerald-800 leading-snug">
                        {formatRupiah(spm.jumlahPembayaran)}
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5 leading-snug">
                        Pengeluaran: {formatRupiah(spm.jumlahPengeluaran)}
                      </div>
                      {spm.jumlahPotongan > 0 && (
                        <div className="text-[10px] text-amber-700 leading-snug">
                          Potongan: {formatRupiah(spm.jumlahPotongan)}
                        </div>
                      )}
                    </td>

                    {/* SP2D */}
                    <td className="py-3.5 px-2.5 align-top min-w-[145px]">
                      <div className="font-mono text-xs font-semibold text-slate-900 truncate max-w-[140px] leading-snug tabular-nums" title={spm.noSp2d}>
                        {spm.noSp2d || '-'}
                      </div>
                      <span className="inline-block mt-1 px-2 py-0.5 text-[10px] font-semibold rounded bg-emerald-100 text-emerald-900 border border-emerald-300 leading-tight" title={spm.statusSp2d}>
                        {spm.statusSp2d ? (spm.statusSp2d.length > 22 ? spm.statusSp2d.slice(0, 20) + '...' : spm.statusSp2d) : 'Terbit SP2D'}
                      </span>
                    </td>

                    {/* Dokumen & Link SPJ (CLICKABLE & DOWNLOADABLE) */}
                    <td className="py-3.5 px-2.5 align-top max-w-[175px]">
                      <div className="space-y-1.5">
                        {/* 1. Google Drive Link */}
                        {spm.linkGoogleDrive ? (
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <a
                              href={spm.linkGoogleDrive}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Buka Google Drive di tab baru"
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded transition-colors whitespace-nowrap"
                            >
                              <FolderGit2 className="w-3 h-3 text-blue-700 shrink-0" />
                              <span>Drive SPJ</span>
                              <ExternalLink className="w-2.5 h-2.5 opacity-70 shrink-0" />
                            </a>

                            {/* Direct Download if single Drive file */}
                            {driveInfo.isDrive && driveInfo.fileId && !driveInfo.isFolder && (
                              <a
                                href={`https://drive.google.com/uc?export=download&id=${driveInfo.fileId}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Download langsung file dari Drive"
                                className="inline-flex items-center gap-1 px-1.5 py-1 text-[10px] font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded transition-colors whitespace-nowrap"
                              >
                                <Download className="w-3 h-3 shrink-0" />
                                <span>Unduh</span>
                              </a>
                            )}
                          </div>
                        ) : null}

                        {/* 2. Link Rekap GUP */}
                        {spm.linkRekapGup ? (
                          <a
                            href={spm.linkRekapGup}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Buka Spreadsheet Rekap GUP"
                            className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded transition-colors whitespace-nowrap"
                          >
                            <FileSpreadsheet className="w-3 h-3 text-teal-700 shrink-0" />
                            <span>Rekap GUP</span>
                            <ExternalLink className="w-2.5 h-2.5 opacity-70 shrink-0" />
                          </a>
                        ) : null}

                        {/* 3. Uploaded Local Documents with direct download trigger */}
                        {hasUploadedFiles && (
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {spm.uploadedFiles!.map((file) => (
                              <button
                                key={file.id}
                                onClick={() => downloadStoredFile(file)}
                                title={`Unduh berkas: ${file.name}`}
                                className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded cursor-pointer transition-colors"
                              >
                                <Paperclip className="w-3 h-3 text-blue-700 shrink-0" />
                                <span className="max-w-[90px] truncate">{file.name}</span>
                                <Download className="w-2.5 h-2.5 text-slate-500 shrink-0" />
                              </button>
                            ))}
                          </div>
                        )}

                        {/* Badges for status */}
                        <div className="flex items-center gap-1 flex-wrap text-[10px]">
                          {spm.uploadScan && (
                            <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-medium leading-tight">
                              Scan
                            </span>
                          )}
                          {spm.fisik && (
                            <span className="px-1.5 py-0.5 rounded bg-teal-50 text-teal-700 border border-teal-200 font-medium leading-tight">
                              Fisik
                            </span>
                          )}
                          {spm.rekap && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium leading-tight">
                              Rekap
                            </span>
                          )}
                          {!spm.linkGoogleDrive && !spm.linkRekapGup && !hasUploadedFiles && (
                            <span className="text-slate-600 font-medium italic leading-snug">Belum ada link/dokumen</span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Aksi */}
                    <td className="py-3.5 pl-3 pr-5 text-center align-top whitespace-nowrap max-lg:sticky max-lg:right-0 max-lg:bg-white group-hover:max-lg:bg-blue-50/95 max-lg:shadow-[-6px_0_12px_-6px_rgba(15,23,42,0.12)]">
                      <div className="inline-flex items-center justify-center gap-1.5">
                        {/* Upload / Kelola SPJ Button (Admin / SI-PANTAU Verified Only) */}
                        {isAdmin && (
                          <button
                            onClick={() => onOpenUploadSpj(spm)}
                            title="Menu upload link SPJ atau dokumen SPJ"
                            className="p-1.5 rounded-md text-blue-800 hover:text-white hover:bg-blue-800 border border-blue-200 bg-blue-50/50 cursor-pointer transition-colors"
                          >
                            <Paperclip className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {/* Daftar Rekap (Accessible to all users) */}
                        <button
                          onClick={() => onOpenRekap(spm)}
                          title="Kelola & Lihat Daftar Rekap SPM"
                          className="p-1.5 rounded-md text-emerald-800 hover:text-white hover:bg-emerald-800 border border-emerald-200 bg-emerald-50/70 cursor-pointer transition-colors"
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5" />
                        </button>

                        {/* View Details (Always available in Read-Only & Admin) */}
                        <button
                          onClick={() => onOpenDetail(spm)}
                          title="Lihat Detail Lengkap SPM"
                          className="p-1.5 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 bg-white cursor-pointer transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>

                        {/* Edit SPM (Admin / SI-PANTAU Verified Only) */}
                        {isAdmin && (
                          <button
                            onClick={() => onOpenEdit(spm)}
                            title="Edit SPM"
                            className="p-1.5 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 bg-white cursor-pointer transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {/* Delete (Admin Only) */}
                        {isAdmin && (
                          <button
                            onClick={() => onDeleteSpm(spm.id, spm.noSpm)}
                            title="Hapus SPM"
                            className="p-1.5 rounded-md text-slate-400 hover:text-red-700 hover:bg-red-50 border border-transparent hover:border-red-200 cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Bar */}
      <div className="px-4 sm:px-5 py-3 border-t border-slate-200 bg-white flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="text-slate-500 font-medium">
          Halaman <strong className="text-slate-900 font-mono tabular-nums">{safePage}</strong> dari{' '}
          <strong className="text-slate-900 font-mono tabular-nums">{totalPages}</strong>
        </div>

        <div className="flex items-center gap-1 flex-wrap justify-center">
          <button
            onClick={() => handlePageChange(1)}
            disabled={safePage === 1}
            title="Halaman Pertama"
            className="p-1.5 rounded border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronsLeft className="w-3.5 h-3.5 text-slate-600" />
          </button>
          <button
            onClick={() => handlePageChange(safePage - 1)}
            disabled={safePage === 1}
            title="Halaman Sebelumnya"
            className="p-1.5 rounded border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5 text-slate-600" />
          </button>

          {/* Quick Page Jump Input */}
          <div className="flex items-center gap-1 px-2 text-slate-600">
            <span>Ke:</span>
            <input
              type="number"
              min={1}
              max={totalPages}
              value={safePage}
              onChange={(e) => {
                const p = parseInt(e.target.value, 10);
                if (!isNaN(p)) handlePageChange(p);
              }}
              className="w-12 px-1.5 py-0.5 text-center font-mono border border-slate-200 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-700"
            />
          </div>

          <button
            onClick={() => handlePageChange(safePage + 1)}
            disabled={safePage === totalPages}
            title="Halaman Berikutnya"
            className="p-1.5 rounded border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
          </button>
          <button
            onClick={() => handlePageChange(totalPages)}
            disabled={safePage === totalPages}
            title="Halaman Terakhir"
            className="p-1.5 rounded border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronsRight className="w-3.5 h-3.5 text-slate-600" />
          </button>
        </div>
      </div>
    </div>
  );
};
