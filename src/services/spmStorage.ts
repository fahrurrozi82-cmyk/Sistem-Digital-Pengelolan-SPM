import initialData from '../data/initialSpmData.json';
import { SpmRecord, UploadedSpjFile, InstitutionSettings } from '../types/spm';

export const DEFAULT_FISCAL_YEAR = 2026;
const FISCAL_YEARS_KEY = 'spm_fiscal_years_v1';
const ACTIVE_FISCAL_YEAR_KEY = 'spm_active_fiscal_year_v1';

const STORAGE_KEY_2026 = 'spm_2026_records_v2';
const PREV_STORAGE_KEY = 'spm_2026_records_v1';
const DB_NAME = 'SpmDocStore';
const STORE_NAME = 'spj_files';

function getStorageKey(fiscalYear: number): string {
  return fiscalYear === DEFAULT_FISCAL_YEAR
    ? STORAGE_KEY_2026
    : `spm_records_ta_${fiscalYear}_v1`;
}

function getOverridesKey(fiscalYear: number): string {
  return fiscalYear === DEFAULT_FISCAL_YEAR
    ? 'spm_2026_local_overrides_v1'
    : `spm_local_overrides_ta_${fiscalYear}_v1`;
}

export function normalizeFiscalYears(years: number[]): number[] {
  const currentCalendarYear = new Date().getFullYear();
  const baseSet = new Set<number>([DEFAULT_FISCAL_YEAR]);
  if (currentCalendarYear >= DEFAULT_FISCAL_YEAR && currentCalendarYear <= 2099) {
    baseSet.add(currentCalendarYear);
  }
  years.forEach((y) => {
    const n = Number(y);
    if (Number.isInteger(n) && n >= 2000 && n <= 2099) {
      baseSet.add(n);
    }
  });
  return Array.from(baseSet).sort((a, b) => a - b);
}

export function loadAvailableFiscalYears(): number[] {
  try {
    const raw = localStorage.getItem(FISCAL_YEARS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return normalizeFiscalYears(parsed);
      }
    }
  } catch (err) {
    console.warn('Could not read available fiscal years:', err);
  }
  return normalizeFiscalYears([]);
}

export function saveAvailableFiscalYears(years: number[]): number[] {
  const normalized = normalizeFiscalYears(years);
  try {
    localStorage.setItem(FISCAL_YEARS_KEY, JSON.stringify(normalized));
  } catch (err) {
    console.warn('Could not save available fiscal years:', err);
  }
  return normalized;
}

export function loadActiveFiscalYear(): number {
  try {
    const raw = localStorage.getItem(ACTIVE_FISCAL_YEAR_KEY);
    if (raw) {
      const parsed = parseInt(raw, 10);
      if (Number.isInteger(parsed) && parsed >= 2000 && parsed <= 2099) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Could not read active fiscal year:', err);
  }
  return DEFAULT_FISCAL_YEAR;
}

export function saveActiveFiscalYear(fiscalYear: number): void {
  try {
    localStorage.setItem(ACTIVE_FISCAL_YEAR_KEY, String(fiscalYear));
  } catch (err) {
    console.warn('Could not save active fiscal year:', err);
  }
}

// IndexedDB Helper for large file attachments (PDFs, Scans, etc.)
function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB not supported'));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = (event: any) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveFileToIndexedDb(fileRecord: {
  id: string;
  name: string;
  size: number;
  type: string;
  blob: Blob;
  uploadedAt: string;
}): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(fileRecord);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function getFileFromIndexedDb(id: string): Promise<{
  id: string;
  name: string;
  size: number;
  type: string;
  blob: Blob;
  uploadedAt: string;
} | null> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(id);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

export async function deleteFileFromIndexedDb(id: string): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

// Download or trigger open of a stored IndexedDB file
export async function downloadStoredFile(fileMeta: UploadedSpjFile) {
  try {
    const stored = await getFileFromIndexedDb(fileMeta.id);
    if (!stored || !stored.blob) {
      if (fileMeta.dataUrl) {
        // Fallback to dataUrl
        const a = document.createElement('a');
        a.href = fileMeta.dataUrl;
        a.download = fileMeta.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        return;
      }
      alert('Dokumen tidak ditemukan dalam arsip lokal.');
      return;
    }
    const url = URL.createObjectURL(stored.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileMeta.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  } catch (err) {
    console.error('Error downloading stored file:', err);
    alert('Gagal mengunduh file dokumen.');
  }
}

// Google Drive Link parser & direct download link generator
export function parseGoogleDriveUrl(url: string): {
  isDrive: boolean;
  isFolder: boolean;
  fileId: string | null;
  directDownloadUrl: string | null;
} {
  if (!url || typeof url !== 'string') {
    return { isDrive: false, isFolder: false, fileId: null, directDownloadUrl: null };
  }
  const cleanUrl = url.trim();
  const isDrive = cleanUrl.includes('drive.google.com') || cleanUrl.includes('docs.google.com');

  if (!isDrive) {
    return { isDrive: false, isFolder: false, fileId: null, directDownloadUrl: null };
  }

  // Check if folder
  if (cleanUrl.includes('/folders/')) {
    const folderMatch = cleanUrl.match(/\/folders\/([a-zA-Z0-9_-]+)/);
    return {
      isDrive: true,
      isFolder: true,
      fileId: folderMatch ? folderMatch[1] : null,
      directDownloadUrl: null,
    };
  }

  // Check if file
  const fileMatch = cleanUrl.match(/\/d\/([a-zA-Z0-9_-]+)/) || cleanUrl.match(/id=([a-zA-Z0-9_-]+)/);
  if (fileMatch && fileMatch[1]) {
    const fileId = fileMatch[1];
    return {
      isDrive: true,
      isFolder: false,
      fileId,
      directDownloadUrl: `https://drive.google.com/uc?export=download&id=${fileId}`,
    };
  }

  return { isDrive: true, isFolder: false, fileId: null, directDownloadUrl: null };
}

function normalizeOfficials(record: SpmRecord): SpmRecord {
  let ppk = 'BUDI SANTOSO, S.E. - 198501012010011001';
  let ppspm = 'SITI AMINAH, M.AK. - 198802022012122002';
  let namaSatker = 'SATUAN KERJA PERCONTOHAN';
  let kppn = record.kppn || '000 - KPPN PERCONTOHAN';
  let kodeSatker = record.kodeSatker || '123456';
  let statusSp2d = record.statusSp2d || '-';

  if (/sudah dikonfirmasi/i.test(statusSp2d)) {
    statusSp2d = 'Sudah Dikonfirmasi';
  }

  let uraian = record.uraian || '-';
  uraian = uraian
    .replace(/Pangkalan\s*PSDKP\s*Batam(\s*Kelas\s*II\s*Batam)?/gi, 'Satuan Kerja Percontohan')
    .replace(/PSDKP\s*Batam/gi, 'Satuan Kerja Percontohan')
    .replace(/Batam/gi, 'Percontohan');

  return {
    ...record,
    kppn,
    kodeSatker,
    namaSatker,
    ppk,
    ppspm,
    statusSp2d,
    uraian,
  };
}

// Storage Operations
export function loadSpmRecords(fiscalYear: number = DEFAULT_FISCAL_YEAR): SpmRecord[] {
  const storageKey = getStorageKey(fiscalYear);
  try {
    const local = localStorage.getItem(storageKey);
    if (local) {
      const parsed = JSON.parse(local);
      if (Array.isArray(parsed) && (parsed.length > 0 || fiscalYear !== DEFAULT_FISCAL_YEAR)) {
        return parsed.map(normalizeOfficials);
      }
    }

    // Check if migrating from previous version (only for TA 2026)
    if (fiscalYear === DEFAULT_FISCAL_YEAR) {
      const prevLocal = localStorage.getItem(PREV_STORAGE_KEY);
      if (prevLocal) {
        try {
          const prevParsed = JSON.parse(prevLocal);
          if (Array.isArray(prevParsed) && prevParsed.length > 0) {
            const userModMap = new Map<string, SpmRecord>();
            const userCustomNew: SpmRecord[] = [];

            prevParsed.forEach((rec: SpmRecord) => {
              if (rec.noSpm) {
                userModMap.set(rec.noSpm, rec);
              }
            });

            const mergedInitial = (initialData as SpmRecord[]).map((base) => {
              const userVersion = userModMap.get(base.noSpm);
              if (userVersion) {
                return normalizeOfficials({
                  ...base,
                  linkGoogleDrive: userVersion.linkGoogleDrive || base.linkGoogleDrive,
                  linkRekapGup: userVersion.linkRekapGup || base.linkRekapGup,
                  uploadScan: userVersion.uploadScan || base.uploadScan,
                  fisik: userVersion.fisik || base.fisik,
                  rekap: userVersion.rekap || base.rekap,
                  uploadedFiles: [
                    ...(base.uploadedFiles || []),
                    ...(userVersion.uploadedFiles || []),
                  ],
                });
              }
              return normalizeOfficials(base);
            });

            // Also bring in any manually added SPM from v1 not in base spreadsheet
            const baseSpmSet = new Set(mergedInitial.map((m) => m.noSpm));
            prevParsed.forEach((rec: SpmRecord) => {
              if (rec.noSpm && !baseSpmSet.has(rec.noSpm)) {
                userCustomNew.push(normalizeOfficials(rec));
              }
            });

            const finalMerged = [...mergedInitial, ...userCustomNew];
            saveSpmRecords(finalMerged, fiscalYear);
            return finalMerged;
          }
        } catch (migrationErr) {
          console.warn('Migration from previous storage failed, falling back:', migrationErr);
        }
      }
    }
  } catch (err) {
    console.error('Failed reading SPM records from localStorage:', err);
  }

  // Fallback to initial parsed spreadsheet data for 2026, or empty array for new fiscal years
  if (fiscalYear === DEFAULT_FISCAL_YEAR) {
    const initial = (initialData as SpmRecord[]).map(normalizeOfficials);
    saveSpmRecords(initial, fiscalYear);
    return initial;
  }

  return [];
}

interface LocalOverrides {
  added: SpmRecord[];
  edited: Record<string, SpmRecord>;
}

function readLocalOverrides(fiscalYear: number = DEFAULT_FISCAL_YEAR): LocalOverrides {
  try {
    const raw = localStorage.getItem(getOverridesKey(fiscalYear));
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        added: Array.isArray(parsed.added) ? parsed.added : [],
        edited: parsed.edited && typeof parsed.edited === 'object' ? parsed.edited : {},
      };
    }
  } catch (err) {
    console.warn('Could not read local overrides:', err);
  }
  return { added: [], edited: {} };
}

function writeLocalOverrides(
  overrides: LocalOverrides,
  fiscalYear: number = DEFAULT_FISCAL_YEAR
): void {
  try {
    const cleanAdded = overrides.added.map((r) => ({
      ...r,
      uploadedFiles: r.uploadedFiles?.map((f) => ({
        id: f.id,
        name: f.name,
        size: f.size,
        type: f.type,
        uploadedAt: f.uploadedAt,
      })),
    }));
    const cleanEdited: Record<string, SpmRecord> = {};
    Object.keys(overrides.edited).forEach((key) => {
      const r = overrides.edited[key];
      cleanEdited[key] = {
        ...r,
        uploadedFiles: r.uploadedFiles?.map((f) => ({
          id: f.id,
          name: f.name,
          size: f.size,
          type: f.type,
          uploadedAt: f.uploadedAt,
        })),
      };
    });
    localStorage.setItem(
      getOverridesKey(fiscalYear),
      JSON.stringify({ added: cleanAdded, edited: cleanEdited })
    );
  } catch (err) {
    console.warn('Could not save local overrides:', err);
  }
}

export function recordLocalAddedSpm(
  record: SpmRecord,
  fiscalYear: number = DEFAULT_FISCAL_YEAR
): void {
  const current = readLocalOverrides(fiscalYear);
  const filtered = current.added.filter((r) => r.id !== record.id);
  writeLocalOverrides(
    {
      added: [record, ...filtered],
      edited: current.edited,
    },
    fiscalYear
  );
}

export function recordLocalEditedSpm(
  record: SpmRecord,
  fiscalYear: number = DEFAULT_FISCAL_YEAR
): void {
  const current = readLocalOverrides(fiscalYear);
  const inAddedIdx = current.added.findIndex((r) => r.id === record.id);
  if (inAddedIdx >= 0) {
    const nextAdded = [...current.added];
    nextAdded[inAddedIdx] = record;
    writeLocalOverrides({ added: nextAdded, edited: current.edited }, fiscalYear);
  } else {
    const key = record.noSpm || record.id;
    writeLocalOverrides(
      {
        added: current.added,
        edited: {
          ...current.edited,
          [key]: record,
        },
      },
      fiscalYear
    );
  }
}

export function clearLocalOverrides(fiscalYear: number = DEFAULT_FISCAL_YEAR): void {
  try {
    localStorage.removeItem(getOverridesKey(fiscalYear));
  } catch (err) {
    console.warn('Could not clear local overrides:', err);
  }
}

export function mergeRemoteWithLocalOverrides(
  remoteRecords: SpmRecord[],
  fiscalYear: number = DEFAULT_FISCAL_YEAR
): SpmRecord[] {
  const overrides = readLocalOverrides(fiscalYear);
  const mergedBase = remoteRecords.map((rec) => {
    const override = overrides.edited[rec.noSpm] || overrides.edited[rec.id];
    return override ? normalizeOfficials(override) : normalizeOfficials(rec);
  });

  const existingIds = new Set(mergedBase.map((r) => r.id));
  const existingSpmNos = new Set(mergedBase.map((r) => r.noSpm));
  const extraAdded = overrides.added
    .filter((r) => !existingIds.has(r.id) && !existingSpmNos.has(r.noSpm))
    .map(normalizeOfficials);

  return [...extraAdded, ...mergedBase];
}

export function saveSpmRecords(
  records: SpmRecord[],
  fiscalYear: number = DEFAULT_FISCAL_YEAR
): void {
  try {
    // Strip large dataUrl before saving records array to localStorage to stay well below 5MB
    const lightRecords = records.map((r) => ({
      ...r,
      uploadedFiles: r.uploadedFiles?.map((f) => ({
        id: f.id,
        name: f.name,
        size: f.size,
        type: f.type,
        uploadedAt: f.uploadedAt,
      })),
    }));
    localStorage.setItem(getStorageKey(fiscalYear), JSON.stringify(lightRecords));
  } catch (err) {
    console.error('Failed saving SPM records to localStorage:', err);
  }
}

export function resetSpmRecordsToDefault(fiscalYear: number = DEFAULT_FISCAL_YEAR): SpmRecord[] {
  localStorage.removeItem(getStorageKey(fiscalYear));
  clearLocalOverrides(fiscalYear);
  if (fiscalYear === DEFAULT_FISCAL_YEAR) {
    const initial = (initialData as SpmRecord[]).map(normalizeOfficials);
    saveSpmRecords(initial, fiscalYear);
    return initial;
  }
  return [];
}

export function formatRupiah(value: number | undefined | null): string {
  if (value === undefined || value === null || isNaN(value)) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatNumberIndo(value: number | undefined | null): string {
  if (value === undefined || value === null || isNaN(value)) return '0';
  return new Intl.NumberFormat('id-ID').format(value);
}

// Export records to CSV string & trigger download
export function exportSpmToCsv(
  records: SpmRecord[],
  fiscalYear: number = DEFAULT_FISCAL_YEAR
): void {
  const headers = [
    'NO',
    'KPPN',
    'Kode Satker',
    'Nama Satker',
    'No SPP/SPM',
    'Jenis SPP/SPM',
    'Status SPP/SPM',
    'Tanggal SPP',
    'Tanggal SPM',
    'Tanggal RPD Harian',
    'Tanggal SP2D',
    'Jumlah Pengeluaran',
    'Jumlah Potongan',
    'Jumlah Pembayaran',
    'No SP2D',
    'Status SP2D',
    'Uraian SPP/SPM',
    'PPK',
    'PPSPM',
    'SPM Koreksi?',
    'Jenis SPM Koreksi',
    'Jumlah Penerima Retur',
    'LINK GOOGLE DRIVE',
    'LINK REKAP GUP',
    'UPLOAD SCAN',
    'FISIK',
    'REKAP',
    'JUMLAH FILE DILAMPIRKAN',
  ];

  const rows = records.map((r) => [
    r.no,
    r.kppn,
    r.kodeSatker,
    r.namaSatker,
    r.noSpm,
    r.jenisSpm,
    r.statusSpm,
    r.tanggalSpp,
    r.tanggalSpm,
    r.tanggalRpd,
    r.tanggalSp2d,
    r.jumlahPengeluaran,
    r.jumlahPotongan,
    r.jumlahPembayaran,
    r.noSp2d,
    r.statusSp2d,
    `"${(r.uraian || '').replace(/"/g, '""')}"`,
    `"${(r.ppk || '').replace(/"/g, '""')}"`,
    `"${(r.ppspm || '').replace(/"/g, '""')}"`,
    r.spmKoreksi,
    r.jenisSpmKoreksi,
    r.jumlahPenerimaRetur,
    `"${(r.linkGoogleDrive || '').replace(/"/g, '""')}"`,
    `"${(r.linkRekapGup || '').replace(/"/g, '""')}"`,
    r.uploadScan ? 'TRUE' : 'FALSE',
    r.fisik ? 'TRUE' : 'FALSE',
    r.rekap ? 'TRUE' : 'FALSE',
    r.uploadedFiles ? r.uploadedFiles.length : 0,
  ]);

  const csvContent =
    '\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute(
    'download',
    `Data_SPM_${fiscalYear}_Satker_Percontohan_${new Date().toISOString().slice(0, 10)}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

const INSTITUTION_SETTINGS_KEY = 'app_institution_settings_v1';

export function loadInstitutionSettings(): InstitutionSettings {
  try {
    const raw = localStorage.getItem(INSTITUTION_SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        namaSatker: parsed.namaSatker || 'SATUAN KERJA PERCONTOHAN',
        kodeSatker: parsed.kodeSatker || '123456',
        kppn: parsed.kppn || '000 - KPPN PERCONTOHAN',
      };
    }
  } catch (e) {
    console.warn('Failed to load institution settings:', e);
  }
  return {
    namaSatker: 'SATUAN KERJA PERCONTOHAN',
    kodeSatker: '123456',
    kppn: '000 - KPPN PERCONTOHAN',
  };
}

export function saveInstitutionSettings(settings: InstitutionSettings): void {
  try {
    localStorage.setItem(INSTITUTION_SETTINGS_KEY, JSON.stringify(settings));
  } catch (e) {
    console.warn('Failed to save institution settings:', e);
  }
}
