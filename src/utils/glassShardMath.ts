import * as THREE from 'three';

export type ShardId = 'nav' | 'A' | 'B' | 'C' | 'D' | 'E';

export interface Vec2 {
  x: number;
  y: number;
}

export interface Rect2D {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ShardLayout {
  blockW: number;
  blockH: number;
  blockLeft: number;
  blockTop: number;
  blockBottom: number;
  navH: number;
  panelH: number;
  panelTop: number;
  gap: number;
  scale: number;
  isPortrait: boolean;
  /** World-space polygon vertices for each shard (before gap inset), CCW */
  polygons: Record<ShardId, Vec2[]>;
  /** Reference rects for DOM homography interactive overlays (in local block CSS px, Y-down from block top-left) */
  navRect: Rect2D;
  heroContentRect: Rect2D;
}

export interface BuiltShardGeometry {
  geometry: THREE.ExtrudeGeometry;
  centroid: Vec2;
}

/** Shared interior normalized vertices for desktop landscape (u: 0..1 left-right, v: 0..1 top-bottom). */
export const DESKTOP_SHARED_VERTS = {
  p1: { u: 0.525, v: 0.0 },
  p2: { u: 0.76, v: 0.0 },
  p4: { u: 0.455, v: 0.525 },
  p5: { u: 0.805, v: 0.472 },
  p6: { u: 1.0, v: 0.542 },
  p7: { u: 0.548, v: 1.0 },
  p8: { u: 0.735, v: 1.0 },
};

/** Shared interior normalized vertices for portrait mobile (Hero A top 54%, 2x2 diagonal grid bottom 46%). */
export const PORTRAIT_SHARED_VERTS = {
  pL: { u: 0.0, v: 0.542 },
  pM: { u: 0.49, v: 0.568 },
  pR: { u: 1.0, v: 0.546 },
  vMidL: { u: 0.0, v: 0.776 },
  vMidC: { u: 0.515, v: 0.766 },
  vMidR: { u: 1.0, v: 0.784 },
  vBotC: { u: 0.485, v: 1.0 },
};

/**
 * Computes breathing + pointer-repelled normalized offsets for interior vertices.
 */
function offsetVert(
  base: { u: number; v: number },
  seed: number,
  time: number,
  pointerUV: Vec2 | null,
  lockU: boolean,
  lockV: boolean,
  minV = 0.08
): { u: number; v: number } {
  let du = lockU ? 0 : Math.sin(time * 0.43 + seed * 1.91) * 0.019 + Math.cos(time * 0.27 + seed * 3.17) * 0.011;
  let dv = lockV ? 0 : Math.cos(time * 0.39 + seed * 2.37) * 0.031 + Math.sin(time * 0.24 + seed * 1.33) * 0.019;

  if (pointerUV) {
    const dx = base.u - pointerUV.x;
    const dy = base.v - pointerUV.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.001 && dist < 0.58) {
      const strength = Math.exp(-(dist * dist) / (0.25 * 0.25)) * 0.05;
      if (!lockU) du += (dx / dist) * strength;
      if (!lockV) dv += (dy / dist) * strength;
    }
  }

  // Clamp total excursion to keep cut lines clean and non-intersecting
  du = Math.max(-0.05, Math.min(0.05, du));
  dv = Math.max(-0.068, Math.min(0.068, dv));

  return {
    u: Math.max(0.08, Math.min(0.92, lockU ? base.u : base.u + du)),
    v: Math.max(minV, Math.min(0.92, lockV ? base.v : base.v + dv)),
  };
}

/**
 * Converts normalized panel coords (u:0..1 left-right, v:0..1 top-bottom)
 * to world coords (Y-up, centered at origin).
 */
function panelToWorld(
  u: number,
  v: number,
  blockLeft: number,
  blockW: number,
  panelTop: number,
  panelH: number
): Vec2 {
  return {
    x: blockLeft + u * blockW,
    y: panelTop - v * panelH,
  };
}

export function computeShardLayout(
  viewportW: number,
  viewportH: number,
  time = 0,
  pointerPanelUV: Vec2 | null = null
): ShardLayout {
  const isPortrait = viewportW < 768 || viewportW / Math.max(1, viewportH) < 1;

  const sideMargin = isPortrait ? 16 : viewportW * 0.055;
  const topBotMargin = isPortrait ? 20 : viewportH * 0.085;

  const blockW = Math.max(260, viewportW - sideMargin * 2);
  const blockH = Math.max(420, viewportH - topBotMargin * 2);
  const blockLeft = -blockW / 2;
  const blockTop = blockH / 2;
  const blockBottom = -blockH / 2;

  const scale = isPortrait
    ? Math.max(0.68, Math.min(1.0, blockW / 370))
    : Math.max(0.52, Math.min(1.38, Math.min(blockW / 1280, blockH / 740)));

  const gap = Math.max(8, Math.min(18, 14 * (isPortrait ? 0.72 : scale)));
  const navH = isPortrait ? Math.max(48, Math.min(72, blockH * 0.10)) : blockH * 0.108;
  const panelTop = blockTop - navH - gap;
  const panelH = Math.max(260, blockH - navH - gap);

  const navPoly: Vec2[] = [
    { x: blockLeft, y: blockTop - navH },
    { x: blockLeft + blockW, y: blockTop - navH },
    { x: blockLeft + blockW, y: blockTop },
    { x: blockLeft, y: blockTop },
  ];

  const toW = (p: { u: number; v: number }) =>
    panelToWorld(p.u, p.v, blockLeft, blockW, panelTop, panelH);

  let polygons: Record<ShardId, Vec2[]>;
  let heroContentRect: Rect2D;

  if (!isPortrait) {
    const p1 = offsetVert(DESKTOP_SHARED_VERTS.p1, 1, time, pointerPanelUV, false, true);
    const p2 = offsetVert(DESKTOP_SHARED_VERTS.p2, 2, time, pointerPanelUV, false, true);
    const p4 = offsetVert(DESKTOP_SHARED_VERTS.p4, 4, time, pointerPanelUV, false, false);
    const p5 = offsetVert(DESKTOP_SHARED_VERTS.p5, 5, time, pointerPanelUV, false, false);
    const p6 = offsetVert(DESKTOP_SHARED_VERTS.p6, 6, time, pointerPanelUV, true, false);
    const p7 = offsetVert(DESKTOP_SHARED_VERTS.p7, 7, time, pointerPanelUV, false, true);
    const p8 = offsetVert(DESKTOP_SHARED_VERTS.p8, 8, time, pointerPanelUV, false, true);

    p1.v = 0;
    p2.v = 0;
    p6.u = 1;
    p7.v = 1;
    p8.v = 1;

    // CCW winding in Y-up coordinates
    polygons = {
      nav: navPoly,
      A: [toW({ u: 0, v: 1 }), toW(p7), toW(p4), toW(p1), toW({ u: 0, v: 0 })],
      B: [toW(p4), toW(p5), toW(p2), toW(p1)],
      C: [toW(p5), toW(p6), toW({ u: 1, v: 0 }), toW(p2)],
      D: [toW(p7), toW(p8), toW(p5), toW(p4)],
      E: [toW(p8), toW({ u: 1, v: 1 }), toW(p6), toW(p5)],
    };

    heroContentRect = {
      x: 0,
      y: navH + gap,
      w: blockW * 0.545,
      h: panelH,
    };
  } else {
    const pL = offsetVert(PORTRAIT_SHARED_VERTS.pL, 1, time, pointerPanelUV, true, false, 0.532);
    const pM = offsetVert(PORTRAIT_SHARED_VERTS.pM, 2, time, pointerPanelUV, false, false, 0.548);
    const pR = offsetVert(PORTRAIT_SHARED_VERTS.pR, 3, time, pointerPanelUV, true, false, 0.534);
    const vMidL = offsetVert(PORTRAIT_SHARED_VERTS.vMidL, 4, time, pointerPanelUV, true, false, 0.71);
    const vMidC = offsetVert(PORTRAIT_SHARED_VERTS.vMidC, 5, time, pointerPanelUV, false, false, 0.71);
    const vMidR = offsetVert(PORTRAIT_SHARED_VERTS.vMidR, 6, time, pointerPanelUV, true, false, 0.71);
    const vBotC = offsetVert(PORTRAIT_SHARED_VERTS.vBotC, 7, time, pointerPanelUV, false, true);

    pL.u = 0;
    pR.u = 1;
    vMidL.u = 0;
    vMidR.u = 1;
    vBotC.v = 1;

    polygons = {
      nav: navPoly,
      A: [toW(pL), toW(pM), toW(pR), toW({ u: 1, v: 0 }), toW({ u: 0, v: 0 })],
      B: [toW(vMidL), toW(vMidC), toW(pM), toW(pL)],
      C: [toW(vMidC), toW(vMidR), toW(pR), toW(pM)],
      D: [toW({ u: 0, v: 1 }), toW(vBotC), toW(vMidC), toW(vMidL)],
      E: [toW(vBotC), toW({ u: 1, v: 1 }), toW(vMidR), toW(vMidC)],
    };

    heroContentRect = {
      x: 0,
      y: navH + gap,
      w: blockW,
      h: panelH * 0.54,
    };
  }

  return {
    blockW,
    blockH,
    blockLeft,
    blockTop,
    blockBottom,
    navH,
    panelH,
    panelTop,
    gap,
    scale,
    isPortrait,
    polygons,
    navRect: { x: 0, y: 0, w: blockW, h: navH },
    heroContentRect,
  };
}

export interface InteractiveHitRects {
  /** Local to navRect (0..navW, 0..navH) */
  launch: Rect2D;
  navLinks: { label: string; mode: 'exam' | 'lesson' | 'daily_update'; rect: Rect2D }[];
  /** Local to heroContentRect (0..heroW, 0..heroH) */
  openStudio: Rect2D;
  howItWorks: Rect2D;
  btnFontSize: number;
  navFontSize: number;
}

/**
 * Single source of truth for 3D extrusion depth, bevel thickness, and projected overlay frontZ.
 */
export function getShardThicknessScale(layout: ShardLayout): number {
  return layout.isPortrait
    ? Math.max(0.68, Math.min(0.95, layout.blockW / 400))
    : layout.scale;
}

export function getShardFrontZ(layout: ShardLayout): number {
  const s = getShardThicknessScale(layout);
  const depth = Math.max(6, 13 * s);
  const bevel = Math.max(1.2, 2.6 * s);
  return depth * 0.5 + bevel + 0.6;
}

const HERO_SUBTEXT =
  'Generate board-ready papers, visual lesson plans, and daily updates in seconds.';

interface HeroTypographyMetrics {
  padX: number;
  heroTop: number;
  heroBottom: number;
  eyebrowY: number;
  eyebrowSize: number;
  eyebrowTrack: number;
  headlineSize: number;
  headlineLH: number;
  headlineY: number;
  subSize: number;
  subY: number;
  subMaxW: number;
  subLH: number;
  btnW: number;
  btnH: number;
  btnY: number;
  howX: number;
  howW: number;
  btnFontSize: number;
  footerY: number;
  s: number;
}

let cachedMeasureCtx: CanvasRenderingContext2D | null = null;
function getMeasureCtx(): CanvasRenderingContext2D | null {
  if (cachedMeasureCtx) return cachedMeasureCtx;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  cachedMeasureCtx = c.getContext('2d');
  return cachedMeasureCtx;
}

function countWrappedLines(
  text: string,
  maxWidth: number,
  font: string,
  fallbackAvgCharPx: number
): number {
  const ctx = getMeasureCtx();
  const words = text.split(' ');
  let line = '';
  let lines = 1;

  if (ctx) {
    ctx.font = font;
    for (let i = 0; i < words.length; i++) {
      const test = line ? `${line} ${words[i]}` : words[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        lines++;
        line = words[i];
      } else {
        line = test;
      }
    }
    return lines;
  }

  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (test.length * fallbackAvgCharPx > maxWidth && line) {
      lines++;
      line = words[i];
    } else {
      line = test;
    }
  }
  return lines;
}

function computeHeroTypography(layout: ShardLayout): HeroTypographyMetrics {
  const W = layout.blockW;
  const pTop = layout.navH + layout.gap;
  const pH = layout.panelH;
  const s = layout.isPortrait ? Math.max(0.74, Math.min(1.0, W / 380)) : layout.scale;

  const padX = layout.isPortrait ? 18 : Math.max(30, 48 * s);
  const heroBottom = layout.isPortrait ? pTop + pH * 0.525 : layout.blockH;
  const heroTop = pTop;
  const heroH = heroBottom - heroTop;
  const viewportApproxW = layout.isPortrait ? W + 32 : W / 0.89;

  const eyebrowSize = Math.max(8, Math.round((layout.isPortrait ? 8.5 : 11) * s));
  const eyebrowTrack = (layout.isPortrait ? 0.75 : 2.1) * s;
  const eyebrowY = heroTop + (layout.isPortrait ? Math.max(14, heroH * 0.065) : Math.max(36, 46 * s));

  const headlineSize = layout.isPortrait
    ? Math.max(28, Math.min(42, viewportApproxW * 0.08))
    : Math.max(54, Math.min(118, 102 * s));
  const headlineLH = headlineSize * (layout.isPortrait ? 0.98 : 0.94);
  const headlineY = layout.isPortrait
    ? eyebrowY + Math.max(18, heroH * 0.068)
    : heroTop + heroH * 0.21;

  const subSize = layout.isPortrait ? Math.max(11.5, Math.min(13.5, viewportApproxW * 0.032)) : Math.max(14, 17.5 * s);
  const subLH = subSize * (layout.isPortrait ? 1.38 : 1.48);
  const subY = headlineY + headlineLH * 2 + (layout.isPortrait ? Math.max(8, heroH * 0.034) : 24 * s);
  const subMaxW = layout.isPortrait ? W - padX * 2 : Math.min(W * 0.44, 420 * s);

  const subLines = countWrappedLines(
    HERO_SUBTEXT,
    subMaxW,
    `400 ${Math.round(subSize)}px "Inter", system-ui, sans-serif`,
    subSize * 0.54
  );
  const subEndY = subY + subLines * subLH;

  const footerY = heroBottom - (layout.isPortrait ? 14 : Math.max(28, 36 * s));
  const btnW = layout.isPortrait ? Math.round(116 * s) : 128 * s;
  const btnH = layout.isPortrait ? 38 : 42 * s;
  const idealBtnY = subEndY + (layout.isPortrait ? Math.max(14, heroH * 0.05) : 28 * s);
  const maxBtnY = footerY - btnH - (layout.isPortrait ? 20 : 38 * s);
  const btnY = Math.max(subEndY + 10, Math.min(maxBtnY, idealBtnY));

  const gapBtns = layout.isPortrait ? 14 : 24 * s;
  const howX = padX + btnW + gapBtns - 6;
  const howW = layout.isPortrait ? Math.min(126, W - padX - howX) : 132 * s;

  return {
    padX,
    heroTop,
    heroBottom,
    eyebrowY,
    eyebrowSize,
    eyebrowTrack,
    headlineSize,
    headlineLH,
    headlineY,
    subSize,
    subY,
    subMaxW,
    subLH,
    btnW,
    btnH,
    btnY,
    howX,
    howW,
    btnFontSize: Math.round(layout.isPortrait ? 12.5 : 13.5 * s),
    footerY,
    s,
  };
}

/**
 * Single source of truth for both CanvasTexture drawing and matrix3d DOM overlay hitboxes.
 */
export function getGlassInteractiveRects(layout: ShardLayout): InteractiveHitRects {
  const W = layout.blockW;
  const navH = layout.navH;
  const m = computeHeroTypography(layout);

  const navPadX = layout.isPortrait ? 16 : Math.max(24, 34 * m.s);
  const navFontSize = layout.isPortrait ? 12.5 : Math.round(13.5 * m.s);
  const launchW = layout.isPortrait ? 86 : 92 * m.s;

  const navLinks: InteractiveHitRects['navLinks'] = [];
  if (!layout.isPortrait && W > 760) {
    const linkH = Math.min(navH - 12, 34 * m.s);
    const linkY = (navH - linkH) / 2;
    const w1 = 98 * m.s;
    const w2 = 114 * m.s;
    const w3 = 104 * m.s;
    const sep = 26 * m.s;
    const totalW = w1 + w2 + w3 + sep * 2;
    const startX = W / 2 - totalW / 2;
    navLinks.push(
      { label: 'Exam Studio', mode: 'exam', rect: { x: startX, y: linkY, w: w1, h: linkH } },
      { label: 'Lesson Planner', mode: 'lesson', rect: { x: startX + w1 + sep, y: linkY, w: w2, h: linkH } },
      { label: 'Daily Update', mode: 'daily_update', rect: { x: startX + w1 + w2 + sep * 2, y: linkY, w: w3, h: linkH } }
    );
  }

  // Convert block-Y to heroContentRect-local Y (since heroContentRect.y === pTop)
  const btnYLocal = m.btnY - layout.heroContentRect.y;

  return {
    launch: {
      x: W - navPadX - launchW + 6,
      y: Math.max(4, (navH - Math.min(navH - 8, 36 * m.s)) / 2),
      w: launchW,
      h: Math.min(navH - 8, 36 * m.s),
    },
    navLinks,
    openStudio: { x: m.padX, y: btnYLocal, w: m.btnW, h: m.btnH },
    howItWorks: { x: m.howX, y: btnYLocal, w: m.howW, h: m.btnH },
    btnFontSize: m.btnFontSize,
    navFontSize,
  };
}

/** Ensures polygon vertices are wound CCW (positive signed area in Y-up). */
function ensureCCW(pts: Vec2[]): Vec2[] {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    area += a.x * b.y - b.x * a.y;
  }
  return area >= 0 ? pts : [...pts].reverse();
}

/**
 * Insets a convex CCW polygon inward by `distance` using parallel line intersections.
 */
export function insetPolygon(rawPts: Vec2[], distance: number): Vec2[] {
  const pts = ensureCCW(rawPts);
  const n = pts.length;
  if (n < 3 || distance <= 0) return pts;

  const lines: { p: Vec2; d: Vec2 }[] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const ex = b.x - a.x;
    const ey = b.y - a.y;
    const len = Math.hypot(ex, ey) || 1;
    // Inward normal for CCW polygon is (-ey, ex) / len
    const nx = -ey / len;
    const ny = ex / len;
    lines.push({
      p: { x: a.x + nx * distance, y: a.y + ny * distance },
      d: { x: ex / len, y: ey / len },
    });
  }

  const out: Vec2[] = [];
  for (let i = 0; i < n; i++) {
    const l1 = lines[(i - 1 + n) % n];
    const l2 = lines[i];
    const denom = l1.d.x * l2.d.y - l1.d.y * l2.d.x;
    if (Math.abs(denom) < 1e-4) {
      out.push({ x: l2.p.x, y: l2.p.y });
    } else {
      const rx = l2.p.x - l1.p.x;
      const ry = l2.p.y - l1.p.y;
      const t = (rx * l2.d.y - ry * l2.d.x) / denom;
      out.push({ x: l1.p.x + t * l1.d.x, y: l1.p.y + t * l1.d.y });
    }
  }
  return out;
}

export function polygonCentroid(pts: Vec2[]): Vec2 {
  let sx = 0;
  let sy = 0;
  for (let i = 0; i < pts.length; i++) {
    sx += pts[i].x;
    sy += pts[i].y;
  }
  return { x: sx / pts.length, y: sy / pts.length };
}

/**
 * Builds a rounded-corner `THREE.Shape` centered around `centroid` so the resulting
 * extruded mesh rotates naturally about its geometric center.
 */
function buildRoundedShape(pts: Vec2[], centroid: Vec2, cornerRadius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const n = pts.length;

  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const curr = pts[i];
    const next = pts[(i + 1) % n];

    const v1x = prev.x - curr.x;
    const v1y = prev.y - curr.y;
    const l1 = Math.hypot(v1x, v1y) || 1;
    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const l2 = Math.hypot(v2x, v2y) || 1;

    const r = Math.min(cornerRadius, l1 * 0.42, l2 * 0.42);
    const startX = curr.x + (v1x / l1) * r - centroid.x;
    const startY = curr.y + (v1y / l1) * r - centroid.y;
    const ctrlX = curr.x - centroid.x;
    const ctrlY = curr.y - centroid.y;
    const endX = curr.x + (v2x / l2) * r - centroid.x;
    const endY = curr.y + (v2y / l2) * r - centroid.y;

    if (i === 0) {
      shape.moveTo(startX, startY);
    } else {
      shape.lineTo(startX, startY);
    }
    shape.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
  }
  shape.closePath();
  return shape;
}

/**
 * Builds a thick beveled smoked-glass shard `ExtrudeGeometry` with planar UVs mapped
 * across the entire layout block so a single high-DPI `CanvasTexture` slices accurately
 * across every shard even as cut lines breathe.
 */
export function buildShardGeometry(
  rawPolygon: Vec2[],
  layout: ShardLayout,
  isNav = false
): BuiltShardGeometry {
  const insetDist = isNav ? 0 : layout.gap * 0.5;
  const insetPts = insetPolygon(rawPolygon, insetDist);
  const centroid = polygonCentroid(insetPts);

  const s = getShardThicknessScale(layout);
  const cornerRadius = Math.max(8, 20 * s);
  const depth = Math.max(6, 13 * s);
  const bevel = Math.max(1.2, 2.6 * s);

  const shape = buildRoundedShape(insetPts, centroid, cornerRadius);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 8,
  });

  // Center depth along Z so the front face sits at +depth/2 + bevel
  geometry.translate(0, 0, -depth / 2);

  // Rewrite UVs to planar block-space [0..1] coordinates so artwork slices seamlessly
  const posAttr = geometry.attributes.position as THREE.BufferAttribute;
  const uvAttr = geometry.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const wx = posAttr.getX(i) + centroid.x;
    const wy = posAttr.getY(i) + centroid.y;
    const u = (wx - layout.blockLeft) / layout.blockW;
    const v = (wy - layout.blockBottom) / layout.blockH;
    uvAttr.setXY(i, u, v);
  }
  uvAttr.needsUpdate = true;
  geometry.computeVertexNormals();

  return { geometry, centroid };
}

/**
 * Solves a 4-point 2D projective homography mapping source rectangle
 * (0,0)-(w,0)-(w,h)-(0,h) onto 4 projected screen corners (CSS px, Y-down).
 * Returns a CSS `matrix3d(...)` string for `transformOrigin: '0 0'`.
 */
export function computeHomographyMatrix3d(
  w: number,
  h: number,
  dst: [Vec2, Vec2, Vec2, Vec2]
): string | null {
  const src: [Vec2, Vec2, Vec2, Vec2] = [
    { x: 0, y: 0 },
    { x: w, y: 0 },
    { x: w, y: h },
    { x: 0, y: h },
  ];

  // Build 8x8 linear system Ah = b
  const A: number[][] = [];
  const b: number[] = [];
  for (let i = 0; i < 4; i++) {
    const sx = src[i].x;
    const sy = src[i].y;
    const dx = dst[i].x;
    const dy = dst[i].y;
    A.push([sx, sy, 1, 0, 0, 0, -sx * dx, -sy * dx]);
    b.push(dx);
    A.push([0, 0, 0, sx, sy, 1, -sx * dy, -sy * dy]);
    b.push(dy);
  }

  // Gaussian elimination with partial pivoting
  const n = 8;
  for (let col = 0; col < n; col++) {
    let pivot = col;
    let maxVal = Math.abs(A[col][col]);
    for (let row = col + 1; row < n; row++) {
      const val = Math.abs(A[row][col]);
      if (val > maxVal) {
        maxVal = val;
        pivot = row;
      }
    }
    if (maxVal < 1e-10) return null;
    if (pivot !== col) {
      [A[col], A[pivot]] = [A[pivot], A[col]];
      [b[col], b[pivot]] = [b[pivot], b[col]];
    }
    const diag = A[col][col];
    for (let row = col + 1; row < n; row++) {
      const factor = A[row][col] / diag;
      for (let k = col; k < n; k++) A[row][k] -= factor * A[col][k];
      b[row] -= factor * b[col];
    }
  }

  const hVec = new Array<number>(8);
  for (let i = n - 1; i >= 0; i--) {
    let sum = b[i];
    for (let j = i + 1; j < n; j++) sum -= A[i][j] * hVec[j];
    hVec[i] = sum / A[i][i];
  }

  const [h0, h1, h2, h3, h4, h5, h6, h7] = hVec;
  // CSS matrix3d is column-major 4x4
  const m = [
    h0, h3, 0, h6,
    h1, h4, 0, h7,
    0,  0,  1, 0,
    h2, h5, 0, 1,
  ];
  return `matrix3d(${m.map((v) => (Math.abs(v) < 1e-9 ? 0 : v.toFixed(6))).join(',')})`;
}

/** Draw rounded rectangle helper for Canvas 2D */
function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

/**
 * Generates the high-DPI emissive/artwork `CanvasTexture` printed across the smoked-glass slab.
 * Uses transparent background over dark obsidian glass base so `MeshPhysicalMaterial` PBR lighting,
 * `RoomEnvironment`, clearcoat, iridescence, and lavender cursor glow shine cleanly through the glass.
 */
export function renderGlassArtworkCanvas(
  layout: ShardLayout,
  dprCap = 2
): HTMLCanvasElement {
  const maxTexSide = 2048;
  const rawScale = Math.min(dprCap, 2);
  const fitScale = Math.min(rawScale, maxTexSide / Math.max(layout.blockW, layout.blockH));
  const texW = Math.max(512, Math.round(layout.blockW * fitScale));
  const texH = Math.max(512, Math.round(layout.blockH * fitScale));

  const canvas = document.createElement('canvas');
  canvas.width = texW;
  canvas.height = texH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.save();
  ctx.scale(fitScale, fitScale);

  const W = layout.blockW;
  const H = layout.blockH;
  const navH = layout.navH;
  const m = computeHeroTypography(layout);
  const s = m.s;

  // Fully transparent background so the real 3D MeshPhysicalMaterial smoked glass,
  // RoomEnvironment reflections, bevel highlights, iridescence, and lavender glow render purely underneath.
  ctx.clearRect(0, 0, W, H);

  // ── NAV SLAB ───────────────────────────────────────────────────────
  const navPadX = layout.isPortrait ? 16 : Math.max(24, 34 * s);
  const navMidY = navH / 2;

  // Geometric faceted diamond logo mark
  const markSize = layout.isPortrait ? 16 : 20 * s;
  const mx = navPadX + markSize / 2;
  ctx.save();
  ctx.translate(mx, navMidY);
  ctx.fillStyle = '#dcdce2';
  ctx.beginPath();
  ctx.moveTo(0, -markSize * 0.56);
  ctx.lineTo(markSize * 0.52, 0);
  ctx.lineTo(0, markSize * 0.56);
  ctx.lineTo(-markSize * 0.52, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#17171b';
  ctx.beginPath();
  ctx.moveTo(0, -markSize * 0.26);
  ctx.lineTo(markSize * 0.22, 0);
  ctx.lineTo(0, markSize * 0.26);
  ctx.lineTo(-markSize * 0.22, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Brand name + Devanagari ("PrashnPatra • प्रश्नपत्र" on BOTH mobile and desktop)
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = `500 ${Math.round(layout.isPortrait ? 14 : 16 * s)}px "Inter", system-ui, sans-serif`;
  ctx.fillStyle = '#e6e6eb';
  const brandX = navPadX + markSize + (layout.isPortrait ? 8 : 12 * s);
  ctx.fillText('PrashnPatra', brandX, navMidY);
  const brandW = ctx.measureText('PrashnPatra').width;

  ctx.font = `400 ${Math.round(layout.isPortrait ? 11.5 : 13 * s)}px "Noto Serif Devanagari", serif`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.fillText('•  प्रश्नपत्र', brandX + brandW + (layout.isPortrait ? 6 : 10 * s), navMidY + 0.5);

  if (!layout.isPortrait && W > 760) {
    // Centered links: Exam Studio · Lesson Planner · Daily Update
    const navLinks = 'Exam Studio    ·    Lesson Planner    ·    Daily Update';
    ctx.font = `400 ${Math.round(13 * s)}px "Inter", system-ui, sans-serif`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
    ctx.textAlign = 'center';
    ctx.fillText(navLinks, W / 2, navMidY);
  }

  // Right link: Launch →
  ctx.font = `500 ${Math.round(layout.isPortrait ? 12.5 : 13.5 * s)}px "Inter", system-ui, sans-serif`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.textAlign = 'right';
  ctx.fillText('Launch →', W - navPadX, navMidY);

  // Subtle etched hairline along bottom of nav slab
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, navH - 0.5);
  ctx.lineTo(W, navH - 0.5);
  ctx.stroke();

  // ── HERO SHARD A ───────────────────────────────────────────────────
  // Eyebrow
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = `500 ${m.eyebrowSize}px "DM Mono", monospace`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
  const eyebrowText = 'CBSE  •  ICSE  •  STATE BOARD  •  CLASS 1–12';
  drawTrackedText(ctx, eyebrowText, m.padX, m.eyebrowY, m.eyebrowTrack);

  // Headline: "Exam papers / in glass."
  ctx.font = `500 ${Math.round(m.headlineSize)}px "Inter", system-ui, sans-serif`;
  const hGrad = ctx.createLinearGradient(0, m.headlineY, 0, m.headlineY + m.headlineLH * 2);
  hGrad.addColorStop(0, '#e6e6eb');
  hGrad.addColorStop(1, '#b6b6be');
  ctx.fillStyle = hGrad;
  drawTrackedText(ctx, 'Exam papers', m.padX, m.headlineY, -0.045 * m.headlineSize);
  drawTrackedText(ctx, 'in glass.', m.padX, m.headlineY + m.headlineLH, -0.045 * m.headlineSize);

  // Subheadline
  ctx.font = `400 ${Math.round(m.subSize)}px "Inter", system-ui, sans-serif`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
  wrapText(ctx, HERO_SUBTEXT, m.padX, m.subY, m.subMaxW, m.subLH);

  // Primary pill silhouette printed onto the glass (DOM overlay sits pixel-matched on top)
  roundRectPath(ctx, m.padX, m.btnY, m.btnW, m.btnH, m.btnH / 2);
  ctx.fillStyle = '#F1EEE8';
  ctx.fill();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.font = `600 ${m.btnFontSize}px "Inter", system-ui, sans-serif`;
  ctx.fillStyle = '#090D16';
  ctx.fillText('Open studio', m.padX + m.btnW / 2, m.btnY + m.btnH / 2 + 0.5);

  // Secondary link: How it works →
  ctx.textAlign = 'left';
  ctx.font = `500 ${m.btnFontSize}px "Inter", system-ui, sans-serif`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
  ctx.fillText('How it works →', m.howX + 6, m.btnY + m.btnH / 2 + 0.5);

  // Bottom corners of Shard A
  ctx.textBaseline = 'alphabetic';
  ctx.font = `400 ${Math.max(8.5, Math.round((layout.isPortrait ? 9 : 10.5) * s))}px "DM Mono", monospace`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.textAlign = 'left';
  ctx.fillText('© PrashnPatra • Built by Preet', m.padX, m.footerY);

  const rightCornerX = layout.isPortrait ? W - m.padX : W * 0.49 - m.padX * 0.35;
  ctx.textAlign = 'right';
  ctx.fillText('GEMINI VISION + A4 PRINT', rightCornerX, m.footerY);

  // Minimal whisper-subtle architectural glass indices etched across the right/lower shards
  if (!layout.isPortrait) {
    drawDesktopShardEtchings(ctx, layout, s);
  } else {
    drawPortraitShardEtchings(ctx, layout, s);
  }

  ctx.restore();
  return canvas;
}

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  trackingPx: number
) {
  let cursor = x;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    ctx.fillText(ch, cursor, y);
    cursor += ctx.measureText(ch).width + trackingPx;
  }
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = words[i];
      cy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, cy);
}

function drawDesktopShardEtchings(ctx: CanvasRenderingContext2D, layout: ShardLayout, s: number) {
  const W = layout.blockW;
  const pTop = layout.navH + layout.gap;
  const pH = layout.panelH;

  // Ultra-subtle etched corner labels sitting cleanly on the dark beveled glass panes
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = `400 ${Math.max(9, Math.round(10 * s))}px "DM Mono", monospace`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';

  // Shard B (top center)
  ctx.fillText('01  /  EXAM STUDIO', W * 0.545, pTop + pH * 0.068);

  // Shard C (top right)
  ctx.fillText('02  /  LESSON PLANS', W * 0.805, pTop + pH * 0.068);

  // Shard D (bottom center)
  ctx.fillText('03  /  DAILY UPDATE', W * 0.555, pTop + pH * 0.89);

  // Shard E (bottom right)
  ctx.fillText('04  /  CLASS 1–12', W * 0.805, pTop + pH * 0.89);

  // Delicate architectural facet crosshairs etched in Shard C/E corner
  const cx = W * 0.89;
  const cy = pTop + pH * 0.72;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = Math.max(0.8, s * 0.8);
  ctx.beginPath();
  ctx.arc(cx, cy, 34 * s, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 18 * s, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 46 * s, cy);
  ctx.lineTo(cx + 46 * s, cy);
  ctx.moveTo(cx, cy - 46 * s);
  ctx.lineTo(cx, cy + 46 * s);
  ctx.stroke();
}

function drawPortraitShardEtchings(ctx: CanvasRenderingContext2D, layout: ShardLayout, s: number) {
  const W = layout.blockW;
  const pTop = layout.navH + layout.gap;
  const pH = layout.panelH;

  drawShardLabel(ctx, 18, pTop + pH * 0.60, '01', 'Exam Studio', 'SETS A–D', s * 0.78);
  drawShardLabel(ctx, W * 0.55, pTop + pH * 0.60, '02', 'Lesson Plans', 'MULTI-PAGE', s * 0.78);
  drawShardLabel(ctx, 18, pTop + pH * 0.82, '03', 'Daily Update', '3× PNG', s * 0.78);
  drawShardLabel(ctx, W * 0.55, pTop + pH * 0.82, '04', 'Board Vault', 'CLASS 1–12', s * 0.78);
}

function drawShardLabel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  num: string,
  title: string,
  meta: string,
  s: number
) {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = `500 ${Math.max(9, Math.round(10.5 * s))}px "DM Mono", monospace`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.30)';
  ctx.fillText(num, x, y);

  ctx.font = `500 ${Math.max(12, Math.round(15 * s))}px "Inter", system-ui, sans-serif`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.fillText(title, x, y + 18 * s);

  ctx.font = `400 ${Math.max(8, Math.round(9.5 * s))}px "DM Mono", monospace`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.fillText(meta, x, y + 40 * s);
}
