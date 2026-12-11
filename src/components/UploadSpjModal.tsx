import React, { useState } from 'react';
import { 
  X, 
  Upload, 
  ExternalLink, 
  Download, 
  Trash2, 
  FileText, 
  FolderGit2, 
  FileSpreadsheet, 
  CheckCircle2, 
  AlertCircle,
  Copy,
  Paperclip
} from 'lucide-react';
import { SpmRecord, UploadedSpjFile } from '../types/spm';
import { 
  parseGoogleDriveUrl, 
  saveFileToIndexedDb, 
  deleteFileFromIndexedDb, 
  downloadStoredFile,
  formatRupiah 
} from '../services/spmStorage';

interface UploadSpjModalProps {
  spm: SpmRecord | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedSpm: SpmRecord) => void;
}

export const UploadSpjModal: React.FC<UploadSpjModalProps> = ({
  spm,
  isOpen,
  onClose,
  onSave,
}) => {
  if (!isOpen || !spm) return null;

  const [linkGoogleDrive, setLinkGoogleDrive] = useState(spm.linkGoogleDrive || '');
  const [linkRekapGup, setLinkRekapGup] = useState(spm.linkRekapGup || '');
  const [uploadScan, setUploadScan] = useState(Boolean(spm.uploadScan));
  const [fisik, setFisik] = useState(Boolean(spm.fisik));
  const [rekap, setRekap] = useState(Boolean(spm.rekap));
  const [uploadedFiles, setUploadedFiles] = useState<UploadedSpjFile[]>(
    spm.uploadedFiles || []
  );
  const [isUploading, setIsUploading] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);

  const driveInfo = parseGoogleDriveUrl(linkGoogleDrive);

  // File Upload Handler
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    try {
      const newFiles: UploadedSpjFile[] = [];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const fileId = `file-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

        // Save raw Blob to IndexedDB
        await saveFileToIndexedDb({
          id: fileId,
          name: file.name,
          size: file.size,
          type: file.type || 'application/octet-stream',
          blob: file,
          uploadedAt: new Date().toISOString(),
        });

        newFiles.push({
          id: fileId,
          name: file.name,
          size: file.size,
          type: file.type || 'application/octet-stream',
          uploadedAt: new Date().toISOString(),
        });
      }

      setUploadedFiles((prev) => [...prev, ...newFiles]);
      // Auto-set uploadScan checkmark if a file is uploaded
      setUploadScan(true);
    } catch (err) {
      console.error('Upload failed:', err);
      alert('Gagal mengunggah file. Silakan coba lagi.');
    } finally {
      setIsUploading(false);
      event.target.value = '';
    }
  };

  // Delete attached document
  const handleDeleteFile = async (fileId: string) => {
    if (!confirm('Hapus dokumen ini dari arsip SPJ?')) return;
    try {
      await deleteFileFromIndexedDb(fileId);
      setUploadedFiles((prev) => prev.filter((f) => f.id !== fileId));
    } catch (err) {
      console.error('Failed to delete file:', err);
    }
  };

  // Copy link helper
  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopyFeedback(label);
    setTimeout(() => setCopyFeedback(null), 2000);
  };

  const handleSave = () => {
    const updated: SpmRecord = {
      ...spm,
      linkGoogleDrive: linkGoogleDrive.trim(),
      linkRekapGup: linkRekapGup.trim(),
      uploadScan,
      fisik,
      rekap,
      uploadedFiles,
      updatedAt: new Date().toISOString(),
    };
    onSave(updated);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden my-8">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-white">
          <div>
            <span className="text-xs font-bold tracking-wider uppercase text-blue-800">
              Menu Kelola SPJ & Dokumen
            </span>
            <h2 className="text-lg font-bold text-slate-900">
              Upload Link & Dokumen SPJ: SPM No. {spm.noSpm}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* SPM Brief Context */}
        <div className="px-6 py-3 bg-slate-50/70 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <div>
            <span className="font-semibold text-slate-900">Uraian: </span>
            <span className="line-clamp-1">{spm.uraian}</span>
          </div>
          <div className="flex items-center gap-3">
            <span>
              SP2D: <strong className="font-mono text-slate-900">{spm.noSp2d || '-'}</strong>
            </span>
            <span>
              Nilai:{' '}
              <strong className="font-mono text-emerald-700">
                {formatRupiah(spm.jumlahPembayaran)}
              </strong>
            </span>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto bg-white">
          {/* Section 1: Google Drive Link */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <FolderGit2 className="w-4 h-4 text-blue-700" /> Link Folder / File Google Drive
              </label>
              {linkGoogleDrive && (
                <span className="text-xs text-emerald-600 font-medium flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Link terdaftar
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <input
                type="url"
                value={linkGoogleDrive}
                onChange={(e) => setLinkGoogleDrive(e.target.value)}
                placeholder="https://drive.google.com/drive/folders/... atau https://drive.google.com/file/d/..."
                className="flex-1 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700 font-mono text-xs"
              />
              {linkGoogleDrive && (
                <button
                  type="button"
                  onClick={() => handleCopy(linkGoogleDrive, 'drive')}
                  title="Salin tautan"
                  className="p-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  <Copy className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Quick action buttons for Drive */}
            {linkGoogleDrive && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <a
                  href={linkGoogleDrive}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Buka di Google Drive (Klik)
                </a>

                {driveInfo.isDrive && driveInfo.fileId && !driveInfo.isFolder && (
                  <a
                    href={`https://drive.google.com/uc?export=download&id=${driveInfo.fileId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Unduh Berkas Drive Langsung
                  </a>
                )}

                {copyFeedback === 'drive' && (
                  <span className="text-xs text-emerald-600 font-medium">Tautan tersalin!</span>
                )}
              </div>
            )}
          </div>

          {/* Section 2: Link Rekap GUP */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <FileSpreadsheet className="w-4 h-4 text-emerald-700" /> Link Rekap GUP (Google Spreadsheet)
              </label>
              {linkRekapGup && (
                <span className="text-xs text-emerald-600 font-medium flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Rekap terdaftar
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <input
                type="url"
                value={linkRekapGup}
                onChange={(e) => setLinkRekapGup(e.target.value)}
                placeholder="https://docs.google.com/spreadsheets/d/..."
                className="flex-1 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700 font-mono text-xs"
              />
              {linkRekapGup && (
                <button
                  type="button"
                  onClick={() => handleCopy(linkRekapGup, 'rekap')}
                  title="Salin tautan"
                  className="p-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  <Copy className="w-4 h-4" />
                </button>
              )}
            </div>

            {linkRekapGup && (
              <div className="flex items-center gap-2 pt-1">
                <a
                  href={linkRekapGup}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Buka Spreadsheet Rekap (Klik)
                </a>
                {copyFeedback === 'rekap' && (
                  <span className="text-xs text-emerald-600 font-medium">Tautan tersalin!</span>
                )}
              </div>
            )}
          </div>

          {/* Section 3: Upload Local Document (PDF, Images, Word, Scan) */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Paperclip className="w-4 h-4 text-sky-700" /> Upload Berkas / Dokumen SPJ Langsung
                </label>
                <p className="text-[11px] text-slate-500">
                  Dapat mengunggah PDF bukti pembayaran, scan kuitansi, SK, SP2D, atau invoice. Dokumen tersimpan di arsip browser dan dapat diunduh kapan saja.
                </p>
              </div>
            </div>

            {/* Upload Drop Area */}
            <label className="relative flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-300 hover:border-blue-600 rounded-xl cursor-pointer bg-slate-50/50 hover:bg-blue-50/30 transition-colors">
              <Upload className="w-8 h-8 text-blue-700 mb-2" />
              <span className="text-sm font-semibold text-slate-800">
                Pilih atau seret dokumen SPJ ke sini
              </span>
              <span className="text-xs text-slate-500 mt-1">
                Format: PDF, Word (DOCX), Excel (XLSX), Gambar Scan (PNG/JPG)
              </span>
              <input
                type="file"
                multiple
                onChange={handleFileUpload}
                disabled={isUploading}
                className="hidden"
                accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
              />
              {isUploading && (
                <div className="absolute inset-0 bg-white/80 flex items-center justify-center text-xs font-bold text-blue-800">
                  Mengunggah dokumen...
                </div>
              )}
            </label>

            {/* List of Uploaded Documents */}
            {uploadedFiles.length > 0 && (
              <div className="space-y-2 mt-3">
                <span className="text-xs font-bold text-slate-700">
                  Dokumen SPJ Terlampir ({uploadedFiles.length}):
                </span>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden bg-white">
                  {uploadedFiles.map((file) => (
                    <div
                      key={file.id}
                      className="p-3 flex items-center justify-between hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-center gap-2.5 overflow-hidden">
                        <FileText className="w-4 h-4 text-blue-700 shrink-0" />
                        <div className="truncate">
                          <p className="text-xs font-medium text-slate-900 truncate" title={file.name}>
                            {file.name}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            {(file.size / 1024).toFixed(1)} KB &bull; Diunggah{' '}
                            {new Date(file.uploadedAt).toLocaleDateString('id-ID')}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {/* Download button */}
                        <button
                          type="button"
                          onClick={() => downloadStoredFile(file)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded cursor-pointer transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Unduh
                        </button>
                        {/* Delete button */}
                        <button
                          type="button"
                          onClick={() => handleDeleteFile(file.id)}
                          className="p-1 text-slate-400 hover:text-red-600 rounded hover:bg-red-50 cursor-pointer transition-colors"
                          title="Hapus file"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Section 4: Status Checkboxes */}
          <div className="pt-2 border-t border-slate-100">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 block mb-2">
              Status Verifikasi & Fisik Berkas
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="flex items-center gap-2.5 p-3 rounded-lg border border-slate-200 bg-slate-50/50 hover:bg-slate-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={uploadScan}
                  onChange={(e) => setUploadScan(e.target.checked)}
                  className="w-4 h-4 text-blue-700 rounded border-slate-300 focus:ring-blue-600"
                />
                <span className="text-xs font-medium text-slate-800">UPLOAD SCAN</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-lg border border-slate-200 bg-slate-50/50 hover:bg-slate-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={fisik}
                  onChange={(e) => setFisik(e.target.checked)}
                  className="w-4 h-4 text-blue-700 rounded border-slate-300 focus:ring-blue-600"
                />
                <span className="text-xs font-medium text-slate-800">BERKAS FISIK</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-lg border border-slate-200 bg-slate-50/50 hover:bg-slate-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rekap}
                  onChange={(e) => setRekap(e.target.checked)}
                  className="w-4 h-4 text-blue-700 rounded border-slate-300 focus:ring-blue-600"
                />
                <span className="text-xs font-medium text-slate-800">REKAP GUP</span>
              </label>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50/50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 hover:text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-5 py-2 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 active:bg-blue-950 rounded-lg transition-colors cursor-pointer shadow-xs"
          >
            Simpan Perubahan Dokumen
          </button>
        </div>
      </div>
    </div>
  );
};
