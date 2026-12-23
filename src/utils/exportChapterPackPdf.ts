import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import type { ExamPaperState, ExamQuestion, SectionId } from '../types/exam';
import type { LessonPlanState } from '../types/lessonPlan';
import { calculateBloomsBreakdown } from './bloomsTaxonomy';
import { calculateTotalMarks } from './paperGenerator';
import type { SchoolBranding } from './schoolBranding';

function esc(str: string | undefined): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderWatermarkHtml(branding: SchoolBranding): string {
  if (!branding.watermarkEnabled || !branding.watermarkText.trim()) return '';
  return `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;overflow:hidden;z-index:0;">
    <div style="transform:rotate(-32deg);font-size:42px;font-weight:800;letter-spacing:0.14em;color:#0f172a;opacity:0.06;text-align:center;white-space:nowrap;text-transform:uppercase;">
      ${esc(branding.watermarkText)}
    </div>
  </div>`;
}

function renderLogoHtml(branding: SchoolBranding): string {
  if (!branding.logoDataUrl) return '';
  return `<div style="text-align:center;margin-bottom:8px;">
    <img src="${branding.logoDataUrl}" alt="School Logo" style="max-height:56px;max-width:120px;object-fit:contain;display:inline-block;" />
  </div>`;
}

function renderTableHtml(table?: ExamQuestion['tableData']): string {
  if (!table || !table.headers.length) return '';
  const head = table.headers
    .map(
      (h) =>
        `<th style="border:1px solid #334155;background:#f1f5f9;padding:4px 6px;text-align:left;font-size:10px;font-weight:700;">${esc(h)}</th>`
    )
    .join('');
  const body = table.rows
    .map(
      (r) =>
        `<tr>${r
          .map(
            (cell) =>
              `<td style="border:1px solid #334155;padding:4px 6px;font-size:10px;vertical-align:top;">${esc(cell)}</td>`
          )
          .join('')}</tr>`
    )
    .join('');
  return `<div style="margin:6px 0;">
    ${table.caption ? `<div style="font-size:10px;font-weight:700;text-align:center;margin-bottom:3px;">${esc(table.caption)}</div>` : ''}
    <table style="width:100%;border-collapse:collapse;"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>
  </div>`;
}

function renderDiagramHtml(svg?: string, caption?: string): string {
  if (!svg) return '';
  return `<div style="margin:8px 0;text-align:center;padding:6px;border:1px solid #e2e8f0;background:#ffffff;">
    <div style="display:inline-block;max-width:260px;">${svg}</div>
    ${caption ? `<div style="font-size:9.5px;color:#475569;margin-top:3px;font-style:italic;">${esc(caption)}</div>` : ''}
  </div>`;
}

function wrapA4Page(innerHtml: string, branding: SchoolBranding, footerText: string): string {
  return `<div class="cp-page" style="position:relative;width:794px;min-height:1122px;box-sizing:border-box;background:#ffffff;color:#0f172a;padding:46px 50px;font-family:Arial,Helvetica,sans-serif;display:flex;flex-direction:column;justify-content:space-between;">
    ${renderWatermarkHtml(branding)}
    <div style="position:relative;z-index:1;">${innerHtml}</div>
    <div style="position:relative;z-index:1;border-top:1px solid #cbd5e1;padding-top:8px;margin-top:20px;display:flex;justify-content:space-between;font-size:9.5px;color:#64748b;">
      <span>${esc(footerText)}</span>
      <span>PrashnPatra · Inspection Chapter Pack</span>
    </div>
  </div>`;
}

/**
 * Exports a unified, multi-page A4 PDF bundle combining:
 * 1. Cover Divider Page
 * 2. Visual Lesson Plan (Objectives, Pacing Periods, Diagrams, HOD Sign-off)
 * 3. Student Question Paper
 * 4. Teacher Answer Key & Bloom's Summary
 *
 * Uses an isolated offscreen iframe with strictly pure hex inline styles so html2canvas
 * never encounters Tailwind v4 oklch() color functions.
 */
export async function exportCompleteChapterPackPdf({
  paper,
  lessonPlan,
  branding,
  setBadge,
}: {
  paper: ExamPaperState;
  lessonPlan: LessonPlanState;
  branding: SchoolBranding;
  setBadge?: 'A' | 'B' | 'C';
}): Promise<string> {
  const totalMarks = calculateTotalMarks(paper.questions);
  const blooms = calculateBloomsBreakdown(paper.questions);
  const chapterName = lessonPlan.chapterTitle || paper.chapterFocus || paper.header.examTitle;
  const schoolName = paper.header.schoolName || lessonPlan.schoolName;
  const footerLabel = `${schoolName} · Class ${paper.header.classLevel} · ${chapterName}`;

  const pageHtmlList: string[] = [];

  // 1. COVER DIVIDER PAGE
  pageHtmlList.push(
    wrapA4Page(
      `<div style="min-height:920px;display:flex;flex-direction:column;justify-content:space-between;border:2px solid #141821;padding:42px 38px;box-sizing:border-box;">
        <div style="text-align:center;">
          ${renderLogoHtml(branding)}
          <div style="font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#8a6321;font-weight:700;margin-top:6px;">
            ${esc(paper.header.board)} · ACADEMIC SESSION ${esc(paper.header.academicSession)}
          </div>
          <div style="font-size:26px;font-weight:800;color:#141821;margin-top:10px;line-height:1.2;">
            ${esc(schoolName)}
          </div>
          ${paper.header.schoolSubtitle ? `<div style="font-size:12px;color:#475569;margin-top:4px;">${esc(paper.header.schoolSubtitle)}</div>` : ''}
        </div>

        <div style="text-align:center;border-top:2px solid #b8893a;border-bottom:2px solid #b8893a;padding:38px 18px;">
          <div style="font-size:12px;letter-spacing:0.2em;text-transform:uppercase;color:#525866;font-weight:700;">
            COMPLETE CHAPTER INSPECTION PACK
          </div>
          <div style="font-size:32px;font-weight:800;color:#141821;margin-top:14px;line-height:1.25;">
            ${esc(chapterName)}
          </div>
          <div style="font-size:14px;color:#334155;margin-top:14px;font-weight:600;">
            Class ${paper.header.classLevel} · ${esc(paper.header.customSubjectLabel || paper.header.subject.replace(/_/g, ' ').toUpperCase())}
          </div>
        </div>

        <div style="background:#f7f4ed;border:1px solid #cbd5e1;padding:22px 26px;font-size:12px;">
          <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.14em;color:#8a6321;font-weight:700;margin-bottom:10px;">
            Bundle Contents
          </div>
          <div style="line-height:1.95;color:#1e293b;">
            <div>✓ &nbsp;<strong>Section 1:</strong> Visual Lesson Plan (${lessonPlan.periods.length} Periods · HOD Approval Sheet)</div>
            <div>✓ &nbsp;<strong>Section 2:</strong> Student Question Paper (${paper.questions.length} Qs · ${totalMarks} Marks${setBadge ? ` · SET ${setBadge}` : ''})</div>
            <div>✓ &nbsp;<strong>Section 3:</strong> Teacher Answer Key, Marking Scheme &amp; Bloom&apos;s Taxonomy Audit</div>
          </div>
          <div style="margin-top:14px;padding-top:10px;border-top:1px solid #e2e8f0;display:flex;justify-content:space-between;font-size:11px;color:#475569;">
            <span>Prepared by: <strong>${esc(lessonPlan.teacherName || 'Subject Teacher')}</strong></span>
            <span>Date: <strong>${esc(paper.header.dateLabel)}</strong></span>
          </div>
        </div>
      </div>`,
      branding,
      footerLabel
    )
  );

  // 2. LESSON PLAN PAGES (2 periods per page after header)
  const lpChunks: Array<{ periods: typeof lessonPlan.periods; isFirst: boolean; isLast: boolean }> = [];
  const pAll = lessonPlan.periods || [];
  if (pAll.length === 0) {
    lpChunks.push({ periods: [], isFirst: true, isLast: true });
  } else {
    for (let i = 0; i < pAll.length; i += 2) {
      lpChunks.push({
        periods: pAll.slice(i, i + 2),
        isFirst: i === 0,
        isLast: i + 2 >= pAll.length,
      });
    }
  }

  lpChunks.forEach((chunk) => {
    const headerBlock = chunk.isFirst
      ? `<div style="border-bottom:2px solid #141821;padding-bottom:10px;margin-bottom:14px;">
          ${renderLogoHtml(branding)}
          <div style="font-size:10px;letter-spacing:0.14em;color:#8a6321;font-weight:700;text-transform:uppercase;">Section 1 · Visual Lesson Plan</div>
          <div style="font-size:20px;font-weight:800;color:#141821;margin-top:3px;">${esc(lessonPlan.chapterTitle)}</div>
          <div style="font-size:11px;color:#475569;margin-top:3px;">Class ${lessonPlan.classLevel} · ${esc(lessonPlan.board)} · ${pAll.length} Periods × ${lessonPlan.periodDuration} min · Teacher: ${esc(lessonPlan.teacherName)}</div>
        </div>
        <div style="background:#f8fafc;border:1px solid #cbd5e1;padding:10px 12px;margin-bottom:14px;font-size:10.5px;line-height:1.5;">
          <div style="font-weight:700;color:#141821;margin-bottom:4px;">Learning Objectives:</div>
          <ul style="margin:0;padding-left:16px;">${lessonPlan.learningObjectives.map((o) => `<li>${esc(o)}</li>`).join('')}</ul>
          <div style="font-weight:700;color:#141821;margin-top:6px;">Teaching Aids: <span style="font-weight:400;">${esc(lessonPlan.teachingAids.join(' · '))}</span></div>
        </div>`
      : `<div style="border-bottom:1px solid #cbd5e1;padding-bottom:6px;margin-bottom:12px;font-size:10.5px;font-weight:700;color:#475569;">Lesson Plan (contd.) — ${esc(lessonPlan.chapterTitle)}</div>`;

    const periodBlocks = chunk.periods
      .map(
        (per) => `<div style="border:1px solid #cbd5e1;border-left:4px solid #b8893a;padding:12px 14px;margin-bottom:14px;background:#ffffff;">
          <div style="display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid #e2e8f0;padding-bottom:5px;margin-bottom:8px;">
            <strong style="font-size:13px;color:#141821;">Period ${per.periodNumber}: ${esc(per.title)}</strong>
            <span style="font-size:10px;color:#64748b;">${per.durationMinutes} min · ${esc(per.method)}</span>
          </div>
          <div style="display:flex;gap:14px;font-size:10.5px;line-height:1.45;">
            <div style="flex:1;"><strong style="color:#334155;">Teacher Activities:</strong><ul style="margin:3px 0 0;padding-left:14px;">${per.teacherActivities.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></div>
            <div style="flex:1;"><strong style="color:#334155;">Student Activities:</strong><ul style="margin:3px 0 0;padding-left:14px;">${per.studentActivities.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></div>
          </div>
          ${per.visualBox?.lines?.length ? `<div style="margin-top:8px;padding:7px 10px;background:#f8fafc;border:1px dashed #94a3b8;font-size:10px;"><strong>${esc(per.visualBox.title)}:</strong> ${esc(per.visualBox.lines.join('  |  '))}</div>` : ''}
          ${renderDiagramHtml(per.diagramSvg, per.diagramCaption)}
          <div style="margin-top:8px;font-size:10px;color:#334155;">
            <strong>Check:</strong> ${esc(per.assessmentCheck)} &nbsp;|&nbsp; <strong>Homework:</strong> ${esc(per.homework)}
          </div>
        </div>`
      )
      .join('');

    const signBlock = chunk.isLast
      ? `<div style="margin-top:26px;padding-top:16px;border-top:1px solid #cbd5e1;display:flex;justify-content:space-between;text-align:center;font-size:10.5px;color:#334155;">
          <div style="width:28%;"><div style="height:28px;border-bottom:1px solid #64748b;"></div><div style="margin-top:4px;font-weight:700;">${esc(lessonPlan.teacherName)}</div><div>Subject Teacher</div></div>
          <div style="width:28%;"><div style="height:28px;border-bottom:1px solid #64748b;"></div><div style="margin-top:4px;font-weight:700;">${esc(lessonPlan.hodName)}</div><div>HOD / Coordinator</div></div>
          <div style="width:28%;"><div style="height:28px;border-bottom:1px solid #64748b;"></div><div style="margin-top:4px;font-weight:700;">Principal</div><div>Signature &amp; Seal</div></div>
        </div>`
      : '';

    pageHtmlList.push(wrapA4Page(headerBlock + periodBlocks + signBlock, branding, footerLabel));
  });

  // 3. STUDENT QUESTION PAPER (paginated cleanly ~8 questions per page)
  const sectionsOrder: SectionId[] = ['A', 'B', 'C', 'D'];
  const orderedQuestions: Array<{ q: ExamQuestion; num: number }> = [];
  let qCounter = 0;
  for (const sec of sectionsOrder) {
    for (const q of paper.questions.filter((item) => item.section === sec)) {
      qCounter += 1;
      orderedQuestions.push({ q, num: qCounter });
    }
  }

  const buildPaperPages = (isAnswerKey: boolean) => {
    const perPage = isAnswerKey ? 7 : 8;
    const totalSubPages = Math.max(1, Math.ceil(orderedQuestions.length / perPage));
    for (let pIdx = 0; pIdx < totalSubPages; pIdx++) {
      const slice = orderedQuestions.slice(pIdx * perPage, (pIdx + 1) * perPage);
      const header =
        pIdx === 0
          ? `<div style="position:relative;border:2px solid #0f172a;padding:12px 14px;margin-bottom:14px;text-align:center;">
              ${setBadge ? `<div style="position:absolute;top:10px;right:12px;border:1.5px solid #0f172a;padding:2px 8px;font-size:10px;font-weight:800;letter-spacing:0.08em;">SET ${setBadge}</div>` : ''}
              ${renderLogoHtml(branding)}
              <div style="font-size:10px;color:#475569;">${esc(paper.header.board)} · ${esc(paper.header.academicSession)} ${isAnswerKey ? '· TEACHER ANSWER KEY' : ''}</div>
              <div style="font-size:18px;font-weight:800;color:#0f172a;margin-top:2px;">${esc(schoolName)}</div>
              <div style="font-size:13px;font-weight:700;color:#1e293b;margin-top:2px;">${esc(paper.header.examTitle)}${isAnswerKey ? ' — Answer Key & Marking Scheme' : ''}</div>
              <div style="margin-top:8px;padding-top:6px;border-top:1px solid #cbd5e1;display:flex;justify-content:space-between;font-size:10.5px;font-weight:600;">
                <span>Class: ${paper.header.classLevel}</span>
                <span>Subject: ${esc(paper.header.customSubjectLabel || paper.header.subject.replace(/_/g, ' '))}</span>
                <span>Time: ${esc(paper.header.timeAllowed)}</span>
                <span>Max Marks: ${totalMarks}</span>
              </div>
            </div>
            ${
              isAnswerKey
                ? `<div style="margin-bottom:12px;padding:8px 10px;background:#f0fdf4;border:1px solid #86efac;font-size:10px;color:#14532d;display:flex;justify-content:space-between;">
                    <span><strong>Bloom&apos;s Taxonomy Balance:</strong> Foundation ${blooms.foundationPct}% · Application ${blooms.applicationPct}% · HOTS ${blooms.hotsPct}%</span>
                    <span><strong>Total: ${totalMarks} Marks</strong></span>
                  </div>`
                : ''
            }`
          : `<div style="border-bottom:1px solid #cbd5e1;padding-bottom:6px;margin-bottom:12px;font-size:10.5px;font-weight:700;color:#475569;">${isAnswerKey ? 'Answer Key' : 'Question Paper'}${setBadge ? ` (SET ${setBadge})` : ''} — contd.</div>`;

      const qBlocks = slice
        .map(({ q, num }) => {
          const opts =
            !isAnswerKey && q.options?.length
              ? `<div style="display:flex;flex-wrap:wrap;gap:4px 18px;margin-top:4px;font-size:11px;">${q.options
                  .map((o, oi) => `<div style="width:46%;">(${String.fromCharCode(97 + oi)}) ${esc(o)}</div>`)
                  .join('')}</div>`
              : '';
          const ans = isAnswerKey
            ? `<div style="margin-top:5px;padding:6px 9px;background:#f0fdf4;border:1px solid #bbf7d0;font-size:10.5px;color:#052e16;">
                <strong>Answer:</strong> ${esc(q.answer)}
                ${q.markingScheme?.length ? `<div style="margin-top:3px;font-size:9.5px;color:#166534;"><strong>Scheme:</strong> ${esc(q.markingScheme.join(' · '))}</div>` : ''}
                ${renderTableHtml(q.answerTableData)}
              </div>`
            : '';
          return `<div style="margin-bottom:12px;padding-bottom:8px;border-bottom:1px solid #f1f5f9;">
            <div style="display:flex;justify-content:space-between;gap:10px;font-size:11.5px;line-height:1.45;">
              <div style="flex:1;"><strong>Q${num}.</strong> <span style="font-size:9.5px;color:#64748b;">[Sec ${q.section}]</span> ${esc(q.text)}</div>
              <div style="font-weight:700;white-space:nowrap;">[${q.marks}]</div>
            </div>
            ${!isAnswerKey ? renderTableHtml(q.tableData) : ''}
            ${!isAnswerKey ? renderDiagramHtml(q.diagramSvg, q.diagramCaption) : ''}
            ${opts}
            ${!isAnswerKey && q.orText ? `<div style="margin-top:4px;font-size:11px;"><em>OR</em> ${esc(q.orText)}</div>` : ''}
            ${ans}
          </div>`;
        })
        .join('');

      pageHtmlList.push(wrapA4Page(header + qBlocks, branding, footerLabel));
    }
  };

  buildPaperPages(false);
  buildPaperPages(true);

  // Render inside isolated iframe with NO Tailwind v4 oklch() stylesheets
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.left = '-14000px';
  iframe.style.top = '0';
  iframe.style.width = '840px';
  iframe.style.height = '1200px';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  try {
    const doc = iframe.contentDocument;
    if (!doc) throw new Error('Unable to initialize PDF rendering frame.');
    doc.open();
    doc.write(`<!doctype html><html><head><meta charset="utf-8" /><style>body{margin:0;padding:0;background:#ffffff;}</style></head><body>${pageHtmlList.join('')}</body></html>`);
    doc.close();

    // Give images (school logo) a brief tick to decode
    await new Promise((r) => setTimeout(r, 120));

    const pages = Array.from(doc.querySelectorAll('.cp-page')) as HTMLElement[];
    const pdf = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();

    for (let i = 0; i < pages.length; i++) {
      const node = pages[i];
      const canvas = await html2canvas(node, {
        scale: 2,
        backgroundColor: '#ffffff',
        useCORS: true,
        logging: false,
      });
      const imgData = canvas.toDataURL('image/jpeg', 0.92);
      if (i > 0) pdf.addPage();
      const renderH = Math.min(pageH, (canvas.height * pageW) / canvas.width);
      pdf.addImage(imgData, 'JPEG', 0, 0, pageW, renderH);
    }

    const slug = chapterName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 36);
    const filename = `Complete_Chapter_Pack_${slug || 'chapter'}.pdf`;
    pdf.save(filename);
    return filename;
  } finally {
    document.body.removeChild(iframe);
  }
}
