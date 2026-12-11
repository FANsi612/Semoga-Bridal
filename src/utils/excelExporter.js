/**
 * excelExporter.js — Engine Ekspor Laporan Keuangan Multi-Sheet (.xlsx)
 * Berbasis Client-Side ExcelJS sesuai spesifikasi PRD v1.5 Sub-Modul D:
 *   Sheet 1: Ringkasan_Keuangan (KPI P&L + Breakdown Kategori)
 *   Sheet 2: Buku_Kas_Masuk (Cash Inflow Ledger + AutoFilter + Freeze Panes + SUMIF)
 *   Sheet 3: Buku_Kas_Keluar (Cash Outflow Ledger + SUMIFS HPP vs OpEx)
 *   Sheet 4: Profitabilitas_Event (Margin per Event + Formula Baris + Conditional Formatting)
 */
import ExcelJS from 'exceljs';

const CURRENCY_FMT = '"Rp "#,##0;-"Rp "#,##0;"Rp "0';
const PERCENT_FMT = '0.00%';

const COLORS = {
  ROSE_BURGUNDY: 'FF881337', // Kop & Header Rose-Burgundy
  NAVY_HEADER:   'FF0B1325',
  GOLD_ACCENT:   'FFD8B26E',
  SOFT_CREAM:    'FFFAF8F5',
  GREEN_BG:      'FFD1FAE5',
  GREEN_TXT:     'FF065F46',
  AMBER_BG:      'FFFEF3C7',
  AMBER_TXT:     'FF92400E',
  RED_BG:        'FFFEE2E2',
  RED_TXT:       'FF991B1B',
  BORDER_GRAY:   'FFD1D5DB',
  WHITE:         'FFFFFFFF',
};

const THIN_BORDER = {
  top:    { style: 'thin', color: { argb: COLORS.BORDER_GRAY } },
  left:   { style: 'thin', color: { argb: COLORS.BORDER_GRAY } },
  bottom: { style: 'thin', color: { argb: COLORS.BORDER_GRAY } },
  right:  { style: 'thin', color: { argb: COLORS.BORDER_GRAY } },
};

function styleTitleBanner(ws, title, subtitle, colCount) {
  ws.mergeCells(1, 1, 1, colCount);
  ws.mergeCells(2, 1, 2, colCount);

  const r1 = ws.getRow(1);
  r1.height = 28;
  const c1 = r1.getCell(1);
  c1.value = title;
  c1.font = { name: 'Arial', size: 13, bold: true, color: { argb: COLORS.WHITE } };
  c1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.ROSE_BURGUNDY } };
  c1.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

  const r2 = ws.getRow(2);
  r2.height = 20;
  const c2 = r2.getCell(1);
  c2.value = subtitle;
  c2.font = { name: 'Arial', size: 9.5, italic: true, color: { argb: 'FF475569' } };
  c2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.SOFT_CREAM } };
  c2.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
}

function styleTableHeader(row, fillArgb = COLORS.ROSE_BURGUNDY) {
  row.height = 24;
  row.eachCell((cell) => {
    cell.font = { name: 'Arial', size: 10, bold: true, color: { argb: COLORS.WHITE } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fillArgb } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = THIN_BORDER;
  });
}

/**
 * Bangun Workbook ExcelJS 4-Sheet lengkap dan kembalikan ArrayBuffer (.xlsx)
 */
export async function generateFinancialWorkbookExcel({
  summary = {},
  cashInflows = [],
  cashOutflows = [],
  eventProfitability = [],
  periodLabel = 'Semua Periode',
  minMarginPct = 35,
} = {}) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Sistem Informasi Manajemen Semoga Bridal v1.5';
  wb.created = new Date();
  wb.modified = new Date();

  const printedAt = new Date().toLocaleString('id-ID');
  const subtitleText = `Periode Laporan: ${periodLabel}  |  Target Margin Minimum: ${minMarginPct}%  |  Dicetak: ${printedAt}`;

  // =========================================================================
  // SHEET 1: Ringkasan_Keuangan (P&L Overview + Metode Bayar + Kategori Beban)
  // =========================================================================
  const wsSummary = wb.addWorksheet('Ringkasan_Keuangan', {
    views: [{ state: 'frozen', ySplit: 4 }],
  });
  styleTitleBanner(wsSummary, 'RINGKASAN KEUANGAN & LABA RUGI — SEMOGA BRIDAL KUPANG', subtitleText, 4);

  wsSummary.getRow(4).values = ['No', 'Metrik Keuangan Eksekutif (PRD v1.5)', 'Nilai (Rp / %)', 'Keterangan Sumber Data'];
  styleTableHeader(wsSummary.getRow(4), COLORS.ROSE_BURGUNDY);

  const inflowLastRow = Math.max(5, 4 + cashInflows.length);
  const outflowLastRow = Math.max(5, 4 + cashOutflows.length);
  const profLastRow = Math.max(5, 4 + eventProfitability.length);

  const summaryRows = [
    [
      1,
      'Total Nilai Kontrak Bersih (Omzet Terpesan)',
      eventProfitability.length > 0
        ? { formula: `SUM(Profitabilitas_Event!E5:E${profLastRow})`, result: Number(summary.totalContractValue || 0) }
        : Number(summary.totalContractValue || 0),
      'Nilai bersih pesanan aktif non-cancelled',
      CURRENCY_FMT,
    ],
    [
      2,
      'Total Kas Masuk Riil Terverifikasi (Cash In)',
      cashInflows.length > 0
        ? { formula: `SUMIFS(Buku_Kas_Masuk!J5:J${inflowLastRow},Buku_Kas_Masuk!K5:K${inflowLastRow},"VERIFIED")`, result: Number(summary.realizedCashIn || 0) }
        : Number(summary.realizedCashIn || 0),
      'Pembayaran klien berstatus VERIFIED (Transfer & Cash)',
      CURRENCY_FMT,
    ],
    [
      '2a',
      '   • Kas Masuk via Tunai / Cash Studio',
      cashInflows.length > 0
        ? { formula: `SUMIFS(Buku_Kas_Masuk!J5:J${inflowLastRow},Buku_Kas_Masuk!K5:K${inflowLastRow},"VERIFIED",Buku_Kas_Masuk!H5:H${inflowLastRow},"CASH_STUDIO")`, result: Number(summary.cashStudioIn || 0) }
        : Number(summary.cashStudioIn || 0),
      'Diterima fisik di kasir Studio Semoga Bridal',
      CURRENCY_FMT,
    ],
    [
      '2b',
      '   • Kas Masuk via Transfer Bank BCA',
      cashInflows.length > 0
        ? { formula: `SUMIFS(Buku_Kas_Masuk!J5:J${inflowLastRow},Buku_Kas_Masuk!K5:K${inflowLastRow},"VERIFIED",Buku_Kas_Masuk!H5:H${inflowLastRow},"TRANSFER_BCA")`, result: Number(summary.transferBankIn || 0) }
        : Number(summary.transferBankIn || 0),
      'Mutasi rekening bank terverifikasi admin',
      CURRENCY_FMT,
    ],
    [
      3,
      'Total Piutang Belum Tertagih (Receivable)',
      eventProfitability.length > 0
        ? { formula: `SUM(Profitabilitas_Event!G5:G${profLastRow})`, result: Number(summary.totalReceivable || 0) }
        : Number(summary.totalReceivable || 0),
      'Sisa tagihan konsumen jatuh tempo maksimal H-3',
      CURRENCY_FMT,
    ],
    [
      4,
      'Total HPP Langsung Acara (Direct Event Cost)',
      cashOutflows.length > 0
        ? {
            formula: `SUMIFS(Buku_Kas_Keluar!J5:J${outflowLastRow},Buku_Kas_Keluar!D5:D${outflowLastRow},"DIRECT_EVENT_COST",Buku_Kas_Keluar!K5:K${outflowLastRow},"APPROVED")+SUMIFS(Buku_Kas_Keluar!J5:J${outflowLastRow},Buku_Kas_Keluar!D5:D${outflowLastRow},"DIRECT_EVENT_COST",Buku_Kas_Keluar!K5:K${outflowLastRow},"PAID")`,
            result: Number(summary.totalHppEvent || 0),
          }
        : Number(summary.totalHppEvent || 0),
      'Akumulasi biaya vendor, dekorasi, MUA & material event sah',
      CURRENCY_FMT,
    ],
    [
      5,
      'Laba Kotor (Gross Profit — Basis Kas)',
      { formula: 'C6-C10', result: Number(summary.cashGrossProfit ?? (Number(summary.realizedCashIn || 0) - Number(summary.totalHppEvent || 0))) },
      'Kas Masuk Riil dikurangi Total HPP Acara',
      CURRENCY_FMT,
    ],
    [
      6,
      'Total Biaya Operasional Rutin Studio (OpEx)',
      cashOutflows.length > 0
        ? {
            formula: `SUMIFS(Buku_Kas_Keluar!J5:J${outflowLastRow},Buku_Kas_Keluar!D5:D${outflowLastRow},"OPERATIONAL_COST",Buku_Kas_Keluar!K5:K${outflowLastRow},"APPROVED")+SUMIFS(Buku_Kas_Keluar!J5:J${outflowLastRow},Buku_Kas_Keluar!D5:D${outflowLastRow},"OPERATIONAL_COST",Buku_Kas_Keluar!K5:K${outflowLastRow},"PAID")`,
            result: Number(summary.totalOpEx || 0),
          }
        : Number(summary.totalOpEx || 0),
      'Sewa studio, listrik, Wi-Fi, gaji tetap & inventaris umum',
      CURRENCY_FMT,
    ],
    [
      7,
      'Laba Bersih Periode (Net Profit)',
      { formula: 'C11-C12', result: Number(summary.netProfit || 0) },
      'Kas Masuk Riil - Total HPP Acara - Total OpEx Studio',
      CURRENCY_FMT,
    ],
    [
      8,
      'Net Profit Margin (%)',
      { formula: 'IF(C6>0,C13/C6,0)', result: Number((summary.netMarginPct || 0) / 100) },
      `Target ambang minimum sistem: ${minMarginPct}%`,
      PERCENT_FMT,
    ],
  ];

  summaryRows.forEach((rData, idx) => {
    const rowIdx = 5 + idx;
    const row = wsSummary.getRow(rowIdx);
    row.values = [rData[0], rData[1], rData[2], rData[3]];
    row.height = 22;
    row.eachCell((cell, colNum) => {
      cell.font = {
        name: 'Arial',
        size: 10,
        bold: [1, 2, 5, 7, 8].includes(rData[0]),
        color: { argb: rData[0] === 7 ? COLORS.GREEN_TXT : 'FF1E293B' },
      };
      cell.border = THIN_BORDER;
      if (colNum === 1) cell.alignment = { horizontal: 'center', vertical: 'middle' };
      else if (colNum === 3) {
        cell.numFmt = rData[4];
        cell.alignment = { horizontal: 'right', vertical: 'middle' };
      } else {
        cell.alignment = { horizontal: 'left', vertical: 'middle' };
      }
      if (rData[0] === 7) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.GREEN_BG } };
      } else if (idx % 2 === 1) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.SOFT_CREAM } };
      }
    });
  });

  // Breakdown Pengeluaran Disahkan per Kategori Akun
  const catStartRow = 5 + summaryRows.length + 2;
  wsSummary.getRow(catStartRow).values = ['Kode Akun', 'Kategori Pengeluaran Disahkan', 'Total Realisasi (Rp)', 'Jalur Klasifikasi'];
  styleTableHeader(wsSummary.getRow(catStartRow), COLORS.NAVY_HEADER);

  const catTotalsMap = new Map();
  (cashOutflows || [])
    .filter((o) => ['APPROVED', 'PAID'].includes(o.approvalStatus))
    .forEach((o) => {
      const key = o.categoryCode || 'LAIN';
      if (!catTotalsMap.has(key)) {
        catTotalsMap.set(key, {
          code: key,
          name: o.categoryName || key,
          costType: o.costType || 'OPERATIONAL_COST',
          total: 0,
        });
      }
      catTotalsMap.get(key).total += Number(o.amount || 0);
    });

  const catEntries = Array.from(catTotalsMap.values());
  catEntries.forEach((cat, idx) => {
    const r = wsSummary.getRow(catStartRow + 1 + idx);
    r.values = [
      cat.code,
      cat.name,
      cashOutflows.length > 0
        ? {
            formula: `SUMIFS(Buku_Kas_Keluar!J5:J${outflowLastRow},Buku_Kas_Keluar!F5:F${outflowLastRow},"${cat.code}*",Buku_Kas_Keluar!K5:K${outflowLastRow},"APPROVED")+SUMIFS(Buku_Kas_Keluar!J5:J${outflowLastRow},Buku_Kas_Keluar!F5:F${outflowLastRow},"${cat.code}*",Buku_Kas_Keluar!K5:K${outflowLastRow},"PAID")`,
            result: cat.total,
          }
        : cat.total,
      cat.costType,
    ];
    r.height = 20;
    r.eachCell((cell, colNum) => {
      cell.font = { name: 'Arial', size: 9.5 };
      cell.border = THIN_BORDER;
      if (colNum === 3) {
        cell.numFmt = CURRENCY_FMT;
        cell.alignment = { horizontal: 'right', vertical: 'middle' };
      } else if (colNum === 1 || colNum === 4) {
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
      } else {
        cell.alignment = { horizontal: 'left', vertical: 'middle' };
      }
    });
  });

  wsSummary.columns = [
    { width: 12 },
    { width: 44 },
    { width: 24 },
    { width: 46 },
  ];

  // =========================================================================
  // SHEET 2: Buku_Kas_Masuk (Cash Inflow Ledger)
  // =========================================================================
  const wsIn = wb.addWorksheet('Buku_Kas_Masuk', {
    views: [{ state: 'frozen', ySplit: 4 }],
  });
  styleTitleBanner(wsIn, 'BUKU KAS MASUK RIIL (CASH INFLOWS) — SEMOGA BRIDAL KUPANG', subtitleText, 12);

  wsIn.getRow(4).values = [
    'No',
    'Tanggal Bayar',
    'No Kwitansi',
    'Kode Booking',
    'Nama Pemesan',
    'Tanggal Acara',
    'Jenis Termin',
    'Metode Bayar',
    'Ref / Catatan',
    'Nominal (Rp)',
    'Status Verifikasi',
    'Diverifikasi Oleh',
  ];
  styleTableHeader(wsIn.getRow(4), COLORS.ROSE_BURGUNDY);
  wsIn.autoFilter = 'A4:L4';

  cashInflows.forEach((ci, idx) => {
    const r = wsIn.getRow(5 + idx);
    r.values = [
      idx + 1,
      ci.paymentDate || '',
      ci.receiptNumber || '',
      ci.bookingCode || '',
      ci.clientName || '',
      ci.eventDate || '',
      ci.paymentType || ci.jenisLabel || '',
      ci.paymentMethod || 'TRANSFER_BCA',
      ci.referenceNo || '',
      Number(ci.amount || 0),
      ci.verificationStatus || 'PENDING',
      ci.verifiedBy || '-',
    ];
    r.height = 20;
    r.eachCell((cell, colNum) => {
      cell.font = { name: 'Arial', size: 9.5 };
      cell.border = THIN_BORDER;
      if (colNum === 1 || colNum === 2 || colNum === 6 || colNum === 8 || colNum === 11) {
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
      } else if (colNum === 10) {
        cell.numFmt = CURRENCY_FMT;
        cell.alignment = { horizontal: 'right', vertical: 'middle' };
        cell.font = { name: 'Arial', size: 9.5, bold: true };
      } else {
        cell.alignment = { horizontal: 'left', vertical: 'middle' };
      }

      if (colNum === 11) {
        if (ci.verificationStatus === 'VERIFIED') {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.GREEN_BG } };
          cell.font = { name: 'Arial', size: 9, bold: true, color: { argb: COLORS.GREEN_TXT } };
        } else if (ci.verificationStatus === 'REJECTED') {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.RED_BG } };
          cell.font = { name: 'Arial', size: 9, bold: true, color: { argb: COLORS.RED_TXT } };
        } else {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.AMBER_BG } };
          cell.font = { name: 'Arial', size: 9, bold: true, color: { argb: COLORS.AMBER_TXT } };
        }
      }
    });
  });

  const inTotalRowIdx = Math.max(5, 5 + cashInflows.length);
  const inTotalRow = wsIn.getRow(inTotalRowIdx);
  inTotalRow.values = [
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    'TOTAL KAS MASUK TERVERIFIKASI (VERIFIED)',
    cashInflows.length > 0
      ? { formula: `SUMIF(K5:K${inTotalRowIdx - 1},"VERIFIED",J5:J${inTotalRowIdx - 1})`, result: Number(summary.realizedCashIn || 0) }
      : 0,
    '',
    '',
  ];
  inTotalRow.height = 24;
  inTotalRow.eachCell((cell, colNum) => {
    cell.font = { name: 'Arial', size: 10, bold: true, color: { argb: COLORS.GREEN_TXT } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.GREEN_BG } };
    cell.border = THIN_BORDER;
    if (colNum === 10) {
      cell.numFmt = CURRENCY_FMT;
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
    } else if (colNum === 9) {
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
    }
  });

  wsIn.columns = [
    { width: 6 },
    { width: 14 },
    { width: 18 },
    { width: 16 },
    { width: 24 },
    { width: 14 },
    { width: 18 },
    { width: 16 },
    { width: 28 },
    { width: 18 },
    { width: 16 },
    { width: 22 },
  ];

  // =========================================================================
  // SHEET 3: Buku_Kas_Keluar (Cash Outflow Ledger: HPP vs OpEx)
  // =========================================================================
  const wsOut = wb.addWorksheet('Buku_Kas_Keluar', {
    views: [{ state: 'frozen', ySplit: 4 }],
  });
  styleTitleBanner(wsOut, 'BUKU KAS KELUAR (HPP EVENT & OPEX STUDIO) — SEMOGA BRIDAL KUPANG', subtitleText, 11);

  wsOut.getRow(4).values = [
    'No',
    'Tanggal Keluar',
    'No Voucher (BKK)',
    'Tipe Biaya',
    'Kode Booking',
    'Kategori Akun',
    'Deskripsi Pengeluaran',
    'Nama Penerima / Vendor',
    'Metode',
    'Nominal (Rp)',
    'Status Approval',
  ];
  styleTableHeader(wsOut.getRow(4), COLORS.ROSE_BURGUNDY);
  wsOut.autoFilter = 'A4:K4';

  cashOutflows.forEach((o, idx) => {
    const r = wsOut.getRow(5 + idx);
    r.values = [
      idx + 1,
      o.expenseDate || '',
      o.voucherNumber || o.id || '',
      o.costType || 'OPERATIONAL_COST',
      o.bookingId || 'UMUM',
      `[${o.categoryCode || '-'}] ${o.categoryName || ''}`,
      o.description || '',
      o.vendorPayee || '',
      o.paymentMethod || 'KAS_TUNAI',
      Number(o.amount || 0),
      o.approvalStatus || 'SUBMITTED',
    ];
    r.height = 20;
    r.eachCell((cell, colNum) => {
      cell.font = { name: 'Arial', size: 9.5 };
      cell.border = THIN_BORDER;
      if (colNum === 1 || colNum === 2 || colNum === 4 || colNum === 5 || colNum === 9 || colNum === 11) {
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
      } else if (colNum === 10) {
        cell.numFmt = CURRENCY_FMT;
        cell.alignment = { horizontal: 'right', vertical: 'middle' };
        cell.font = { name: 'Arial', size: 9.5, bold: true };
      } else {
        cell.alignment = { horizontal: 'left', vertical: 'middle' };
      }

      if (colNum === 11) {
        if (o.approvalStatus === 'APPROVED' || o.approvalStatus === 'PAID') {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.GREEN_BG } };
          cell.font = { name: 'Arial', size: 9, bold: true, color: { argb: COLORS.GREEN_TXT } };
        } else if (o.approvalStatus === 'REJECTED') {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.RED_BG } };
          cell.font = { name: 'Arial', size: 9, bold: true, color: { argb: COLORS.RED_TXT } };
        } else {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.AMBER_BG } };
          cell.font = { name: 'Arial', size: 9, bold: true, color: { argb: COLORS.AMBER_TXT } };
        }
      }
    });
  });

  const outBaseRow = Math.max(5, 5 + cashOutflows.length);
  const lastDataOut = outBaseRow - 1;

  // Subtotal HPP Disahkan
  const hppSubRow = wsOut.getRow(outBaseRow);
  hppSubRow.values = [
    '', '', '', '', '', '', '', '',
    'SUBTOTAL HPP ACARA DISAHKAN (DIRECT_EVENT_COST)',
    cashOutflows.length > 0
      ? {
          formula: `SUMIFS(J5:J${lastDataOut},D5:D${lastDataOut},"DIRECT_EVENT_COST",K5:K${lastDataOut},"APPROVED")+SUMIFS(J5:J${lastDataOut},D5:D${lastDataOut},"DIRECT_EVENT_COST",K5:K${lastDataOut},"PAID")`,
          result: Number(summary.totalHppEvent || 0),
        }
      : 0,
    '',
  ];
  hppSubRow.height = 22;
  hppSubRow.eachCell((cell, colNum) => {
    cell.font = { name: 'Arial', size: 9.5, bold: true, color: { argb: COLORS.AMBER_TXT } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.AMBER_BG } };
    cell.border = THIN_BORDER;
    if (colNum === 10) {
      cell.numFmt = CURRENCY_FMT;
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
    } else if (colNum === 9) {
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
    }
  });

  // Subtotal OpEx Disahkan
  const opxSubRow = wsOut.getRow(outBaseRow + 1);
  opxSubRow.values = [
    '', '', '', '', '', '', '', '',
    'SUBTOTAL OPEX STUDIO DISAHKAN (OPERATIONAL_COST)',
    cashOutflows.length > 0
      ? {
          formula: `SUMIFS(J5:J${lastDataOut},D5:D${lastDataOut},"OPERATIONAL_COST",K5:K${lastDataOut},"APPROVED")+SUMIFS(J5:J${lastDataOut},D5:D${lastDataOut},"OPERATIONAL_COST",K5:K${lastDataOut},"PAID")`,
          result: Number(summary.totalOpEx || 0),
        }
      : 0,
    '',
  ];
  opxSubRow.height = 22;
  opxSubRow.eachCell((cell, colNum) => {
    cell.font = { name: 'Arial', size: 9.5, bold: true, color: { argb: COLORS.NAVY_HEADER } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.SOFT_CREAM } };
    cell.border = THIN_BORDER;
    if (colNum === 10) {
      cell.numFmt = CURRENCY_FMT;
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
    } else if (colNum === 9) {
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
    }
  });

  // Grand Total Kas Keluar
  const grandOutRow = wsOut.getRow(outBaseRow + 2);
  grandOutRow.values = [
    '', '', '', '', '', '', '', '',
    'TOTAL SELURUH KAS KELUAR DISAHKAN',
    { formula: `J${outBaseRow}+J${outBaseRow + 1}`, result: Number(summary.totalCashOut || 0) },
    '',
  ];
  grandOutRow.height = 24;
  grandOutRow.eachCell((cell, colNum) => {
    cell.font = { name: 'Arial', size: 10, bold: true, color: { argb: COLORS.RED_TXT } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.RED_BG } };
    cell.border = THIN_BORDER;
    if (colNum === 10) {
      cell.numFmt = CURRENCY_FMT;
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
    } else if (colNum === 9) {
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
    }
  });

  wsOut.columns = [
    { width: 6 },
    { width: 14 },
    { width: 20 },
    { width: 20 },
    { width: 15 },
    { width: 28 },
    { width: 36 },
    { width: 24 },
    { width: 18 },
    { width: 18 },
    { width: 15 },
  ];

  // =========================================================================
  // SHEET 4: Profitabilitas_Event (Analisis Margin per Pasangan Pengantin)
  // =========================================================================
  const wsProf = wb.addWorksheet('Profitabilitas_Event', {
    views: [{ state: 'frozen', ySplit: 4 }],
  });
  styleTitleBanner(wsProf, 'ANALISIS PROFITABILITAS & MARGIN PER EVENT — SEMOGA BRIDAL KUPANG', subtitleText, 12);

  wsProf.getRow(4).values = [
    'Kode Booking',
    'Nama Pemesan',
    'Tanggal Acara',
    'Paket Utama',
    'Nilai Kontrak Bersih (Rp)',
    'Kas Masuk Riil (Rp)',
    'Sisa Piutang (Rp)',
    'Estimasi HPP Paket (Rp)',
    'Total HPP Aktual (Rp)',
    'Laba Kotor Event (Rp)',
    'Gross Margin (%)',
    'Status Margin',
  ];
  styleTableHeader(wsProf.getRow(4), COLORS.ROSE_BURGUNDY);
  wsProf.autoFilter = 'A4:L4';

  eventProfitability.forEach((ev, idx) => {
    const rIdx = 5 + idx;
    const r = wsProf.getRow(rIdx);
    r.values = [
      ev.bookingCode,
      ev.clientName,
      ev.eventDate,
      ev.packageName,
      Number(ev.netContractAmount || 0),
      Number(ev.realizedCashIn || 0),
      { formula: `MAX(E${rIdx}-F${rIdx},0)`, result: Number(ev.remainingReceivable || 0) },
      Number(ev.estimatedHppCost || 0),
      Number(ev.actualHppCost || 0),
      { formula: `E${rIdx}-I${rIdx}`, result: Number(ev.grossProfit || 0) },
      { formula: `IF(E${rIdx}>0,J${rIdx}/E${rIdx},0)`, result: Number((ev.grossMarginPct || 0) / 100) },
      ev.grossMarginPct < minMarginPct ? `KRITIS (< ${minMarginPct}%)` : ev.marginStatus || 'SEHAT',
    ];
    r.height = 21;

    const isCritical = ev.grossMarginPct < minMarginPct;
    r.eachCell((cell, colNum) => {
      cell.font = { name: 'Arial', size: 9.5 };
      cell.border = THIN_BORDER;

      if ([5, 6, 7, 8, 9, 10].includes(colNum)) {
        cell.numFmt = CURRENCY_FMT;
        cell.alignment = { horizontal: 'right', vertical: 'middle' };
        if (colNum === 10) cell.font = { name: 'Arial', size: 9.5, bold: true };
      } else if (colNum === 11) {
        cell.numFmt = PERCENT_FMT;
        cell.alignment = { horizontal: 'right', vertical: 'middle' };
        cell.font = {
          name: 'Arial',
          size: 9.5,
          bold: true,
          color: { argb: isCritical ? COLORS.RED_TXT : COLORS.GREEN_TXT },
        };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: isCritical ? COLORS.RED_BG : COLORS.GREEN_BG },
        };
      } else if (colNum === 12) {
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
        cell.font = {
          name: 'Arial',
          size: 9,
          bold: true,
          color: { argb: isCritical ? COLORS.RED_TXT : COLORS.GREEN_TXT },
        };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: isCritical ? COLORS.RED_BG : COLORS.GREEN_BG },
        };
      } else if (colNum === 3) {
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
      } else {
        cell.alignment = { horizontal: 'left', vertical: 'middle' };
      }
    });
  });

  // Conditional Formatting Excel: Merah otomatis jika Gross Margin < Target Minimum
  if (eventProfitability.length > 0) {
    wsProf.addConditionalFormatting({
      ref: `K5:K${4 + eventProfitability.length}`,
      rules: [
        {
          type: 'cellIs',
          operator: 'lessThan',
          formulae: [Number(minMarginPct) / 100],
          style: {
            fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.RED_BG } },
            font: { color: { argb: COLORS.RED_TXT }, bold: true },
          },
        },
      ],
    });
  }

  // Grand Total Profitabilitas
  const profTotalIdx = Math.max(5, 5 + eventProfitability.length);
  const pTot = wsProf.getRow(profTotalIdx);
  pTot.values = [
    'TOTAL',
    `${eventProfitability.length} Acara`,
    '',
    '',
    eventProfitability.length > 0 ? { formula: `SUM(E5:E${profTotalIdx - 1})`, result: 0 } : 0,
    eventProfitability.length > 0 ? { formula: `SUM(F5:F${profTotalIdx - 1})`, result: 0 } : 0,
    eventProfitability.length > 0 ? { formula: `SUM(G5:G${profTotalIdx - 1})`, result: 0 } : 0,
    eventProfitability.length > 0 ? { formula: `SUM(H5:H${profTotalIdx - 1})`, result: 0 } : 0,
    eventProfitability.length > 0 ? { formula: `SUM(I5:I${profTotalIdx - 1})`, result: 0 } : 0,
    eventProfitability.length > 0 ? { formula: `SUM(J5:J${profTotalIdx - 1})`, result: 0 } : 0,
    { formula: `IF(E${profTotalIdx}>0,J${profTotalIdx}/E${profTotalIdx},0)`, result: 0 },
    '',
  ];
  pTot.height = 24;
  pTot.eachCell((cell, colNum) => {
    cell.font = { name: 'Arial', size: 10, bold: true, color: { argb: COLORS.NAVY_HEADER } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.GOLD_ACCENT } };
    cell.border = THIN_BORDER;
    if ([5, 6, 7, 8, 9, 10].includes(colNum)) {
      cell.numFmt = CURRENCY_FMT;
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
    } else if (colNum === 11) {
      cell.numFmt = PERCENT_FMT;
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
    }
  });

  wsProf.columns = [
    { width: 16 },
    { width: 26 },
    { width: 14 },
    { width: 18 },
    { width: 22 },
    { width: 20 },
    { width: 20 },
    { width: 22 },
    { width: 22 },
    { width: 22 },
    { width: 16 },
    { width: 18 },
  ];

  const buffer = await wb.xlsx.writeBuffer();
  return buffer;
}

/**
 * Helper Browser Download file .xlsx
 */
export async function downloadFinancialWorkbookExcel(params) {
  const buffer = await generateFinancialWorkbookExcel(params);
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safePeriod = String(params?.periodLabel || 'All').replace(/[^a-zA-Z0-9_-]/g, '_');
  link.href = url;
  link.download = `Laporan_Keuangan_Semoga_Bridal_v1.5_${safePeriod}.xlsx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
