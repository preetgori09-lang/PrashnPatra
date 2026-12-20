import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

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
  inactiveTextClassName = 'text-slate-400 hover:text-slate-100',
  fullWidth = false,
}: SpringPillTabsProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicator, setIndicator] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
    ready: boolean;
  }>({ left: 0, top: 0, width: 0, height: 0, ready: false });

  const measure = useCallback(() => {
    const container = containerRef.current;
    const activeBtn = btnRefs.current[value];
    if (!container || !activeBtn) {
      setIndicator((prev) => (prev.ready ? { ...prev, ready: false } : prev));
      return;
    }

    const width = activeBtn.offsetWidth;
    const height = activeBtn.offsetHeight;
    if (width === 0 || height === 0) return;

    setIndicator({
      left: activeBtn.offsetLeft,
      top: activeBtn.offsetTop,
      width,
      height,
      ready: true,
    });
  }, [value]);

  useLayoutEffect(() => {
    measure();
  }, [measure, items]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const rafId = window.requestAnimationFrame(measure);
    let ro: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measure);
      ro.observe(container);
      Object.values(btnRefs.current).forEach((el) => {
        if (el) ro?.observe(el);
      });
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(measure).catch(() => {});
    }

    window.addEventListener('resize', measure, { passive: true });
    return () => {
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [measure, items]);

  const activeItem = items.find((item) => item.id === value);
  const activePillClass = activeItem?.pillClassName || defaultPillClassName;

  return (
    <div
      ref={containerRef}
      role="tablist"
      aria-label={ariaLabel}
      className={`relative p-1 bg-[#0D121F]/90 border border-white/[0.08] backdrop-blur-xl ${
        fullWidth ? 'flex w-full' : 'inline-flex flex-wrap items-center'
      } ${className}`}
    >
      {/* Shared-element gliding pill with spring-physics easing */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-0 left-0 rounded-[inherit] ${activePillClass} ${
          indicator.ready ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          width: `${indicator.width}px`,
          height: `${indicator.height}px`,
          transform: `translate3d(${indicator.left}px, ${indicator.top}px, 0)`,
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
                ? item.activeTextClassName || 'text-white'
                : inactiveTextClassName
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
