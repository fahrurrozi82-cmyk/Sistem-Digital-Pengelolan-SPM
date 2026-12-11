import {
  doc,
  getDoc,
  getDocs,
  collection,
  setDoc,
  deleteDoc,
  onSnapshot,
  writeBatch,
  serverTimestamp,
  Timestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { SpmRecord } from '../types/spm';
import { BOOTSTRAPPED_ADMIN_EMAIL, normalizeOfficials } from './spreadsheetParser';

import { DEFAULT_FISCAL_YEAR, normalizeFiscalYears } from './spmStorage';

const CHUNK_SIZE = 150;

export function getSourceConfigId(fiscalYear: number = DEFAULT_FISCAL_YEAR): string {
  return fiscalYear === DEFAULT_FISCAL_YEAR
    ? 'spreadsheet_source'
    : `spreadsheet_source_${fiscalYear}`;
}

export function getChunkDocId(fiscalYear: number, index: number): string {
  return fiscalYear === DEFAULT_FISCAL_YEAR
    ? `chunk_${index}`
    : `y${fiscalYear}_chunk_${index}`;
}

export interface SpreadsheetSourceConfig {
  fiscalYear?: number;
  sourceName: string;
  sourceType: 'default' | 'google_sheets' | 'csv_upload';
  spreadsheetUrl: string;
  totalRecords: number;
  totalChunks: number;
  version: number;
  updatedAt: string;
  updatedByUid: string;
  updatedByEmail: string;
  updatedByName?: string;
}

export interface AdminUserDoc {
  uid: string;
  email: string;
  displayName?: string;
  addedAt: string;
  addedByUid: string;
}

function formatFirestoreTimestamp(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as any).toDate === 'function') {
    return (val as any).toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function sanitizeRecordForFirestore(record: SpmRecord): Record<string, unknown> {
  return {
    id: record.id || `spm-${record.no}`,
    no: Number(record.no) || 0,
    kppn: record.kppn || '000 - KPPN PERCONTOHAN',
    kodeSatker: record.kodeSatker || '123456',
    namaSatker: record.namaSatker || 'SATUAN KERJA PERCONTOHAN',
    noSpm: record.noSpm || '',
    jenisSpm: record.jenisSpm || '-',
    statusSpm: record.statusSpm || 'Upload SP2D',
    tanggalSpp: record.tanggalSpp || '-',
    tanggalSpm: record.tanggalSpm || '-',
    tanggalRpd: record.tanggalRpd || '-',
    tanggalSp2d: record.tanggalSp2d || '-',
    jumlahPengeluaran: Number(record.jumlahPengeluaran) || 0,
    jumlahPotongan: Number(record.jumlahPotongan) || 0,
    jumlahPembayaran: Number(record.jumlahPembayaran) || 0,
    noSp2d: record.noSp2d || '-',
    statusSp2d: record.statusSp2d || '-',
    uraian: record.uraian || '-',
    ppk: record.ppk || '',
    ppspm: record.ppspm || '',
    spmKoreksi: record.spmKoreksi || '-',
    jenisSpmKoreksi: record.jenisSpmKoreksi || '-',
    jumlahPenerimaRetur: record.jumlahPenerimaRetur || '-',
    linkGoogleDrive: record.linkGoogleDrive || '',
    linkRekapGup: record.linkRekapGup || '',
    uploadScan: Boolean(record.uploadScan),
    fisik: Boolean(record.fisik),
    rekap: Boolean(record.rekap),
    uploadedFiles: (record.uploadedFiles || []).map((f) => ({
      id: f.id,
      name: f.name,
      size: f.size,
      type: f.type,
      uploadedAt: f.uploadedAt,
    })),
    ...(record.catatan ? { catatan: record.catatan } : {}),
    ...(record.updatedAt ? { updatedAt: record.updatedAt } : {}),
  };
}

export async function checkUserIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified || !user.email) return false;
  return user.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
}

export async function loadFiscalYearsFromFirestore(): Promise<number[] | null> {
  const path = 'app_config/fiscal_years';
  let snap;
  try {
    snap = await getDoc(doc(db, 'app_config', 'fiscal_years'));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
  if (!snap.exists()) return null;
  const data = snap.data();
  if (Array.isArray(data.years)) {
    return normalizeFiscalYears(data.years.map((y) => Number(y)));
  }
  return null;
}

export function subscribeToFiscalYears(
  onYearsChange: (years: number[]) => void
): Unsubscribe {
  const ref = doc(db, 'app_config', 'fiscal_years');
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) return;
      const data = snap.data();
      if (Array.isArray(data.years)) {
        onYearsChange(normalizeFiscalYears(data.years.map((y) => Number(y))));
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, 'app_config/fiscal_years');
    }
  );
}

export async function saveFiscalYearsToFirestore(
  years: number[],
  user: User
): Promise<number[]> {
  if (!user || !user.uid || !user.email) {
    throw new Error('Autentikasi Administrator diperlukan.');
  }
  const normalized = normalizeFiscalYears(years).slice(0, 50);
  const path = 'app_config/fiscal_years';
  try {
    await setDoc(doc(db, 'app_config', 'fiscal_years'), {
      years: normalized,
      updatedAt: serverTimestamp(),
      updatedByUid: user.uid,
      updatedByEmail: user.email.slice(0, 200),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
  return normalized;
}

export async function loadSpreadsheetFromFirestore(
  fiscalYear: number = DEFAULT_FISCAL_YEAR
): Promise<{
  source: SpreadsheetSourceConfig | null;
  records: SpmRecord[] | null;
}> {
  const configId = getSourceConfigId(fiscalYear);
  const sourcePath = `app_config/${configId}`;
  let sourceSnap;
  try {
    sourceSnap = await getDoc(doc(db, 'app_config', configId));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, sourcePath);
  }

  if (!sourceSnap.exists()) {
    return { source: null, records: null };
  }

  const data = sourceSnap.data();
  const source: SpreadsheetSourceConfig = {
    fiscalYear: data.fiscalYear ? Number(data.fiscalYear) : fiscalYear,
    sourceName: String(data.sourceName || 'Spreadsheet Master SPM'),
    sourceType: (data.sourceType as SpreadsheetSourceConfig['sourceType']) || 'default',
    spreadsheetUrl: String(data.spreadsheetUrl || ''),
    totalRecords: Number(data.totalRecords || 0),
    totalChunks: Number(data.totalChunks || 0),
    version: Number(data.version || 1),
    updatedAt: formatFirestoreTimestamp(data.updatedAt),
    updatedByUid: String(data.updatedByUid || ''),
    updatedByEmail: String(data.updatedByEmail || ''),
    updatedByName: data.updatedByName ? String(data.updatedByName) : undefined,
  };

  if (source.totalChunks <= 0) {
    return { source, records: [] };
  }

  const chunkPromises = [];
  for (let i = 0; i < source.totalChunks; i++) {
    const chunkId = getChunkDocId(fiscalYear, i);
    chunkPromises.push(
      getDoc(doc(db, 'spm_chunks', chunkId)).catch((err) => {
        handleFirestoreError(err, OperationType.GET, `spm_chunks/${chunkId}`);
      })
    );
  }

  const chunkSnaps = await Promise.all(chunkPromises);
  const allRecords: SpmRecord[] = [];
  chunkSnaps.forEach((snap) => {
    if (snap && snap.exists()) {
      const chunkData = snap.data();
      if (Array.isArray(chunkData.records)) {
        chunkData.records.forEach((rec: SpmRecord) => {
          allRecords.push(normalizeOfficials(rec));
        });
      }
    }
  });

  return { source, records: allRecords };
}

export function subscribeToSpreadsheetSource(
  fiscalYear: number,
  onSourceChange: (source: SpreadsheetSourceConfig) => void
): Unsubscribe {
  const configId = getSourceConfigId(fiscalYear);
  const sourceRef = doc(db, 'app_config', configId);
  return onSnapshot(
    sourceRef,
    (snap) => {
      if (!snap.exists()) return;
      const data = snap.data();
      onSourceChange({
        fiscalYear: data.fiscalYear ? Number(data.fiscalYear) : fiscalYear,
        sourceName: String(data.sourceName || 'Spreadsheet Master SPM'),
        sourceType: (data.sourceType as SpreadsheetSourceConfig['sourceType']) || 'default',
        spreadsheetUrl: String(data.spreadsheetUrl || ''),
        totalRecords: Number(data.totalRecords || 0),
        totalChunks: Number(data.totalChunks || 0),
        version: Number(data.version || 1),
        updatedAt: formatFirestoreTimestamp(data.updatedAt),
        updatedByUid: String(data.updatedByUid || ''),
        updatedByEmail: String(data.updatedByEmail || ''),
        updatedByName: data.updatedByName ? String(data.updatedByName) : undefined,
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, `app_config/${configId}`);
    }
  );
}

export async function saveSpreadsheetDataToFirestore(
  records: SpmRecord[],
  meta: {
    sourceName: string;
    sourceType: 'default' | 'google_sheets' | 'csv_upload';
    spreadsheetUrl: string;
    currentVersion: number;
    prevTotalChunks: number;
  },
  user: User,
  fiscalYear: number = DEFAULT_FISCAL_YEAR
): Promise<SpreadsheetSourceConfig> {
  if (!user || !user.uid || !user.email) {
    throw new Error('Autentikasi Administrator diperlukan.');
  }

  const sanitized = records.map(sanitizeRecordForFirestore);
  const chunks: Record<string, unknown>[][] = [];
  for (let i = 0; i < sanitized.length; i += CHUNK_SIZE) {
    chunks.push(sanitized.slice(i, i + CHUNK_SIZE));
  }
  if (chunks.length === 0) {
    chunks.push([]);
  }

  const nextVersion = (meta.currentVersion || 0) + 1;
  const totalChunks = chunks.length;
  const configId = getSourceConfigId(fiscalYear);

  const batch = writeBatch(db);

  // Write each chunk
  chunks.forEach((chunkRecords, idx) => {
    const chunkRef = doc(db, 'spm_chunks', getChunkDocId(fiscalYear, idx));
    batch.set(chunkRef, {
      chunkIndex: idx,
      version: nextVersion,
      records: chunkRecords,
      updatedAt: serverTimestamp(),
      updatedByUid: user.uid,
    });
  });

  // Delete obsolete chunks if record count shrank
  if (meta.prevTotalChunks > totalChunks) {
    for (let j = totalChunks; j < meta.prevTotalChunks; j++) {
      batch.delete(doc(db, 'spm_chunks', getChunkDocId(fiscalYear, j)));
    }
  }

  // Update metadata config document
  const sourcePayload = {
    fiscalYear,
    sourceName: meta.sourceName.slice(0, 200),
    sourceType: meta.sourceType,
    spreadsheetUrl: (meta.spreadsheetUrl || '').slice(0, 1000),
    totalRecords: records.length,
    totalChunks,
    version: nextVersion,
    updatedAt: serverTimestamp(),
    updatedByUid: user.uid,
    updatedByEmail: user.email.slice(0, 200),
    updatedByName: (user.displayName || user.email).slice(0, 200),
  };
  batch.set(doc(db, 'app_config', configId), sourcePayload);

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `app_config/${configId}`);
  }

  return {
    fiscalYear,
    sourceName: sourcePayload.sourceName,
    sourceType: sourcePayload.sourceType,
    spreadsheetUrl: sourcePayload.spreadsheetUrl,
    totalRecords: sourcePayload.totalRecords,
    totalChunks: sourcePayload.totalChunks,
    version: sourcePayload.version,
    updatedAt: new Date().toISOString(),
    updatedByUid: sourcePayload.updatedByUid,
    updatedByEmail: sourcePayload.updatedByEmail,
    updatedByName: sourcePayload.updatedByName,
  };
}

export async function listAdminUsers(): Promise<AdminUserDoc[]> {
  try {
    const snap = await getDocs(collection(db, 'admins'));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: String(data.uid || d.id),
        email: String(data.email || ''),
        displayName: data.displayName ? String(data.displayName) : undefined,
        addedAt: formatFirestoreTimestamp(data.addedAt),
        addedByUid: String(data.addedByUid || ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admins');
  }
}

export async function addAdminUser(
  targetUid: string,
  email: string,
  displayName: string,
  currentUser: User
): Promise<void> {
  const cleanUid = targetUid.trim();
  const path = `admins/${cleanUid}`;
  try {
    await setDoc(doc(db, 'admins', cleanUid), {
      uid: cleanUid,
      email: email.trim().slice(0, 200),
      displayName: (displayName || email).trim().slice(0, 200),
      addedAt: serverTimestamp(),
      addedByUid: currentUser.uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAdminUser(targetUid: string): Promise<void> {
  const path = `admins/${targetUid}`;
  try {
    await deleteDoc(doc(db, 'admins', targetUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
