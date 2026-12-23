import React, { useEffect, useRef, useState } from 'react';

interface MobileAutoFitSheetProps {
  /** Natural unscaled pixel width of the sheet/table (e.g., 794 for 210mm A4 at 96dpi) */
  naturalWidth: number;
  /** Optional manual zoom multiplier on top of responsive fit (e.g., zoom / 100) */
  extraScale?: number;
  /** Minimum scale floor when fitting narrow phones */
  minScale?: number;
  /** Horizontal margin subtracted from container width when scaling on small screens */
  horizontalPadding?: number;
  className?: string;
  innerClassName?: string;
  children: React.ReactNode;
}

/**
 * Scales wide printable A4 sheets and spreadsheet tables smoothly to fit narrow
 * phone/tablet viewports without horizontal clipping, while leaving desktop
 * layouts and @media print output completely untouched.
 */
export const MobileAutoFitSheet: React.FC<MobileAutoFitSheetProps> = ({
  naturalWidth,
  extraScale = 1,
  minScale = 0.36,
  horizontalPadding = 8,
  className = '',
  innerClassName = '',
  children,
}) => {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const [fitScale, setFitScale] = useState(1);
  const [innerHeight, setInnerHeight] = useState(0);

  useEffect(() => {
    const outer = outerRef.current;
    if (!outer) return;

    const updateScale = () => {
      const available = outer.clientWidth - horizontalPadding;
      if (available > 0 && available < naturalWidth) {
        setFitScale(Math.max(minScale, available / naturalWidth));
      } else {
        setFitScale(1);
      }
    };

    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(outer);
    return () => ro.disconnect();
  }, [naturalWidth, minScale, horizontalPadding]);

  useEffect(() => {
    const inner = innerRef.current;
    if (!inner) return;

    const updateHeight = () => {
      setInnerHeight(inner.offsetHeight || inner.scrollHeight);
    };

    updateHeight();
    const ro = new ResizeObserver(updateHeight);
    ro.observe(inner);
    return () => ro.disconnect();
  }, [children, fitScale, extraScale]);

  const effectiveScale = fitScale * extraScale;
  const isScaled = fitScale < 0.999 || Math.abs(extraScale - 1) > 0.001;

  return (
    <div ref={outerRef} className={`w-full flex justify-center print:block ${className}`}>
      <div
        className="print-zoom-wrapper relative flex justify-center"
        style={
          isScaled
            ? {
                width: `${Math.round(naturalWidth * effectiveScale)}px`,
                height: innerHeight > 0 ? `${Math.ceil(innerHeight * effectiveScale)}px` : 'auto',
                maxWidth: '100%',
              }
            : { maxWidth: '100%' }
        }
      >
        <div
          ref={innerRef}
          className={`print-zoom-wrapper origin-top-left transition-transform duration-150 ${
            fitScale < 0.999 ? 'absolute top-0 left-0' : 'origin-top'
          } ${innerClassName}`}
          style={
            isScaled
              ? {
                  width: fitScale < 0.999 ? `${naturalWidth}px` : undefined,
                  transform: `scale(${effectiveScale})`,
                  transformOrigin: fitScale < 0.999 ? 'top left' : 'top center',
                }
              : undefined
          }
        >
          {children}
        </div>
      </div>
    </div>
  );
};
