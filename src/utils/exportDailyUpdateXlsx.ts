import ExcelJS from 'exceljs';
import type { DailyUpdateTemplateData } from '../types/dailyUpdate';

const THIN_BLACK_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FF000000' } },
  left: { style: 'thin', color: { argb: 'FF000000' } },
  bottom: { style: 'thin', color: { argb: 'FF000000' } },
  right: { style: 'thin', color: { argb: 'FF000000' } },
};

function solidFill(argb: string): ExcelJS.Fill {
  return {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb },
  };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeCsvCell(text: string): string {
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export async function downloadDailyUpdateXlsx(data: DailyUpdateTemplateData): Promise<string> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'PrashnaPatra';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Daily Class Updates', {
    views: [{ showGridLines: true }],
  });

  sheet.columns = [
    { width: 13 },
    { width: 18 },
    { width: 30 },
    { width: 38 },
    { width: 34 },
  ];

  // Row 1: Class VII ROSE (Merged A1:E1, #C5E0B4)
  sheet.mergeCells('A1:E1');
  const r1 = sheet.getRow(1);
  r1.height = 28;
  r1.getCell(1).value = data.classTitle.trim() || 'Class VII ROSE';
  for (let c = 1; c <= 5; c++) {
    const cell = r1.getCell(c);
    cell.fill = solidFill('FFC5E0B4');
    cell.border = THIN_BLACK_BORDER;
    cell.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FF000000' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
  }

  // Row 2: Daily Class Updates (Merged A2:E2, #B4C6E7)
  sheet.mergeCells('A2:E2');
  const r2 = sheet.getRow(2);
  r2.height = 25;
  r2.getCell(1).value = data.sheetTitle.trim() || 'Daily Class Updates';
  for (let c = 1; c <= 5; c++) {
    const cell = r2.getCell(c);
    cell.fill = solidFill('FFB4C6E7');
    cell.border = THIN_BLACK_BORDER;
    cell.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FF000000' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
  }

  // Row 3: Date : DD/MM/YYYY (Merged A3:E3, #FCE4D6)
  sheet.mergeCells('A3:E3');
  const r3 = sheet.getRow(3);
  r3.height = 22;
  r3.getCell(1).value = `Date : ${data.dateFormatted}`;
  for (let c = 1; c <= 5; c++) {
    const cell = r3.getCell(c);
    cell.fill = solidFill('FFFCE4D6');
    cell.border = THIN_BLACK_BORDER;
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF000000' } };
    cell.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
  }

  // Row 4: Day : Monday (Merged A4:E4, #FCE4D6)
  sheet.mergeCells('A4:E4');
  const r4 = sheet.getRow(4);
  r4.height = 22;
  r4.getCell(1).value = `Day : ${data.dayLabel}`;
  for (let c = 1; c <= 5; c++) {
    const cell = r4.getCell(c);
    cell.fill = solidFill('FFFCE4D6');
    cell.border = THIN_BLACK_BORDER;
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF000000' } };
    cell.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
  }

  // Row 5: Column Headers A5:E5 (#F8CBAD)
  const headers = ['Lectures', 'SUBJECT', 'TOPIC', 'CLASSWORK/ACTIVITIES', 'PRACTICE WORK'];
  const r5 = sheet.getRow(5);
  r5.height = 26;
  headers.forEach((h, idx) => {
    const cell = r5.getCell(idx + 1);
    cell.value = h;
    cell.fill = solidFill('FFF8CBAD');
    cell.border = THIN_BLACK_BORDER;
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF000000' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  });

  // Rows 6 to 13: Lectures 1 to 8
  data.rows.forEach((row, index) => {
    const excelRow = sheet.getRow(6 + index);
    excelRow.height = 28;

    const c1 = excelRow.getCell(1);
    c1.value = row.lecture;
    c1.alignment = { horizontal: 'center', vertical: 'middle' };
    c1.font = { name: 'Calibri', size: 11, bold: false, color: { argb: 'FF000000' } };

    const c2 = excelRow.getCell(2);
    c2.value = row.subject;
    c2.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    c2.font = { name: 'Calibri', size: 11, bold: false, color: { argb: 'FF000000' } };

    const c3 = excelRow.getCell(3);
    c3.value = row.topic || '';
    c3.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
    c3.font = { name: 'Calibri', size: 11, color: { argb: 'FF000000' } };

    const c4 = excelRow.getCell(4);
    c4.value = row.classwork || '';
    c4.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
    c4.font = { name: 'Calibri', size: 11, color: { argb: 'FF000000' } };

    const c5 = excelRow.getCell(5);
    c5.value = row.practiceWork || '';
    c5.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
    c5.font = { name: 'Calibri', size: 11, color: { argb: 'FF000000' } };

    for (let c = 1; c <= 5; c++) {
      const cell = excelRow.getCell(c);
      cell.fill = solidFill('FFFFFFFF');
      cell.border = THIN_BLACK_BORDER;
    }
  });

  // Row 14 (immediately below Lecture 8): 🌟 Rose Rockstar (A14:B14 #FFF2CC, C14:E14 warm cream)
  if (data.showRoseRockstar !== false) {
    const starRowNumber = 6 + data.rows.length;
    sheet.mergeCells(`A${starRowNumber}:B${starRowNumber}`);
    sheet.mergeCells(`C${starRowNumber}:E${starRowNumber}`);
    const starRow = sheet.getRow(starRowNumber);
    starRow.height = 28;

    const starName = (data.roseRockstar || '').trim() || '—';
    starRow.getCell(1).value = '🌟 Rose Rockstar';
    starRow.getCell(3).value = starName;

    for (let c = 1; c <= 2; c++) {
      const cell = starRow.getCell(c);
      cell.fill = solidFill('FFFFF2CC');
      cell.border = THIN_BLACK_BORDER;
      cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF000000' } };
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    }

    for (let c = 3; c <= 5; c++) {
      const cell = starRow.getCell(c);
      cell.fill = solidFill('FFFFFCF2');
      cell.border = THIN_BLACK_BORDER;
      cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF000000' } };
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    }
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });

  const safeClass = (data.classTitle || 'Class_VII_ROSE').replace(/[^a-zA-Z0-9]+/g, '_');
  const safeDate = data.dateFormatted.replace(/\//g, '-');
  const filename = `Daily_Class_Updates_${safeClass}_${safeDate}.xlsx`;

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);

  return filename;
}

export function downloadDailyUpdateCsv(data: DailyUpdateTemplateData): string {
  const lines: string[] = [
    [data.classTitle, '', '', '', ''].map(escapeCsvCell).join(','),
    [data.sheetTitle, '', '', '', ''].map(escapeCsvCell).join(','),
    [`Date : ${data.dateFormatted}`, '', '', '', ''].map(escapeCsvCell).join(','),
    [`Day : ${data.dayLabel}`, '', '', '', ''].map(escapeCsvCell).join(','),
    ['Lectures', 'SUBJECT', 'TOPIC', 'CLASSWORK/ACTIVITIES', 'PRACTICE WORK']
      .map(escapeCsvCell)
      .join(','),
  ];

  for (const r of data.rows) {
    lines.push(
      [String(r.lecture), r.subject, r.topic, r.classwork, r.practiceWork]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  if (data.showRoseRockstar !== false) {
    const starName = (data.roseRockstar || '').trim() || '—';
    lines.push(['🌟 Rose Rockstar', '', starName, '', ''].map(escapeCsvCell).join(','));
  }

  const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const safeClass = (data.classTitle || 'Class_VII_ROSE').replace(/[^a-zA-Z0-9]+/g, '_');
  const safeDate = data.dateFormatted.replace(/\//g, '-');
  const filename = `Daily_Class_Updates_${safeClass}_${safeDate}.csv`;

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);

  return filename;
}

export async function copyDailyUpdateForGoogleSheets(data: DailyUpdateTemplateData): Promise<void> {
  const cellBorder = 'border:1px solid #000000;padding:6px 10px;font-family:Calibri,Arial,sans-serif;font-size:11pt;color:#000000;';

  const html = `
<table style="border-collapse:collapse;width:100%;color:#000000;">
  <tr>
    <td colspan="5" style="${cellBorder}background-color:#C5E0B4;font-weight:bold;text-align:center;font-size:13pt;">${escapeHtml(data.classTitle)}</td>
  </tr>
  <tr>
    <td colspan="5" style="${cellBorder}background-color:#B4C6E7;font-weight:bold;text-align:center;font-size:12pt;">${escapeHtml(data.sheetTitle)}</td>
  </tr>
  <tr>
    <td colspan="5" style="${cellBorder}background-color:#FCE4D6;font-weight:bold;text-align:left;">Date : ${escapeHtml(data.dateFormatted)}</td>
  </tr>
  <tr>
    <td colspan="5" style="${cellBorder}background-color:#FCE4D6;font-weight:bold;text-align:left;">Day : ${escapeHtml(data.dayLabel)}</td>
  </tr>
  <tr>
    <th style="${cellBorder}background-color:#F8CBAD;font-weight:bold;text-align:center;">Lectures</th>
    <th style="${cellBorder}background-color:#F8CBAD;font-weight:bold;text-align:center;">SUBJECT</th>
    <th style="${cellBorder}background-color:#F8CBAD;font-weight:bold;text-align:center;">TOPIC</th>
    <th style="${cellBorder}background-color:#F8CBAD;font-weight:bold;text-align:center;">CLASSWORK/ACTIVITIES</th>
    <th style="${cellBorder}background-color:#F8CBAD;font-weight:bold;text-align:center;">PRACTICE WORK</th>
  </tr>
  ${data.rows
    .map(
      (r) => `<tr>
    <td style="${cellBorder}background-color:#FFFFFF;text-align:center;">${r.lecture}</td>
    <td style="${cellBorder}background-color:#FFFFFF;text-align:center;">${escapeHtml(r.subject)}</td>
    <td style="${cellBorder}background-color:#FFFFFF;text-align:left;">${escapeHtml(r.topic)}</td>
    <td style="${cellBorder}background-color:#FFFFFF;text-align:left;">${escapeHtml(r.classwork)}</td>
    <td style="${cellBorder}background-color:#FFFFFF;text-align:left;">${escapeHtml(r.practiceWork)}</td>
  </tr>`
    )
    .join('\n')}
  ${
    data.showRoseRockstar !== false
      ? `<tr>
    <td colspan="2" style="${cellBorder}background-color:#FFF2CC;font-weight:bold;text-align:center;">🌟 Rose Rockstar</td>
    <td colspan="3" style="${cellBorder}background-color:#FFFCF2;font-weight:bold;text-align:center;">${escapeHtml((data.roseRockstar || '').trim() || '—')}</td>
  </tr>`
      : ''
  }
</table>`.trim();

  const tsvLines = [
    data.classTitle,
    data.sheetTitle,
    `Date : ${data.dateFormatted}`,
    `Day : ${data.dayLabel}`,
    ['Lectures', 'SUBJECT', 'TOPIC', 'CLASSWORK/ACTIVITIES', 'PRACTICE WORK'].join('\t'),
    ...data.rows.map((r) =>
      [String(r.lecture), r.subject, r.topic, r.classwork, r.practiceWork].join('\t')
    ),
    ...(data.showRoseRockstar !== false
      ? [['🌟 Rose Rockstar', '', (data.roseRockstar || '').trim() || '—', '', ''].join('\t')]
      : []),
  ];
  const plain = tsvLines.join('\n');

  if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
    const item = new ClipboardItem({
      'text/html': new Blob([html], { type: 'text/html' }),
      'text/plain': new Blob([plain], { type: 'text/plain' }),
    });
    await navigator.clipboard.write([item]);
    return;
  }

  await navigator.clipboard.writeText(plain);
}
