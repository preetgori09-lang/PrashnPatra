import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

const QUICK_SYMBOLS = [
  '₹', '±', '×', '÷', '√',
  'x²', 'x³', 'π', 'θ', 'Δ',
  '°', '≤', '≥', '≠', '→',
  '⇌', 'CO₂', 'H₂O', '½', '¼',
];

function isEditableTextTarget(el: EventTarget | null): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false;
  if (el.isContentEditable) return true;
  if (el.tagName === 'TEXTAREA') return true;
  if (el.tagName === 'INPUT') {
    const type = (el as HTMLInputElement).type.toLowerCase();
    return type === 'text' || type === 'search' || type === '';
  }
  return false;
}

function insertAtCursor(target: HTMLElement, symbol: string) {
  if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
    const start = target.selectionStart ?? target.value.length;
    const end = target.selectionEnd ?? target.value.length;
    const nextValue = target.value.slice(0, start) + symbol + target.value.slice(end);
    const proto =
      target instanceof HTMLTextAreaElement
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype;
    const nativeSetter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
    if (nativeSetter) {
      nativeSetter.call(target, nextValue);
    } else {
      target.value = nextValue;
    }
    const nextCaret = start + symbol.length;
    target.focus();
    try {
      target.setSelectionRange(nextCaret, nextCaret);
    } catch {
      // Ignore if input type doesn't support selectionRange
    }
    target.dispatchEvent(new Event('input', { bubbles: true }));
    return;
  }

  if (target.isContentEditable) {
    target.focus();
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      if (target.contains(range.commonAncestorContainer)) {
        range.deleteContents();
        const node = document.createTextNode(symbol);
        range.insertNode(node);
        range.setStartAfter(node);
        range.setEndAfter(node);
        sel.removeAllRanges();
        sel.addRange(range);
        target.dispatchEvent(new Event('input', { bubbles: true }));
        return;
      }
    }
    // Fallback append
    document.execCommand('insertText', false, symbol);
    target.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

export const FloatingSymbolToolbar: React.FC = () => {
  const [visible, setVisible] = useState(false);
  const [dismissedForTarget, setDismissedForTarget] = useState<HTMLElement | null>(null);
  const activeTargetRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const onFocusIn = (e: FocusEvent) => {
      const target = e.target;
      if (isEditableTextTarget(target)) {
        // Ignore API key / search / URL inputs so toolbar stays relevant
        if (target instanceof HTMLInputElement) {
          const idOrPlaceholder = `${target.id} ${target.placeholder} ${target.name}`.toLowerCase();
          if (
            target.type === 'password' ||
            idOrPlaceholder.includes('api key') ||
            idOrPlaceholder.includes('http') ||
            idOrPlaceholder.includes('search')
          ) {
            return;
          }
        }
        activeTargetRef.current = target;
        if (target !== dismissedForTarget) {
          setVisible(true);
        }
      }
    };

    const onFocusOut = () => {
      window.setTimeout(() => {
        const current = document.activeElement;
        if (!isEditableTextTarget(current)) {
          setVisible(false);
        }
      }, 180);
    };

    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    return () => {
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
    };
  }, [dismissedForTarget]);

  if (!visible) return null;

  return (
    <div
      className="no-print fixed bottom-[calc(4.6rem+env(safe-area-inset-bottom))] lg:bottom-4 left-1/2 -translate-x-1/2 z-50 max-w-[96vw] animate-modal-in"
      role="toolbar"
      aria-label="Quick Math, Science and Commerce Symbols"
    >
      <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#13284c]/90 backdrop-blur-xl backdrop-blur-xl text-zinc-100 border border-[#B8893A]/55 shadow-[0_14px_34px_rgba(20,24,33,0.35)] overflow-x-auto studio-scroll">
        <span className="hidden sm:inline text-[10px] hw-mono uppercase tracking-wider text-[#D2A65A] font-semibold px-1.5 shrink-0">
          Symbols
        </span>
        {QUICK_SYMBOLS.map((sym) => (
          <button
            key={sym}
            type="button"
            onMouseDown={(e) => {
              // Preserve caret & focus inside active input/contentEditable
              e.preventDefault();
              if (activeTargetRef.current) {
                insertAtCursor(activeTargetRef.current, sym);
              }
            }}
            title={`Insert ${sym}`}
            className="px-2 py-1 text-xs font-medium rounded-lg hover:bg-[#B8893A]/30 hover:text-white active:scale-95 transition-all shrink-0 cursor-pointer"
          >
            {sym}
          </button>
        ))}
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            setDismissedForTarget(activeTargetRef.current);
            setVisible(false);
          }}
          aria-label="Hide symbol bar"
          title="Hide symbol toolbar"
          className="ml-0.5 p-1 rounded-full text-zinc-100/60 hover:text-white hover:bg-white/10 shrink-0 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
