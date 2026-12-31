import React, { useState } from 'react';
import { Loader2, Sparkles, X } from 'lucide-react';
import {
  sanitizeDiagramSvg,
  SVG_DIAGRAM_TEMPLATES,
  type DiagramCategory,
} from '../data/svgDiagrams';
import type { AISettings } from '../types/exam';
import {
  callGeminiDirect,
  hasConfiguredGeminiKey,
  isMissingGeminiKeyError,
} from '../utils/geminiDirect';
import { SpringPillTabs } from './SpringPillTabs';

interface DiagramPickerModalProps {
  open: boolean;
  onClose: () => void;
  onInsertDiagram: (svg: string, caption: string) => void;
  aiSettings: AISettings;
  onRequireGeminiKey?: () => void;
  onShowToast?: (msg: string, tone?: 'neutral' | 'success' | 'error') => void;
}

export const DiagramPickerModal: React.FC<DiagramPickerModalProps> = ({
  open,
  onClose,
  onInsertDiagram,
  aiSettings,
  onRequireGeminiKey,
  onShowToast,
}) => {
  const [category, setCategory] = useState<DiagramCategory>('economics');
  const [aiPrompt, setAiPrompt] = useState('');
  const [generating, setGenerating] = useState(false);

  if (!open) return null;

  const filtered = SVG_DIAGRAM_TEMPLATES.filter((t) => t.category === category);

  const handleGenerateCustomSvg = async () => {
    const desc = aiPrompt.trim();
    if (!desc) return;
    if (!hasConfiguredGeminiKey(aiSettings)) {
      onRequireGeminiKey?.();
      return;
    }
    setGenerating(true);
    try {
      const result = await callGeminiDirect<{ svg?: string; caption?: string }>(
        `Draw a clean, black-and-white, print-ready educational SVG diagram for an Indian school exam paper depicting: "${desc}".
Rules:
- Use viewBox="0 0 360 220" width="320" height="196"
- Pure white background (<rect width="360" height="220" fill="#ffffff"/>)
- Use only crisp black/slate strokes (#0f172a, #475569) and Arial text labels
- NO script tags, NO external images, NO gradients.
Return JSON: { "svg": "<svg ...>...</svg>", "caption": "Fig: ..." }`,
        null,
        {
          systemInstruction: 'Return only valid JSON containing clean educational B&W SVG markup and a short caption.',
          aiSettings,
        }
      );
      if (!result.svg || !result.svg.includes('<svg')) {
        throw new Error('Gemini did not return valid SVG markup. Please try a simpler description.');
      }
      const clean = sanitizeDiagramSvg(result.svg);
      onInsertDiagram(clean, result.caption?.trim() || `Fig: ${desc}`);
      setAiPrompt('');
      onShowToast?.('Inserted custom Gemini SVG diagram', 'success');
      onClose();
    } catch (err) {
      if (isMissingGeminiKeyError(err)) {
        onRequireGeminiKey?.();
        return;
      }
      onShowToast?.(
        err instanceof Error ? err.message : 'Unable to generate diagram right now.',
        'error'
      );
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-[#0b1d3a]/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Insert Printable SVG Diagram or Graph"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl bg-[#13284c]/90 backdrop-blur-xl border border-[#8fd5f1]/16 shadow-2xl overflow-hidden text-zinc-100 animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-[#13284c]/90 border-b border-[#8fd5f1]/16 flex items-center justify-between gap-4">
          <div>
            <h3 className="font-editorial text-2xl font-normal leading-tight text-zinc-100">
              📐 Insert Diagram / Graph
            </h3>
            <p className="text-xs text-slate-300 mt-0.5">
              Crisp black-and-white vector SVG diagrams ready for A4 laser printing &amp; PDF export.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close diagram picker"
            className="p-2 rounded-xl text-slate-300 hover:text-zinc-100 hover:bg-white/[0.08] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto studio-scroll space-y-5">
          <SpringPillTabs<DiagramCategory>
            ariaLabel="Diagram subject category"
            value={category}
            onChange={setCategory}
            fullWidth
            className="rounded-xl"
            tabClassName="py-2 text-xs rounded-lg"
            items={[
              { id: 'economics', label: 'Economics Graphs' },
              { id: 'mathematics', label: 'Math Geometry' },
              { id: 'science', label: 'Science Schematics' },
            ]}
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {filtered.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => {
                  onInsertDiagram(sanitizeDiagramSvg(tpl.svg), tpl.caption);
                  onShowToast?.(`Inserted "${tpl.title}"`, 'success');
                  onClose();
                }}
                className="group text-left bg-white/[0.06] border border-[#8fd5f1]/16 hover:border-[#B8893A] rounded-xl p-2.5 space-y-2 transition-all hover:-translate-y-0.5 shadow-2xs cursor-pointer"
              >
                <div
                  className="w-full bg-[#13284c]/90 rounded-lg border border-white/[0.10] p-1.5 flex items-center justify-center overflow-hidden [&_svg]:w-full [&_svg]:h-auto"
                  dangerouslySetInnerHTML={{ __html: sanitizeDiagramSvg(tpl.svg) }}
                />
                <div>
                  <div className="text-xs font-semibold text-zinc-100 group-hover:text-[var(--accent-light)] leading-snug">
                    {tpl.title}
                  </div>
                  <div className="text-[10.5px] text-slate-300 truncate">{tpl.caption}</div>
                </div>
              </button>
            ))}
          </div>

          <div className="pt-4 border-t border-[#8fd5f1]/16 space-y-2">
            <div className="text-xs font-semibold text-zinc-100 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 accent-text" />
              Or generate a custom B&amp;W diagram with Gemini AI
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && aiPrompt.trim()) {
                    e.preventDefault();
                    void handleGenerateCustomSvg();
                  }
                }}
                placeholder="e.g., Parallel resistors circuit, Isosceles triangle, Food chain pyramid…"
                className="flex-1 px-3 py-2 text-xs bg-[#0e1f3d]/90 text-zinc-100 placeholder:text-zinc-500 border border-[#8fd5f1]/16 rounded-xl accent-focus"
              />
              <button
                type="button"
                disabled={generating || !aiPrompt.trim()}
                onClick={handleGenerateCustomSvg}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold accent-btn-primary rounded-xl disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                {generating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>{generating ? 'Drawing…' : 'Generate SVG'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
