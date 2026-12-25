/**
 * KasPribadi - Offline File Exporters (100% Pure JS, Zero Dependencies / Zero CDN)
 * Supports: CSV (.csv), real OOXML Excel (.xlsx), real PDF 1.4 (.pdf), JSON backup
 */
(function (global) {
  'use strict';

  const { formatRp, formatShortDate } = global.KasUtils;
  const TEXT_ENCODER = new TextEncoder();

  function utf8Bytes(str) {
    return TEXT_ENCODER.encode(String(str));
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 300);
  }

  function getCategoryName(catMap, tx) {
    if (tx.type === 'adjustment') return 'Penyesuaian Saldo';
    const cat = catMap.get(tx.categoryId);
    return cat ? cat.name : 'Lainnya';
  }

  function getTypeLabel(type) {
    if (type === 'income') return 'Pemasukan';
    if (type === 'expense') return 'Pengeluaran';
    if (type === 'adjustment') return 'Penyesuaian Saldo';
    return type;
  }

  function csvCell(val) {
    const s = val === null || val === undefined ? '' : String(val);
    if (/[",\r\n]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  }

  function buildCSVContent(summary, categories) {
    const catMap = new Map(categories.map(c => [c.id, c]));
    const rows = [
      ['KasPribadi - Laporan Keuangan Bulanan'],
      ['Periode', summary.label],
      ['Dibuat Pada', new Date().toLocaleString('id-ID')],
      [],
      ['RINGKASAN SALDO', 'Nominal (Rp)'],
      ['Saldo Awal Bulan', summary.openingBalance],
      ['Total Pemasukan', summary.income],
      ['Total Pengeluaran', summary.expense],
      ['Arus Kas Bersih (Surplus/Defisit)', summary.netCashflow],
      ['Penyesuaian Saldo', summary.adjustment],
      ['Saldo Akhir Bulan', summary.closingBalance],
      [],
      ['DETAIL TRANSAKSI'],
      ['Tanggal', 'Tipe', 'Kategori', 'Nominal (Rp)', 'Dampak Saldo (Rp)', 'Catatan']
    ];

    const sorted = summary.transactions.slice().sort((a, b) => a.date.localeCompare(b.date));
    for (const tx of sorted) {
      const impact = global.KasUtils.signedImpact(tx);
      const displayAmt = tx.type === 'adjustment' ? tx.amount : Math.abs(Math.round(Number(tx.amount) || 0));
      rows.push([
        tx.date,
        getTypeLabel(tx.type),
        getCategoryName(catMap, tx),
        displayAmt,
        impact,
        tx.note || ''
      ]);
    }

    return '\uFEFF' + rows.map(r => r.map(csvCell).join(',')).join('\r\n');
  }

  function exportCSV(summary, categories) {
    const content = buildCSVContent(summary, categories);
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const filename = `KasPribadi_${summary.monthKey}.csv`;
    triggerDownload(blob, filename);
    return filename;
  }

  const CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let j = 0; j < 8; j++) {
        c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      }
      table[i] = c >>> 0;
    }
    return table;
  })();

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function createZipBlob(files, mimeType) {
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    for (const file of files) {
      const nameBytes = utf8Bytes(file.name);
      const dataBytes = typeof file.content === 'string' ? utf8Bytes(file.content) : file.content;
      const crc = crc32(dataBytes);
      const size = dataBytes.length;

      const localHeader = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(localHeader.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true);
      lv.setUint16(8, 0, true);
      lv.setUint16(10, 0, true);
      lv.setUint16(12, 0x5421, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, size, true);
      lv.setUint32(22, size, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      localHeader.set(nameBytes, 30);

      localParts.push(localHeader, dataBytes);

      const centralHeader = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(centralHeader.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0x5421, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, size, true);
      cv.setUint32(24, size, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      centralHeader.set(nameBytes, 46);

      centralParts.push(centralHeader);
      offset += localHeader.length + dataBytes.length;
    }

    const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    return new Blob([...localParts, ...centralParts, eocd], { type: mimeType });
  }

  function xmlEscape(str) {
    return String(str === null || str === undefined ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function colLetter(idx) {
    let n = idx + 1;
    let s = '';
    while (n > 0) {
      const rem = (n - 1) % 26;
      s = String.fromCharCode(65 + rem) + s;
      n = Math.floor((n - 1) / 26);
    }
    return s;
  }

  function makeCell(colIdx, rowNum, value, styleIdx = 0) {
    const ref = `${colLetter(colIdx)}${rowNum}`;
    if (value === null || value === undefined || value === '') {
      return `<c r="${ref}" s="${styleIdx}"/>`;
    }
    if (typeof value === 'number' && Number.isFinite(value)) {
      return `<c r="${ref}" s="${styleIdx}"><v>${value}</v></c>`;
    }
    return `<c r="${ref}" s="${styleIdx}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(value)}</t></is></c>`;
  }

  function buildWorksheetXML(rowsData, colWidths, merges = []) {
    const colsXml = colWidths
      .map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`)
      .join('');

    const rowsXml = rowsData.map((r, rIdx) => {
      const rowNum = rIdx + 1;
      const ht = r.height ? ` ht="${r.height}" customHeight="1"` : '';
      const cellsXml = r.cells
        .map((c, cIdx) => makeCell(cIdx, rowNum, c.v, c.s || 0))
        .join('');
      return `<row r="${rowNum}"${ht}>${cellsXml}</row>`;
    }).join('');

    const mergeXml = merges.length
      ? `<mergeCells count="${merges.length}">${merges.map(m => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>`
      : '';

    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
      `<cols>${colsXml}</cols>` +
      `<sheetData>${rowsXml}</sheetData>` +
      `${mergeXml}` +
      `</worksheet>`;
  }

  function buildXLSXBlob(summary, categories) {
    const catMap = new Map(categories.map(c => [c.id, c]));

    const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="2">
    <numFmt numFmtId="164" formatCode="&quot;Rp &quot;#,##0;-&quot;Rp &quot;#,##0;&quot;Rp &quot;0"/>
    <numFmt numFmtId="165" formatCode="0.0%"/>
  </numFmts>
  <fonts count="7">
    <font><sz val="11"/><name val="Calibri"/><color rgb="FF0F172A"/></font>
    <font><b/><sz val="14"/><name val="Calibri"/><color rgb="FFFFFFFF"/></font>
    <font><i/><sz val="10"/><name val="Calibri"/><color rgb="FF475569"/></font>
    <font><b/><sz val="11"/><name val="Calibri"/><color rgb="FFFFFFFF"/></font>
    <font><b/><sz val="11"/><name val="Calibri"/><color rgb="FF0F172A"/></font>
    <font><b/><sz val="11"/><name val="Calibri"/><color rgb="FF047857"/></font>
    <font><b/><sz val="11"/><name val="Calibri"/><color rgb="FFBE123C"/></font>
  </fonts>
  <fills count="5">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1E3A8A"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF2563EB"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFEFF6FF"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFD6E0EE"/></left>
      <right style="thin"><color rgb="FFD6E0EE"/></right>
      <top style="thin"><color rgb="FFD6E0EE"/></top>
      <bottom style="thin"><color rgb="FFD6E0EE"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="11">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" applyBorder="1"><alignment vertical="center"/></xf>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" applyFont="1" applyFill="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="0" fontId="2" fillId="0" borderId="0" applyFont="1"><alignment vertical="center"/></xf>
    <xf numFmtId="0" fontId="3" fillId="3" borderId="1" applyFont="1" applyFill="1" applyBorder="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="0" fontId="4" fillId="0" borderId="1" applyFont="1" applyBorder="1"><alignment vertical="center"/></xf>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="1" applyNumberFormat="1" applyBorder="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="164" fontId="4" fillId="4" borderId="1" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="0" fontId="4" fillId="4" borderId="1" applyFont="1" applyFill="1" applyBorder="1"><alignment vertical="center"/></xf>
    <xf numFmtId="165" fontId="0" fillId="0" borderId="1" applyNumberFormat="1" applyBorder="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="164" fontId="5" fillId="0" borderId="1" applyNumberFormat="1" applyFont="1" applyBorder="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="164" fontId="6" fillId="0" borderId="1" applyNumberFormat="1" applyFont="1" applyBorder="1"><alignment horizontal="right" vertical="center"/></xf>
  </cellXfs>
</styleSheet>`;

    const s1Rows = [
      { height: 28, cells: [{ v: `KasPribadi — Laporan Keuangan (${summary.label})`, s: 1 }, { v: '', s: 1 }, { v: '', s: 1 }, { v: '', s: 1 }] },
      { height: 18, cells: [{ v: `Diekspor offline pada ${new Date().toLocaleString('id-ID')}`, s: 2 }] },
      { cells: [] },
      { height: 22, cells: [{ v: 'Ringkasan Saldo', s: 3 }, { v: 'Nominal (Rp)', s: 3 }, { v: 'Keterangan', s: 3 }, { v: '', s: 3 }] },
      { height: 20, cells: [{ v: 'Saldo Awal Bulan', s: 4 }, { v: summary.openingBalance, s: 5 }, { v: 'Otomatis terbawa dari bulan sebelumnya', s: 0 }, { v: '', s: 0 }] },
      { height: 20, cells: [{ v: 'Total Pemasukan', s: 0 }, { v: summary.income, s: 9 }, { v: 'Reset tiap awal bulan', s: 0 }, { v: '', s: 0 }] },
      { height: 20, cells: [{ v: 'Total Pengeluaran', s: 0 }, { v: summary.expense, s: 10 }, { v: 'Reset tiap awal bulan', s: 0 }, { v: '', s: 0 }] },
      { height: 20, cells: [{ v: 'Arus Kas Bersih Bulan Ini', s: 4 }, { v: summary.netCashflow, s: summary.netCashflow >= 0 ? 9 : 10 }, { v: summary.netCashflow >= 0 ? 'Surplus' : 'Defisit', s: 0 }, { v: '', s: 0 }] },
      { height: 20, cells: [{ v: 'Penyesuaian Saldo', s: 0 }, { v: summary.adjustment, s: 5 }, { v: 'Koreksi saldo manual', s: 0 }, { v: '', s: 0 }] },
      { height: 24, cells: [{ v: 'Saldo Akhir Bulan', s: 7 }, { v: summary.closingBalance, s: 6 }, { v: 'Menjadi saldo awal bulan berikutnya', s: 7 }, { v: '', s: 7 }] },
      { cells: [] },
      { height: 22, cells: [{ v: 'Pengeluaran per Kategori', s: 3 }, { v: 'Total (Rp)', s: 3 }, { v: 'Porsi', s: 3 }, { v: 'Transaksi', s: 3 }] }
    ];

    if (summary.expenseBreakdown.length === 0) {
      s1Rows.push({ cells: [{ v: 'Belum ada pengeluaran bulan ini', s: 0 }, { v: 0, s: 5 }, { v: 0, s: 8 }, { v: 0, s: 0 }] });
    } else {
      for (const item of summary.expenseBreakdown) {
        s1Rows.push({
          height: 19,
          cells: [
            { v: item.name, s: 0 },
            { v: item.total, s: 5 },
            { v: item.percent / 100, s: 8 },
            { v: item.count, s: 0 }
          ]
        });
      }
    }

    s1Rows.push({ cells: [] });
    s1Rows.push({ height: 22, cells: [{ v: 'Pemasukan per Kategori', s: 3 }, { v: 'Total (Rp)', s: 3 }, { v: 'Porsi', s: 3 }, { v: 'Transaksi', s: 3 }] });

    if (summary.incomeBreakdown.length === 0) {
      s1Rows.push({ cells: [{ v: 'Belum ada pemasukan bulan ini', s: 0 }, { v: 0, s: 5 }, { v: 0, s: 8 }, { v: 0, s: 0 }] });
    } else {
      for (const item of summary.incomeBreakdown) {
        s1Rows.push({
          height: 19,
          cells: [
            { v: item.name, s: 0 },
            { v: item.total, s: 5 },
            { v: item.percent / 100, s: 8 },
            { v: item.count, s: 0 }
          ]
        });
      }
    }

    const sheet1Xml = buildWorksheetXML(s1Rows, [28, 20, 32, 12], ['A1:D1', 'A2:D2', 'C4:D4', 'C5:D5', 'C6:D6', 'C7:D7', 'C8:D8', 'C9:D9', 'C10:D10']);

    const s2Rows = [
      { height: 28, cells: [{ v: `Detail Transaksi — ${summary.label}`, s: 1 }, { v: '', s: 1 }, { v: '', s: 1 }, { v: '', s: 1 }, { v: '', s: 1 }, { v: '', s: 1 }] },
      { height: 22, cells: [{ v: 'Tanggal', s: 3 }, { v: 'Tipe', s: 3 }, { v: 'Kategori', s: 3 }, { v: 'Nominal (Rp)', s: 3 }, { v: 'Dampak Saldo', s: 3 }, { v: 'Catatan', s: 3 }] }
    ];

    const sortedTxs = summary.transactions.slice().sort((a, b) => a.date.localeCompare(b.date));
    if (sortedTxs.length === 0) {
      s2Rows.push({ cells: [{ v: '-', s: 0 }, { v: 'Belum ada transaksi', s: 0 }, { v: '-', s: 0 }, { v: 0, s: 5 }, { v: 0, s: 5 }, { v: '', s: 0 }] });
    } else {
      for (const tx of sortedTxs) {
        const impact = global.KasUtils.signedImpact(tx);
        const rawAmt = tx.type === 'adjustment' ? tx.amount : Math.abs(Math.round(Number(tx.amount) || 0));
        const amtStyle = tx.type === 'income' ? 9 : (tx.type === 'expense' ? 10 : 5);
        s2Rows.push({
          height: 19,
          cells: [
            { v: tx.date, s: 0 },
            { v: getTypeLabel(tx.type), s: 0 },
            { v: getCategoryName(catMap, tx), s: 0 },
            { v: rawAmt, s: amtStyle },
            { v: impact, s: 5 },
            { v: tx.note || '', s: 0 }
          ]
        });
      }
    }

    const sheet2Xml = buildWorksheetXML(s2Rows, [14, 18, 22, 18, 18, 34], ['A1:F1']);

    const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`;

    const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

    const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Ringkasan" sheetId="1" r:id="rId1"/>
    <sheet name="Transaksi" sheetId="2" r:id="rId2"/>
  </sheets>
</workbook>`;

    const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

    return createZipBlob([
      { name: '[Content_Types].xml', content: contentTypesXml },
      { name: '_rels/.rels', content: rootRelsXml },
      { name: 'xl/workbook.xml', content: workbookXml },
      { name: 'xl/_rels/workbook.xml.rels', content: workbookRelsXml },
      { name: 'xl/styles.xml', content: stylesXml },
      { name: 'xl/worksheets/sheet1.xml', content: sheet1Xml },
      { name: 'xl/worksheets/sheet2.xml', content: sheet2Xml }
    ], 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  }

  function exportXLSX(summary, categories) {
    const blob = buildXLSXBlob(summary, categories);
    const filename = `KasPribadi_${summary.monthKey}.xlsx`;
    triggerDownload(blob, filename);
    return filename;
  }

  function pdfTextEscape(str) {
    const clean = String(str === null || str === undefined ? '' : str)
      .replace(/[•·]/g, '-')
      .replace(/[—–]/g, '-')
      .replace(/[‘’]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/[^\x20-\x7E]/g, ' ');
    return clean
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)');
  }

  function truncateStr(str, maxLen) {
    const s = String(str || '');
    return s.length > maxLen ? s.slice(0, maxLen - 2) + '..' : s;
  }

  function rgb(hex) {
    const h = hex.replace('#', '');
    const r = parseInt(h.slice(0, 2), 16) / 255;
    const g = parseInt(h.slice(2, 4), 16) / 255;
    const b = parseInt(h.slice(4, 6), 16) / 255;
    return `${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)}`;
  }

  function buildPDFBlob(summary, categories) {
    const catMap = new Map(categories.map(c => [c.id, c]));
    const W = 595.28;
    const H = 841.89;
    const M = 40;
    const CW = W - M * 2;

    const pages = [];
    let cmds = [];
    let y = H - M;

    const drawRect = (x, yTop, w, h, fillHex, strokeHex = null) => {
      const yy = yTop - h;
      cmds.push('q');
      if (fillHex) cmds.push(`${rgb(fillHex)} rg`);
      if (strokeHex) cmds.push(`${rgb(strokeHex)} RG 0.6 w`);
      cmds.push(`${x.toFixed(2)} ${yy.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re ${fillHex && strokeHex ? 'B' : (fillHex ? 'f' : 'S')}`);
      cmds.push('Q');
    };

    const drawText = (text, x, baselineY, size = 10, bold = false, colorHex = '#0f172a', align = 'left') => {
      const safe = pdfTextEscape(text);
      const font = bold ? '/F2' : '/F1';
      let drawX = x;
      if (align === 'right' || align === 'center') {
        const factor = bold ? 0.54 : 0.49;
        const estW = safe.replace(/\\[()\\]/g, 'x').length * size * factor;
        drawX = align === 'right' ? x - estW : x - estW / 2;
      }
      cmds.push(`BT ${font} ${size} Tf ${rgb(colorHex)} rg 1 0 0 1 ${drawX.toFixed(2)} ${baselineY.toFixed(2)} Tm (${safe}) Tj ET`);
    };

    const newPage = (isFirst = false) => {
      if (!isFirst && cmds.length > 0) {
        pages.push(cmds.join('\n'));
        cmds = [];
      }
      y = H - M;
    };

    const drawTxTableHeader = () => {
      drawRect(M, y, CW, 22, '#2563eb');
      drawText('Tanggal', M + 8, y - 14.5, 8.5, true, '#ffffff');
      drawText('Tipe', M + 80, y - 14.5, 8.5, true, '#ffffff');
      drawText('Kategori', M + 148, y - 14.5, 8.5, true, '#ffffff');
      drawText('Catatan', M + 258, y - 14.5, 8.5, true, '#ffffff');
      drawText('Nominal', M + CW - 8, y - 14.5, 8.5, true, '#ffffff', 'right');
      y -= 22;
    };

    newPage(true);
    drawRect(0, H, W, 86, '#1e3a8a');
    drawRect(0, H - 86, W, 4, '#3b82f6');
    drawText('KasPribadi', M, H - 36, 20, true, '#ffffff');
    drawText('Laporan Keuangan Bulanan (Data Lokal Offline)', M, H - 55, 9.5, false, '#bfdbfe');
    drawText(summary.label, W - M, H - 36, 15, true, '#ffffff', 'right');
    drawText(`Dicetak: ${new Date().toLocaleDateString('id-ID')}`, W - M, H - 55, 8.5, false, '#bfdbfe', 'right');
    y = H - 110;

    drawText('RINGKASAN SALDO BULAN INI', M, y, 8.5, true, '#1d4ed8');
    y -= 10;

    const cardGap = 10;
    const cardW = (CW - cardGap * 3) / 4;
    const kpis = [
      { label: 'Saldo Awal', val: formatRp(summary.openingBalance), color: '#0f172a', bg: '#f5f8fc', border: '#dbe4f0' },
      { label: 'Total Pemasukan', val: formatRp(summary.income), color: '#047857', bg: '#ecfdf5', border: '#a7f3d0' },
      { label: 'Total Pengeluaran', val: formatRp(summary.expense), color: '#be123c', bg: '#fff1f2', border: '#fecdd3' },
      { label: 'Saldo Akhir', val: formatRp(summary.closingBalance), color: '#1e3a8a', bg: '#eff6ff', border: '#bfdbfe' }
    ];

    kpis.forEach((k, idx) => {
      const cx = M + idx * (cardW + cardGap);
      drawRect(cx, y, cardW, 50, k.bg, k.border);
      drawText(k.label, cx + 9, y - 16, 7.8, false, '#475569');
      drawText(k.val, cx + 9, y - 35, 10.5, true, k.color);
    });
    y -= 62;

    const netLabel = summary.netCashflow >= 0 ? 'Surplus' : 'Defisit';
    const netColor = summary.netCashflow >= 0 ? '#047857' : '#be123c';
    drawRect(M, y, CW, 24, '#f8fafc', '#e2e8f0');
    drawText(`Arus Kas Bersih (${netLabel}):`, M + 10, y - 15.5, 8.5, true, '#475569');
    drawText(formatRp(summary.netCashflow, { signed: true }), M + 145, y - 15.5, 9, true, netColor);
    drawText('Penyesuaian Saldo:', M + 290, y - 15.5, 8.5, true, '#475569');
    drawText(formatRp(summary.adjustment, { signed: true }), M + CW - 10, y - 15.5, 9, true, '#6366f1', 'right');
    y -= 38;

    drawText('RINGKASAN PENGELUARAN PER KATEGORI', M, y, 8.5, true, '#1d4ed8');
    y -= 10;
    if (summary.expenseBreakdown.length === 0) {
      drawRect(M, y, CW, 26, '#f8fafc', '#e2e8f0');
      drawText('Belum ada pengeluaran pada bulan ini.', M + 12, y - 16, 9, false, '#64748b');
      y -= 38;
    } else {
      const topCats = summary.expenseBreakdown.slice(0, 7);
      for (const item of topCats) {
        drawText(truncateStr(item.name, 26), M + 2, y - 11, 8.5, false, '#0f172a');
        const barX = M + 145;
        const barW = 195;
        drawRect(barX, y - 4, barW, 8, '#ebf1f9');
        const fillW = Math.max(3, (item.percent / 100) * barW);
        drawRect(barX, y - 4, fillW, 8, item.color || '#2563eb');
        drawText(`${item.percent.toFixed(1)}%`, M + 382, y - 11, 8, false, '#475569', 'right');
        drawText(formatRp(item.total), M + CW - 2, y - 11, 8.5, true, '#0f172a', 'right');
        y -= 17;
      }
      y -= 14;
    }

    if (y < 140) newPage(false);
    drawText(`DETAIL TRANSAKSI (${summary.transactionCount} CATATAN)`, M, y, 8.5, true, '#1d4ed8');
    y -= 10;
    drawTxTableHeader();

    const sortedTxs = summary.transactions.slice().sort((a, b) => a.date.localeCompare(b.date));
    if (sortedTxs.length === 0) {
      drawRect(M, y, CW, 26, '#f8fafc', '#e2e8f0');
      drawText('Belum ada transaksi tercatat untuk periode ini.', M + 12, y - 16.5, 9, false, '#64748b');
      y -= 26;
    } else {
      sortedTxs.forEach((tx, idx) => {
        if (y < 64) {
          newPage(false);
          drawText(`Detail Transaksi (Lanjutan) - ${summary.label}`, M, y, 9.5, true, '#1e3a8a');
          y -= 14;
          drawTxTableHeader();
        }
        const rowH = 19;
        const bg = idx % 2 === 1 ? '#f5f8fc' : '#ffffff';
        drawRect(M, y, CW, rowH, bg, '#e8eef7');

        const catName = truncateStr(getCategoryName(catMap, tx), 20);
        const noteStr = truncateStr(tx.note || '-', 31);
        const amtColor = tx.type === 'income' ? '#047857' : (tx.type === 'expense' ? '#be123c' : '#6366f1');
        const amtText = tx.type === 'income'
          ? `+${formatRp(tx.amount)}`
          : (tx.type === 'expense' ? `-${formatRp(Math.abs(tx.amount))}` : formatRp(tx.amount, { signed: true }));

        drawText(formatShortDate(tx.date), M + 8, y - 12.5, 8, false, '#475569');
        drawText(getTypeLabel(tx.type) === 'Penyesuaian Saldo' ? 'Penyesuaian' : getTypeLabel(tx.type), M + 80, y - 12.5, 8, false, '#475569');
        drawText(catName, M + 148, y - 12.5, 8, true, '#0f172a');
        drawText(noteStr, M + 258, y - 12.5, 8, false, '#475569');
        drawText(amtText, M + CW - 8, y - 12.5, 8, true, amtColor, 'right');

        y -= rowH;
      });
    }

    pages.push(cmds.join('\n'));

    const totalPages = pages.length;
    for (let i = 0; i < totalPages; i++) {
      pages[i] += `\nBT /F1 7.5 Tf ${rgb('#6e7f96')} rg 1 0 0 1 ${M} 22 Tm (KasPribadi - Catatan Keuangan Pribadi Offline) Tj ET`;
      const pLabel = `Halaman ${i + 1} dari ${totalPages}`;
      const pEst = pLabel.length * 7.5 * 0.49;
      pages[i] += `\nBT /F1 7.5 Tf ${rgb('#6e7f96')} rg 1 0 0 1 ${(W - M - pEst).toFixed(2)} 22 Tm (${pdfTextEscape(pLabel)}) Tj ET`;
    }

    const objects = [];
    const addObj = (body) => {
      objects.push(body);
      return objects.length;
    };

    const catalogId = addObj('');
    const pagesId = addObj('');
    const fontRegId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    const fontBoldId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');

    const pageIds = [];
    for (const stream of pages) {
      const len = utf8Bytes(stream).length;
      const contentId = addObj(`<< /Length ${len} >>\nstream\n${stream}\nendstream`);
      const pageId = addObj(
        `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${W.toFixed(2)} ${H.toFixed(2)}] ` +
        `/Resources << /Font << /F1 ${fontRegId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${contentId} 0 R >>`
      );
      pageIds.push(pageId);
    }

    objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
    objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map(id => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;

    const chunks = ['%PDF-1.4\n'];
    const offsets = [0];
    let pos = utf8Bytes(chunks[0]).length;

    for (let i = 0; i < objects.length; i++) {
      offsets.push(pos);
      const entry = `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
      chunks.push(entry);
      pos += utf8Bytes(entry).length;
    }

    const xrefStart = pos;
    let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= objects.length; i++) {
      xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }
    chunks.push(xref);
    chunks.push(`trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefStart}\n%%EOF`);

    return new Blob(chunks, { type: 'application/pdf' });
  }

  function exportPDF(summary, categories) {
    const blob = buildPDFBlob(summary, categories);
    const filename = `KasPribadi_${summary.monthKey}.pdf`;
    triggerDownload(blob, filename);
    return filename;
  }

  function exportJSON(allData) {
    const payload = {
      app: 'KasPribadi',
      version: 1,
      exportedAt: new Date().toISOString(),
      settings: allData.settings,
      categories: allData.categories,
      transactions: allData.transactions
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const stamp = global.KasUtils.getTodayISO();
    const filename = `KasPribadi_Backup_${stamp}.json`;
    triggerDownload(blob, filename);
    return filename;
  }

  global.KasExporters = {
    buildCSVContent,
    buildXLSXBlob,
    buildPDFBlob,
    exportCSV,
    exportXLSX,
    exportPDF,
    exportJSON
  };
})(typeof window !== 'undefined' ? window : globalThis);
