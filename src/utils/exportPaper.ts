import { getBoardSectionMetadata } from '../data/boards';
import { getLocalizedLabel, getPrimaryPaperLocale, PAPER_STRINGS } from '../data/localization';
import type { ExamPaperState, QuestionTableData, SectionId } from '../types/exam';
import { calculateTotalMarks } from './paperGenerator';

function formatTablePlain(table: QuestionTableData): string[] {
  const lines: string[] = [];
  if (table.caption) lines.push(`   [${table.caption}]`);
  lines.push(`   | ${table.headers.join(' | ')} |`);
  for (const row of table.rows) {
    lines.push(`   | ${row.map((c) => c.replace(/\n/g, ' / ')).join(' | ')} |`);
  }
  return lines;
}

export function buildFormattedPaperText(
  paper: ExamPaperState,
  includeAnswerKey: boolean
): string {
  const { language, secondaryLanguage, header, questions } = paper;
  const primaryStrings = PAPER_STRINGS[getPrimaryPaperLocale(language)];
  const totalMarks = calculateTotalMarks(questions);
  const boardName = header.board === 'Custom' ? header.customBoardName || 'School Board' : header.board;
  const subjectText =
    header.customSubjectLabel.trim() ||
    getLocalizedLabel(language, secondaryLanguage, (s) => s.subjectNames[header.subject]);

  const lines: string[] = [];
  lines.push(header.schoolName.toUpperCase());
  if (header.schoolSubtitle) lines.push(header.schoolSubtitle);
  lines.push(`${header.examTitle} (${header.academicSession})`.trim());
  lines.push(`${boardName} | ${getLocalizedLabel(language, secondaryLanguage, (s) => s.formatClass(header.classLevel))} | ${getLocalizedLabel(language, secondaryLanguage, (s) => s.subjectLabel)}: ${subjectText}`);
  lines.push(`${getLocalizedLabel(language, secondaryLanguage, (s) => s.timeLabel)}: ${header.timeAllowed} | ${getLocalizedLabel(language, secondaryLanguage, (s) => s.maxMarksLabel)}: ${totalMarks}`);
  lines.push(includeAnswerKey ? primaryStrings.teacherCopyLabel : primaryStrings.studentCopyLabel);
  lines.push('—'.repeat(60));

  const sections: SectionId[] = ['A', 'B', 'C', 'D'];
  const boardSec = getBoardSectionMetadata(header.board, header.classLevel);
  let qNum = 1;

  for (const sec of sections) {
    const secQs = questions.filter((q) => q.section === sec);
    if (secQs.length === 0) continue;
    const secTotal = secQs.reduce((sum, q) => sum + q.marks, 0);
    const secTitle =
      language === 'bilingual'
        ? `${boardSec.titles[sec]} / ${PAPER_STRINGS[secondaryLanguage].sectionTitles[sec]}`
        : language === 'en'
          ? boardSec.titles[sec]
          : primaryStrings.sectionTitles[sec];
    lines.push('');
    lines.push(`${secTitle}  [${secTotal} ${primaryStrings.marksUnit}]`);
    lines.push(language === 'en' || language === 'bilingual' ? boardSec.subtitles[sec] : primaryStrings.sectionSubtitles[sec]);

    for (const q of secQs) {
      lines.push('');
      lines.push(`${primaryStrings.questionPrefix}${qNum}. ${q.text}  [${q.marks}]`);
      if (language === 'bilingual' && q.textSecondary) {
        lines.push(`   ${q.textSecondary}`);
      }
      if (q.tableData) {
        lines.push(...formatTablePlain(q.tableData));
      }
      if (q.options && q.options.length > 0) {
        const labels = primaryStrings.optionLabels;
        lines.push(
          `   ${q.options
            .map((opt, idx) => {
              const secOpt = language === 'bilingual' && q.optionsSecondary?.[idx] ? ` / ${q.optionsSecondary[idx]}` : '';
              return `(${labels[idx] || idx + 1}) ${opt}${secOpt}`;
            })
            .join('    ')}`
        );
      }
      if (q.orText) {
        lines.push(`   — ${getLocalizedLabel(language, secondaryLanguage, (s) => s.orWord)} —`);
        lines.push(`   ${q.orText}`);
        if (language === 'bilingual' && q.orTextSecondary) {
          lines.push(`   ${q.orTextSecondary}`);
        }
        if (q.orTableData) {
          lines.push(...formatTablePlain(q.orTableData));
        }
      }
      if (includeAnswerKey) {
        lines.push(`   ${primaryStrings.answerLabel}: ${q.answer}`);
        if (q.answerTableData) {
          lines.push(...formatTablePlain(q.answerTableData));
        }
        if (q.orAnswer) {
          lines.push(`   (${primaryStrings.orWord}) ${primaryStrings.answerLabel}: ${q.orAnswer}`);
        }
        if (q.markingScheme && q.markingScheme.length > 0) {
          lines.push(`   ${primaryStrings.markingSchemeLabel}: ${q.markingScheme.join(' | ')}`);
        }
      }
      qNum += 1;
    }
  }

  lines.push('');
  lines.push(primaryStrings.bestOfLuck);
  return lines.join('\n');
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderHtmlTable(table: QuestionTableData): string {
  let html = `<div style="margin: 8px 0 8px 18px;">`;
  if (table.caption) {
    html += `<div style="font-size: 12px; font-weight: bold; text-align: center; margin-bottom: 4px;">${escapeHtml(table.caption)}</div>`;
  }
  html += `<table style="width: 100%; border-collapse: collapse; font-size: 12px; font-family: Arial, sans-serif;">`;
  html += `<thead><tr>`;
  for (const h of table.headers) {
    html += `<th style="border: 1px solid #334155; background: #f8fafc; padding: 4px 6px; text-align: left;">${escapeHtml(h)}</th>`;
  }
  html += `</tr></thead><tbody>`;
  for (const row of table.rows) {
    html += `<tr>`;
    for (const cell of row) {
      html += `<td style="border: 1px solid #334155; padding: 4px 6px; vertical-align: top; white-space: pre-line;">${escapeHtml(cell)}</td>`;
    }
    html += `</tr>`;
  }
  html += `</tbody></table></div>`;
  return html;
}

export function buildFormattedPaperHtml(
  paper: ExamPaperState,
  includeAnswerKey: boolean
): string {
  const { language, secondaryLanguage, header, questions } = paper;
  const primaryStrings = PAPER_STRINGS[getPrimaryPaperLocale(language)];
  const totalMarks = calculateTotalMarks(questions);
  const boardName = header.board === 'Custom' ? header.customBoardName || 'School Board' : header.board;
  const subjectText =
    header.customSubjectLabel.trim() ||
    getLocalizedLabel(language, secondaryLanguage, (s) => s.subjectNames[header.subject]);

  let html = `<div style="font-family: Georgia, 'Noto Serif Devanagari', serif; color: #1e293b; max-width: 780px; line-height: 1.55;">`;
  html += `<div style="text-align: center; border-bottom: 2px solid #1e293b; padding-bottom: 8px; margin-bottom: 12px;">`;
  html += `<h1 style="margin: 0; font-size: 20px;">${escapeHtml(header.schoolName)}</h1>`;
  if (header.schoolSubtitle) {
    html += `<p style="margin: 2px 0; font-size: 12px; color: #475569;">${escapeHtml(header.schoolSubtitle)}</p>`;
  }
  html += `<p style="margin: 4px 0 0; font-size: 15px; font-weight: bold;">${escapeHtml(header.examTitle)} (${escapeHtml(header.academicSession)})</p>`;
  html += `<table style="width: 100%; margin-top: 8px; font-size: 13px; border-collapse: collapse;"><tr>`;
  html += `<td style="text-align: left;"><strong>${escapeHtml(boardName)}</strong> · ${escapeHtml(getLocalizedLabel(language, secondaryLanguage, (s) => s.formatClass(header.classLevel)))}</td>`;
  html += `<td style="text-align: center;"><strong>${escapeHtml(primaryStrings.subjectLabel)}:</strong> ${escapeHtml(subjectText)}</td>`;
  html += `<td style="text-align: right;"><strong>${escapeHtml(primaryStrings.timeLabel)}:</strong> ${escapeHtml(header.timeAllowed)} | <strong>${escapeHtml(primaryStrings.maxMarksLabel)}:</strong> ${totalMarks}</td>`;
  html += `</tr></table></div>`;

  const sections: SectionId[] = ['A', 'B', 'C', 'D'];
  const boardSec = getBoardSectionMetadata(header.board, header.classLevel);
  let qNum = 1;
  for (const sec of sections) {
    const secQs = questions.filter((q) => q.section === sec);
    if (secQs.length === 0) continue;
    const secTotal = secQs.reduce((sum, q) => sum + q.marks, 0);
    const secTitle =
      language === 'bilingual'
        ? `${boardSec.titles[sec]} / ${PAPER_STRINGS[secondaryLanguage].sectionTitles[sec]}`
        : language === 'en'
          ? boardSec.titles[sec]
          : primaryStrings.sectionTitles[sec];
    html += `<h2 style="font-size: 14px; border-bottom: 1px solid #cbd5e1; padding-bottom: 3px; margin-top: 16px;">${escapeHtml(secTitle)} <span style="float: right;">[${secTotal} ${escapeHtml(primaryStrings.marksUnit)}]</span></h2>`;
    for (const q of secQs) {
      html += `<div style="margin: 8px 0;">`;
      html += `<p style="margin: 0; white-space: pre-line;"><strong>${escapeHtml(primaryStrings.questionPrefix)}${qNum}.</strong> ${escapeHtml(q.text)} <span style="float: right; font-weight: bold;">[${q.marks}]</span></p>`;
      if (language === 'bilingual' && q.textSecondary) {
        html += `<p style="margin: 2px 0 0 18px; color: #334155;">${escapeHtml(q.textSecondary)}</p>`;
      }
      if (q.tableData) {
        html += renderHtmlTable(q.tableData);
      }
      if (q.options && q.options.length > 0) {
        html += `<p style="margin: 4px 0 0 18px;">${q.options
          .map((opt, idx) => `(${primaryStrings.optionLabels[idx] || idx + 1}) ${escapeHtml(opt)}`)
          .join('&nbsp;&nbsp;&nbsp;&nbsp;')}</p>`;
      }
      if (q.orText) {
        html += `<p style="margin: 4px 0; text-align: center; font-weight: bold; font-size: 12px;">— ${escapeHtml(getLocalizedLabel(language, secondaryLanguage, (s) => s.orWord))} —</p>`;
        html += `<p style="margin: 0 0 0 18px; white-space: pre-line;">${escapeHtml(q.orText)}</p>`;
        if (q.orTableData) {
          html += renderHtmlTable(q.orTableData);
        }
      }
      if (includeAnswerKey) {
        html += `<div style="margin: 4px 0 0 18px; color: #065f46; background: #f0fdf4; padding: 6px 8px; border-radius: 4px;">`;
        html += `<p style="margin: 0; white-space: pre-line;"><strong>${escapeHtml(primaryStrings.answerLabel)}:</strong> ${escapeHtml(q.answer)}</p>`;
        if (q.answerTableData) {
          html += renderHtmlTable(q.answerTableData);
        }
        html += `</div>`;
      }
      html += `</div>`;
      qNum += 1;
    }
  }
  html += `<p style="text-align: center; margin-top: 20px; font-weight: bold;">${escapeHtml(primaryStrings.bestOfLuck)}</p></div>`;
  return html;
}

export async function copyFormattedPaperToClipboard(
  paper: ExamPaperState,
  includeAnswerKey: boolean
): Promise<void> {
  const plain = buildFormattedPaperText(paper, includeAnswerKey);
  const html = buildFormattedPaperHtml(paper, includeAnswerKey);

  if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([plain], { type: 'text/plain' }),
        }),
      ]);
      return;
    } catch {
      // Fallback to writeText below
    }
  }

  await navigator.clipboard.writeText(plain);
}

export function downloadFormattedPaperDoc(
  paper: ExamPaperState,
  includeAnswerKey: boolean
): string {
  const bodyHtml = buildFormattedPaperHtml(paper, includeAnswerKey);
  const fullHtml = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(paper.header.examTitle || 'PrashnPatra Exam Paper')}</title>
</head>
<body style="margin: 24px;">
${bodyHtml}
</body>
</html>`;

  const blob = new Blob(['\ufeff', fullHtml], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slug = (paper.header.subject || 'exam-paper')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
  const filename = `prashnapatra-class-${paper.header.classLevel}-${slug}${
    includeAnswerKey ? '-answer-key' : ''
  }.doc`;
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return filename;
}
