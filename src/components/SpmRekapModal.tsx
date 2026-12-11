import React, { useState } from 'react';
import {
  X,
  Plus,
  Trash2,
  Edit3,
  FileSpreadsheet,
  CheckCircle2,
  FolderGit2,
  Upload,
  ArrowRight,
  ArrowLeft,
  Coins,
  FileText,
  AlertCircle
} from 'lucide-react';
import { SpmRecord, SpmRekapItem } from '../types/spm';
import { formatRupiah } from '../services/spmStorage';

interface SpmRekapModalProps {
  spm: SpmRecord | null;
  isOpen: boolean;
  isAdmin: boolean;
  onClose: () => void;
  onSave: (updatedSpm: SpmRecord) => void;
  onOpenAdminLogin: () => void;
}

const KATEGORI_REKAP_OPTIONS = [
  'Perjalanan Dinas Dalam Negeri',
  'Perjalanan Dinas Luar Negeri',
  'Belanja Barang dan Jasa',
  'Honor',
  'Pemeliharaan, Persediaan, Modal',
  'Paket Fullboard',
  'Belanja Pegawai',
  'Penghasilan Non-ASN',
];

export const SpmRekapModal: React.FC<SpmRekapModalProps> = ({
  spm,
  isOpen,
  isAdmin,
  onClose,
  onSave,
  onOpenAdminLogin,
}) => {
  if (!isOpen || !spm) return null;

  const [rekapItems, setRekapItems] = useState<SpmRekapItem[]>(spm.rekapItems || []);
  const [isAddingOrEditing, setIsAddingOrEditing] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);

  // Form state for adding/editing a rekap item
  const [selectedKategori, setSelectedKategori] = useState<string>('Belanja Barang dan Jasa');
  const [pic, setPic] = useState<string>('');
  const [keterangan, setKeterangan] = useState<string>(spm.uraian || '');
  const [jumlahPengeluaran, setJumlahPengeluaran] = useState<number>(0);
  const [formDetails, setFormDetails] = useState<Record<string, any>>({});
  const [activeTab, setActiveTab] = useState<number>(1);

  const totalDirekap = rekapItems.reduce((acc, item) => acc + (item.jumlahPengeluaran || 0), 0);

  const handleOpenAdd = () => {
    if (!isAdmin) {
      onOpenAdminLogin();
      return;
    }
    setEditingItemId(null);
    setSelectedKategori('Belanja Barang dan Jasa');
    setPic('');
    setKeterangan(spm.uraian || '');
    setJumlahPengeluaran(0);
    setFormDetails({});
    setActiveTab(1);
    setIsAddingOrEditing(true);
  };

  const handleOpenEdit = (item: SpmRekapItem) => {
    if (!isAdmin) {
      onOpenAdminLogin();
      return;
    }
    setEditingItemId(item.id);
    setSelectedKategori(item.kategori);
    setPic(item.pic || '');
    setKeterangan(item.keterangan);
    setJumlahPengeluaran(item.jumlahPengeluaran);
    setFormDetails(item.details || {});
    setActiveTab(1);
    setIsAddingOrEditing(true);
  };

  const handleDeleteItem = (itemId: string) => {
    if (!isAdmin) {
      onOpenAdminLogin();
      return;
    }
    if (!confirm('Apakah Anda yakin ingin menghapus item rekap ini?')) return;
    const nextItems = rekapItems.filter((i) => i.id !== itemId);
    setRekapItems(nextItems);
    
    const updatedSpm: SpmRecord = {
      ...spm,
      rekapItems: nextItems,
      rekap: nextItems.length > 0,
      updatedAt: new Date().toISOString(),
    };
    onSave(updatedSpm);
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      onOpenAdminLogin();
      return;
    }

    const newItem: SpmRekapItem = {
      id: editingItemId || `rekap-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      kategori: selectedKategori,
      pic: pic.trim(),
      keterangan: keterangan.trim() || spm.uraian,
      jumlahPengeluaran: Number(jumlahPengeluaran) || 0,
      details: formDetails,
      createdAt: new Date().toISOString(),
    };

    const nextItems = editingItemId
      ? rekapItems.map((i) => (i.id === editingItemId ? newItem : i))
      : [...rekapItems, newItem];

    setRekapItems(nextItems);
    setIsAddingOrEditing(false);

    const updatedSpm: SpmRecord = {
      ...spm,
      rekapItems: nextItems,
      rekap: nextItems.length > 0,
      updatedAt: new Date().toISOString(),
    };
    onSave(updatedSpm);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-6">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-900 text-white flex items-center justify-center shadow-xs">
              <FileSpreadsheet className="w-5 h-5 text-blue-200" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-blue-800">
                Modul Rekapitulasi Rincian SPJ
              </span>
              <h2 className="text-lg font-bold text-slate-900 font-mono">
                Daftar Rekap: {spm.noSpm}
              </h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Top Summary Bar (matching SIMata app design) */}
        <div className="px-6 py-3.5 bg-slate-50 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-3 rounded-xl bg-white border border-slate-200 shadow-2xs flex items-center justify-between">
            <div>
              <span className="text-slate-500 block font-medium">Pagu SPM (Data Utama)</span>
              <strong className="text-sm font-bold font-mono text-slate-900">
                {formatRupiah(spm.jumlahPembayaran)}
              </strong>
            </div>
            <Coins className="w-6 h-6 text-blue-700 opacity-80" />
          </div>

          <div className="p-3 rounded-xl bg-white border border-slate-200 shadow-2xs flex items-center justify-between">
            <div>
              <span className="text-slate-500 block font-medium">Total Telah Direkap</span>
              <strong className={`text-sm font-bold font-mono ${totalDirekap > spm.jumlahPembayaran ? 'text-red-700' : 'text-emerald-700'}`}>
                {formatRupiah(totalDirekap)}
              </strong>
            </div>
            <div className={`text-xs font-semibold px-2 py-1 rounded ${totalDirekap === spm.jumlahPembayaran ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-blue-50 text-blue-800 border border-blue-200'}`}>
              {totalDirekap === spm.jumlahPembayaran ? 'Sesuai Pagu' : `${rekapItems.length} Item Rekap`}
            </div>
          </div>
        </div>

        {/* Content Area */}
        <div className="p-6 space-y-5 max-h-[65vh] overflow-y-auto bg-white">
          {!isAddingOrEditing ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Histori Rekap Kuitansi &amp; Bukti</h3>
                  <p className="text-xs text-slate-500">Kelola rincian rekapitulasi belanja per kategori untuk SPM ini.</p>
                </div>
                {isAdmin ? (
                  <button
                    type="button"
                    onClick={handleOpenAdd}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 rounded-lg shadow-2xs cursor-pointer transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    <span>+ Tambah Rekap Baru</span>
                  </button>
                ) : (
                  <span className="text-xs font-medium text-slate-500 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
                    Mode Lihat (Read-Only) &bull; Login Admin untuk Tambah Rekap
                  </span>
                )}
              </div>

              {/* Table of Rekap Items */}
              <div className="w-full border border-slate-200 rounded-xl overflow-hidden bg-white shadow-2xs">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold tracking-wide text-[11px] uppercase">
                      <th className="py-3 px-3 w-12 text-center">No</th>
                      <th className="py-3 px-3">Kategori Rekap</th>
                      <th className="py-3 px-3">PIC Rekap</th>
                      <th className="py-3 px-3">Keterangan</th>
                      <th className="py-3 px-3 text-right">Jumlah Pengeluaran</th>
                      {isAdmin && <th className="py-3 px-3 text-center w-28">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rekapItems.length === 0 ? (
                      <tr>
                        <td colSpan={isAdmin ? 6 : 5} className="py-12 text-center text-slate-400">
                          <AlertCircle className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                          <p className="text-sm font-medium text-slate-600">Belum ada rincian rekap untuk SPM ini.</p>
                          <p className="text-xs text-slate-400 mt-1">Klik tombol &ldquo;+ Tambah Rekap Baru&rdquo; di atas untuk mulai memasukkan rekap.</p>
                        </td>
                      </tr>
                    ) : (
                      rekapItems.map((item, idx) => (
                        <tr key={item.id} className="hover:bg-blue-50/20 transition-colors">
                          <td className="py-3 px-3 text-center font-mono text-slate-500">{idx + 1}</td>
                          <td className="py-3 px-3 font-semibold text-blue-900">{item.kategori}</td>
                          <td className="py-3 px-3 text-slate-700">{item.pic || '-'}</td>
                          <td className="py-3 px-3 text-slate-600 max-w-xs truncate" title={item.keterangan}>
                            {item.keterangan}
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-bold text-emerald-800">
                            {formatRupiah(item.jumlahPengeluaran)}
                          </td>
                          {isAdmin && (
                            <td className="py-3 px-3 text-center">
                              <div className="inline-flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEdit(item)}
                                  className="p-1.5 rounded text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 cursor-pointer"
                                  title="Edit rekap"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteItem(item.id)}
                                  className="p-1.5 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-200 cursor-pointer"
                                  title="Hapus rekap"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* Add / Edit Form Modal (matching the screenshot category forms) */
            <form onSubmit={handleSaveForm} className="space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <h3 className="text-sm font-bold text-slate-900">
                  {editingItemId ? 'Edit Item Rekap' : 'Tambah Item Rekap Baru'}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsAddingOrEditing(false)}
                  className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                >
                  &larr; Kembali ke Daftar Rekap
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Pilih Kategori Kuitansi / Bukti
                  </label>
                  <select
                    value={selectedKategori}
                    onChange={(e) => setSelectedKategori(e.target.value)}
                    className="w-full py-2 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700 cursor-pointer font-medium"
                  >
                    {KATEGORI_REKAP_OPTIONS.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    PIC / Penanggung Jawab Rekap
                  </label>
                  <input
                    type="text"
                    value={pic}
                    onChange={(e) => setPic(e.target.value)}
                    placeholder="cth. Staf Keuangan / Pelaksana"
                    className="w-full py-2 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Jumlah Pengeluaran (Rp)
                  </label>
                  <input
                    type="number"
                    value={jumlahPengeluaran || ''}
                    onChange={(e) => setJumlahPengeluaran(Number(e.target.value))}
                    placeholder="0"
                    className="w-full py-2 px-3 text-sm font-mono font-bold bg-white border border-slate-300 rounded-lg text-emerald-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                    required
                  />
                  <p className="text-[11px] text-slate-400 font-mono">
                    Terbilang: {formatRupiah(jumlahPengeluaran)}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Keterangan / Uraian Detail
                  </label>
                  <input
                    type="text"
                    value={keterangan}
                    onChange={(e) => setKeterangan(e.target.value)}
                    placeholder="cth. Belanja ATK / Perjalanan Dinas ..."
                    className="w-full py-2 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                  />
                </div>
              </div>

              {/* Category-Specific Dynamic Fields matching screenshots */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600 block">
                  Atribut Tambahan Kategori: {selectedKategori}
                </span>

                {selectedKategori === 'Belanja Barang dan Jasa' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <label className="block text-slate-600 mb-1 font-medium">No. Faktur Pajak</label>
                      <input
                        type="text"
                        value={formDetails.noFaktur || ''}
                        onChange={(e) => setFormDetails({ ...formDetails, noFaktur: e.target.value })}
                        placeholder="cth. 010..."
                        className="w-full p-2 border border-slate-300 rounded bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1 font-medium">Nilai PPN (Rp)</label>
                      <input
                        type="number"
                        value={formDetails.nilaiPpn || ''}
                        onChange={(e) => setFormDetails({ ...formDetails, nilaiPpn: e.target.value })}
                        placeholder="0"
                        className="w-full p-2 border border-slate-300 rounded bg-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1 font-medium">Nilai PPh 21/22/23 (Rp)</label>
                      <input
                        type="number"
                        value={formDetails.nilaiPph || ''}
                        onChange={(e) => setFormDetails({ ...formDetails, nilaiPph: e.target.value })}
                        placeholder="0"
                        className="w-full p-2 border border-slate-300 rounded bg-white font-mono"
                      />
                    </div>
                  </div>
                )}

                {selectedKategori === 'Penghasilan Non-ASN' && (
                  <div className="space-y-2 text-xs">
                    <label className="block text-slate-700 font-semibold">Daftar Penerima &amp; Potongan Pajak/BPJS</label>
                    <textarea
                      value={formDetails.daftarPenerima || ''}
                      onChange={(e) => setFormDetails({ ...formDetails, daftarPenerima: e.target.value })}
                      placeholder="Masukkan nama penerima, akun belanja, upah kotor, dan potongan per baris..."
                      rows={3}
                      className="w-full p-2 border border-slate-300 rounded bg-white font-mono text-xs"
                    />
                  </div>
                )}

                {selectedKategori.includes('Perjalanan Dinas') && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <label className="block text-slate-600 mb-1 font-medium">Kota / Negara Tujuan</label>
                      <input
                        type="text"
                        value={formDetails.tujuan || ''}
                        onChange={(e) => setFormDetails({ ...formDetails, tujuan: e.target.value })}
                        placeholder="cth. Jakarta / Singapura"
                        className="w-full p-2 border border-slate-300 rounded bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1 font-medium">Jumlah Hari</label>
                      <input
                        type="number"
                        value={formDetails.jumlahHari || ''}
                        onChange={(e) => setFormDetails({ ...formDetails, jumlahHari: e.target.value })}
                        placeholder="cth. 3"
                        className="w-full p-2 border border-slate-300 rounded bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1 font-medium">Nama Pelaksana / ST</label>
                      <input
                        type="text"
                        value={formDetails.pelaksana || ''}
                        onChange={(e) => setFormDetails({ ...formDetails, pelaksana: e.target.value })}
                        placeholder="Nama Pegawai"
                        className="w-full p-2 border border-slate-300 rounded bg-white"
                      />
                    </div>
                  </div>
                )}

                {!['Belanja Barang dan Jasa', 'Penghasilan Non-ASN'].includes(selectedKategori) && !selectedKategori.includes('Perjalanan Dinas') && (
                  <div className="space-y-1 text-xs">
                    <label className="block text-slate-600 font-medium">Catatan / Rincian Tambahan</label>
                    <input
                      type="text"
                      value={formDetails.catatanKhusus || ''}
                      onChange={(e) => setFormDetails({ ...formDetails, catatanKhusus: e.target.value })}
                      placeholder="Catatan kwitansi atau rincian volume..."
                      className="w-full p-2 border border-slate-300 rounded bg-white"
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsAddingOrEditing(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 rounded-lg shadow-2xs cursor-pointer"
                >
                  Simpan Item Rekap
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 bg-slate-50">
          <span className="text-xs text-slate-500 font-medium">
            Total {rekapItems.length} item rekap tercatat untuk SPM {spm.noSpm}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
