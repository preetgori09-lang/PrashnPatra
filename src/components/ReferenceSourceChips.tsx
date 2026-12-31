import React from 'react';
import { FileText, Globe, Image as ImageIcon, X } from 'lucide-react';
import type { ReferenceSourceItem } from '../types/exam';

interface ReferenceSourceChipsProps {
  items: ReferenceSourceItem[];
  onRemove: (id: string) => void;
  onClearAll?: () => void;
  compact?: boolean;
}

function formatMeta(item: ReferenceSourceItem): string {
  const parts: string[] = [];
  if (item.pageCount && item.pageCount > 0) {
    parts.push(`${item.pageCount}p`);
  }
  if (item.wordCount && item.wordCount > 0) {
    parts.push(`${item.wordCount.toLocaleString()}w`);
  } else if (item.kind === 'file_image') {
    if (item.sizeBytes && item.sizeBytes > 0) {
      const kb = Math.round(item.sizeBytes / 1024);
      parts.push(kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`);
    } else {
      parts.push('img');
    }
  }
  return parts.join(' · ');
}

export const ReferenceSourceChips: React.FC<ReferenceSourceChipsProps> = ({
  items,
  onRemove,
  onClearAll,
  compact = false,
}) => {
  if (items.length === 0) return null;

  const totalWords = items.reduce((sum, item) => sum + (item.wordCount || 0), 0);
  const imageCount = items.filter((item) => item.kind === 'file_image' || Boolean(item.attachment)).length;

  return (
    <div className="space-y-2 pt-1">
      <div className="flex items-center justify-between gap-2 text-[10.5px] hw-mono text-slate-300">
        <span className="tabular-nums">
          {items.length} {items.length === 1 ? 'source' : 'sources'} attached
          {totalWords > 0 ? ` · ${totalWords.toLocaleString()} words` : ''}
          {imageCount > 0 ? ` · ${imageCount} file${imageCount > 1 ? 's' : ''}` : ''}
        </span>
        {onClearAll && items.length > 1 && (
          <button
            type="button"
            onClick={onClearAll}
            className="text-slate-300 hover:text-[#BE123C] font-sans font-medium cursor-pointer transition-colors"
          >
            Clear all
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto studio-scroll pr-0.5">
        {items.map((item) => {
          const meta = formatMeta(item);
          return (
            <span
              key={item.id}
              title={item.sourceUrl || item.name}
              className={`inline-flex items-center gap-1.5 max-w-full rounded-lg border border-[#8fd5f1]/16 bg-[#13284c]/90 text-zinc-100 ${
                compact ? 'px-2 py-1 text-[10.5px]' : 'px-2.5 py-1.5 text-[11px]'
              }`}
            >
              {item.kind === 'url' ? (
                <Globe className="w-3 h-3 accent-text shrink-0" />
              ) : item.kind === 'file_image' ? (
                <ImageIcon className="w-3 h-3 text-[#059669] shrink-0" />
              ) : (
                <FileText className="w-3 h-3 accent-text shrink-0" />
              )}
              <span className="truncate max-w-[165px] font-medium">{item.name}</span>
              {meta && (
                <span className="hw-mono text-[10px] text-slate-300 shrink-0 tabular-nums">
                  {meta}
                </span>
              )}
              <button
                type="button"
                onClick={() => onRemove(item.id)}
                className="p-0.5 -mr-0.5 rounded text-slate-300 hover:text-[#BE123C] hover:bg-white/[0.08] cursor-pointer shrink-0 transition-colors"
                aria-label={`Remove ${item.name}`}
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          );
        })}
      </div>
    </div>
  );
};
