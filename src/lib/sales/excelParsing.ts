export function normalizeColumnName(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove accents
    .replace(/[_\s]+/g, ' ') // Normalize whitespace
    .trim();
}

export function findColumnIndex(headers: unknown[], possibleNames: string[]): number {
  const normalizedHeaders = headers.map((h) =>
    h ? normalizeColumnName(String(h)) : ''
  );
  const normalizedNames = possibleNames.map(normalizeColumnName);

  // Priority 1: Exact match
  for (const name of normalizedNames) {
    const idx = normalizedHeaders.indexOf(name);
    if (idx !== -1) return idx;
  }

  // Priority 2: Starts with
  for (const name of normalizedNames) {
    const idx = normalizedHeaders.findIndex((h) => h.startsWith(name));
    if (idx !== -1) return idx;
  }

  // Priority 3: Contains (fallback)
  for (const name of normalizedNames) {
    const idx = normalizedHeaders.findIndex((h) => h.includes(name));
    if (idx !== -1) return idx;
  }

  return -1;
}

export function parseNumericValue(value: unknown): number {
  if (value === null || value === undefined || value === '') return 0;
  if (typeof value === 'number') return value;

  let cleaned = String(value)
    .replace(/\s/g, '')
    // currency symbols commonly seen in exports
    .replace(/[R$\u20AC\$₹]/g, '')
    // stray excel export prefix
    .replace(/^\$/, '');

  const lastDot = cleaned.lastIndexOf('.');
  const lastComma = cleaned.lastIndexOf(',');

  if (lastDot === -1 && lastComma === -1) {
    const num = parseFloat(cleaned);
    return isNaN(num) ? 0 : num;
  }

  if (lastDot > lastComma) {
    // US/UK: 1,234.56
    cleaned = cleaned.replace(/,/g, '');
  } else if (lastComma > lastDot) {
    // EU: 1.234,56
    cleaned = cleaned.replace(/\./g, '').replace(',', '.');
  }

  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

export function parseTransactionDate(value: unknown): Date | null {
  if (!value) return null;

  // XLSX can yield Date objects when cellDates=true + raw=false
  if (value instanceof Date && !isNaN(value.getTime())) return value;

  const str = String(value).trim();
  if (!str) return null;

  // Try native Date parse first
  const native = new Date(str);
  if (!isNaN(native.getTime())) return native;

  // Expected: 01-Feb-2026 10:52 AM
  const parts = str.match(/(\d{1,2})-(\w+)-(\d{4})\s+(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!parts) return null;

  const monthMap: Record<string, number> = {
    jan: 0,
    feb: 1,
    mar: 2,
    apr: 3,
    may: 4,
    jun: 5,
    jul: 6,
    aug: 7,
    sep: 8,
    oct: 9,
    nov: 10,
    dec: 11,
  };

  const day = parseInt(parts[1]);
  const month = monthMap[parts[2].toLowerCase()];
  const year = parseInt(parts[3]);
  let hours = parseInt(parts[4]);
  const minutes = parseInt(parts[5]);
  const ampm = parts[6]?.toUpperCase();

  if (ampm === 'PM' && hours !== 12) hours += 12;
  if (ampm === 'AM' && hours === 12) hours = 0;

  const d = new Date(year, month, day, hours, minutes);
  return isNaN(d.getTime()) ? null : d;
}

export type ColumnIndex = {
  trxDate: number;
  trxId: number;
  lineId: number;
  productName: number;
  majorGroup: number;
  cardNumber: number;
  grossSales: number;
  tax: number;
  netAmount: number;
  siteName: number;
  userName: number;
  pos: number;
};

function isLikelyCardNumber(v: unknown): boolean {
  if (v === null || v === undefined) return false;
  const s = String(v).trim();
  if (!s) return false;
  // Typical play-card ids are hex-ish 8 chars, but allow 6-12 alphanum
  return /^[0-9a-z]{6,12}$/i.test(s) && /[a-z]/i.test(s);
}

function isLikelyMoney(v: unknown): boolean {
  const n = parseNumericValue(v);
  return n > 0;
}

function isLikelyDate(v: unknown): boolean {
  const d = parseTransactionDate(v);
  return !!d;
}

function scoreColumn(rows: unknown[][], col: number, predicate: (v: unknown) => boolean, maxRows = 25): number {
  let score = 0;
  let seen = 0;
  for (let i = 0; i < rows.length && seen < maxRows; i++) {
    const r = rows[i];
    if (!r) continue;
    if (col >= r.length) continue;
    const v = r[col];
    if (v === null || v === undefined || v === '') continue;
    seen += 1;
    if (predicate(v)) score += 1;
  }
  return score;
}

function inferBestColumn(rows: unknown[][], maxCols: number, predicate: (v: unknown) => boolean): number {
  let bestCol = -1;
  let bestScore = 0;
  for (let c = 0; c < maxCols; c++) {
    const s = scoreColumn(rows, c, predicate);
    if (s > bestScore) {
      bestScore = s;
      bestCol = c;
    }
  }
  // Require at least a few matches to avoid random picks
  return bestScore >= 3 ? bestCol : -1;
}

export function improveColumnMapping(initial: ColumnIndex, dataRows: unknown[][]): ColumnIndex {
  const maxCols = dataRows.reduce((m, r) => Math.max(m, r?.length || 0), 0);
  if (maxCols === 0) return initial;

  const fixed: ColumnIndex = { ...initial };

  // If required columns look wrong (low match rate), infer from content.
  const dateScore = fixed.trxDate >= 0 ? scoreColumn(dataRows, fixed.trxDate, isLikelyDate) : 0;
  const cardScore = fixed.cardNumber >= 0 ? scoreColumn(dataRows, fixed.cardNumber, isLikelyCardNumber) : 0;
  const grossScore = fixed.grossSales >= 0 ? scoreColumn(dataRows, fixed.grossSales, isLikelyMoney) : 0;

  if (fixed.trxDate === -1 || dateScore < 3) {
    const inferred = inferBestColumn(dataRows, maxCols, isLikelyDate);
    if (inferred !== -1) fixed.trxDate = inferred;
  }
  if (fixed.cardNumber === -1 || cardScore < 3) {
    const inferred = inferBestColumn(dataRows, maxCols, isLikelyCardNumber);
    if (inferred !== -1) fixed.cardNumber = inferred;
  }
  if (fixed.grossSales === -1 || grossScore < 3) {
    const inferred = inferBestColumn(dataRows, maxCols, isLikelyMoney);
    if (inferred !== -1) fixed.grossSales = inferred;
  }

  return fixed;
}
