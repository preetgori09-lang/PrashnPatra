import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ArrowDown, ArrowLeft, ArrowRight, FileText, Layers, ScanLine, BookOpen, Printer } from 'lucide-react';
import {
  ShardId,
  ShardLayout,
  Vec2,
  buildShardGeometry,
  computeHomographyMatrix3d,
  computeShardLayout,
  getGlassInteractiveRects,
  getShardFrontZ,
  getShardThicknessScale,
  renderGlassArtworkCanvas,
  InteractiveHitRects,
} from '../utils/glassShardMath';

type WorkspaceMode = 'exam' | 'lesson' | 'daily_update';
type HeroPhase = 'idle' | 'shattering' | 'overview' | 'reassembling';

interface FacetGlassHeroProps {
  onLaunchStudio: (mode?: WorkspaceMode) => void;
  studioAnchorId?: string;
}

const SHARD_ORDER: ShardId[] = ['nav', 'B', 'C', 'A', 'D', 'E'];

const OVERVIEW_MODULES = [
  {
    num: '01',
    title: 'Exam Paper Generator',
    desc: 'Board-aligned Sets A–D with Bloom’s taxonomy tags, exact marks math, and clean section balancing.',
    mode: 'exam' as WorkspaceMode,
    Icon: FileText,
  },
  {
    num: '02',
    title: 'Visual Multi-Page Lesson Planner',
    desc: 'Structured unit arcs, classroom activities, learning outcomes, and multi-page printable guides.',
    mode: 'lesson' as WorkspaceMode,
    Icon: Layers,
  },
  {
    num: '03',
    title: 'Daily Update Photo Scanner',
    desc: 'Read handwritten register photos in seconds and export styled Google Sheets .xlsx or 3× WhatsApp PNG.',
    mode: 'daily_update' as WorkspaceMode,
    Icon: ScanLine,
  },
  {
    num: '04',
    title: 'Class 1–12 Board Vault',
    desc: 'Pre-loaded CBSE, ICSE, State Board, and Commerce chapter blueprints ready for instant customization.',
    mode: 'exam' as WorkspaceMode,
    Icon: BookOpen,
  },
  {
    num: '05',
    title: '1-Click A4 Print & WhatsApp PNG',
    desc: 'Publication-grade A4 print pagination plus crisp retina image captures for parent and staff groups.',
    mode: 'daily_update' as WorkspaceMode,
    Icon: Printer,
  },
];

interface ShardRuntime {
  id: ShardId;
  mesh: THREE.Mesh;
  faceMat: THREE.MeshPhysicalMaterial;
  edgeMat: THREE.MeshPhysicalMaterial;
  baseCentroid: Vec2;
  /** Spring state for hover lift & tilt */
  zPos: number;
  zVel: number;
  rx: number;
  rxVel: number;
  ry: number;
  ryVel: number;
  hoverFactor: number;
  /** Deterministic shatter trajectory */
  shatterDelay: number;
  shatterDirX: number;
  shatterDirY: number;
  shatterVelZ: number;
  shatterRotX: number;
  shatterRotY: number;
  shatterRotZ: number;
}

interface GlassUniforms {
  uCursorWorld: { value: THREE.Vector2 };
  uScale: { value: number };
  uCursorGlow: { value: number };
  uArtworkMap: { value: THREE.CanvasTexture };
}

function isSoftwareWebGL(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const raw = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(raw);
  } catch {
    return false;
  }
}

/**
 * Smoked-glass front-face MeshPhysicalMaterial matching exact spec:
 * color #17171b, roughness 0.36, clearcoat 0.7, clearcoatRoughness 0.12,
 * specularIntensity 0.7, iridescence 0.55 (boosts to 1.0 on hover),
 * iridescenceIOR 1.3, iridescenceThicknessRange [250, 650],
 * plus cursor-tracking lavender glow & transparent artwork texture composited only on front face.
 */
function createSmokedGlassFaceMaterial(uniforms: GlassUniforms): THREE.MeshPhysicalMaterial {
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#17171b'),
    roughness: 0.36,
    metalness: 0.06,
    clearcoat: 0.7,
    clearcoatRoughness: 0.12,
    specularIntensity: 0.7,
    iridescence: 0.55,
    iridescenceIOR: 1.3,
    iridescenceThicknessRange: [250, 650],
    envMapIntensity: 1.05,
  });

  mat.customProgramCacheKey = () => 'prashnpatra-smoked-glass-face-v2';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uCursorWorld = uniforms.uCursorWorld;
    shader.uniforms.uScale = uniforms.uScale;
    shader.uniforms.uCursorGlow = uniforms.uCursorGlow;
    shader.uniforms.uArtworkMap = uniforms.uArtworkMap;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vWorldPosGlass;
varying vec2 vGlassUv;
varying float vFrontFace;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vGlassUv = uv;
vFrontFace = smoothstep( 0.65, 0.92, normal.z );`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
vec4 glassWp = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  glassWp = instanceMatrix * glassWp;
#endif
glassWp = modelMatrix * glassWp;
vWorldPosGlass = glassWp.xyz;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform vec2 uCursorWorld;
uniform float uScale;
uniform float uCursorGlow;
uniform sampler2D uArtworkMap;
varying vec3 vWorldPosGlass;
varying vec2 vGlassUv;
varying float vFrontFace;`
      )
      .replace(
        '#include <dithering_fragment>',
        `float dGlass = length( vWorldPosGlass.xy - uCursorWorld );
float radGlass = max( 120.0, 300.0 * uScale );
float qGlass = dGlass / radGlass;
float glowGlass = exp( -1.6 * qGlass * qGlass );
gl_FragColor.rgb += vec3( 0.42, 0.37, 0.62 ) * 0.16 * glowGlass * uCursorGlow;
if ( vFrontFace > 0.01 ) {
  vec4 glassArt = texture2D( uArtworkMap, clamp( vGlassUv, 0.0, 1.0 ) );
  float artAlpha = glassArt.a * vFrontFace;
  gl_FragColor.rgb = mix( gl_FragColor.rgb, glassArt.rgb, artAlpha );
}
#include <dithering_fragment>`
      );
  };

  return mat;
}

/**
 * Glossy beveled cut-glass edge material (no text bleed on thick extruded walls & bevels).
 */
function createSmokedGlassEdgeMaterial(uniforms: GlassUniforms): THREE.MeshPhysicalMaterial {
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#1c1c23'),
    roughness: 0.16,
    metalness: 0.28,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    specularIntensity: 0.95,
    iridescence: 0.88,
    iridescenceIOR: 1.3,
    iridescenceThicknessRange: [250, 650],
    envMapIntensity: 1.65,
  });

  mat.customProgramCacheKey = () => 'prashnpatra-smoked-glass-edge-v2';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uCursorWorld = uniforms.uCursorWorld;
    shader.uniforms.uScale = uniforms.uScale;
    shader.uniforms.uCursorGlow = uniforms.uCursorGlow;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vWorldPosGlass;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
vec4 glassWp = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  glassWp = instanceMatrix * glassWp;
#endif
glassWp = modelMatrix * glassWp;
vWorldPosGlass = glassWp.xyz;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform vec2 uCursorWorld;
uniform float uScale;
uniform float uCursorGlow;
varying vec3 vWorldPosGlass;`
      )
      .replace(
        '#include <dithering_fragment>',
        `float dGlass = length( vWorldPosGlass.xy - uCursorWorld );
float radGlass = max( 120.0, 300.0 * uScale );
float qGlass = dGlass / radGlass;
float glowGlass = exp( -1.6 * qGlass * qGlass );
gl_FragColor.rgb += vec3( 0.42, 0.37, 0.62 ) * 0.16 * glowGlass * uCursorGlow;
#include <dithering_fragment>`
      );
  };

  return mat;
}

export const FacetGlassHero: React.FC<FacetGlassHeroProps> = ({
  onLaunchStudio,
  studioAnchorId = 'studio-top',
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const navOverlayRef = useRef<HTMLDivElement | null>(null);
  const heroOverlayRef = useRef<HTMLDivElement | null>(null);

  const [phase, setPhase] = useState<HeroPhase>('idle');
  const [webglFailed, setWebglFailed] = useState(false);
  const [overlayMetrics, setOverlayMetrics] = useState<{
    layout: ShardLayout;
    hits: InteractiveHitRects;
  } | null>(null);

  const prefersReducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  // Refs synced into the Three.js loop without re-initializing WebGL
  const phaseRef = useRef<HeroPhase>('idle');
  const phaseStartRef = useRef<number>(0);
  const hoveredShardRef = useRef<ShardId | null>(null);
  const pointerNormRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const pointerActiveRef = useRef<boolean>(false);
  const buttonLockHoverRef = useRef<ShardId | null>(null);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const triggerShatter = useCallback(() => {
    if (webglFailed) {
      setPhase('overview');
      return;
    }
    if (phaseRef.current !== 'idle') return;
    phaseStartRef.current = performance.now();
    phaseRef.current = 'shattering';
    setPhase('shattering');
  }, [webglFailed]);

  const triggerReassemble = useCallback(() => {
    if (webglFailed) {
      setPhase('idle');
      return;
    }
    if (phaseRef.current !== 'overview') return;
    phaseStartRef.current = performance.now();
    phaseRef.current = 'reassembling';
    setPhase('reassembling');
  }, [webglFailed]);

  const handleLaunchClick = useCallback(
    (mode: WorkspaceMode = 'exam') => {
      onLaunchStudio(mode);
      if (!onLaunchStudio) {
        document.getElementById(studioAnchorId)?.scrollIntoView({ behavior: 'smooth' });
      }
    },
    [onLaunchStudio, studioAnchorId]
  );

  // Listen to global replay event (from header logo / "↑ Glass Hero" button)
  useEffect(() => {
    const onReplay = () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (phaseRef.current === 'overview' || phaseRef.current === 'shattering') {
        if (webglFailed) {
          setPhase('idle');
        } else {
          phaseStartRef.current = performance.now();
          phaseRef.current = 'reassembling';
          setPhase('reassembling');
        }
      }
    };
    window.addEventListener('prashnapatra:scroll-intro', onReplay);
    return () => window.removeEventListener('prashnapatra:scroll-intro', onReplay);
  }, [webglFailed]);

  // ── THREE.JS SCENE LIFECYCLE (Mobile, Tablet & Desktop) ────────────
  useEffect(() => {
    const mount = canvasMountRef.current;
    const section = sectionRef.current;
    if (!mount || !section) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    let disposed = false;
    let width = Math.max(320, section.clientWidth || window.innerWidth);
    let height = Math.max(480, section.clientHeight || window.innerHeight);

    const isSW = isSoftwareWebGL(renderer);
    renderer.setPixelRatio(isSW ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setClearColor(0x050507, 1);

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.touchAction = 'pan-y';
    mount.innerHTML = '';
    mount.appendChild(canvas);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050507);

    // RoomEnvironment via PMREMGenerator on every device (environmentIntensity: 0.42)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.42;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Camera configured so 1 world unit = 1 CSS px at z = 0
    const fovDeg = 30;
    const fovRad = (fovDeg * Math.PI) / 180;
    const calcCamZ = (h: number) => (h / 2) / Math.tan(fovRad / 2);

    const camera = new THREE.PerspectiveCamera(fovDeg, width / height, 50, 8000);
    const updateCamera = (w: number, h: number) => {
      const z = calcCamZ(h);
      camera.aspect = w / h;
      camera.position.set(0, 0, z);
      camera.near = Math.max(10, z * 0.1);
      camera.far = z * 6;
      camera.updateProjectionMatrix();
    };
    updateCamera(width, height);

    // Studio key light from top-left + subtle right/bottom bevel rim fill
    const keyLight = new THREE.DirectionalLight(0xe8f0ff, 2.35);
    keyLight.position.set(-720, 660, 860);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x95acff, 0.72);
    rimLight.position.set(820, -320, 360);
    scene.add(rimLight);

    const topSheenLight = new THREE.DirectionalLight(0xffffff, 0.58);
    topSheenLight.position.set(80, 780, 420);
    scene.add(topSheenLight);

    const hemiLight = new THREE.HemisphereLight(0xdde7ff, 0x13111c, 0.48);
    scene.add(hemiLight);

    // Root slab group tilting smoothly toward cursor
    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Initial layout & transparent high-DPI CanvasTexture (composited after colorspace_fragment)
    let layout = computeShardLayout(width, height, 0, null);
    const texDpr = isSW ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    const buildArtworkTexture = (l: ShardLayout) => {
      const c = renderGlassArtworkCanvas(l, texDpr);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.NoColorSpace;
      tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.premultiplyAlpha = false;
      tex.needsUpdate = true;
      return tex;
    };

    let artworkTex = buildArtworkTexture(layout);

    // Shared shader uniforms
    const shaderUniforms: GlassUniforms = {
      uCursorWorld: { value: new THREE.Vector2(0, 0) },
      uScale: { value: layout.scale },
      uCursorGlow: { value: 0 },
      uArtworkMap: { value: artworkTex },
    };

    setOverlayMetrics({
      layout,
      hits: getGlassInteractiveRects(layout),
    });

    // Build all 6 real 3D ExtrudeGeometry smoked-glass shards
    const shards: Record<ShardId, ShardRuntime> = {} as Record<ShardId, ShardRuntime>;
    const shardMeshes: THREE.Mesh[] = [];

    const shatterPresets: Record<
      ShardId,
      { dirX: number; dirY: number; velZ: number; rx: number; ry: number; rz: number }
    > = {
      nav: { dirX: -0.05, dirY: -0.35, velZ: 540, rx: 1.45, ry: -0.45, rz: 0.18 },
      A: { dirX: -0.58, dirY: -0.78, velZ: 740, rx: 1.25, ry: -1.1, rz: -0.45 },
      B: { dirX: 0.08, dirY: -0.62, velZ: 640, rx: -1.5, ry: 0.72, rz: 0.34 },
      C: { dirX: 0.65, dirY: -0.48, velZ: 790, rx: 1.12, ry: 1.35, rz: -0.52 },
      D: { dirX: 0.16, dirY: -0.95, velZ: 460, rx: 1.65, ry: -0.68, rz: 0.42 },
      E: { dirX: 0.72, dirY: -0.88, velZ: 680, rx: -1.32, ry: 1.15, rz: -0.38 },
    };

    SHARD_ORDER.forEach((id, idx) => {
      const built = buildShardGeometry(layout.polygons[id], layout, id === 'nav');
      const faceMat = createSmokedGlassFaceMaterial(shaderUniforms);
      const edgeMat = createSmokedGlassEdgeMaterial(shaderUniforms);
      const mesh = new THREE.Mesh(built.geometry, [faceMat, edgeMat]);
      mesh.position.set(built.centroid.x, built.centroid.y, 0);
      mesh.userData = { shardId: id };
      rootGroup.add(mesh);
      shardMeshes.push(mesh);

      const preset = shatterPresets[id];
      shards[id] = {
        id,
        mesh,
        faceMat,
        edgeMat,
        baseCentroid: built.centroid,
        zPos: 0,
        zVel: 0,
        rx: 0,
        rxVel: 0,
        ry: 0,
        ryVel: 0,
        hoverFactor: 0,
        shatterDelay: idx * 30,
        shatterDirX: preset.dirX,
        shatterDirY: preset.dirY,
        shatterVelZ: preset.velZ,
        shatterRotX: preset.rx,
        shatterRotY: preset.ry,
        shatterRotZ: preset.rz,
      };
    });

    // Redraw artwork texture once Google Fonts finish loading so Inter / DM Mono / Devanagari are crisp
    let fontRefreshCancelled = false;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (disposed || fontRefreshCancelled) return;
        const nextTex = buildArtworkTexture(layout);
        shaderUniforms.uArtworkMap.value = nextTex;
        artworkTex.dispose();
        artworkTex = nextTex;
      });
    }

    // Rebuild all shard geometries cleanly for living cut lines or resize
    const rebuildGeometries = (nextLayout: ShardLayout) => {
      layout = nextLayout;
      shaderUniforms.uScale.value = layout.scale;
      SHARD_ORDER.forEach((id) => {
        const s = shards[id];
        const built = buildShardGeometry(layout.polygons[id], layout, id === 'nav');
        const prevGeo = s.mesh.geometry;
        s.mesh.geometry = built.geometry;
        s.baseCentroid = built.centroid;
        prevGeo.dispose();
      });
    };

    // Pre-allocated math helpers (zero per-frame GC pressure)
    const raycaster = new THREE.Raycaster();
    const pointerNDC = new THREE.Vector2(99, 99);
    const cursorPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const cursorHitWorld = new THREE.Vector3();
    const tmpVec = new THREE.Vector3();
    const tmpNavPts: [Vec2, Vec2, Vec2, Vec2] = [
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 0 },
    ];
    const tmpHeroPts: [Vec2, Vec2, Vec2, Vec2] = [
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 0 },
    ];

    const projectMeshLocalToScreen = (
      mesh: THREE.Mesh,
      localX: number,
      localY: number,
      localZ: number,
      out: Vec2
    ) => {
      tmpVec.set(localX, localY, localZ);
      mesh.localToWorld(tmpVec);
      tmpVec.project(camera);
      out.x = (tmpVec.x * 0.5 + 0.5) * width;
      out.y = (-tmpVec.y * 0.5 + 0.5) * height;
    };

    // Pointer & touch tracking for desktop hover + mobile drag tilt & lavender glow
    const updatePointerFromClient = (clientX: number, clientY: number) => {
      const rect = section.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      const nx = (px / rect.width) * 2 - 1;
      const ny = -(py / rect.height) * 2 + 1;
      pointerNormRef.current.x = Math.max(-1, Math.min(1, nx));
      pointerNormRef.current.y = Math.max(-1, Math.min(1, ny));
      pointerNDC.set(pointerNormRef.current.x, pointerNormRef.current.y);
      pointerActiveRef.current = true;
    };

    const onPointerMove = (e: PointerEvent) => {
      updatePointerFromClient(e.clientX, e.clientY);
    };

    const onPointerDown = (e: PointerEvent) => {
      updatePointerFromClient(e.clientX, e.clientY);
    };

    const onTouchStart = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) updatePointerFromClient(t.clientX, t.clientY);
    };

    const onTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) updatePointerFromClient(t.clientX, t.clientY);
    };

    const onPointerLeave = () => {
      pointerActiveRef.current = false;
      hoveredShardRef.current = null;
      pointerNDC.set(99, 99);
    };

    section.addEventListener('pointermove', onPointerMove, { passive: true });
    section.addEventListener('pointerdown', onPointerDown, { passive: true });
    section.addEventListener('pointerleave', onPointerLeave, { passive: true });
    section.addEventListener('touchstart', onTouchStart, { passive: true });
    section.addEventListener('touchmove', onTouchMove, { passive: true });
    section.addEventListener('touchend', onPointerLeave, { passive: true });
    section.addEventListener('touchcancel', onPointerLeave, { passive: true });

    // ResizeObserver for crisp responsive adaptation
    let resizeTimer: number | null = null;
    const handleResize = () => {
      if (disposed) return;
      const nextW = Math.max(320, section.clientWidth || window.innerWidth);
      const nextH = Math.max(480, section.clientHeight || window.innerHeight);
      if (Math.abs(nextW - width) < 2 && Math.abs(nextH - height) < 2) return;
      width = nextW;
      height = nextH;
      renderer.setSize(width, height, false);
      updateCamera(width, height);

      const nextLayout = computeShardLayout(width, height, 0, null);
      rebuildGeometries(nextLayout);

      const nextTex = buildArtworkTexture(nextLayout);
      shaderUniforms.uArtworkMap.value = nextTex;
      artworkTex.dispose();
      artworkTex = nextTex;

      setOverlayMetrics({
        layout: nextLayout,
        hits: getGlassInteractiveRects(nextLayout),
      });
    };

    const ro = new ResizeObserver(() => {
      if (resizeTimer) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(handleResize, 90);
    });
    ro.observe(section);

    if (!isSW) {
      renderer.compile(scene, camera);
    }

    // Main loop with software-GL safe afterDraw pacing
    let rafId = 0;
    let swTimeoutId = 0;
    let lastTime = performance.now();
    let elapsedSec = 0;
    let lastGeoRebuild = 0;
    let cursorGlowLevel = 0;
    let rootRotX = (0.8 * Math.PI) / 180;
    let rootRotY = (-1.2 * Math.PI) / 180;
    const pointerPanelUV: Vec2 = { x: 0.5, y: 0.5 };
    let hasPointerUV = false;

    const afterDraw = (cb: () => void) => {
      if (!isSW) {
        rafId = window.requestAnimationFrame(cb);
        return;
      }
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        try {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (disposed) {
              if (sync) gl.deleteSync(sync);
              return;
            }
            if (!sync) {
              swTimeoutId = window.setTimeout(cb, 80);
              return;
            }
            const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
            if (status === gl.SIGNALED) {
              gl.deleteSync(sync);
              swTimeoutId = window.setTimeout(cb, 16);
            } else {
              swTimeoutId = window.setTimeout(poll, 32);
            }
          };
          swTimeoutId = window.setTimeout(poll, 24);
          return;
        } catch {
          // Fall through to bounded timeout
        }
      }
      swTimeoutId = window.setTimeout(cb, 80);
    };

    // Pause rendering when hero is scrolled out of view
    let isHeroVisible = true;
    const io = new IntersectionObserver(
      (entries) => {
        isHeroVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.02 }
    );
    io.observe(section);

    const motionScale = prefersReducedMotion ? 0.3 : 1;

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!isHeroVisible) {
        afterDraw(tick);
        return;
      }

      elapsedSec += dt * motionScale;
      const curPhase = phaseRef.current;

      if (curPhase === 'overview') {
        if (navOverlayRef.current) navOverlayRef.current.style.opacity = '0';
        if (heroOverlayRef.current) heroOverlayRef.current.style.opacity = '0';
        afterDraw(tick);
        return;
      }

      // Smooth root slab 3D tilt toward cursor: rotateY = x*7° - 1.2°, rotateX = -y*5.5° + 0.8°
      const targetPX = pointerActiveRef.current ? pointerNormRef.current.x : 0;
      const targetPY = pointerActiveRef.current ? pointerNormRef.current.y : 0;
      const targetRotY = ((targetPX * 7.0 * motionScale - 1.2) * Math.PI) / 180;
      const targetRotX = ((-targetPY * 5.5 * motionScale + 0.8) * Math.PI) / 180;

      rootRotX += (targetRotX - rootRotX) * Math.min(1, dt * 6.5);
      rootRotY += (targetRotY - rootRotY) * Math.min(1, dt * 6.5);
      rootGroup.rotation.set(rootRotX, rootRotY, 0);

      // Cursor world position for lavender glow + living cut-line repulsion
      const glowTarget = pointerActiveRef.current && curPhase === 'idle' ? 1 : 0;
      cursorGlowLevel += (glowTarget - cursorGlowLevel) * Math.min(1, dt * 6);
      shaderUniforms.uCursorGlow.value = cursorGlowLevel;

      if (pointerActiveRef.current) {
        raycaster.setFromCamera(pointerNDC, camera);
        if (raycaster.ray.intersectPlane(cursorPlane, cursorHitWorld)) {
          shaderUniforms.uCursorWorld.value.set(cursorHitWorld.x, cursorHitWorld.y);
          const u = (cursorHitWorld.x - layout.blockLeft) / layout.blockW;
          const v = (layout.panelTop - cursorHitWorld.y) / layout.panelH;
          if (u >= -0.15 && u <= 1.15 && v >= -0.15 && v <= 1.15) {
            pointerPanelUV.x = u;
            pointerPanelUV.y = v;
            hasPointerUV = true;
          } else {
            hasPointerUV = false;
          }
        }
      } else {
        hasPointerUV = false;
      }

      // Raycast hovered shard during idle
      let hoveredId: ShardId | null = buttonLockHoverRef.current;
      if (!hoveredId && curPhase === 'idle' && pointerActiveRef.current) {
        raycaster.setFromCamera(pointerNDC, camera);
        const hits = raycaster.intersectObjects(shardMeshes, false);
        if (hits.length > 0) {
          hoveredId = (hits[0].object.userData?.shardId as ShardId) || null;
        }
      }
      hoveredShardRef.current = hoveredId;

      // Living cut lines: gently breathe vertices & push away from pointer
      const geoIntervalMs = isSW ? 180 : 48;
      if (curPhase === 'idle' && now - lastGeoRebuild >= geoIntervalMs) {
        lastGeoRebuild = now;
        const breathingLayout = computeShardLayout(
          width,
          height,
          elapsedSec,
          hasPointerUV ? pointerPanelUV : null
        );
        rebuildGeometries(breathingLayout);
      }

      // Spring physics (k=170, c=19) & shatter/reassembly motion per shard
      const springK = 170;
      const springC = 19;
      const sScale = getShardThicknessScale(layout);
      const maxLiftZ = 50 * sScale;
      const phaseElapsedMs = now - phaseStartRef.current;
      const shatterDurationMs = 720;
      const reassembleDurationMs = 680;
      let allDone = true;

      SHARD_ORDER.forEach((id) => {
        const s = shards[id];
        const isHov = curPhase === 'idle' && hoveredId === id;

        if (curPhase === 'idle') {
          const targetZ = isHov ? maxLiftZ : 0;
          let targetRx = 0;
          let targetRy = 0;
          if (isHov && hasPointerUV) {
            const localDX = (cursorHitWorld.x - s.baseCentroid.x) / Math.max(80, layout.blockW * 0.28);
            const localDY = (cursorHitWorld.y - s.baseCentroid.y) / Math.max(80, layout.panelH * 0.35);
            targetRy = Math.max(-0.24, Math.min(0.24, localDX * 0.22));
            targetRx = Math.max(-0.24, Math.min(0.24, -localDY * 0.22));
          }

          const az = (targetZ - s.zPos) * springK - s.zVel * springC;
          s.zVel += az * dt;
          s.zPos += s.zVel * dt;

          const arx = (targetRx - s.rx) * springK - s.rxVel * springC;
          s.rxVel += arx * dt;
          s.rx += s.rxVel * dt;

          const ary = (targetRy - s.ry) * springK - s.ryVel * springC;
          s.ryVel += ary * dt;
          s.ry += s.ryVel * dt;

          s.mesh.position.set(s.baseCentroid.x, s.baseCentroid.y, s.zPos);
          s.mesh.rotation.set(s.rx, s.ry, 0);
        } else if (curPhase === 'shattering') {
          const tRaw = (phaseElapsedMs - s.shatterDelay) / shatterDurationMs;
          const t = Math.max(0, Math.min(1, tRaw));
          if (t < 1) allDone = false;
          // Ease-in cubic fly-out
          const e = t * t * t;
          const moveX = s.shatterDirX * layout.blockW * 0.58 * e;
          const moveY = (s.shatterDirY * layout.blockH * 0.72 - 140 * e) * e;
          const moveZ = s.shatterVelZ * sScale * e;
          s.mesh.position.set(
            s.baseCentroid.x + moveX,
            s.baseCentroid.y + moveY,
            s.zPos + moveZ
          );
          s.mesh.rotation.set(
            s.rx + s.shatterRotX * e,
            s.ry + s.shatterRotY * e,
            s.shatterRotZ * e
          );
        } else if (curPhase === 'reassembling') {
          const reverseDelay = (SHARD_ORDER.length - 1) * 28 - s.shatterDelay * 0.9;
          const tRaw = (phaseElapsedMs - Math.max(0, reverseDelay)) / reassembleDurationMs;
          const t = Math.max(0, Math.min(1, tRaw));
          if (t < 1) allDone = false;
          // Ease-out cubic smooth return
          const e = 1 - Math.pow(1 - t, 3);
          const inv = 1 - e;
          const moveX = s.shatterDirX * layout.blockW * 0.58 * inv;
          const moveY = (s.shatterDirY * layout.blockH * 0.72 - 140 * inv) * inv;
          const moveZ = s.shatterVelZ * sScale * inv;
          s.mesh.position.set(
            s.baseCentroid.x + moveX,
            s.baseCentroid.y + moveY,
            moveZ
          );
          s.mesh.rotation.set(
            s.shatterRotX * inv,
            s.shatterRotY * inv,
            s.shatterRotZ * inv
          );
          s.zPos = 0;
          s.zVel = 0;
          s.rx = 0;
          s.rxVel = 0;
          s.ry = 0;
          s.ryVel = 0;
        }

        // Smooth iridescence (0.55 → 1.0) & envMapIntensity rim sheen boost on hover
        const hTarget = isHov ? 1 : 0;
        s.hoverFactor += (hTarget - s.hoverFactor) * Math.min(1, dt * 10);
        s.faceMat.iridescence = 0.55 + 0.45 * s.hoverFactor;
        s.faceMat.envMapIntensity = 1.05 + 0.85 * s.hoverFactor;
        s.edgeMat.iridescence = 0.88 + 0.12 * s.hoverFactor;
        s.edgeMat.envMapIntensity = 1.65 + 0.75 * s.hoverFactor;
      });

      if (curPhase === 'shattering' && allDone && phaseElapsedMs > 300) {
        phaseRef.current = 'overview';
        setPhase('overview');
      } else if (curPhase === 'reassembling' && allDone && phaseElapsedMs > 300) {
        phaseRef.current = 'idle';
        setPhase('idle');
      }

      // Sync transparent DOM button hit layers via 4-point matrix3d homography
      rootGroup.updateMatrixWorld(true);
      camera.updateMatrixWorld(true);
      const frontZ = getShardFrontZ(layout);

      if (navOverlayRef.current) {
        const navMesh = shards.nav.mesh;
        const nc = shards.nav.baseCentroid;
        const x0 = layout.blockLeft - nc.x;
        const x1 = layout.blockLeft + layout.blockW - nc.x;
        const y0 = layout.blockTop - nc.y;
        const y1 = layout.blockTop - layout.navH - nc.y;
        projectMeshLocalToScreen(navMesh, x0, y0, frontZ, tmpNavPts[0]);
        projectMeshLocalToScreen(navMesh, x1, y0, frontZ, tmpNavPts[1]);
        projectMeshLocalToScreen(navMesh, x1, y1, frontZ, tmpNavPts[2]);
        projectMeshLocalToScreen(navMesh, x0, y1, frontZ, tmpNavPts[3]);
        const navMatrix = computeHomographyMatrix3d(layout.navRect.w, layout.navRect.h, tmpNavPts);
        if (navMatrix) {
          navOverlayRef.current.style.transform = navMatrix;
          const op =
            curPhase === 'idle'
              ? 1
              : curPhase === 'reassembling'
              ? Math.min(1, phaseElapsedMs / 500)
              : Math.max(0, 1 - phaseElapsedMs / 160);
          navOverlayRef.current.style.opacity = op.toFixed(3);
        }
      }

      if (heroOverlayRef.current) {
        const aMesh = shards.A.mesh;
        const ac = shards.A.baseCentroid;
        const hr = layout.heroContentRect;
        const x0 = layout.blockLeft + hr.x - ac.x;
        const x1 = layout.blockLeft + hr.x + hr.w - ac.x;
        const y0 = layout.blockTop - hr.y - ac.y;
        const y1 = layout.blockTop - (hr.y + hr.h) - ac.y;
        projectMeshLocalToScreen(aMesh, x0, y0, frontZ, tmpHeroPts[0]);
        projectMeshLocalToScreen(aMesh, x1, y0, frontZ, tmpHeroPts[1]);
        projectMeshLocalToScreen(aMesh, x1, y1, frontZ, tmpHeroPts[2]);
        projectMeshLocalToScreen(aMesh, x0, y1, frontZ, tmpHeroPts[3]);
        const heroMatrix = computeHomographyMatrix3d(hr.w, hr.h, tmpHeroPts);
        if (heroMatrix) {
          heroOverlayRef.current.style.transform = heroMatrix;
          const op =
            curPhase === 'idle'
              ? 1
              : curPhase === 'reassembling'
              ? Math.min(1, phaseElapsedMs / 520)
              : Math.max(0, 1 - phaseElapsedMs / 180);
          heroOverlayRef.current.style.opacity = op.toFixed(3);
        }
      }

      renderer.render(scene, camera);
      afterDraw(tick);
    };

    tick();

    return () => {
      disposed = true;
      fontRefreshCancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (swTimeoutId) window.clearTimeout(swTimeoutId);
      if (resizeTimer) window.clearTimeout(resizeTimer);
      ro.disconnect();
      io.disconnect();
      section.removeEventListener('pointermove', onPointerMove);
      section.removeEventListener('pointerdown', onPointerDown);
      section.removeEventListener('pointerleave', onPointerLeave);
      section.removeEventListener('touchstart', onTouchStart);
      section.removeEventListener('touchmove', onTouchMove);
      section.removeEventListener('touchend', onPointerLeave);
      section.removeEventListener('touchcancel', onPointerLeave);

      SHARD_ORDER.forEach((id) => {
        const s = shards[id];
        s.mesh.geometry.dispose();
        s.faceMat.dispose();
        s.edgeMat.dispose();
      });
      artworkTex.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (canvas.parentNode === mount) mount.removeChild(canvas);
    };
  }, [prefersReducedMotion]);

  const showOverview = phase === 'overview' || phase === 'shattering';

  return (
    <div className="no-print w-full max-w-[100vw] overflow-x-hidden bg-[#050507]">
      <section
        id="hero-glass"
        ref={sectionRef}
        className="relative w-full max-w-[100vw] h-[100dvh] min-h-[580px] overflow-hidden bg-[#050507] text-white select-none"
      >
        {/* Minimal error-only fallback if WebGL context creation genuinely fails */}
        {webglFailed && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center px-6 text-center bg-[#050507]">
            <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-white/40">
              CBSE • ICSE • STATE BOARD • CLASS 1–12
            </div>
            <h1 className="mt-4 text-5xl sm:text-7xl font-medium tracking-[-0.045em] leading-[0.95] bg-gradient-to-b from-[#e4e4ea] to-[#b5b5be] bg-clip-text text-transparent">
              Exam papers
              <br />
              in glass.
            </h1>
            <p className="mt-5 text-sm sm:text-base text-white/55 max-w-md">
              Generate board-ready papers, visual lesson plans, and daily updates in seconds.
            </p>
            <div className="mt-8 flex items-center gap-5">
              <button
                type="button"
                onClick={() => handleLaunchClick('exam')}
                className="h-[42px] px-6 rounded-full bg-[#F1EEE8] hover:bg-[#36d67e] active:bg-[#36d67e] text-[#090D16] hover:text-[#050507] text-sm font-semibold transition-colors cursor-pointer"
              >
                Open studio
              </button>
              <button
                type="button"
                onClick={triggerShatter}
                className="text-sm font-medium text-white/75 hover:text-white transition-colors cursor-pointer"
              >
                How it works →
              </button>
            </div>
          </div>
        )}

        {/* Editorial 5-Module Overview Behind the Shattering 3D Shards */}
        <div
          className={`absolute inset-0 z-10 flex flex-col justify-between p-4 sm:p-10 lg:px-[7%] lg:py-[6%] transition-opacity duration-500 ${
            showOverview ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}
          style={{
            background:
              'radial-gradient(ellipse 80% 60% at 15% 10%, rgba(108,95,158,0.16), rgba(5,5,7,0) 60%), #050507',
            transitionDelay: phase === 'shattering' ? '260ms' : '0ms',
          }}
        >
          {/* Floating Tilted Smoked-Glass "← Back" Sliver Shard */}
          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={triggerReassemble}
              className="group relative inline-flex items-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-[#191920] border border-white/20 text-xs sm:text-sm font-medium text-white/90 shadow-[0_20px_48px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.28)] transition-all duration-300 hover:rotate-0 hover:bg-[#23232c] hover:border-[#36d67e]/55 cursor-pointer"
              style={{ transform: 'rotate(-3.5deg)' }}
            >
              <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" />
              <span>Back</span>
            </button>
            <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-white/38">
              PrashnPatra Architecture
            </span>
          </div>

          <div className="my-auto py-3 max-w-6xl w-full mx-auto overflow-y-auto max-h-[70dvh]">
            <div className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-white/40">
              CBSE • ICSE • STATE BOARD • CLASS 1–12
            </div>
            <h2 className="mt-2 text-2xl sm:text-5xl lg:text-[56px] font-medium tracking-[-0.04em] leading-[1.04] bg-gradient-to-b from-[#e4e4ea] to-[#a9a9b3] bg-clip-text text-transparent">
              PrashnPatra, in five modules.
            </h2>

            <div className="mt-6 sm:mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {OVERVIEW_MODULES.map(({ num, title, desc, mode, Icon }) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => handleLaunchClick(mode)}
                  className="group text-left rounded-[18px] bg-[#121216] hover:bg-[#191920] border border-white/10 hover:border-white/22 p-5 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
                >
                  <div className="flex items-center justify-between text-white/35 group-hover:text-white/65 transition-colors">
                    <span className="font-mono text-[10px] tracking-[0.16em]">{num}</span>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="mt-3.5 text-sm sm:text-base font-medium text-[#e4e4ea] tracking-[-0.015em]">
                    {title}
                  </div>
                  <p className="mt-1.5 text-xs text-white/50 leading-relaxed">{desc}</p>
                  <div className="mt-4 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.14em] text-white/38 group-hover:text-[#36d67e] transition-colors">
                    Open <ArrowRight className="w-3 h-3" />
                  </div>
                </button>
              ))}

              <button
                type="button"
                onClick={() => handleLaunchClick('exam')}
                className="group text-left rounded-[18px] bg-[#161b18] hover:bg-[#1b2720] border border-[#36d67e]/25 hover:border-[#36d67e]/60 p-5 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
              >
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#36d67e]/85">
                    Ready to print
                  </div>
                  <div className="mt-3 text-lg sm:text-xl font-medium text-white tracking-[-0.02em]">
                    Enter the Studio
                  </div>
                  <p className="mt-1.5 text-xs text-white/55 leading-relaxed">
                    Scroll straight into Exam Studio, Lesson Planner, and Daily Update on dark obsidian smoked glass.
                  </p>
                </div>
                <div className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-[#36d67e]">
                  Open Studio <ArrowDown className="w-3.5 h-3.5 transition-transform group-hover:translate-y-0.5" />
                </div>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 pt-3 border-t border-white/8">
            <span className="font-mono text-[10px] text-white/34">
              © PrashnPatra • Built by Preet
            </span>
            <button
              type="button"
              onClick={() => handleLaunchClick('exam')}
              className="inline-flex items-center gap-2 h-[38px] px-5 rounded-full bg-[#ececf0] hover:bg-[#36d67e] text-[#111114] text-xs font-semibold transition-colors cursor-pointer"
            >
              Open Studio <ArrowDown className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Dedicated Real Three.js WebGL <canvas> Mount */}
        {!webglFailed && (
          <div
            ref={canvasMountRef}
            className={`absolute inset-0 z-20 select-none ${phase === 'overview' ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
            style={{ transition: 'opacity 180ms ease' }}
          />
        )}

        {/* Transparent Matrix3D Homography Hit Layer: Nav Slab (pointer-events-auto on buttons only) */}
        {!webglFailed && overlayMetrics && (
          <div
            ref={navOverlayRef}
            className="absolute top-0 left-0 z-30 origin-top-left pointer-events-none"
            style={{
              width: overlayMetrics.layout.navRect.w,
              height: overlayMetrics.layout.navRect.h,
              willChange: 'transform, opacity',
            }}
          >
            {overlayMetrics.hits.navLinks.map((link) => (
              <button
                key={link.label}
                type="button"
                onClick={() => handleLaunchClick(link.mode)}
                onMouseEnter={() => {
                  buttonLockHoverRef.current = 'nav';
                }}
                onMouseLeave={() => {
                  buttonLockHoverRef.current = null;
                }}
                aria-label={link.label}
                className={`absolute rounded-lg bg-transparent hover:bg-white/[0.06] transition-colors cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-white/40 ${
                  phase === 'idle' ? 'pointer-events-auto' : 'pointer-events-none'
                }`}
                style={{
                  left: link.rect.x,
                  top: link.rect.y,
                  width: link.rect.w,
                  height: link.rect.h,
                }}
              />
            ))}

            <button
              type="button"
              onClick={() => handleLaunchClick('exam')}
              onMouseEnter={() => {
                buttonLockHoverRef.current = 'nav';
              }}
              onMouseLeave={() => {
                buttonLockHoverRef.current = null;
              }}
              aria-label="Launch Studio"
              className={`absolute rounded-full bg-transparent hover:bg-white/[0.08] active:bg-white/[0.14] transition-colors cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-white/40 ${
                phase === 'idle' ? 'pointer-events-auto' : 'pointer-events-none'
              }`}
              style={{
                left: overlayMetrics.hits.launch.x,
                top: overlayMetrics.hits.launch.y,
                width: overlayMetrics.hits.launch.w,
                height: overlayMetrics.hits.launch.h,
              }}
            />
          </div>
        )}

        {/* Transparent Matrix3D Homography Hit Layer: Hero Shard A (pointer-events-auto on buttons only) */}
        {!webglFailed && overlayMetrics && (
          <div
            ref={heroOverlayRef}
            className="absolute top-0 left-0 z-30 origin-top-left pointer-events-none"
            style={{
              width: overlayMetrics.layout.heroContentRect.w,
              height: overlayMetrics.layout.heroContentRect.h,
              willChange: 'transform, opacity',
            }}
          >
            {/* Open studio pill — crisp off-white #F1EEE8/#090D16 default, vibrant emerald #36d67e/#050507 hover/tap */}
            <button
              type="button"
              onClick={() => handleLaunchClick('exam')}
              onMouseEnter={() => {
                buttonLockHoverRef.current = 'A';
              }}
              onMouseLeave={() => {
                buttonLockHoverRef.current = null;
              }}
              className={`absolute rounded-full bg-[#F1EEE8] text-[#090D16] hover:bg-[#36d67e] hover:text-[#050507] active:bg-[#36d67e] active:text-[#050507] hover:shadow-[0_0_26px_rgba(54,214,126,0.5)] font-semibold transition-colors duration-200 flex items-center justify-center cursor-pointer select-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#36d67e] ${
                phase === 'idle' ? 'pointer-events-auto' : 'pointer-events-none'
              }`}
              style={{
                left: overlayMetrics.hits.openStudio.x,
                top: overlayMetrics.hits.openStudio.y,
                width: overlayMetrics.hits.openStudio.w,
                height: overlayMetrics.hits.openStudio.h,
                fontSize: overlayMetrics.hits.btnFontSize,
                fontFamily: '"Inter", system-ui, sans-serif',
              }}
            >
              Open studio
            </button>

            {/* How it works → triggers 3D shatter reveal */}
            <button
              type="button"
              onClick={triggerShatter}
              onMouseEnter={() => {
                buttonLockHoverRef.current = 'A';
              }}
              onMouseLeave={() => {
                buttonLockHoverRef.current = null;
              }}
              aria-label="How it works"
              className={`absolute rounded-full bg-transparent hover:bg-white/[0.06] active:bg-white/[0.14] transition-colors cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-white/40 ${
                phase === 'idle' ? 'pointer-events-auto' : 'pointer-events-none'
              }`}
              style={{
                left: overlayMetrics.hits.howItWorks.x,
                top: overlayMetrics.hits.howItWorks.y,
                width: overlayMetrics.hits.howItWorks.w,
                height: overlayMetrics.hits.howItWorks.h,
              }}
            />
          </div>
        )}

        {/* Bottom Obsidian Scroll Cue */}
        {phase === 'idle' && (
          <button
            type="button"
            onClick={() => handleLaunchClick('exam')}
            aria-label="Scroll to PrashnPatra Studio"
            className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.2em] uppercase text-white/40 hover:text-white/85 transition-colors cursor-pointer"
          >
            <span>Scroll to studio</span>
            <ArrowDown className="w-3 h-3" />
          </button>
        )}
      </section>

      {/* Seamless Dark Obsidian Transitional Divider Band (#050507 → #07090F) */}
      <div
        className="relative w-full h-[80px] sm:h-[96px] flex flex-col items-center justify-end pb-5 px-5 sm:px-8"
        style={{
          background: 'linear-gradient(180deg, #050507 0%, #07080E 65%, #050507 100%)',
        }}
      >
        <div className="w-full max-w-[1440px] flex items-center justify-between gap-4 border-t border-white/[0.08] pt-3.5">
          <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-slate-400">
            PrashnPatra Studio
          </span>
          <button
            type="button"
            onClick={() => handleLaunchClick('exam')}
            className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-slate-200 hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
          >
            <span>Enter Workspace</span>
            <ArrowDown className="w-3 h-3" />
          </button>
          <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-[0.2em] text-slate-500">
            A4 Print • 3× PNG
          </span>
        </div>
      </div>
    </div>
  );
};
