import React, { useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { Download, Loader2, Sparkles } from 'lucide-react';
import type { AISettings } from '../types/exam';
import type { SchoolBranding } from '../utils/schoolBranding';
import {
  formatSchoolNotice,
  type FormattedSchoolNotice,
  type NoticeLanguage,
} from '../utils/v3Tools';

interface SchoolNoticeMakerProps {
  schoolName: string;
  dateFormatted: string;
  schoolBranding?: SchoolBranding;
  aiSettings: AISettings;
  onShowToast: (msg: string, tone?: 'neutral' | 'success' | 'error') => void;
}

export const SchoolNoticeMaker: React.FC<SchoolNoticeMakerProps> = ({
  schoolName,
  dateFormatted,
  schoolBranding,
  aiSettings,
  onShowToast,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [rawNote, setRawNote] = useState(
    'PTM this Saturday at 9:00 AM. Kindly bring the signed report card and school diary.'
  );
  const [language, setLanguage] = useState<NoticeLanguage>('bilingual_mr');
  const [signOffRole, setSignOffRole] = useState<'Principal' | 'Class Teacher'>('Class Teacher');
  const [generating, setGenerating] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [notice, setNotice] = useState<FormattedSchoolNotice>({
    title: 'IMPORTANT SCHOOL NOTICE / CIRCULAR',
    titleSecondary: 'महत्वाची शालेय सूचना / परिपत्रक',
    refNo: `CIR/${new Date().getFullYear()}/101`,
    dateLabel: dateFormatted,
    body: 'Dear Parents,\n\nThis is to kindly inform you that a Parent-Teacher Meeting (PTM) is scheduled this Saturday at 9:00 AM. Kindly bring the signed report card and school diary.',
    bodySecondary:
      'प्रिय पालकहो,\n\nआपणास कळविण्यात येते की या शनिवारी सकाळी ९:०० वाजता पालक-शिक्षक सभा (PTM) आयोजित करण्यात आली आहे. कृपया स्वाक्षरी केलेले प्रगतीपत्रक व शालेय दैनंदिनी सोबत आणावी.',
    signOff: 'Class Teacher',
    signOffSecondary: 'वर्गशिक्षक',
    usedOfflineFallback: true,
  });

  const handleFormat = async () => {
    if (!rawNote.trim()) {
      onShowToast('Please type a short notice point first.', 'error');
      return;
    }
    setGenerating(true);
    try {
      const formatted = await formatSchoolNotice({
        rawNote,
        language,
        schoolName,
        dateLabel: dateFormatted,
        signOffRole,
        aiSettings,
      });
      setNotice(formatted);
      onShowToast(
        formatted.usedOfflineFallback
          ? 'Formatted notice card using built-in school circular template.'
          : 'Formatted official school notice card!',
        formatted.usedOfflineFallback ? 'neutral' : 'success'
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleExportPng = async () => {
    if (!cardRef.current) return;
    setExporting(true);
    try {
      const dataUrl = await toPng(cardRef.current, {
        pixelRatio: 2.5,
        backgroundColor: '#ffffff',
        cacheBust: true,
      });
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `school-notice-${dateFormatted.replace(/\//g, '-')}.png`;
      a.click();
      onShowToast('Downloaded crisp WhatsApp Notice PNG!', 'success');
    } catch {
      onShowToast('Could not export notice PNG.', 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div data-spotlight="" className="studio-card rounded-2xl p-4 space-y-3">
        <div className="text-xs font-bold text-zinc-100">
          📢 Bilingual School Notice &amp; Parent Circular Maker
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-300 mb-1">
            Short Notice Point
          </label>
          <textarea
            rows={3}
            value={rawNote}
            onChange={(e) => setRawNote(e.target.value)}
            placeholder="e.g., PTM this Saturday 9 AM, bring signed report card"
            className="w-full px-3 py-2 text-xs bg-[#0e1f3d]/90 text-zinc-100 placeholder:text-zinc-500 border border-[#8fd5f1]/16 rounded-xl accent-focus resize-y"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              Language
            </label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as NoticeLanguage)}
              className="w-full px-2.5 py-2 text-xs bg-[#0e1f3d]/90 text-zinc-100 border border-[#8fd5f1]/16 rounded-xl accent-focus [color-scheme:dark]"
            >
              <option value="en" className="bg-[#0e1f3d] text-zinc-100">English</option>
              <option value="mr" className="bg-[#0e1f3d] text-zinc-100">मराठी (Marathi)</option>
              <option value="hi" className="bg-[#0e1f3d] text-zinc-100">हिंदी (Hindi)</option>
              <option value="bilingual_mr" className="bg-[#0e1f3d] text-zinc-100">Bilingual (English + मराठी)</option>
              <option value="bilingual_hi" className="bg-[#0e1f3d] text-zinc-100">Bilingual (English + हिंदी)</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              Sign-Off
            </label>
            <select
              value={signOffRole}
              onChange={(e) => setSignOffRole(e.target.value as 'Principal' | 'Class Teacher')}
              className="w-full px-2.5 py-2 text-xs bg-[#0e1f3d]/90 text-zinc-100 border border-[#8fd5f1]/16 rounded-xl accent-focus [color-scheme:dark]"
            >
              <option value="Class Teacher" className="bg-[#0e1f3d] text-zinc-100">Class Teacher</option>
              <option value="Principal" className="bg-[#0e1f3d] text-zinc-100">Principal</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={generating}
            onClick={handleFormat}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold accent-btn-primary rounded-xl disabled:opacity-50 cursor-pointer"
          >
            {generating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            {generating ? 'Formatting Notice…' : 'Format Official Notice'}
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={handleExportPng}
            className="inline-flex items-center justify-center gap-1.5 py-2 px-3.5 text-xs font-semibold text-emerald-200 bg-emerald-500/15 border border-emerald-400/35 hover:bg-emerald-500/20 rounded-xl disabled:opacity-50 cursor-pointer"
          >
            {exporting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            Download WhatsApp PNG
          </button>
        </div>
      </div>

      {/* Live Official White Notice Card (for WhatsApp PNG) */}
      <div className="overflow-x-auto pb-1">
        <div
          ref={cardRef}
          className="bg-white text-slate-900 rounded-xl border-2 border-[#141821] shadow-xl p-6 space-y-4 min-w-[300px]"
        >
          <div className="border-b-2 border-[#141821] pb-3 text-center space-y-1">
            {schoolBranding?.logoDataUrl && (
              <img
                src={schoolBranding.logoDataUrl}
                alt="School logo"
                className="w-12 h-12 object-contain mx-auto mb-1"
              />
            )}
            <div className="text-base sm:text-lg font-extrabold tracking-tight text-[#141821] uppercase">
              {schoolName || 'PRASHNAPATRA PUBLIC SCHOOL'}
            </div>
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 pt-1">
              <span>Ref: {notice.refNo}</span>
              <span>Date: {notice.dateLabel}</span>
            </div>
          </div>

          <div className="text-center space-y-0.5">
            <h3 className="text-sm font-extrabold tracking-wider text-[#9A3412] underline underline-offset-4">
              {notice.title}
            </h3>
            {notice.titleSecondary && (
              <div className="devanagari-text text-sm font-bold text-[#9A3412]">
                {notice.titleSecondary}
              </div>
            )}
          </div>

          <div className="text-[13px] leading-relaxed text-slate-800 whitespace-pre-wrap">
            {notice.body}
          </div>

          {notice.bodySecondary && (
            <div className="devanagari-text text-[13px] leading-relaxed text-slate-800 whitespace-pre-wrap pt-3 border-t border-dashed border-slate-300">
              {notice.bodySecondary}
            </div>
          )}

          <div className="pt-5 flex items-end justify-between text-xs text-slate-700">
            <span className="text-[11px] italic text-slate-500">
              — Issued for Parents &amp; Guardians
            </span>
            <div className="text-right font-bold text-slate-900">
              <div>{notice.signOff}</div>
              {notice.signOffSecondary && (
                <div className="devanagari-text text-[11.5px] font-semibold text-slate-700">
                  ({notice.signOffSecondary})
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
