export interface UploadedSpjFile {
  id: string;
  name: string;
  size: number;
  type: string;
  uploadedAt: string;
  dataUrl?: string; // base64 or blob url
}

export interface SpmRekapItem {
  id: string;
  kategori:
    | 'Perjalanan Dinas Dalam Negeri'
    | 'Perjalanan Dinas Luar Negeri'
    | 'Belanja Barang dan Jasa'
    | 'Honor'
    | 'Pemeliharaan, Persediaan, Modal'
    | 'Paket Fullboard'
    | 'Belanja Pegawai'
    | 'Penghasilan Non-ASN'
    | string;
  pic?: string;
  keterangan: string;
  jumlahPengeluaran: number;
  details?: Record<string, any>; // stores category-specific form fields (penerima, kwitansi, perjalanan dinas tabs, etc.)
  createdAt: string;
}

export interface SpmRecord {
  id: string;
  no: number;
  kppn: string;
  kodeSatker: string;
  namaSatker: string;
  noSpm: string;
  jenisSpm: string;
  statusSpm: string;
  tanggalSpp: string;
  tanggalSpm: string;
  tanggalRpd: string;
  tanggalSp2d: string;
  jumlahPengeluaran: number;
  jumlahPotongan: number;
  jumlahPembayaran: number;
  noSp2d: string;
  statusSp2d: string;
  uraian: string;
  ppk: string;
  ppspm: string;
  spmKoreksi: string;
  jenisSpmKoreksi: string;
  jumlahPenerimaRetur: string;
  linkGoogleDrive: string;
  linkRekapGup: string;
  uploadScan: boolean;
  fisik: boolean;
  rekap: boolean;
  uploadedFiles?: UploadedSpjFile[];
  rekapItems?: SpmRekapItem[];
  catatan?: string;
  updatedAt?: string;
}

export interface SpmFilterState {
  searchQuery: string;
  jenisSpm: string;
  statusSp2d: string;
  statusSpj: 'all' | 'has_link' | 'no_link' | 'has_file' | 'fisik_lengkap' | 'rekap_lengkap';
  bulan: string; // 'all' or '01'..'12'
  sortBy: 'no' | 'tanggalSpm' | 'tanggalSp2d' | 'jumlahPembayaran' | 'noSpm';
  sortOrder: 'asc' | 'desc';
}

export interface SpmSummaryStats {
  totalCount: number;
  totalPengeluaran: number;
  totalPotongan: number;
  totalPembayaran: number;
  countWithDriveLink: number;
  countWithRekapLink: number;
  countWithUploadedFile: number;
  countFisikLengkap: number;
  countRekapLengkap: number;
  countSp2dConfirmed: number;
}

export interface InstitutionSettings {
  namaSatker: string;
  kodeSatker: string;
  kppn: string;
}
