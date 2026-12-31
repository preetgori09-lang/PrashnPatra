import React, { useCallback, useEffect, useLayoutEffect, useRef } from 'react';

export interface SpringTabItem<T extends string = string> {
  id: T;
  label: React.ReactNode;
  activeTextClassName?: string;
  pillClassName?: string;
  title?: string;
}

interface SpringPillTabsProps<T extends string> {
  items: ReadonlyArray<SpringTabItem<T>>;
  value: T;
  onChange: (id: T) => void;
  ariaLabel?: string;
  className?: string;
  tabClassName?: string;
  defaultPillClassName?: string;
  inactiveTextClassName?: string;
  fullWidth?: boolean;
}

export function SpringPillTabs<T extends string>({
  items,
  value,
  onChange,
  ariaLabel,
  className = '',
  tabClassName = '',
  defaultPillClassName = 'accent-pill',
  inactiveTextClassName = 'text-slate-300 hover:text-zinc-100',
  fullWidth = false,
}: SpringPillTabsProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const itemIdsKey = items.map((item) => item.id).join('|');

  // Update the gliding pill directly via DOM styles (zero setState calls -> impossible to cause render loops)
  const measure = useCallback(() => {
    const indicatorEl = indicatorRef.current;
    const container = containerRef.current;
    const activeBtn = btnRefs.current[value];
    if (!indicatorEl) return;

    if (!container || !activeBtn) {
      indicatorEl.style.opacity = '0';
      return;
    }

    const width = activeBtn.offsetWidth;
    const height = activeBtn.offsetHeight;
    if (width === 0 || height === 0) {
      indicatorEl.style.opacity = '0';
      return;
    }

    indicatorEl.style.width = `${width}px`;
    indicatorEl.style.height = `${height}px`;
    indicatorEl.style.transform = `translate3d(${activeBtn.offsetLeft}px, ${activeBtn.offsetTop}px, 0)`;
    indicatorEl.style.opacity = '1';
  }, [value]);

  useLayoutEffect(() => {
    measure();
  }, [measure, itemIdsKey]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    const rafId = window.requestAnimationFrame(() => {
      if (!cancelled) measure();
    });

    let ro: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        if (!cancelled) measure();
      });
      ro.observe(container);
      Object.values(btnRefs.current).forEach((el) => {
        if (el) ro?.observe(el);
      });
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready
        .then(() => {
          if (!cancelled) measure();
        })
        .catch(() => {});
    }

    window.addEventListener('resize', measure, { passive: true });
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [measure, itemIdsKey]);

  const activeItem = items.find((item) => item.id === value);
  const activePillClass = activeItem?.pillClassName || defaultPillClassName;

  return (
    <div
      ref={containerRef}
      role="tablist"
      aria-label={ariaLabel}
      className={`relative p-1 bg-[#0b1d3a]/60 backdrop-blur-md border border-[#8fd5f1]/20 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] ${
        fullWidth ? 'flex w-full' : 'inline-flex flex-wrap items-center'
      } ${className}`}
    >
      {/* Shared-element gliding pill with spring-physics easing */}
      <span
        ref={indicatorRef}
        aria-hidden="true"
        className={`pointer-events-none absolute top-0 left-0 rounded-[inherit] ${activePillClass}`}
        style={{
          width: 0,
          height: 0,
          opacity: 0,
          transform: 'translate3d(0px, 0px, 0)',
          transition:
            'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1), width 0.55s cubic-bezier(0.22, 1, 0.36, 1), height 0.55s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.25s ease, opacity 0.2s ease',
        }}
      />

      {items.map((item) => {
        const isActive = item.id === value;
        return (
          <button
            key={item.id}
            ref={(el) => {
              btnRefs.current[item.id] = el;
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            title={item.title}
            onClick={() => onChange(item.id)}
            className={`relative z-10 inline-flex items-center justify-center gap-1.5 font-semibold transition-colors duration-200 active:scale-[0.98] cursor-pointer whitespace-nowrap select-none ${
              fullWidth ? 'flex-1' : ''
            } ${tabClassName} ${
              isActive
                ? item.activeTextClassName ||
                  (item.pillClassName ? 'text-white' : 'text-[var(--cta-text)]')
                : inactiveTextClassName
            }`}
          >
            {isActive && (
              <span
                aria-hidden="true"
                className="w-1.5 h-1.5 rounded-full bg-[#2fe0d0] shadow-[0_0_8px_rgba(47,224,208,0.85)] shrink-0"
              />
            )}
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
