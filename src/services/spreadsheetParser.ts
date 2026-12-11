import { SpmRecord } from '../types/spm';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'fahrurrozi82@gmail.com';

export function normalizeOfficials(record: SpmRecord): SpmRecord {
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

// RFC 4180 CSV parser supporting quoted fields & newlines inside quotes
export function parseCsvRows(text: string): string[][] {
  const cleanText = text.replace(/^\uFEFF/, ''); // strip UTF-8 BOM if present
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let insideQuotes = false;

  for (let i = 0; i < cleanText.length; i++) {
    const char = cleanText[i];
    const nextChar = cleanText[i + 1];

    if (char === '"') {
      if (insideQuotes && nextChar === '"') {
        currentField += '"';
        i++;
      } else {
        insideQuotes = !insideQuotes;
      }
    } else if (char === ',' && !insideQuotes) {
      currentRow.push(currentField);
      currentField = '';
    } else if ((char === '\r' || char === '\n') && !insideQuotes) {
      if (char === '\r' && nextChar === '\n') {
        i++;
      }
      currentRow.push(currentField);
      currentField = '';
      if (currentRow.length > 1 || (currentRow.length === 1 && currentRow[0] !== '')) {
        rows.push(currentRow);
      }
      currentRow = [];
    } else {
      currentField += char;
    }
  }

  if (currentField !== '' || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  return rows;
}

function parseAccountingRow(expStr: string, potStr: string, bayStr: string): {
  exp: number;
  pot: number;
  bay: number;
} {
  function parseSingle(s: string): number {
    if (!s || s === '-' || s === '0') return 0;
    let cleaned = s.trim().replace(/"/g, '').replace(/^Rp\s*/i, '');
    if (!cleaned || cleaned === '0') return 0;

    // Handle comma-separated thousands (e.g. "67,193,424")
    if (cleaned.includes(',') && !cleaned.includes('.')) {
      const parts = cleaned.split(',');
      if (parts.length >= 2 && parts[parts.length - 1].length === 3) {
        return parseInt(cleaned.replace(/,/g, ''), 10) || 0;
      }
      // Indonesian comma decimal e.g. 612,5
      cleaned = cleaned.replace(',', '.');
    } else {
      cleaned = cleaned.replace(/,/g, '');
    }

    const dotCount = (cleaned.match(/\./g) || []).length;
    if (dotCount >= 2) {
      return parseInt(cleaned.replace(/\./g, ''), 10) || 0;
    }
    if (dotCount === 1) {
      const [, r] = cleaned.split('.');
      if (r.length === 3) {
        return parseInt(cleaned.replace(/\./g, ''), 10) || 0;
      }
      return Math.round(parseFloat(cleaned) * 1000);
    }

    const n = parseInt(cleaned, 10);
    if (isNaN(n)) return 0;
    if (n > 0 && n < 1000) {
      return n * 1000;
    }
    return n;
  }

  const exp = parseSingle(expStr);
  let pot = parseSingle(potStr);
  let bay = parseSingle(bayStr);

  if (bay === 0 && exp > 0 && pot > 0) {
    if (pot !== exp) pot = exp;
    return { exp, pot, bay: 0 };
  }
  if (pot === 0 && exp > 0) {
    if (bay === 0) bay = exp;
    return { exp, pot: 0, bay };
  }
  if (exp > 0 && bay > 0) {
    pot = exp - bay;
    return { exp, pot, bay };
  }
  return { exp, pot, bay };
}

export interface SpreadsheetParseResult {
  records: SpmRecord[];
  newCount: number;
  updatedCount: number;
  headers: string[];
}

export function parseSpreadsheetCsvToRecords(
  csvText: string,
  existingRecords: SpmRecord[],
  preserveExistingSpj: boolean = true
): SpreadsheetParseResult {
  const parsed = parseCsvRows(csvText);
  if (parsed.length < 2) {
    throw new Error('File spreadsheet kosong atau tidak memiliki baris data yang valid.');
  }

  const headers = parsed[0].map((h) => h.trim());
  const normalizedHeaders = headers.map((h) => h.toLowerCase());

  // Helper to resolve column index by keyword or fallback index
  const findColIdx = (keywords: string[], fallback: number): number => {
    const idx = normalizedHeaders.findIndex((h) =>
      keywords.some((kw) => h.includes(kw))
    );
    return idx >= 0 ? idx : fallback;
  };

  const idxKppn = findColIdx(['kppn'], 1);
  const idxKodeSatker = findColIdx(['kode satker'], 2);
  const idxNamaSatker = findColIdx(['nama satker'], 3);
  const idxNoSpm = findColIdx(['no spp/spm', 'no spm', 'nomor spm'], 4);
  const idxJenisSpm = findColIdx(['jenis spp/spm', 'jenis spm'], 5);
  const idxStatusSpm = findColIdx(['status spp/spm', 'status spm'], 6);
  const idxTglSpp = findColIdx(['tanggal spp', 'tgl spp'], 7);
  const idxTglSpm = findColIdx(['tanggal spm', 'tgl spm'], 8);
  const idxTglRpd = findColIdx(['tanggal rpd', 'rpd harian'], 9);
  const idxTglSp2d = findColIdx(['tanggal sp2d', 'tgl sp2d'], 10);
  const idxPengeluaran = findColIdx(['jumlah pengeluaran', 'pengeluaran'], 11);
  const idxPotongan = findColIdx(['jumlah potongan', 'potongan'], 12);
  const idxPembayaran = findColIdx(['jumlah pembayaran', 'pembayaran'], 13);
  const idxNoSp2d = findColIdx(['no sp2d', 'nomor sp2d'], 14);
  const idxStatusSp2d = findColIdx(['status sp2d'], 15);
  const idxUraian = findColIdx(['uraian'], 16);
  const idxPpk = findColIdx(['ppk'], 17);
  const idxPpspm = findColIdx(['ppspm'], 18);
  const idxSpmKoreksi = findColIdx(['spm koreksi'], 19);
  const idxJenisKoreksi = findColIdx(['jenis spm koreksi'], 20);
  const idxRetur = findColIdx(['retur'], 21);
  const idxDrive = findColIdx(['google drive', 'link drive'], 22);
  const idxRekapGup = findColIdx(['rekap gup', 'link rekap'], 23);
  const idxUploadScan = findColIdx(['upload scan'], 24);
  const idxFisik = findColIdx(['fisik'], 25);
  const idxRekap = findColIdx(['rekap'], 26);

  const existingBySpm = new Map<string, SpmRecord>();
  existingRecords.forEach((r) => {
    if (r.noSpm) existingBySpm.set(r.noSpm.trim(), r);
  });

  const records: SpmRecord[] = [];
  let newCount = 0;
  let updatedCount = 0;

  for (let i = 1; i < parsed.length; i++) {
    const row = parsed[i];
    if (!row || row.length < 5) continue;

    const getCol = (idx: number) => (idx >= 0 && row[idx] ? row[idx].trim() : '');
    const noSpm = getCol(idxNoSpm);
    if (!noSpm) continue;

    const prev = existingBySpm.get(noSpm);
    if (prev) {
      updatedCount++;
    } else {
      newCount++;
    }

    const { exp, pot, bay } = parseAccountingRow(
      getCol(idxPengeluaran),
      getCol(idxPotongan),
      getCol(idxPembayaran)
    );

    const csvDrive = getCol(idxDrive);
    const csvRekap = getCol(idxRekapGup);
    const csvScanBool = getCol(idxUploadScan).toUpperCase() === 'TRUE';
    const csvFisikBool = getCol(idxFisik).toUpperCase() === 'TRUE';
    const csvRekapBool = getCol(idxRekap).toUpperCase() === 'TRUE';

    const record = normalizeOfficials({
      id: prev?.id || `spm-${records.length + 1}`,
      no: records.length + 1,
      kppn: getCol(idxKppn) || '000 - KPPN PERCONTOHAN',
      kodeSatker: getCol(idxKodeSatker) || '123456',
      namaSatker: getCol(idxNamaSatker) || 'SATUAN KERJA PERCONTOHAN',
      noSpm,
      jenisSpm: getCol(idxJenisSpm) || '-',
      statusSpm: getCol(idxStatusSpm) || 'Upload SP2D',
      tanggalSpp: getCol(idxTglSpp) || '-',
      tanggalSpm: getCol(idxTglSpm) || '-',
      tanggalRpd: getCol(idxTglRpd) || '-',
      tanggalSp2d: getCol(idxTglSp2d) || '-',
      jumlahPengeluaran: exp,
      jumlahPotongan: pot,
      jumlahPembayaran: bay,
      noSp2d: getCol(idxNoSp2d) || '-',
      statusSp2d: getCol(idxStatusSp2d) || '-',
      uraian: getCol(idxUraian) || '-',
      ppk: getCol(idxPpk) || 'BUDI SANTOSO, S.E. - 198501012010011001',
      ppspm: getCol(idxPpspm) || 'SITI AMINAH, M.AK. - 198802022012122002',
      spmKoreksi: getCol(idxSpmKoreksi) || '-',
      jenisSpmKoreksi: getCol(idxJenisKoreksi) || '-',
      jumlahPenerimaRetur: getCol(idxRetur) || '-',
      linkGoogleDrive: csvDrive || (preserveExistingSpj && prev?.linkGoogleDrive ? prev.linkGoogleDrive : ''),
      linkRekapGup: csvRekap || (preserveExistingSpj && prev?.linkRekapGup ? prev.linkRekapGup : ''),
      uploadScan: csvScanBool || (preserveExistingSpj ? Boolean(prev?.uploadScan) : false),
      fisik: csvFisikBool || (preserveExistingSpj ? Boolean(prev?.fisik) : false),
      rekap: csvRekapBool || (preserveExistingSpj ? Boolean(prev?.rekap) : false),
      uploadedFiles: preserveExistingSpj && prev?.uploadedFiles ? prev.uploadedFiles : [],
      ...(prev?.catatan ? { catatan: prev.catatan } : {}),
    });

    records.push(record);
  }

  if (records.length === 0) {
    throw new Error('Tidak ditemukan baris data SPM yang valid pada spreadsheet.');
  }

  return {
    records,
    newCount,
    updatedCount,
    headers,
  };
}

// Convert Google Sheets share/edit URL to CSV export URLs
export function buildSpreadsheetFetchUrls(inputUrl: string): string[] {
  const clean = inputUrl.trim();
  if (!clean) return [];

  const sheetMatch = clean.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  if (sheetMatch && sheetMatch[1]) {
    const sheetId = sheetMatch[1];
    const gidMatch = clean.match(/[?&#]gid=([0-9]+)/);
    const gidParam = gidMatch && gidMatch[1] ? `&gid=${gidMatch[1]}` : '';
    return [
      `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv${gidParam}`,
      `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv${gidParam}`,
    ];
  }

  return [clean];
}

export async function fetchSpreadsheetCsvText(inputUrl: string): Promise<string> {
  const urls = buildSpreadsheetFetchUrls(inputUrl);
  if (urls.length === 0) {
    throw new Error('URL spreadsheet tidak boleh kosong.');
  }

  let lastError: Error | null = null;
  for (const url of urls) {
    try {
      const response = await fetch(url, { mode: 'cors' });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} ${response.statusText}`);
      }
      const text = await response.text();
      if (text.trim().startsWith('<!DOCTYPE html') || text.trim().startsWith('<html')) {
        throw new Error(
          'Spreadsheet memerlukan akses publik ("Siapa saja yang memiliki link dapat melihat") agar dapat disinkronkan langsung.'
        );
      }
      return text;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
    }
  }

  throw lastError || new Error('Gagal mengambil data dari URL spreadsheet.');
}
