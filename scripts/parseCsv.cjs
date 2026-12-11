const fs = require('fs');
const path = require('path');

const csvPath = path.join(__dirname, '../public/assets/aistudio/SPM_2026_829e10f1');
const rawText = fs.readFileSync(csvPath, 'utf-8');

// Load existing initial data if available to preserve prior verified values
const existingPath = path.join(__dirname, '../src/data/initialSpmData.json');
let existingMap = new Map();
if (fs.existsSync(existingPath)) {
  try {
    const existingData = JSON.parse(fs.readFileSync(existingPath, 'utf-8'));
    existingData.forEach((r) => existingMap.set(r.noSpm, r));
  } catch (e) {
    console.warn('Could not read existing data:', e);
  }
}

// RFC 4180 CSV parser
function parseCSV(text) {
  const rows = [];
  let currentRow = [];
  let currentField = '';
  let insideQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (char === '"') {
      if (insideQuotes && nextChar === '"') {
        currentField += '"';
        i++; // skip escaped quote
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

const parsed = parseCSV(rawText);
console.log('Total parsed rows (including header):', parsed.length);
const headers = parsed[0].map((h) => h.trim());

function parseAccountingRow(expStr, potStr, bayStr) {
  function parseSingle(s) {
    if (!s || s === '-' || s === '0') return 0;
    s = s.trim().replace(/"/g, '');
    if (!s || s === '0') return 0;

    const dotCount = (s.match(/\./g) || []).length;
    if (dotCount >= 2) {
      return parseInt(s.replace(/\./g, ''), 10) || 0;
    }
    if (dotCount === 1) {
      const [, r] = s.split('.');
      if (r.length === 3) {
        return parseInt(s.replace(/\./g, ''), 10) || 0;
      }
      return Math.round(parseFloat(s) * 1000);
    }
    const n = parseInt(s, 10);
    if (isNaN(n)) return 0;
    if (n > 0 && n < 1000) {
      return n * 1000;
    }
    return n;
  }

  let exp = parseSingle(expStr);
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

function cleanPpk(val) {
  return 'BUDI SANTOSO, S.E. - 198501012010011001';
}

function cleanPpspm(val) {
  return 'SITI AMINAH, M.AK. - 198802022012122002';
}

function cleanUraian(text) {
  if (!text) return '-';
  return text
    .replace(/Pangkalan\s*PSDKP\s*Batam(\s*Kelas\s*II\s*Batam)?/gi, 'Satuan Kerja Percontohan')
    .replace(/PSDKP\s*Batam/gi, 'Satuan Kerja Percontohan')
    .replace(/Batam/gi, 'Percontohan');
}

const records = [];
for (let i = 1; i < parsed.length; i++) {
  const row = parsed[i];
  if (!row || row.length < 5 || !row[4]) continue;

  const getCol = (idx) => (row[idx] ? row[idx].trim() : '');
  const noSpm = getCol(4);

  const existingRec = existingMap.get(noSpm);
  let exp, pot, bay;

  if (existingRec && existingRec.jumlahPengeluaran !== undefined) {
    exp = existingRec.jumlahPengeluaran;
    pot = existingRec.jumlahPotongan;
    bay = existingRec.jumlahPembayaran;
  } else {
    const parsedAmounts = parseAccountingRow(getCol(11), getCol(12), getCol(13));
    exp = parsedAmounts.exp;
    pot = parsedAmounts.pot;
    bay = parsedAmounts.bay;
  }

  let statusSp2d = getCol(15) || '-';
  if (/sudah dikonfirmasi/i.test(statusSp2d)) {
    statusSp2d = 'Sudah Dikonfirmasi';
  }

  const record = {
    id: `spm-${i}`,
    no: i,
    kppn: '000 - KPPN PERCONTOHAN',
    kodeSatker: '123456',
    namaSatker: 'SATUAN KERJA PERCONTOHAN',
    noSpm: noSpm,
    jenisSpm: getCol(5),
    statusSpm: getCol(6) || 'Upload SP2D',
    tanggalSpp: getCol(7) || '-',
    tanggalSpm: getCol(8) || '-',
    tanggalRpd: getCol(9) || '-',
    tanggalSp2d: getCol(10) || '-',
    jumlahPengeluaran: exp,
    jumlahPotongan: pot,
    jumlahPembayaran: bay,
    noSp2d: getCol(14) || '-',
    statusSp2d: statusSp2d,
    uraian: cleanUraian(getCol(16)),
    ppk: cleanPpk(getCol(17)),
    ppspm: cleanPpspm(getCol(18)),
    spmKoreksi: getCol(19) || '-',
    jenisSpmKoreksi: getCol(20) || '-',
    jumlahPenerimaRetur: getCol(21) || '-',
    linkGoogleDrive: getCol(22) || (existingRec ? existingRec.linkGoogleDrive : '') || '',
    linkRekapGup: getCol(23) || (existingRec ? existingRec.linkRekapGup : '') || '',
    uploadScan: getCol(24).toUpperCase() === 'TRUE' || (existingRec ? existingRec.uploadScan : false),
    fisik: getCol(25).toUpperCase() === 'TRUE' || (existingRec ? existingRec.fisik : false),
    rekap: getCol(26).toUpperCase() === 'TRUE' || (existingRec ? existingRec.rekap : false),
    uploadedFiles: existingRec?.uploadedFiles || []
  };

  records.push(record);
}

console.log('Total valid records processed:', records.length);

const outDir = path.join(__dirname, '../src/data');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

fs.writeFileSync(
  path.join(outDir, 'initialSpmData.json'),
  JSON.stringify(records, null, 2),
  'utf-8'
);
console.log('Successfully saved to src/data/initialSpmData.json');
