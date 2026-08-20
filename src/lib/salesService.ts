import { supabase } from '@/integrations/supabase/client';
import { fetchAllRows } from '@/lib/paginatedQuery';
import * as XLSX from 'xlsx';

import {
  findColumnIndex,
  parseNumericValue,
  parseTransactionDate,
  improveColumnMapping,
  type ColumnIndex,
} from '@/lib/sales/excelParsing';

export interface SalesTransaction {
  id?: string;
  uploadId: string;
  storeType: 'trampoline' | 'vr';
  transactionDate: Date;
  transactionId: string;
  lineId?: string;
  cardNumber: string;
  productName: string;
  majorGroup?: string;
  grossSales: number;
  taxAmount: number;
  netAmount: number;
  userName?: string;
  posStation?: string;
}

export interface SalesUpload {
  id: string;
  storeType: 'trampoline' | 'vr';
  uploadDate: Date;
  fileName: string;
  uploadedBy?: string;
  totalRecords: number;
  totalGrossSales: number;
  createdAt: Date;
}

export interface ParsedExcelData {
  transactions: Omit<SalesTransaction, 'id' | 'uploadId'>[];
  totalRecords: number;
  totalGrossSales: number;
  dateRange: { from: Date; to: Date } | null;
}

// Parse the bill-wise Excel file format
export const parseExcelFile = async (file: File, storeType: 'trampoline' | 'vr'): Promise<ParsedExcelData> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        if (!data) throw new Error('Could not read file');

        // ArrayBuffer is the most reliable across browsers (especially for .xls)
        const workbook = XLSX.read(data, { type: 'array', cellDates: true });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];

        const jsonData = XLSX.utils.sheet_to_json(worksheet, {
          header: 1,
          defval: '',
          raw: false,
        }) as unknown[][];

        // Find the header row (contains "Trxdate" or similar)
        let headerRowIndex = -1;
        for (let i = 0; i < jsonData.length; i++) {
          const row = jsonData[i] as unknown[];
          if (row && row.some(cell => {
            const cellStr = String(cell || '').toLowerCase();
            return cellStr.includes('trxdate') || cellStr.includes('transaction date') || cellStr.includes('trx date');
          })) {
            headerRowIndex = i;
            break;
          }
        }

        if (headerRowIndex === -1) {
          throw new Error('Could not find header row in Excel file. Please ensure the file has a "Trxdate" column.');
        }

        const rawHeaders = jsonData[headerRowIndex] as unknown[];
        
        // Map column indices with flexible matching
        let colIndex: ColumnIndex = {
          siteName: findColumnIndex(rawHeaders, ['site name', 'sitename', 'site']),
          userName: findColumnIndex(rawHeaders, ['user name', 'username', 'user']),
          pos: findColumnIndex(rawHeaders, ['pos', 'pos station']),
          trxDate: findColumnIndex(rawHeaders, ['trxdate', 'trx date', 'transaction date', 'date']),
          trxId: findColumnIndex(rawHeaders, ['trxid', 'trx id', 'transaction id', 'bill no']),
          lineId: findColumnIndex(rawHeaders, ['lineid', 'line id', 'line']),
          // Avoid matching "Item Discounts" by not using generic "item" here.
          productName: findColumnIndex(rawHeaders, ['product name', 'productname', 'product', 'package', 'item name']),
          majorGroup: findColumnIndex(rawHeaders, ['major group', 'major group sales', 'majorgroup', 'category']),
          cardNumber: findColumnIndex(rawHeaders, ['card number', 'cardnumber', 'card no', 'card']),
          grossSales: findColumnIndex(rawHeaders, ['gross sales', 'grosssales', 'gross amount', 'amount', 'total']),
          tax: findColumnIndex(rawHeaders, ['tax', 'tax amount']),
          netAmount: findColumnIndex(rawHeaders, ['net amount', 'taxable net amount', 'taxable net', 'net']),
        };

        // Build data rows (everything after header)
        const dataRows = jsonData
          .slice(headerRowIndex + 1)
          .filter((r) => Array.isArray(r) && r.some((c) => String(c ?? '').trim() !== '')) as unknown[][];

        // Improve mapping based on data content (fixes shifted/trimmed columns)
        colIndex = improveColumnMapping(colIndex, dataRows);

        // Validate required columns after improvements
        if (colIndex.trxDate === -1 || colIndex.cardNumber === -1 || colIndex.grossSales === -1) {
          throw new Error(
            `Could not detect required columns. Detected indices: date=${colIndex.trxDate}, card=${colIndex.cardNumber}, gross=${colIndex.grossSales}`
          );
        }

        const transactions: Omit<SalesTransaction, 'id' | 'uploadId'>[] = [];
        let totalGrossSales = 0;
        let minDate: Date | null = null;
        let maxDate: Date | null = null;

        let skippedNoDate = 0;
        let skippedNoCard = 0;
        let skippedBadDate = 0;
        let skippedNonPositiveGross = 0;

        // Process data rows
        for (let i = headerRowIndex + 1; i < jsonData.length; i++) {
          const row = jsonData[i] as unknown[];
          if (!row || row.length === 0) continue;

          // Skip empty rows or summary rows
          const trxDateVal = row[colIndex.trxDate];
          const cardNumberVal = row[colIndex.cardNumber];
          
          // Skip if no date value (likely empty row or summary)
          if (!trxDateVal) {
            skippedNoDate += 1;
            continue;
          }
          
          // Skip if card number is empty or looks like a summary
          const cardStr = String(cardNumberVal || '').trim();
          if (!cardStr || cardStr.toLowerCase().includes('total') || cardStr.toLowerCase().includes('summary')) {
            skippedNoCard += 1;
            continue;
          }

          // Parse date (format: "01-Feb-2026 10:52 AM")
          const transactionDate = parseTransactionDate(trxDateVal);
          if (!transactionDate) {
            skippedBadDate += 1;
            continue;
          }

          // Parse gross sales using locale-aware parser
          const grossSales = parseNumericValue(row[colIndex.grossSales]);
          
          // Skip negative transactions (refunds/corrections)
          if (grossSales <= 0) {
            skippedNonPositiveGross += 1;
            continue;
          }

          const taxAmount = parseNumericValue(row[colIndex.tax]);
          const netAmount = parseNumericValue(row[colIndex.netAmount]);

          transactions.push({
            storeType,
            transactionDate,
            transactionId: String(row[colIndex.trxId] || '').replace('$', ''),
            lineId: colIndex.lineId >= 0 ? String(row[colIndex.lineId] || '').replace('$', '') : undefined,
            cardNumber: cardStr,
            // productName is required by DB; fall back to a readable placeholder if missing
            productName: colIndex.productName >= 0 ? String(row[colIndex.productName] || '') : 'Unknown',
            majorGroup: colIndex.majorGroup >= 0 ? String(row[colIndex.majorGroup] || '') : undefined,
            grossSales,
            taxAmount,
            netAmount,
            userName: colIndex.userName >= 0 ? String(row[colIndex.userName] || '') : undefined,
            posStation: colIndex.pos >= 0 ? String(row[colIndex.pos] || '') : undefined,
          });

          totalGrossSales += grossSales;

          if (!minDate || transactionDate < minDate) minDate = transactionDate;
          if (!maxDate || transactionDate > maxDate) maxDate = transactionDate;
        }

        if (transactions.length === 0) {
          throw new Error(
            `No valid transactions found after parsing. Skipped rows: noDate=${skippedNoDate}, noCard=${skippedNoCard}, badDate=${skippedBadDate}, gross<=0=${skippedNonPositiveGross}. ` +
              `Detected indices: date=${colIndex.trxDate}, card=${colIndex.cardNumber}, gross=${colIndex.grossSales}.`
          );
        }

        resolve({
          transactions,
          totalRecords: transactions.length,
          totalGrossSales,
          dateRange: minDate && maxDate ? { from: minDate, to: maxDate } : null,
        });
      } catch (error) {
        reject(error);
      }
    };

    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsArrayBuffer(file);
  });
};

// Upload sales data to database
export const uploadSalesData = async (
  file: File,
  storeType: 'trampoline' | 'vr',
  uploadDate: Date
): Promise<{ success: boolean; uploadId?: string; error?: string; recordCount?: number }> => {
  try {
    const parsedData = await parseExcelFile(file, storeType);
    
    if (parsedData.transactions.length === 0) {
      return { success: false, error: 'No valid transactions found in file' };
    }

    // Create upload record
    const { data: uploadData, error: uploadError } = await supabase
      .from('sales_uploads')
      .insert({
        store_type: storeType,
        upload_date: uploadDate.toISOString().split('T')[0],
        file_name: file.name,
        total_records: parsedData.totalRecords,
        total_gross_sales: parsedData.totalGrossSales,
      })
      .select('id')
      .single();

    if (uploadError) {
      console.error('Error creating upload record:', uploadError);
      return { success: false, error: uploadError.message };
    }

    const uploadId = uploadData.id;

    // Insert transactions in batches
    const batchSize = 100;
    for (let i = 0; i < parsedData.transactions.length; i += batchSize) {
      const batch = parsedData.transactions.slice(i, i + batchSize).map(t => ({
        upload_id: uploadId,
        store_type: t.storeType,
        transaction_date: t.transactionDate.toISOString(),
        transaction_id: t.transactionId,
        line_id: t.lineId || null,
        card_number: t.cardNumber,
        product_name: t.productName,
        major_group: t.majorGroup || null,
        gross_sales: t.grossSales,
        tax_amount: t.taxAmount,
        net_amount: t.netAmount,
        user_name: t.userName || null,
        pos_station: t.posStation || null,
      }));

      const { error: insertError } = await supabase
        .from('sales_transactions')
        .insert(batch);

      if (insertError) {
        console.error('Error inserting transactions:', insertError);
        // Clean up upload record on failure
        await supabase.from('sales_uploads').delete().eq('id', uploadId);
        return { success: false, error: insertError.message };
      }
    }

    return { success: true, uploadId, recordCount: parsedData.totalRecords };
  } catch (error) {
    console.error('Upload error:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
};

// Get sales uploads
export const getSalesUploads = async (storeType?: 'trampoline' | 'vr'): Promise<SalesUpload[]> => {
  const data = await fetchAllRows<any>(
    'sales_uploads',
    (q) => {
      let query = q.select('*').order('upload_date', { ascending: false });
      if (storeType) query = query.eq('store_type', storeType);
      return query;
    }
  );

  return data.map((row: any) => ({
    id: row.id,
    storeType: row.store_type as 'trampoline' | 'vr',
    uploadDate: new Date(row.upload_date),
    fileName: row.file_name,
    uploadedBy: row.uploaded_by || undefined,
    totalRecords: row.total_records,
    totalGrossSales: row.total_gross_sales,
    createdAt: new Date(row.created_at),
  }));
};

// Delete a sales upload (and all its transactions via cascade)
export const deleteSalesUpload = async (uploadId: string): Promise<{ success: boolean; error?: string }> => {
  const { error } = await supabase
    .from('sales_uploads')
    .delete()
    .eq('id', uploadId);

  if (error) {
    console.error('Error deleting upload:', error);
    return { success: false, error: error.message };
  }

  return { success: true };
};

// Get sales analytics
export interface SalesAnalytics {
  totalSales: number;
  totalTax: number;
  totalTransactions: number;
  uniqueCards: number;
  arpu: number;
  newCardSales: number;
  oldCardSales: number;
  newCardCount: number;
  oldCardCount: number;
  oldCardNoRechargeCount: number;
  newCardPercentage: number;
  avgTransactionValue: number;
  productBreakdown: { product: string; sales: number; count: number }[];
  newCardProductBreakdown: { product: string; sales: number; count: number }[];
  oldCardProductBreakdown: { product: string; sales: number; count: number }[];
  birthdayCount: number;
  birthdaySales: number;
  birthdayParticipants: number;
}



export const getSalesAnalytics = async (
  storeType: 'trampoline' | 'vr',
  fromDate: Date,
  toDate: Date
): Promise<SalesAnalytics> => {
  // Get all transactions in date range (paginated)
  const transactions = await fetchAllRows<{card_number: string; gross_sales: number; tax_amount: number | null; product_name: string}>(
    'sales_transactions',
    (q) => q.select('card_number, gross_sales, tax_amount, product_name')
      .eq('store_type', storeType)
      .gte('transaction_date', fromDate.toISOString())
      .lte('transaction_date', toDate.toISOString())
  );

  if (!transactions || transactions.length === 0) {
    return {
      totalSales: 0,
      totalTax: 0,
      totalTransactions: 0,
      uniqueCards: 0,
      arpu: 0,
      newCardSales: 0,
      oldCardSales: 0,
      newCardCount: 0,
      oldCardCount: 0,
      oldCardNoRechargeCount: 0,
      newCardPercentage: 0,
      avgTransactionValue: 0,
      productBreakdown: [],
      newCardProductBreakdown: [],
      oldCardProductBreakdown: [],
      birthdayCount: 0,
      birthdaySales: 0,
      birthdayParticipants: 0,
    };
  }

  // Get all waivers with card numbers (paginated to handle >1000 waivers)
  const waivers = await fetchAllRows<{card_number: string | null; card_type: string | null; check_in_time: string | null; store_type: string | null; occasion: string | null; participants: unknown}>(
    'waivers',
    (q) => q.select('card_number, card_type, check_in_time, store_type, occasion, participants')
      .not('card_number', 'is', null)
      .eq('store_type', storeType)
  );

  // Create a map of card_number -> card_type
  const cardTypeMap = new Map<string, string>();
  const birthdayCards = new Set<string>();
  const birthdayParticipantsMap = new Map<string, number>();
  // Deduplicate birthdays: same card on same day = 1 birthday event
  const birthdayCardDateKeys = new Set<string>();
  // Track old cards that checked in during the date range
  const oldCardsCheckedIn = new Set<string>();
  waivers.forEach(w => {
    if (w.card_number) {
      const upperCard = w.card_number.toUpperCase();
      cardTypeMap.set(upperCard, w.card_type || 'unknown');
      // Track birthday waivers checked in within date range
      if (w.occasion && w.occasion.toLowerCase().includes('birthday') && w.check_in_time) {
        const checkInDate = new Date(w.check_in_time);
        if (checkInDate >= fromDate && checkInDate <= toDate) {
          // Deduplicate: same card + same date = one birthday
          const dateKey = `${upperCard}_${checkInDate.toISOString().split('T')[0]}`;
          if (!birthdayCardDateKeys.has(dateKey)) {
            birthdayCardDateKeys.add(dateKey);
            birthdayCards.add(upperCard);
            const participants = Array.isArray(w.participants) ? w.participants.length : 0;
            // Accumulate participants across unique birthday dates for same card
            birthdayParticipantsMap.set(upperCard, (birthdayParticipantsMap.get(upperCard) || 0) + participants);
          }
        }
      }
      // Track old cards checked in within selected date range
      if (w.card_type === 'old_card' && w.check_in_time) {
        const checkInDate = new Date(w.check_in_time);
        if (checkInDate >= fromDate && checkInDate <= toDate) {
          oldCardsCheckedIn.add(upperCard);
        }
      }
    }
  });

  // Calculate analytics
  const uniqueCards = new Set<string>();
  const newCardUniqueCards = new Set<string>();
  const oldCardUniqueCards = new Set<string>();
  let totalSales = 0;
  let totalTax = 0;
  let newCardSales = 0;
  let oldCardSales = 0;
  let birthdaySales = 0;
  const productMap = new Map<string, { sales: number; count: number }>();
  const newCardProductMap = new Map<string, { sales: number; count: number }>();
  const oldCardProductMap = new Map<string, { sales: number; count: number }>();

  transactions.forEach(t => {
    const cardNumber = t.card_number?.toUpperCase() || '';
    uniqueCards.add(cardNumber);
    totalSales += t.gross_sales;
    totalTax += (t.tax_amount || 0);

    // Track birthday sales
    if (birthdayCards.has(cardNumber)) {
      birthdaySales += t.gross_sales;
    }

    // Determine if new or old card based on waiver data
    const cardType = cardTypeMap.get(cardNumber);
    
    if (cardType === 'new_card') {
      newCardSales += t.gross_sales;
      newCardUniqueCards.add(cardNumber);
      
      const existing = newCardProductMap.get(t.product_name) || { sales: 0, count: 0 };
      existing.sales += t.gross_sales;
      existing.count += 1;
      newCardProductMap.set(t.product_name, existing);
    } else if (cardType === 'old_card') {
      oldCardSales += t.gross_sales;
      oldCardUniqueCards.add(cardNumber);
      
      const existing = oldCardProductMap.get(t.product_name) || { sales: 0, count: 0 };
      existing.sales += t.gross_sales;
      existing.count += 1;
      oldCardProductMap.set(t.product_name, existing);
    }

    // Overall product breakdown
    const existing = productMap.get(t.product_name) || { sales: 0, count: 0 };
    existing.sales += t.gross_sales;
    existing.count += 1;
    productMap.set(t.product_name, existing);
  });

  const productBreakdown = Array.from(productMap.entries())
    .map(([product, data]) => ({ product, ...data }))
    .sort((a, b) => b.sales - a.sales);

  const newCardProductBreakdown = Array.from(newCardProductMap.entries())
    .map(([product, data]) => ({ product, ...data }))
    .sort((a, b) => b.sales - a.sales);

  const oldCardProductBreakdown = Array.from(oldCardProductMap.entries())
    .map(([product, data]) => ({ product, ...data }))
    .sort((a, b) => b.sales - a.sales);

  const matchedSales = newCardSales + oldCardSales;
  const newCardPercentage = matchedSales > 0 ? (newCardSales / matchedSales) * 100 : 0;

  // Old cards that checked in but did NOT recharge (used existing balance)
  const oldCardNoRechargeCount = Array.from(oldCardsCheckedIn).filter(
    card => !oldCardUniqueCards.has(card)
  ).length;

  const totalBirthdayParticipants = Array.from(birthdayCards).reduce(
    (sum, card) => sum + (birthdayParticipantsMap.get(card) || 0), 0
  );

  return {
    totalSales,
    totalTax,
    totalTransactions: transactions.length,
    uniqueCards: uniqueCards.size,
    arpu: uniqueCards.size > 0 ? totalSales / uniqueCards.size : 0,
    newCardSales,
    oldCardSales,
    newCardCount: newCardUniqueCards.size,
    oldCardCount: oldCardUniqueCards.size,
    oldCardNoRechargeCount,
    newCardPercentage,
    avgTransactionValue: transactions.length > 0 ? totalSales / transactions.length : 0,
    productBreakdown,
    newCardProductBreakdown,
    oldCardProductBreakdown,
    birthdayCount: birthdayCardDateKeys.size,
    birthdaySales,
    birthdayParticipants: totalBirthdayParticipants,
  };
};
