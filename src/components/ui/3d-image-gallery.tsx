import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { ArrowLeft } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "../../lib/utils";
import { useLanguage } from "../../lib/i18n";
import { useTheme } from "../../lib/theme";
import {
  playCardHoverSound,
  playCardSelectSound,
  playModalCloseSound,
  playNavClickSound,
  playNavHoverSound,
} from "../../lib/gallery-audio";
import { GlyphBackground } from "./backgrounds-glyph";
import { SpotlightTabs } from "../spotlight/SpotlightTabs";
import type { ProjectTabCategory } from "../../lib/spotlight/tabs";
import ThumbnailImageViewer, { type GalleryImage } from "./thumbnail-image-viewer";
import {
  ExhibitionRoomPip,
  type ProjectedGalleryCard,
  type SpotlightOverride,
} from "./exhibition-room-pip";

/* =========================
   Card Context
   ========================= */

export type GalleryCard = {
  id: string;
  imageUrl: string;
  alt: string;
  title: string;
  category: Exclude<ProjectTabCategory, "all">;
  images?: GalleryImage[];
};

type CardContextType = {
  selectedCard: GalleryCard | null;
  setSelectedCard: (card: GalleryCard | null) => void;
  cards: GalleryCard[];
  activeCategory: ProjectTabCategory;
  setActiveCategory: (category: ProjectTabCategory) => void;
};

const CardContext = createContext<CardContextType | undefined>(undefined);

function useCard() {
  const ctx = useContext(CardContext);
  if (!ctx) throw new Error("useCard must be used within CardProvider");
  return ctx;
}

const GALLERY_CARDS: GalleryCard[] = [
  {
    id: "1",
    imageUrl:
      "https://cdn.21st.dev/assets/mirror/0b/0bde3453213018498801eea6d32f670e34048560b434d438a1810ebe88046215.png",
    alt: "Elegant Invitation",
    title: "Elegant Invitation",
    category: "editorial",
  },
  {
    id: "2",
    imageUrl:
      "https://cdn.21st.dev/assets/mirror/64/64a5362b2bfa9c7ea7c12b5cdd165b6c79970170da4d467b6c4f5e9033e2c066.png",
    alt: "Modern Design",
    title: "Modern Design",
    category: "modern",
  },
  {
    id: "3",
    imageUrl:
      "https://cdn.21st.dev/assets/mirror/49/49be4da035750873a123bc9c81903ab347baae78d9c70ac7152c14f25f454c81.png",
    alt: "Vintage Style",
    title: "Vintage Style",
    category: "classic",
  },
  {
    id: "4",
    imageUrl:
      "https://cdn.21st.dev/assets/mirror/24/240526315ffc906d509b8a679ba38f956cdb3c36e1918afe6c49baeebf763b44.png",
    alt: "Minimalist",
    title: "Minimalist",
    category: "modern",
  },
  {
    id: "5",
    imageUrl:
      "https://cdn.21st.dev/assets/mirror/30/30ba9b9fa625f61df356282d75b3b554108b88d1075f3285cac5d8915bb11316.png",
    alt: "Floral Design",
    title: "Floral Design",
    category: "artistic",
  },
  {
    id: "6",
    imageUrl:
      "https://cdn.21st.dev/assets/mirror/6c/6cb5ad41470b856d25eb796e9cb1acf58952c9cfb5eac5b0da1e83232e25e1a8.png",
    alt: "Geometric",
    title: "Geometric",
    category: "modern",
  },
  {
    id: "7",
    imageUrl:
      "https://cdn.21st.dev/assets/mirror/b6/b6586469e920479195c0d9785cdce7591a2364a8f5c7b82c33ba5e88ec7e4e28.png",
    alt: "Luxury Gold",
    title: "Luxury Gold",
    category: "classic",
  },
  {
    id: "8",
    imageUrl:
      "https://cdn.21st.dev/assets/mirror/04/04ee2e450914a6049150965c05fcba607f4018de965130d3f8bfbc8a14454a96.png",
    alt: "Rustic Style",
    title: "Rustic Style",
    category: "classic",
  },
  {
    id: "9",
    imageUrl:
      "https://cdn.21st.dev/assets/mirror/0d/0dff454f5ca30c372fb376f286b0cda91b77a1583687b1e99dc92de70ca74c64.png",
    alt: "Dark Modern",
    title: "Dark Modern",
    category: "modern",
  },
  {
    id: "10",
    imageUrl:
      "https://cdn.21st.dev/assets/mirror/05/0571e49357b471b2bf59f1d175ead5e14713b8bf2ef80cdc5eca2929c41db42b.png",
    alt: "Colorful Party",
    title: "Colorful Party",
    category: "artistic",
  },
  {
    id: "11",
    imageUrl:
      "https://cdn.21st.dev/assets/mirror/dc/dcf3747cf27202f2ea5e609ff9af333d6432f58022ca0ceec22642a74cf20155.png",
    alt: "Geometric II",
    title: "Geometric II",
    category: "modern",
  },
  {
    id: "12",
    imageUrl:
      "https://cdn.21st.dev/assets/mirror/1c/1ca1970513d6cf1fce9adc84795bc2267fe857622b56b012fae867fa434c9b30.png",
    alt: "Luxury Gold II",
    title: "Luxury Gold II",
    category: "classic",
  },
  {
    id: "13",
    imageUrl:
      "https://cdn.21st.dev/assets/mirror/eb/eb1b595b39d53e6decc587cd7b7adf11406c1e7032533e0741644043d59d24ad.png",
    alt: "Rustic Style II",
    title: "Rustic Style II",
    category: "classic",
  },
  {
    id: "14",
    imageUrl:
      "https://cdn.21st.dev/assets/mirror/39/39fbdf4ff627778abc4f475da5bdd9c009885bb969f7b85b88eb0f9f9c515a8b.png",
    alt: "Dark Modern II",
    title: "Dark Modern II",
    category: "editorial",
  },
  {
    id: "15",
    imageUrl:
      "https://cdn.21st.dev/assets/mirror/27/27578b0c5ad600dfed775687d12a81d3592b85c9bf0f69e0973c258ae083290a.png",
    alt: "Colorful Party II",
    title: "Colorful Party II",
    category: "artistic",
  },
  {
    id: "16",
    imageUrl:
      "https://cdn.21st.dev/assets/mirror/aa/aa6c587e34a9d0c098f576b1abe8b8e64cf8d9ea9288404df1abc0cebcdb81ab.png",
    alt: "Elegant Script",
    title: "Elegant Script",
    category: "editorial",
  },
  {
    id: "17",
    imageUrl:
      "https://cdn.21st.dev/assets/mirror/6c/6c7ac92910853f7eb8a61680a00abc1a192ce1869473c08f81e730ccdafa3be7.png",
    alt: "Watercolor Art",
    title: "Watercolor Art",
    category: "artistic",
  },
  {
    id: "18",
    imageUrl:
      "https://cdn.21st.dev/assets/mirror/35/356a4d83fb7af531d6e6d8ee8c14a1bf5cbc4300e5af2b55e1d5eed05709b759.png",
    alt: "Botanical",
    title: "Botanical",
    category: "editorial",
  },
];

function CardProvider({ children }: { children: React.ReactNode }) {
  const [selectedCard, setSelectedCard] = useState<GalleryCard | null>(null);
  const [activeCategory, setActiveCategory] =
    useState<ProjectTabCategory>("all");

  const value = useMemo(
    () => ({
      selectedCard,
      setSelectedCard,
      cards: GALLERY_CARDS,
      activeCategory,
      setActiveCategory,
    }),
    [selectedCard, activeCategory],
  );

  return <CardContext.Provider value={value}>{children}</CardContext.Provider>;
}

/* =========================
   Three.js Helpers
   ========================= */

function isSoftwareGL(gl: WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    if (!ext) return false;
    const renderer = String(
      gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) ?? "",
    );
    return /SwiftShader|llvmpipe|Microsoft Basic Render Driver/i.test(
      renderer,
    );
  } catch {
    return false;
  }
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function paintCardCanvas(
  canvas: HTMLCanvasElement,
  title: string,
  img?: HTMLImageElement,
) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.clearRect(0, 0, w, h);

  ctx.save();
  drawRoundedRectPath(ctx, 0, 0, w, h, 28);
  ctx.clip();

  const bgGrad = ctx.createLinearGradient(0, 0, w, h);
  bgGrad.addColorStop(0, "#141821");
  bgGrad.addColorStop(1, "#090b10");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const canvasRatio = w / h;
    let drawW = w;
    let drawH = h;
    let offsetX = 0;
    let offsetY = 0;
    if (imgRatio > canvasRatio) {
      drawH = h;
      drawW = h * imgRatio;
      offsetX = -(drawW - w) / 2;
    } else {
      drawW = w;
      drawH = w / imgRatio;
      offsetY = -(drawH - h) / 2;
    }
    ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  } else {
    ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w / 2, h * 0.44, 72, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(w / 2, h * 0.44, 42, 0, Math.PI * 2);
    ctx.stroke();
  }

  const scrim = ctx.createLinearGradient(0, h * 0.62, 0, h);
  scrim.addColorStop(0, "rgba(0, 0, 0, 0)");
  scrim.addColorStop(0.55, "rgba(0, 0, 0, 0.58)");
  scrim.addColorStop(1, "rgba(0, 0, 0, 0.94)");
  ctx.fillStyle = scrim;
  ctx.fillRect(0, h * 0.6, w, h * 0.4);

  ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
  ctx.font = "600 24px Inter, system-ui, -apple-system, sans-serif";
  ctx.textBaseline = "bottom";
  ctx.fillText(title, 24, h - 22, w - 48);

  ctx.restore();

  ctx.save();
  drawRoundedRectPath(ctx, 1.5, 1.5, w - 3, h - 3, 27);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

function createRoundedCardShape(width: number, height: number, radius: number) {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + height - radius);
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  shape.lineTo(x + radius, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  return shape;
}

/**
 * Distributes cards evenly across 3 staggered 360-degree rings
 * around the central viewer at (0, 0, 0) so none overlap or hide behind poles.
 */
function computePanoramicPlacements(count: number, sphereRadius: number) {
  const placements: Array<{ x: number; y: number; z: number }> = [];
  if (count <= 0) return placements;

  // Ring distribution: balanced equatorial + upper + lower bands
  const eqCount = Math.max(1, Math.round(count * 0.44));
  const remaining = count - eqCount;
  const upperCount = Math.ceil(remaining / 2);
  const lowerCount = remaining - upperCount;

  const rings: Array<{ items: number; elevationRad: number; phaseOffset: number }> =
    [
      { items: eqCount, elevationRad: 0, phaseOffset: 0 },
      {
        items: upperCount,
        elevationRad: THREE.MathUtils.degToRad(21),
        phaseOffset: Math.PI / Math.max(upperCount, 1),
      },
      {
        items: lowerCount,
        elevationRad: THREE.MathUtils.degToRad(-21),
        phaseOffset: Math.PI / (Math.max(lowerCount, 1) * 1.5),
      },
    ];

  for (const ring of rings) {
    if (ring.items <= 0) continue;
    const cosLat = Math.cos(ring.elevationRad);
    const sinLat = Math.sin(ring.elevationRad);
    for (let i = 0; i < ring.items; i++) {
      const theta = (i / ring.items) * Math.PI * 2 + ring.phaseOffset;
      // theta = 0 lies straight ahead along -Z where initial camera points
      const x = sphereRadius * cosLat * Math.sin(theta);
      const y = sphereRadius * sinLat;
      const z = -sphereRadius * cosLat * Math.cos(theta);
      placements.push({ x, y, z });
    }
  }

  return placements;
}

function computePanoramicAngles(count: number) {
  const angles: Array<{ azimuthDeg: number; elevationDeg: number }> = [];
  if (count <= 0) return angles;

  const eqCount = Math.max(1, Math.round(count * 0.44));
  const remaining = count - eqCount;
  const upperCount = Math.ceil(remaining / 2);
  const lowerCount = remaining - upperCount;

  const rings = [
    { items: eqCount, elevationDeg: 0, phaseOffset: 0 },
    {
      items: upperCount,
      elevationDeg: 21,
      phaseOffset: Math.PI / Math.max(upperCount, 1),
    },
    {
      items: lowerCount,
      elevationDeg: -21,
      phaseOffset: Math.PI / (Math.max(lowerCount, 1) * 1.5),
    },
  ];

  for (const ring of rings) {
    for (let i = 0; i < ring.items; i++) {
      const theta = (i / ring.items) * Math.PI * 2 + ring.phaseOffset;
      angles.push({
        azimuthDeg: THREE.MathUtils.radToDeg(theta),
        elevationDeg: ring.elevationDeg,
      });
    }
  }

  return angles;
}

/* =========================
   Interactive CSS-3D 360° Fallback
   ========================= */

function CssPanoramicViewport({
  active,
  projectedCardsRef,
  demoRotateVelRef,
}: {
  active: boolean;
  projectedCardsRef: React.MutableRefObject<ProjectedGalleryCard[]>;
  demoRotateVelRef: React.MutableRefObject<number>;
}) {
  const { cards, setSelectedCard, selectedCard, activeCategory } = useCard();
  const hostRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const cardBtnRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [size, setSize] = useState({ width: 1280, height: 720 });
  const sizeRef = useRef({ width: 1280, height: 720 });
  const viewRef = useRef({ yaw: 0, pitch: 0, fov: 56 });
  const targetViewRef = useRef({ yaw: 0, pitch: 0, fov: 56 });
  const velRef = useRef({ yaw: 0, pitch: 0 });
  const hoveredIdRef = useRef<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    moved: boolean;
  } | null>(null);
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{ dist: number; wasPinch: boolean }>({
    dist: 0,
    wasPinch: false,
  });
  const wasDragRef = useRef(false);

  const sphereRadiusPx = Math.max(460, Math.min(720, size.width * 0.62));
  const cardW = Math.round(Math.max(126, Math.min(182, size.width * 0.145)));
  const cardH = Math.round(cardW * 1.33);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const sync = () => {
      const width = Math.max(el.clientWidth, 1);
      const height = Math.max(el.clientHeight, 1);
      sizeRef.current = { width, height };
      setSize((prev) =>
        prev.width === width && prev.height === height ? prev : { width, height },
      );
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!active || selectedCard) return;
    let rafId = 0;
    let last = performance.now();
    let frameCount = 0;

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      const t = targetViewRef.current;
      const v = viewRef.current;
      const vel = velRef.current;

      if (!dragRef.current) {
        if (Math.abs(vel.yaw) > 0.01 || Math.abs(vel.pitch) > 0.01) {
          t.yaw += vel.yaw * dt * 60;
          t.pitch = THREE.MathUtils.clamp(t.pitch + vel.pitch * dt * 60, -48, 48);
          const damp = Math.exp(-5.5 * dt);
          vel.yaw *= damp;
          vel.pitch *= damp;
        } else if (hoveredIdRef.current === null) {
          const demoRad = demoRotateVelRef.current;
          const degSpeed =
            demoRad !== 0 ? THREE.MathUtils.radToDeg(demoRad) : -2.2;
          t.yaw += dt * degSpeed;
        }
      }

      const alpha = 1 - Math.exp(-14 * dt);
      v.yaw = THREE.MathUtils.lerp(v.yaw, t.yaw, alpha);
      v.pitch = THREE.MathUtils.lerp(v.pitch, t.pitch, alpha);
      v.fov = THREE.MathUtils.lerp(v.fov, t.fov, alpha);

      const curSize = sizeRef.current;
      const fovRad = THREE.MathUtils.degToRad(v.fov);
      const focalPx = Math.max(180, curSize.height / 2 / Math.tan(fovRad / 2));

      if (hostRef.current) {
        hostRef.current.style.perspective = `${focalPx.toFixed(1)}px`;
      }
      if (stageRef.current) {
        stageRef.current.style.transform = `translate3d(0, 0, ${focalPx.toFixed(1)}px) rotateX(${v.pitch.toFixed(3)}deg) rotateY(${v.yaw.toFixed(3)}deg)`;
      }

      // Sync projected bounds at ~12Hz for Pip without hitting DOM every frame
      if (frameCount++ % 5 === 0 && hostRef.current) {
        const hostRect = hostRef.current.getBoundingClientRect();
        const out = projectedCardsRef.current;
        for (let idx = 0; idx < cards.length; idx++) {
          const card = cards[idx]!;
          const btn = cardBtnRefs.current[idx];
          const matchesFilter =
            activeCategory === "all" || card.category === activeCategory;
          let entry = out[idx];
          if (!entry) {
            entry = {
              id: card.id,
              title: card.title,
              x: 0,
              y: 0,
              halfW: cardW / 2,
              halfH: cardH / 2,
              visible: false,
              matchesFilter,
            };
            out[idx] = entry;
          }
          entry.matchesFilter = matchesFilter;
          if (!btn) {
            entry.visible = false;
            continue;
          }
          const rect = btn.getBoundingClientRect();
          const cx = rect.left - hostRect.left + rect.width / 2;
          const cy = rect.top - hostRect.top + rect.height / 2;
          entry.x = cx;
          entry.y = cy;
          entry.halfW = rect.width / 2;
          entry.halfH = rect.height / 2;
          entry.visible =
            rect.width > 40 &&
            rect.width < hostRect.width * 0.65 &&
            rect.height > 50 &&
            cx >= 40 &&
            cx <= hostRect.width - 40 &&
            cy >= 40 &&
            cy <= hostRect.height - 40;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [active, selectedCard, cards, activeCategory, cardW, cardH, projectedCardsRef, demoRotateVelRef]);

  const angles = useMemo(
    () => computePanoramicAngles(cards.length),
    [cards.length],
  );

  return (
    <div
      ref={hostRef}
      onPointerDown={(e) => {
        if (!active || selectedCard) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        velRef.current = { yaw: 0, pitch: 0 };

        if (activePointersRef.current.size >= 2) {
          const pts = Array.from(activePointersRef.current.values());
          pinchRef.current = {
            dist: Math.hypot(pts[1]!.x - pts[0]!.x, pts[1]!.y - pts[0]!.y),
            wasPinch: true,
          };
          dragRef.current = null;
          wasDragRef.current = true;
          return;
        }

        pinchRef.current.wasPinch = false;
        dragRef.current = {
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          lastX: e.clientX,
          lastY: e.clientY,
          moved: false,
        };
      }}
      onPointerMove={(e) => {
        if (activePointersRef.current.has(e.pointerId)) {
          activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }

        if (activePointersRef.current.size >= 2) {
          const pts = Array.from(activePointersRef.current.values());
          const nextDist = Math.hypot(pts[1]!.x - pts[0]!.x, pts[1]!.y - pts[0]!.y);
          if (pinchRef.current.dist > 8 && nextDist > 8) {
            const ratio = pinchRef.current.dist / nextDist;
            targetViewRef.current.fov = THREE.MathUtils.clamp(
              targetViewRef.current.fov * ratio,
              22,
              76,
            );
          }
          pinchRef.current.dist = nextDist;
          pinchRef.current.wasPinch = true;
          wasDragRef.current = true;
          return;
        }

        const drag = dragRef.current;
        if (!drag || drag.pointerId !== e.pointerId) return;
        const dx = e.clientX - drag.lastX;
        const dy = e.clientY - drag.lastY;
        drag.lastX = e.clientX;
        drag.lastY = e.clientY;
        if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 5) {
          drag.moved = true;
        }
        const speed = 0.22 * (targetViewRef.current.fov / 56);
        const dYaw = -dx * speed;
        const dPitch = dy * speed;
        targetViewRef.current.yaw += dYaw;
        targetViewRef.current.pitch = THREE.MathUtils.clamp(
          targetViewRef.current.pitch + dPitch,
          -48,
          48,
        );
        velRef.current.yaw = THREE.MathUtils.lerp(velRef.current.yaw, dYaw * 0.45, 0.5);
        velRef.current.pitch = THREE.MathUtils.lerp(velRef.current.pitch, dPitch * 0.45, 0.5);
      }}
      onPointerUp={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
        activePointersRef.current.delete(e.pointerId);
        if (activePointersRef.current.size < 2) {
          pinchRef.current.dist = 0;
        }
        if (activePointersRef.current.size === 0) {
          wasDragRef.current = Boolean(dragRef.current?.moved || pinchRef.current.wasPinch);
          dragRef.current = null;
          pinchRef.current.wasPinch = false;
        } else {
          dragRef.current = null;
          wasDragRef.current = true;
        }
      }}
      onPointerCancel={(e) => {
        activePointersRef.current.delete(e.pointerId);
        if (activePointersRef.current.size < 2) {
          pinchRef.current.dist = 0;
        }
        if (activePointersRef.current.size === 0) {
          wasDragRef.current = false;
          dragRef.current = null;
          pinchRef.current.wasPinch = false;
        }
      }}
      onWheel={(e) => {
        if (!active || selectedCard) return;
        const dy = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
        targetViewRef.current.fov = THREE.MathUtils.clamp(
          targetViewRef.current.fov + dy * 0.055,
          22,
          76,
        );
      }}
      style={{ perspective: "680px", touchAction: "none" }}
      className={cn(
        "relative z-10 h-full w-full overflow-hidden select-none cursor-grab active:cursor-grabbing",
        active ? "pointer-events-auto" : "pointer-events-none",
      )}
    >
      <div
        ref={stageRef}
        className="absolute left-1/2 top-1/2 will-change-transform"
        style={{
          transformStyle: "preserve-3d",
          transform: "translate3d(0, 0, 680px) rotateX(0deg) rotateY(0deg)",
        }}
      >
        {cards.map((card, index) => {
          const angle = angles[index] ?? { azimuthDeg: 0, elevationDeg: 0 };
          const isHovered = hoveredId === card.id;
          const isFiltered = activeCategory !== "all";
          const matchesCategory =
            activeCategory === "all" || card.category === activeCategory;
          const highlightActive = isFiltered && matchesCategory;
          return (
            <button
              key={card.id}
              ref={(el) => {
                cardBtnRefs.current[index] = el;
              }}
              type="button"
              aria-label={card.title}
              onPointerEnter={() => {
                if (!dragRef.current) {
                  hoveredIdRef.current = card.id;
                  setHoveredId(card.id);
                  playCardHoverSound();
                }
              }}
              onPointerLeave={() => {
                if (hoveredIdRef.current === card.id) {
                  hoveredIdRef.current = null;
                }
                setHoveredId((prev) => (prev === card.id ? null : prev));
              }}
              onClick={() => {
                if (wasDragRef.current) {
                  wasDragRef.current = false;
                  return;
                }
                playCardSelectSound();
                setSelectedCard(card);
              }}
              className={cn(
                "group absolute left-0 top-0 overflow-hidden rounded-2xl border bg-[#0d1017] text-left transition-[transform,border-color,box-shadow,opacity] duration-250 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/50 dark:focus-visible:ring-white/80",
                highlightActive
                  ? "gallery-orange-card-pulse border-[#ff8660]"
                  : "border-neutral-900/20 shadow-[0_18px_40px_rgba(0,0,0,0.22)] hover:border-neutral-900/60 dark:border-white/25 dark:shadow-[0_18px_45px_rgba(0,0,0,0.85)] dark:hover:border-white/70",
              )}
              style={{
                width: cardW,
                height: cardH,
                marginLeft: -cardW / 2,
                marginTop: -cardH / 2,
                opacity: matchesCategory ? 1 : 0.16,
                backfaceVisibility: "hidden",
                transform: `rotateY(${angle.azimuthDeg}deg) rotateX(${angle.elevationDeg}deg) translateZ(${-sphereRadiusPx}px) scale(${isHovered ? 1.12 : highlightActive ? 1.07 : matchesCategory ? 1 : 0.72})`,
              }}
            >
              <img
                src={card.imageUrl}
                alt={card.alt}
                draggable={false}
                className="h-full w-full object-cover"
              />
              {highlightActive && (
                <span
                  aria-hidden="true"
                  className="gallery-orange-dot-pulse pointer-events-none absolute right-2.5 top-2.5 z-10 h-2.5 w-2.5 rounded-full bg-[#ff8660]"
                />
              )}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent px-3 pb-2.5 pt-8">
                <p className="truncate text-xs font-semibold tracking-tight text-white">
                  {card.title}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* =========================
   Dynamic Museum Exhibition Spotlights
   ========================= */

type PointerNormRef = React.RefObject<{
  x: number;
  y: number;
  active: boolean;
}>;

function ExhibitionSpotlights({
  active,
  dimmed,
  pointerRef,
  spotlightOverrideRef,
}: {
  active: boolean;
  dimmed: boolean;
  pointerRef: PointerNormRef;
  spotlightOverrideRef: React.MutableRefObject<SpotlightOverride>;
}) {
  const { isDark } = useTheme();
  const reduceMotion = Boolean(useReducedMotion());
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const leftBeamRef = useRef<HTMLDivElement | null>(null);
  const rightBeamRef = useRef<HTMLDivElement | null>(null);
  const spotPoolRef = useRef<HTMLDivElement | null>(null);
  const sizeRef = useRef({ w: 1280, h: 720 });

  useEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    const syncSize = () => {
      sizeRef.current.w = Math.max(overlay.clientWidth, 1);
      sizeRef.current.h = Math.max(overlay.clientHeight, 1);
      if (spotPoolRef.current) {
        const spotDiameter = Math.round(
          Math.max(460, Math.min(940, sizeRef.current.w * 0.62)),
        );
        spotPoolRef.current.style.width = `${spotDiameter}px`;
        spotPoolRef.current.style.height = `${spotDiameter}px`;
      }
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(overlay);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!active || dimmed) return;

    let sx = 0.5;
    let sy = 0.46;
    let rafId = 0;
    let last = performance.now();
    const startedAt = last;

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const elapsed = (now - startedAt) / 1000;

      const w = sizeRef.current.w;
      const h = sizeRef.current.h;

      const ptr = pointerRef.current;
      const override = spotlightOverrideRef.current;
      let tx = 0.5;
      let ty = 0.46;

      if (override.active) {
        tx = override.x;
        ty = override.y;
      } else if (ptr.active) {
        tx = ptr.x;
        ty = ptr.y;
      } else if (!reduceMotion) {
        tx = 0.5 + Math.sin(elapsed * 0.42) * 0.16;
        ty = 0.46 + Math.cos(elapsed * 0.31) * 0.07;
      }

      // Exponential smoothing independent of refresh rate (60Hz / 120Hz / 144Hz)
      const alpha = reduceMotion
        ? 1
        : 1 - Math.exp(-(override.active ? 14.5 : 13.5) * dt);
      sx += (tx - sx) * alpha;
      sy += (ty - sy) * alpha;

      const px = sx * w;
      const py = sy * h;

      // Pure GPU-composited transforms (no SVG feGaussianBlur or radial CSS var repaints)
      const anchorY = -24;
      const baseLen = 600;

      if (leftBeamRef.current) {
        const dxL = px - w * 0.24;
        const dyL = Math.max(40, py - anchorY);
        const angleL = Math.atan2(-dxL, dyL);
        const scaleYL = Math.max(0.4, (Math.hypot(dxL, dyL) + 140) / baseLen);
        leftBeamRef.current.style.transform = `translate3d(-50%, 0, 0) rotate(${angleL.toFixed(4)}rad) scaleY(${scaleYL.toFixed(4)})`;
      }

      if (rightBeamRef.current) {
        const dxR = px - w * 0.76;
        const dyR = Math.max(40, py - anchorY);
        const angleR = Math.atan2(-dxR, dyR);
        const scaleYR = Math.max(0.4, (Math.hypot(dxR, dyR) + 140) / baseLen);
        rightBeamRef.current.style.transform = `translate3d(-50%, 0, 0) rotate(${angleR.toFixed(4)}rad) scaleY(${scaleYR.toFixed(4)})`;
      }

      if (spotPoolRef.current) {
        spotPoolRef.current.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -50%)`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [active, dimmed, pointerRef, spotlightOverrideRef, reduceMotion]);

  return (
    <div
      ref={overlayRef}
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 z-[14] overflow-hidden transition-opacity duration-350 ease-out",
        active && !dimmed ? "opacity-100" : "opacity-0",
      )}
    >
      {/* Overhead angled gallery track-light shafts (100% GPU transform-only) */}
      <div
        className={cn(
          "absolute inset-0",
          isDark ? "mix-blend-screen" : "mix-blend-multiply",
        )}
      >
        <div
          ref={leftBeamRef}
          className="absolute left-[24%] top-[-24px] h-[600px] w-[clamp(220px,30vw,420px)] origin-top will-change-transform"
          style={{
            background: isDark
              ? "linear-gradient(180deg, rgba(255, 250, 238, 0.2) 0%, rgba(241, 245, 249, 0.08) 46%, rgba(241, 245, 249, 0) 100%)"
              : "linear-gradient(180deg, rgba(255, 134, 96, 0.12) 0%, rgba(249, 115, 22, 0.045) 46%, rgba(249, 115, 22, 0) 100%)",
            WebkitMaskImage:
              "linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.28) 22%, rgba(0,0,0,0.95) 50%, rgba(0,0,0,0.28) 78%, transparent 100%)",
            maskImage:
              "linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.28) 22%, rgba(0,0,0,0.95) 50%, rgba(0,0,0,0.28) 78%, transparent 100%)",
            transform: "translate3d(-50%, 0, 0) rotate(-0.32rad) scaleY(1)",
          }}
        />
        <div
          ref={rightBeamRef}
          className="absolute left-[76%] top-[-24px] h-[600px] w-[clamp(220px,30vw,420px)] origin-top will-change-transform"
          style={{
            background: isDark
              ? "linear-gradient(180deg, rgba(255, 248, 232, 0.17) 0%, rgba(226, 232, 240, 0.07) 46%, rgba(226, 232, 240, 0) 100%)"
              : "linear-gradient(180deg, rgba(255, 134, 96, 0.1) 0%, rgba(249, 115, 22, 0.035) 46%, rgba(249, 115, 22, 0) 100%)",
            WebkitMaskImage:
              "linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.28) 22%, rgba(0,0,0,0.95) 50%, rgba(0,0,0,0.28) 78%, transparent 100%)",
            maskImage:
              "linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.28) 22%, rgba(0,0,0,0.95) 50%, rgba(0,0,0,0.28) 78%, transparent 100%)",
            transform: "translate3d(-50%, 0, 0) rotate(0.32rad) scaleY(1)",
          }}
        />
      </div>

      {/* Ceiling fixture subtle ambient halos */}
      <div
        className="absolute inset-x-0 top-0 h-24 opacity-70"
        style={{
          background: isDark
            ? "radial-gradient(ellipse 140px 44px at 24% 0%, rgba(255,248,232,0.22), transparent 75%), radial-gradient(ellipse 140px 44px at 76% 0%, rgba(255,248,232,0.18), transparent 75%)"
            : "radial-gradient(ellipse 140px 44px at 24% 0%, rgba(255,134,96,0.14), transparent 75%), radial-gradient(ellipse 140px 44px at 76% 0%, rgba(255,134,96,0.12), transparent 75%)",
        }}
      />

      {/* Static peripheral museum vignette (paints once, zero per-frame invalidation) */}
      <div
        className="absolute inset-0"
        style={{
          background: isDark
            ? "radial-gradient(circle at 50% 48%, transparent 38%, rgba(0, 0, 0, 0.34) 100%)"
            : "radial-gradient(circle at 50% 48%, transparent 42%, rgba(28, 25, 23, 0.08) 100%)",
        }}
      />

      {/* GPU-translated soft spotlight aura following pointer */}
      <div
        ref={spotPoolRef}
        className="absolute left-0 top-0 rounded-full will-change-transform"
        style={{
          width: "640px",
          height: "640px",
          background: isDark
            ? "radial-gradient(circle, rgba(255, 250, 238, 0.16) 0%, rgba(241, 245, 249, 0.055) 42%, transparent 72%)"
            : "radial-gradient(circle, rgba(255, 255, 255, 0.26) 0%, rgba(255, 134, 96, 0.065) 42%, transparent 72%)",
          transform: "translate3d(50vw, 46vh, 0) translate(-50%, -50%)",
        }}
      />
    </div>
  );
}

/* =========================
   Centered 360° WebGL Viewport
   ========================= */

function StellarGalaxyViewport({
  active,
  projectedCardsRef,
  spotlightOverrideRef,
  demoRotateVelRef,
}: {
  active: boolean;
  projectedCardsRef: React.MutableRefObject<ProjectedGalleryCard[]>;
  spotlightOverrideRef: React.MutableRefObject<SpotlightOverride>;
  demoRotateVelRef: React.MutableRefObject<number>;
}) {
  const { cards, setSelectedCard, selectedCard, activeCategory } = useCard();
  const { isDark } = useTheme();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const setSelectedCardRef = useRef(setSelectedCard);
  const selectedCardRef = useRef(selectedCard);
  const activeRef = useRef(active);
  const activeCategoryRef = useRef(activeCategory);
  const isDarkRef = useRef(isDark);
  const playbackSyncRef = useRef<(() => void) | null>(null);
  const [useCssFallback, setUseCssFallback] = useState(false);

  setSelectedCardRef.current = setSelectedCard;
  selectedCardRef.current = selectedCard;
  activeRef.current = active;
  activeCategoryRef.current = activeCategory;
  isDarkRef.current = isDark;

  useEffect(() => {
    playbackSyncRef.current?.();
  }, [active, selectedCard]);

  useEffect(() => {
    if (useCssFallback) return;
    const container = mountRef.current;
    if (!container) return;

    let disposed = false;

    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: true,
      depth: true,
      stencil: true,
      powerPreference: "high-performance",
      failIfMajorPerformanceCaveat: false,
    }) as WebGL2RenderingContext | null;

    if (!gl) {
      setUseCssFallback(true);
      return;
    }

    const isSoftware = isSoftwareGL(gl);
    const maxDpr = isSoftware ? 1 : 1.5;

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        context: gl,
        antialias: !isSoftware,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setUseCssFallback(true);
      return;
    }

    const scene = new THREE.Scene();
    const defaultFov = 56;
    const camera = new THREE.PerspectiveCamera(
      defaultFov,
      width / height,
      0.05,
      120,
    );
    // Viewer sits at the exact center (0, 0, 0), initially looking toward -Z
    camera.position.set(0, 0, 0.01);

    renderer.setClearColor(0x000000, 0);
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.touchAction = "none";
    container.appendChild(renderer.domElement);

    // 360-degree inside-out OrbitControls locked at the center
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0, 0);
    controls.enablePan = false;
    controls.enableZoom = false; // Smooth FOV wheel zoom keeps viewer centered
    controls.enableDamping = true;
    controls.dampingFactor = 0.068;
    controls.minDistance = 0.01;
    controls.maxDistance = 0.01;
    controls.minPolarAngle = THREE.MathUtils.degToRad(24);
    controls.maxPolarAngle = THREE.MathUtils.degToRad(156);
    controls.rotateSpeed = -0.6;
    controls.update();

    // Outer 360° Gallery Sphere Group
    const galaxyGroup = new THREE.Group();
    scene.add(galaxyGroup);

    const disposableGeometries: THREE.BufferGeometry[] = [];
    const disposableMaterials: THREE.Material[] = [];
    const disposableTextures: THREE.Texture[] = [];

    // Delicate surrounding orbital horizon rings framing the 360° room (behind the cards)
    const sphereRadius = 9.0;
    const eqRingGeo = new THREE.TorusGeometry(sphereRadius + 1.4, 0.014, 8, 96);
    const eqRingMat = new THREE.MeshBasicMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.24,
    });
    const eqRing = new THREE.Mesh(eqRingGeo, eqRingMat);
    eqRing.rotation.x = Math.PI / 2;
    galaxyGroup.add(eqRing);
    disposableGeometries.push(eqRingGeo);
    disposableMaterials.push(eqRingMat);

    const tiltRingGeo = new THREE.TorusGeometry(sphereRadius + 1.8, 0.012, 8, 96);
    const tiltRingMat = new THREE.MeshBasicMaterial({
      color: "#e2e8f0",
      transparent: true,
      opacity: 0.16,
    });
    const tiltRing = new THREE.Mesh(tiltRingGeo, tiltRingMat);
    tiltRing.rotation.set(Math.PI / 3, Math.PI / 6, 0);
    galaxyGroup.add(tiltRing);
    disposableGeometries.push(tiltRingGeo);
    disposableMaterials.push(tiltRingMat);

    // Subtle floating light motes orbiting the perimeter
    const orbGeo = new THREE.SphereGeometry(1, 8, 8);
    disposableGeometries.push(orbGeo);
    const orbMat = new THREE.MeshBasicMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.65,
    });
    disposableMaterials.push(orbMat);

    for (let i = 0; i < 24; i++) {
      const r = sphereRadius + 2.2 + (i % 4) * 1.2;
      const a = (i / 24) * Math.PI * 2;
      const elev = Math.sin(i * 1.4) * 4.8;
      const orb = new THREE.Mesh(orbGeo, orbMat);
      orb.position.set(Math.cos(a) * r, elev, Math.sin(a) * r);
      orb.scale.setScalar(0.035 + (i % 3) * 0.015);
      galaxyGroup.add(orb);
    }

    // Cards placed cleanly in 3 staggered 360° rings around the center (0, 0, 0)
    const cardWidth = 1.95;
    const cardHeight = 2.6;
    const cardFrontGeo = new THREE.PlaneGeometry(cardWidth, cardHeight);
    const cardBackShape = createRoundedCardShape(
      cardWidth + 0.08,
      cardHeight + 0.08,
      0.16,
    );
    const cardBackGeo = new THREE.ShapeGeometry(cardBackShape, 10);
    const accentFrameShape = createRoundedCardShape(
      cardWidth + 0.2,
      cardHeight + 0.2,
      0.21,
    );
    const accentFrameGeo = new THREE.ShapeGeometry(accentFrameShape, 10);
    const beaconDotGeo = new THREE.CircleGeometry(0.058, 20);
    const beaconHaloGeo = new THREE.CircleGeometry(0.16, 24);
    disposableGeometries.push(
      cardFrontGeo,
      cardBackGeo,
      accentFrameGeo,
      beaconDotGeo,
      beaconHaloGeo,
    );

    const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 2);
    const placements = computePanoramicPlacements(cards.length, sphereRadius);

    type CardItem = {
      card: GalleryCard;
      group: THREE.Group;
      backMat: THREE.MeshBasicMaterial;
      frontMat: THREE.MeshBasicMaterial;
      accentFrameMat: THREE.MeshBasicMaterial;
      beaconDotMat: THREE.MeshBasicMaterial;
      beaconHaloMat: THREE.MeshBasicMaterial;
      beaconHaloMesh: THREE.Mesh;
      baseX: number;
      baseY: number;
      baseZ: number;
      index: number;
      lit: number;
      hoverBlend: number;
    };

    const cardItems: CardItem[] = [];
    const hitMeshes: THREE.Mesh[] = [];
    projectedCardsRef.current.length = cards.length;

    cards.forEach((card, index) => {
      const pos = placements[index] ?? { x: 0, y: 0, z: -sphereRadius };

      const cardGroup = new THREE.Group();
      cardGroup.position.set(pos.x, pos.y, pos.z);
      cardGroup.lookAt(0, 0, 0);

      const accentFrameMat = new THREE.MeshBasicMaterial({
        color: "#ff7a3d",
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const accentFrameMesh = new THREE.Mesh(accentFrameGeo, accentFrameMat);
      accentFrameMesh.position.z = -0.022;
      cardGroup.add(accentFrameMesh);
      disposableMaterials.push(accentFrameMat);

      const backMat = new THREE.MeshBasicMaterial({
        color: "#1e293b",
        side: THREE.DoubleSide,
      });
      const backMesh = new THREE.Mesh(cardBackGeo, backMat);
      backMesh.position.z = -0.012;
      cardGroup.add(backMesh);
      disposableMaterials.push(backMat);

      const offscreen = document.createElement("canvas");
      offscreen.width = 384;
      offscreen.height = 512;
      paintCardCanvas(offscreen, card.title);

      const tex = new THREE.CanvasTexture(offscreen);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      tex.needsUpdate = true;
      disposableTextures.push(tex);

      const frontMat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        side: THREE.FrontSide,
      });
      const frontMesh = new THREE.Mesh(cardFrontGeo, frontMat);
      frontMesh.position.z = 0.008;
      frontMesh.userData = { cardIndex: index };
      cardGroup.add(frontMesh);
      disposableMaterials.push(frontMat);

      const beaconHaloMat = new THREE.MeshBasicMaterial({
        color: "#ff6b2b",
        transparent: true,
        opacity: 0,
        side: THREE.FrontSide,
        depthWrite: false,
      });
      const beaconHaloMesh = new THREE.Mesh(beaconHaloGeo, beaconHaloMat);
      beaconHaloMesh.position.set(
        cardWidth / 2 - 0.16,
        cardHeight / 2 - 0.16,
        0.018,
      );
      cardGroup.add(beaconHaloMesh);
      disposableMaterials.push(beaconHaloMat);

      const beaconDotMat = new THREE.MeshBasicMaterial({
        color: "#ff9b66",
        transparent: true,
        opacity: 0,
        side: THREE.FrontSide,
      });
      const beaconDotMesh = new THREE.Mesh(beaconDotGeo, beaconDotMat);
      beaconDotMesh.position.set(
        cardWidth / 2 - 0.16,
        cardHeight / 2 - 0.16,
        0.022,
      );
      cardGroup.add(beaconDotMesh);
      disposableMaterials.push(beaconDotMat);

      galaxyGroup.add(cardGroup);
      hitMeshes.push(frontMesh);
      cardItems.push({
        card,
        group: cardGroup,
        backMat,
        frontMat,
        accentFrameMat,
        beaconDotMat,
        beaconHaloMat,
        beaconHaloMesh,
        baseX: pos.x,
        baseY: pos.y,
        baseZ: pos.z,
        index,
        lit: 0.35,
        hoverBlend: 0,
      });

      projectedCardsRef.current[index] = {
        id: card.id,
        title: card.title,
        x: 0,
        y: 0,
        halfW: 60,
        halfH: 80,
        visible: false,
        matchesFilter: true,
      };

      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        if (disposed) return;
        paintCardCanvas(offscreen, card.title, img);
        tex.needsUpdate = true;
      };
      img.src = card.imageUrl;
    });

    // Raycaster & Pointer Interaction (cached bounds + once-per-frame raycasting)
    const raycaster = new THREE.Raycaster();
    const spotRaycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(-99, -99);
    const smoothedSpotNdc = new THREE.Vector2(0, 0.05);
    const _cardWorldPos = new THREE.Vector3();
    const _camForward = new THREE.Vector3();
    const _rawWorldPos = new THREE.Vector3();
    const _toCard = new THREE.Vector3();
    const _projNdc = new THREE.Vector3();

    let viewW = width;
    let viewH = height;
    let rectLeft = 0;
    let rectTop = 0;
    const syncCanvasBounds = () => {
      const rect = renderer.domElement.getBoundingClientRect();
      rectLeft = rect.left;
      rectTop = rect.top;
      if (rect.width > 0) viewW = rect.width;
      if (rect.height > 0) viewH = rect.height;
    };
    syncCanvasBounds();

    let pointerActive = false;
    let hoveredIndex: number | null = null;
    let pointerDownPos: { x: number; y: number } | null = null;
    let targetFov = defaultFov;
    let lastCursorStyle = "grab";
    const activeTouchPointers = new Map<number, { x: number; y: number }>();
    let prevPinchDistance: number | null = null;
    let wasMultiTouchPinch = false;

    const getPinchDistance = (): number | null => {
      if (activeTouchPointers.size < 2) return null;
      const pts = Array.from(activeTouchPointers.values());
      return Math.hypot(pts[1]!.x - pts[0]!.x, pts[1]!.y - pts[0]!.y);
    };

    const setCanvasCursor = (next: string) => {
      if (lastCursorStyle !== next) {
        lastCursorStyle = next;
        renderer.domElement.style.cursor = next;
      }
    };

    const updatePointerFromEvent = (e: PointerEvent) => {
      if (viewW <= 0 || viewH <= 0) return;
      pointer.x = ((e.clientX - rectLeft) / viewW) * 2 - 1;
      pointer.y = -((e.clientY - rectTop) / viewH) * 2 + 1;
      pointerActive = true;
    };

    const pickCardIndex = (): number | null => {
      if (!activeRef.current || selectedCardRef.current) return null;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length === 0) return null;
      const idx = hits[0]!.object.userData?.cardIndex;
      return typeof idx === "number" ? idx : null;
    };

    // Capture-phase multi-touch handler intercepts 2-finger pinch before OrbitControls
    const handleCapturePointerDown = (e: PointerEvent) => {
      if (e.pointerType !== "touch") return;
      if (!activeRef.current || selectedCardRef.current) return;
      activeTouchPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activeTouchPointers.size >= 2) {
        controls.enabled = false;
        wasMultiTouchPinch = true;
        pointerDownPos = null;
        prevPinchDistance = getPinchDistance();
        e.stopPropagation();
      }
    };

    const handleCapturePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "touch") return;
      if (!activeTouchPointers.has(e.pointerId)) return;
      activeTouchPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activeTouchPointers.size >= 2) {
        e.stopPropagation();
        const nextDist = getPinchDistance();
        if (
          prevPinchDistance !== null &&
          nextDist !== null &&
          prevPinchDistance > 8 &&
          nextDist > 8
        ) {
          const ratio = prevPinchDistance / nextDist;
          targetFov = THREE.MathUtils.clamp(targetFov * ratio, 18, 78);
        }
        prevPinchDistance = nextDist;
      }
    };

    const handleCapturePointerEnd = (e: PointerEvent) => {
      if (e.pointerType !== "touch") return;
      activeTouchPointers.delete(e.pointerId);
      if (activeTouchPointers.size < 2) {
        prevPinchDistance = null;
      }
      if (activeTouchPointers.size === 0) {
        controls.enabled = true;
        if (wasMultiTouchPinch) {
          pointerDownPos = null;
          window.setTimeout(() => {
            wasMultiTouchPinch = false;
          }, 0);
        }
      }
    };

    const handlePreventTouchZoom = (e: TouchEvent) => {
      if (e.touches.length >= 2) {
        e.preventDefault();
      }
    };

    const handleGesturePrevent = (e: Event) => {
      e.preventDefault();
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (activeTouchPointers.size >= 2) return;
      updatePointerFromEvent(e);
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (activeTouchPointers.size >= 2 || wasMultiTouchPinch) return;
      syncCanvasBounds();
      updatePointerFromEvent(e);
      pointerDownPos = { x: e.clientX, y: e.clientY };
      if (hoveredIndex === null) {
        setCanvasCursor("grabbing");
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (wasMultiTouchPinch || activeTouchPointers.size > 0) {
        pointerDownPos = null;
        return;
      }
      updatePointerFromEvent(e);
      const start = pointerDownPos;
      pointerDownPos = null;
      const hitIdx = pickCardIndex();
      hoveredIndex = hitIdx;
      setCanvasCursor(hitIdx !== null ? "pointer" : "grab");

      if (start && hitIdx !== null) {
        const dist = Math.hypot(e.clientX - start.x, e.clientY - start.y);
        if (dist <= 7) {
          playCardSelectSound();
          setSelectedCardRef.current(cardItems[hitIdx]!.card);
        }
      }
    };

    const handleWindowPointerUp = () => {
      if (pointerDownPos !== null) {
        pointerDownPos = null;
        setCanvasCursor(hoveredIndex !== null ? "pointer" : "grab");
      }
    };

    const handlePointerLeave = () => {
      hoveredIndex = null;
      pointerDownPos = null;
      pointerActive = false;
      setCanvasCursor("grab");
    };

    const handleWheel = (e: WheelEvent) => {
      if (!activeRef.current || selectedCardRef.current) return;
      e.preventDefault();
      let dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 32;
      else if (e.deltaMode === 2) dy *= 300;
      const multiplier = e.ctrlKey ? 0.14 : 0.068;
      targetFov = THREE.MathUtils.clamp(targetFov + dy * multiplier, 18, 78);
    };

    renderer.domElement.style.cursor = "grab";
    renderer.domElement.addEventListener("pointerdown", handleCapturePointerDown, {
      capture: true,
    });
    renderer.domElement.addEventListener("pointermove", handleCapturePointerMove, {
      capture: true,
    });
    window.addEventListener("pointerup", handleCapturePointerEnd, {
      capture: true,
    });
    window.addEventListener("pointercancel", handleCapturePointerEnd, {
      capture: true,
    });
    renderer.domElement.addEventListener("touchmove", handlePreventTouchZoom, {
      passive: false,
    });
    renderer.domElement.addEventListener("gesturestart", handleGesturePrevent, {
      passive: false,
    });
    renderer.domElement.addEventListener("gesturechange", handleGesturePrevent, {
      passive: false,
    });
    renderer.domElement.addEventListener("pointermove", handlePointerMove, {
      passive: true,
    });
    renderer.domElement.addEventListener("pointerdown", handlePointerDown);
    renderer.domElement.addEventListener("pointerup", handlePointerUp);
    renderer.domElement.addEventListener("pointerleave", handlePointerLeave);
    window.addEventListener("pointerup", handleWindowPointerUp, { passive: true });
    window.addEventListener("scroll", syncCanvasBounds, { passive: true });
    renderer.domElement.addEventListener("wheel", handleWheel, {
      passive: false,
    });

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const nextW = Math.max(entry.contentRect.width, 1);
      const nextH = Math.max(entry.contentRect.height, 1);
      viewW = nextW;
      viewH = nextH;
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
      syncCanvasBounds();
      if (!isLoopRunning && !disposed) {
        renderer.render(scene, camera);
      }
    });
    resizeObserver.observe(container);

    // Theme material cache
    let appliedTheme: boolean | null = null;
    const syncThemeColors = (darkTheme: boolean) => {
      if (appliedTheme === darkTheme) return;
      appliedTheme = darkTheme;
      eqRingMat.color.setHex(darkTheme ? 0xffffff : 0x1c1917);
      eqRingMat.opacity = darkTheme ? 0.24 : 0.16;
      tiltRingMat.color.setHex(darkTheme ? 0xe2e8f0 : 0x78716c);
      tiltRingMat.opacity = darkTheme ? 0.16 : 0.12;
      orbMat.color.setHex(darkTheme ? 0xffffff : 0xea580c);
      orbMat.opacity = darkTheme ? 0.65 : 0.42;
    };

    // Animation Loop
    const clock = new THREE.Clock();
    const _tmpColor = new THREE.Color();
    const _orangeDim = new THREE.Color(0x4a1d0b);
    const _orangeBright = new THREE.Color(0xff7d45);
    const reduceMotionMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let rafId = 0;
    let isLoopRunning = false;
    let renderedWarmup = false;

    const renderFrame = (delta: number, elapsed: number) => {
      const reducedMotion = reduceMotionMq.matches;
      const blink = reducedMotion
        ? 1
        : Math.pow(0.5 + 0.5 * Math.sin(elapsed * 4.5), 1.35);

      // Once-per-frame hover raycast (skipped while dragging)
      if (pointerActive && pointerDownPos === null && activeRef.current && !selectedCardRef.current) {
        const hitIdx = pickCardIndex();
        if (hitIdx !== null && hitIdx !== hoveredIndex) {
          playCardHoverSound();
        }
        hoveredIndex = hitIdx;
        setCanvasCursor(hitIdx !== null ? "pointer" : "grab");
      } else if (pointerDownPos !== null) {
        setCanvasCursor("grabbing");
      }

      // Smooth FOV zoom while keeping viewer strictly centered at (0,0,0)
      if (Math.abs(camera.fov - targetFov) > 0.01) {
        camera.fov = THREE.MathUtils.lerp(
          camera.fov,
          targetFov,
          1 - Math.exp(-12 * delta),
        );
        camera.updateProjectionMatrix();
      }
      controls.rotateSpeed = -0.6 * (camera.fov / defaultFov);
      // Normalize damping across 60Hz / 120Hz / 144Hz monitors
      controls.dampingFactor =
        1 - Math.pow(1 - 0.072, Math.max(delta, 0.001) * 60);

      // Very gentle panoramic drift (plus smooth intro demonstration sweep when active)
      if (
        hoveredIndex === null &&
        pointerDownPos === null &&
        !selectedCardRef.current
      ) {
        const demoVel = demoRotateVelRef.current;
        galaxyGroup.rotation.y += delta * (demoVel !== 0 ? demoVel : 0.022);
      }

      tiltRing.rotation.z += delta * 0.05;
      eqRing.rotation.z -= delta * 0.03;

      const scaleLerpAlpha = 1 - Math.exp(-13.5 * delta);
      const posLerpAlpha = 1 - Math.exp(-7.5 * delta);
      const spotLerpAlpha = 1 - Math.exp(-13 * delta);
      const parallaxAlpha = 1 - Math.exp(-6.5 * delta);

      const override = spotlightOverrideRef.current;
      const spotTargetX = override.active
        ? THREE.MathUtils.clamp(override.x * 2 - 1, -1, 1)
        : pointerActive
          ? THREE.MathUtils.clamp(pointer.x, -1, 1)
          : Math.sin(elapsed * 0.42) * 0.32;
      const spotTargetY = override.active
        ? THREE.MathUtils.clamp(-(override.y * 2 - 1), -1, 1)
        : pointerActive
          ? THREE.MathUtils.clamp(pointer.y, -1, 1)
          : 0.08 + Math.cos(elapsed * 0.31) * 0.14;

      smoothedSpotNdc.x = THREE.MathUtils.lerp(
        smoothedSpotNdc.x,
        spotTargetX,
        spotLerpAlpha,
      );
      smoothedSpotNdc.y = THREE.MathUtils.lerp(
        smoothedSpotNdc.y,
        spotTargetY,
        spotLerpAlpha,
      );

      // Subtle tactile cursor depth parallax across the 360° room
      if (!reducedMotion && pointerActive && pointerDownPos === null) {
        galaxyGroup.position.x = THREE.MathUtils.lerp(
          galaxyGroup.position.x,
          -smoothedSpotNdc.x * 0.15,
          parallaxAlpha,
        );
        galaxyGroup.position.y = THREE.MathUtils.lerp(
          galaxyGroup.position.y,
          -smoothedSpotNdc.y * 0.12,
          parallaxAlpha,
        );
        eqRing.rotation.x = THREE.MathUtils.lerp(
          eqRing.rotation.x,
          Math.PI / 2 + smoothedSpotNdc.y * 0.035,
          parallaxAlpha,
        );
      } else {
        galaxyGroup.position.x = THREE.MathUtils.lerp(
          galaxyGroup.position.x,
          0,
          parallaxAlpha,
        );
        galaxyGroup.position.y = THREE.MathUtils.lerp(
          galaxyGroup.position.y,
          0,
          parallaxAlpha,
        );
      }

      spotRaycaster.setFromCamera(smoothedSpotNdc, camera);
      const spotDir = spotRaycaster.ray.direction;

      const darkTheme = isDarkRef.current;
      syncThemeColors(darkTheme);

      controls.update();
      camera.getWorldDirection(_camForward);

      const fovScaleDenom =
        sphereRadius * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
      const approxHalfH = ((cardHeight * 0.5) / fovScaleDenom) * (viewH * 0.5);
      const approxHalfW = approxHalfH * (cardWidth / cardHeight);

      const filter = activeCategoryRef.current;
      const isFiltered = filter !== "all";
      const outProjected = projectedCardsRef.current;

      for (let i = 0; i < cardItems.length; i++) {
        const item = cardItems[i]!;
        const isHovered = hoveredIndex === item.index;
        const matchesFilter = !isFiltered || item.card.category === filter;
        const highlightActive = isFiltered && matchesFilter;

        item.hoverBlend = THREE.MathUtils.lerp(
          item.hoverBlend,
          isHovered ? 1 : 0,
          scaleLerpAlpha,
        );

        const floatY = Math.sin(elapsed * 0.75 + item.index * 0.7) * 0.1;
        const radialPull = 1 - 0.044 * item.hoverBlend;
        const targetX = item.baseX * radialPull;
        const targetY = item.baseY * radialPull + floatY;
        const targetZ = item.baseZ * radialPull;

        item.group.position.x = THREE.MathUtils.lerp(
          item.group.position.x,
          targetX,
          scaleLerpAlpha,
        );
        item.group.position.y = THREE.MathUtils.lerp(
          item.group.position.y,
          targetY,
          posLerpAlpha,
        );
        item.group.position.z = THREE.MathUtils.lerp(
          item.group.position.z,
          targetZ,
          scaleLerpAlpha,
        );

        const targetScale = isHovered
          ? highlightActive
            ? 1.16
            : 1.13
          : highlightActive
            ? 1.08
            : matchesFilter
              ? 1.0
              : 0.68;
        const nextScale = THREE.MathUtils.lerp(
          item.group.scale.x,
          targetScale,
          scaleLerpAlpha,
        );
        item.group.scale.setScalar(nextScale);

        // Exhibition spotlight illumination: cards inside the cursor cone brighten warmly
        item.group.getWorldPosition(_cardWorldPos).normalize();
        const alignment = _cardWorldPos.dot(spotDir);
        const targetLit =
          isHovered || highlightActive
            ? 1
            : matchesFilter
              ? THREE.MathUtils.smoothstep(alignment, 0.78, 0.985)
              : 0.04;
        item.lit = THREE.MathUtils.lerp(item.lit, targetLit, spotLerpAlpha);

        const filterFade = matchesFilter ? 1 : 0.16;
        const shade =
          (highlightActive
            ? 0.9 + 0.1 * item.lit
            : (darkTheme ? 0.62 : 0.78) + (darkTheme ? 0.38 : 0.22) * item.lit) *
          filterFade;
        item.frontMat.color.setRGB(
          shade,
          shade * (0.98 + 0.02 * item.lit),
          shade * (0.96 + 0.04 * item.lit),
        );

        if (highlightActive) {
          _tmpColor.copy(_orangeDim).lerp(_orangeBright, blink);
          item.backMat.color.lerp(_tmpColor, scaleLerpAlpha);
          item.accentFrameMat.opacity = THREE.MathUtils.lerp(
            item.accentFrameMat.opacity,
            0.06 + 0.64 * blink,
            scaleLerpAlpha,
          );
          item.beaconDotMat.opacity = 0.08 + 0.92 * blink;
          item.beaconHaloMat.opacity = 0.04 + 0.62 * blink;
          item.beaconHaloMesh.scale.setScalar(0.75 + 0.55 * blink);
        } else {
          const targetFrameColor = isHovered
            ? darkTheme
              ? 0xf1f5f9
              : 0x171717
            : !matchesFilter
              ? darkTheme
                ? 0x090b10
                : 0xd6d3cd
              : item.lit > 0.45
                ? darkTheme
                  ? 0x64748b
                  : 0x78716c
                : darkTheme
                  ? 0x181c24
                  : 0x262626;
          item.backMat.color.lerp(
            _tmpColor.setHex(targetFrameColor),
            scaleLerpAlpha,
          );
          item.accentFrameMat.opacity = THREE.MathUtils.lerp(
            item.accentFrameMat.opacity,
            0,
            scaleLerpAlpha,
          );
          item.beaconDotMat.opacity = THREE.MathUtils.lerp(
            item.beaconDotMat.opacity,
            0,
            scaleLerpAlpha,
          );
          item.beaconHaloMat.opacity = THREE.MathUtils.lerp(
            item.beaconHaloMat.opacity,
            0,
            scaleLerpAlpha,
          );
        }

        // Update pre-allocated Pip projection slot in place (zero GC allocations)
        item.group.getWorldPosition(_rawWorldPos);
        _toCard.copy(_rawWorldPos).sub(camera.position).normalize();
        const inFront = _toCard.dot(_camForward) > 0.36;
        _projNdc.copy(_rawWorldPos).project(camera);
        const slot = outProjected[i]!;
        slot.x = (_projNdc.x * 0.5 + 0.5) * viewW;
        slot.y = (-_projNdc.y * 0.5 + 0.5) * viewH;
        slot.halfW = approxHalfW;
        slot.halfH = approxHalfH;
        slot.visible =
          inFront &&
          _projNdc.x >= -0.9 &&
          _projNdc.x <= 0.9 &&
          _projNdc.y >= -0.85 &&
          _projNdc.y <= 0.85;
        slot.matchesFilter = matchesFilter;
      }

      if (!disposed) {
        renderer.render(scene, camera);
      }
    };

    const animate = () => {
      if (disposed) return;
      if (
        (!activeRef.current || selectedCardRef.current || document.visibilityState === "hidden") &&
        renderedWarmup
      ) {
        isLoopRunning = false;
        rafId = 0;
        return;
      }
      renderedWarmup = true;
      const delta = Math.min(clock.getDelta(), 0.05);
      renderFrame(delta, clock.elapsedTime);
      rafId = window.requestAnimationFrame(animate);
    };

    const syncPlayback = () => {
      if (disposed) return;
      const shouldRun =
        (activeRef.current && !selectedCardRef.current && document.visibilityState !== "hidden") ||
        !renderedWarmup;
      if (shouldRun && !isLoopRunning) {
        isLoopRunning = true;
        clock.getDelta();
        rafId = window.requestAnimationFrame(animate);
      }
    };

    playbackSyncRef.current = syncPlayback;
    const handleVisibility = () => syncPlayback();
    document.addEventListener("visibilitychange", handleVisibility);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      disposed = true;
      setUseCssFallback(true);
    };
    renderer.domElement.addEventListener("webglcontextlost", handleContextLost);

    syncPlayback();

    return () => {
      disposed = true;
      isLoopRunning = false;
      playbackSyncRef.current = null;
      window.cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("pointerup", handleWindowPointerUp);
      window.removeEventListener("scroll", syncCanvasBounds);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener(
        "webglcontextlost",
        handleContextLost,
      );
      renderer.domElement.removeEventListener("pointerdown", handleCapturePointerDown, {
        capture: true,
      });
      renderer.domElement.removeEventListener("pointermove", handleCapturePointerMove, {
        capture: true,
      });
      window.removeEventListener("pointerup", handleCapturePointerEnd, {
        capture: true,
      });
      window.removeEventListener("pointercancel", handleCapturePointerEnd, {
        capture: true,
      });
      renderer.domElement.removeEventListener("touchmove", handlePreventTouchZoom);
      renderer.domElement.removeEventListener("gesturestart", handleGesturePrevent);
      renderer.domElement.removeEventListener("gesturechange", handleGesturePrevent);
      renderer.domElement.removeEventListener("pointermove", handlePointerMove);
      renderer.domElement.removeEventListener("pointerdown", handlePointerDown);
      renderer.domElement.removeEventListener("pointerup", handlePointerUp);
      renderer.domElement.removeEventListener(
        "pointerleave",
        handlePointerLeave,
      );
      renderer.domElement.removeEventListener("wheel", handleWheel);
      controls.dispose();

      disposableGeometries.forEach((g) => g.dispose());
      disposableMaterials.forEach((m) => m.dispose());
      disposableTextures.forEach((t) => t.dispose());

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [cards, useCssFallback]);

  if (useCssFallback) {
    return (
      <CssPanoramicViewport
        active={active}
        projectedCardsRef={projectedCardsRef}
        demoRotateVelRef={demoRotateVelRef}
      />
    );
  }

  return (
    <div
      ref={mountRef}
      className={cn(
        "relative z-10 h-full w-full",
        active ? "pointer-events-auto" : "pointer-events-none",
      )}
    />
  );
}

/* =========================
   Card Inspection Modal
   ========================= */

function CardModal() {
  const { lang } = useLanguage();
  const reduceMotion = Boolean(useReducedMotion());
  const { selectedCard, setSelectedCard } = useCard();
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!selectedCard) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        playModalCloseSound();
        setSelectedCard(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedCard, setSelectedCard]);

  const projectImages = useMemo<GalleryImage[]>(() => {
    if (!selectedCard) return [];
    if (selectedCard.images && selectedCard.images.length > 0) {
      return selectedCard.images;
    }
    return [
      {
        id: selectedCard.id,
        src: selectedCard.imageUrl,
        alt: selectedCard.alt,
        title: selectedCard.title,
        credit: "Mouhamadou Lamine Ndoye",
      },
    ];
  }, [selectedCard]);

  if (typeof document === "undefined") return null;

  const subtitleText = !selectedCard
    ? ""
    : lang === "fr"
      ? selectedCard.category === "modern"
        ? "Créateur de contenu · Direction Moderne"
        : selectedCard.category === "classic"
          ? "Créateur de contenu · Esthétique Classique"
          : selectedCard.category === "artistic"
            ? "Créateur de contenu · Exploration Artistique"
            : "Créateur de contenu · Édition & Typographie"
      : selectedCard.category === "modern"
        ? "Content Creator · Modern Direction"
        : selectedCard.category === "classic"
          ? "Content Creator · Classic Aesthetic"
          : selectedCard.category === "artistic"
            ? "Content Creator · Artistic Exploration"
            : "Content Creator · Editorial & Typography";

  const purposeText = !selectedCard
    ? ""
    : lang === "fr"
      ? selectedCard.category === "modern"
        ? `Composer un visuel épuré pour « ${selectedCard.title} » avec des lignes nettes, un fort contraste et une lecture immédiate.`
        : selectedCard.category === "classic"
          ? `Valoriser « ${selectedCard.title} » grâce à des codes intemporels, des ornements soignés et une hiérarchie élégante.`
          : selectedCard.category === "artistic"
            ? `Exprimer une identité créative forte sur « ${selectedCard.title} » par le jeu des couleurs, textures et rythmes visuels.`
            : `Mettre en scène le message de « ${selectedCard.title} » avec une mise en page éditoriale claire et expressive.`
      : selectedCard.category === "modern"
        ? `Compose a clean visual for "${selectedCard.title}" with crisp lines, strong contrast, and immediate readability.`
        : selectedCard.category === "classic"
          ? `Elevate "${selectedCard.title}" through timeless design codes, refined ornaments, and balanced hierarchy.`
          : selectedCard.category === "artistic"
            ? `Express a bold creative identity in "${selectedCard.title}" through color interplay, texture, and visual rhythm.`
            : `Stage the message of "${selectedCard.title}" with clear and expressive editorial typography.`;

  const contextText = !selectedCard
    ? ""
    : lang === "fr"
      ? selectedCard.category === "modern"
        ? "Design graphique moderne & présentation visuelle optimisée."
        : selectedCard.category === "classic"
          ? "Direction artistique classique & finitions premium."
          : selectedCard.category === "artistic"
            ? "Création de contenu visuel & direction artistique."
            : "Édition graphique & narration visuelle."
      : selectedCard.category === "modern"
        ? "Modern graphic design & refined visual presentation."
        : selectedCard.category === "classic"
          ? "Classic art direction & premium finishing."
          : selectedCard.category === "artistic"
            ? "Visual content creation & art direction."
            : "Graphic publishing & visual storytelling.";

  return createPortal(
    <AnimatePresence>
      {selectedCard && (
        <motion.div
          key="project-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={selectedCard.title}
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduceMotion ? undefined : { opacity: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
          onClick={() => {
            playModalCloseSound();
            setSelectedCard(null);
          }}
          className="fixed inset-0 z-[70] flex items-center justify-center overflow-hidden bg-neutral-950/60 p-3 backdrop-blur-sm dark:bg-black/85 sm:p-6"
        >
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, scale: 0.965, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, scale: 0.975, y: 8 }}
            transition={{ duration: reduceMotion ? 0 : 0.26, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="h-[min(88dvh,780px)] w-full max-w-[min(94vw,1080px)] overflow-hidden rounded-2xl border border-neutral-900/15 bg-[#faf9f5] shadow-[0_25px_70px_rgba(0,0,0,0.28)] will-change-transform dark:border-white/[0.14] dark:bg-[#050505] dark:shadow-[0_25px_70px_rgba(0,0,0,0.92)]"
          >
            <ThumbnailImageViewer
              key={selectedCard.id}
              cardId={selectedCard.id}
              title={selectedCard.title}
              subtitle={subtitleText}
              purpose={purposeText}
              context={contextText}
              images={projectImages}
              liked={Boolean(likedIds[selectedCard.id])}
              onToggleLike={() =>
                setLikedIds((prev) => ({
                  ...prev,
                  [selectedCard.id]: !prev[selectedCard.id],
                }))
              }
              onClose={() => setSelectedCard(null)}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/* =========================
   Main Exported Gallery Page
   ========================= */

export interface StellarCardGallerySingleProps {
  onBack?: () => void;
  backLabel?: string;
  active?: boolean;
}

const PROJECTS_ORANGE_WAVE_COLORS = [
  "#FF8660",
  "#F97316",
  "#FB923C",
  "#EA580C",
  "#FDBA74",
] as const;

function ProjectsRoomContent({
  onBack,
  backLabel,
  active,
}: StellarCardGallerySingleProps) {
  const { lang } = useLanguage();
  const { selectedCard, activeCategory, setActiveCategory } = useCard();
  const roomRef = useRef<HTMLDivElement>(null);
  const roomBoundsRef = useRef({ left: 0, top: 0, width: 1, height: 1 });
  const pointerNormRef = useRef({ x: 0.5, y: 0.46, active: false });
  const projectedCardsRef = useRef<ProjectedGalleryCard[]>([]);
  const spotlightOverrideRef = useRef<SpotlightOverride>({
    active: false,
    x: 0.5,
    y: 0.45,
  });
  const demoRotateVelRef = useRef(0);

  useEffect(() => {
    const el = roomRef.current;
    if (!el) return;
    const sync = () => {
      const r = el.getBoundingClientRect();
      roomBoundsRef.current = {
        left: r.left,
        top: r.top,
        width: Math.max(r.width, 1),
        height: Math.max(r.height, 1),
      };
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    window.addEventListener("scroll", sync, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", sync);
    };
  }, []);

  const updatePointer = (clientX: number, clientY: number) => {
    const b = roomBoundsRef.current;
    if (b.width <= 0 || b.height <= 0) return;
    pointerNormRef.current.x = THREE.MathUtils.clamp(
      (clientX - b.left) / b.width,
      0.04,
      0.96,
    );
    pointerNormRef.current.y = THREE.MathUtils.clamp(
      (clientY - b.top) / b.height,
      0.06,
      0.94,
    );
    pointerNormRef.current.active = true;
  };

  const resolvedBackLabel =
    backLabel ?? (lang === "fr" ? "Retour à À propos" : "Back to About");

  return (
    <GlyphBackground
      ref={roomRef}
      className="relative h-full w-full overflow-hidden bg-[#dcd7cc] text-neutral-900 transition-colors dark:bg-black dark:text-white"
      waveColors={PROJECTS_ORANGE_WAVE_COLORS}
      onPointerMove={(e) => {
        updatePointer(e.clientX, e.clientY);
      }}
      onPointerDown={(e) => {
        updatePointer(e.clientX, e.clientY);
      }}
      onPointerLeave={() => {
        pointerNormRef.current.active = false;
      }}
    >
      {/* Header HUD positioned top-left to stay clear of the top-right MLN menu */}
      <div className="pointer-events-none absolute inset-x-0 top-5 z-20 flex flex-wrap items-center justify-start gap-2.5 px-5 sm:top-6 sm:gap-3.5 sm:px-10">
        <h1 className="light-depth-title text-xl font-bold tracking-tight text-neutral-950 dark:text-neutral-100 sm:text-3xl">
          {lang === "fr" ? "Mes projets" : "My projects"}
        </h1>

        {onBack && (
          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            <button
              type="button"
              onMouseEnter={() => playNavHoverSound()}
              onClick={() => {
                playNavClickSound();
                onBack();
              }}
              className="inline-flex shrink-0 items-center gap-2 rounded-full border border-neutral-900/20 bg-white/88 px-3.5 py-2 text-xs font-medium tracking-[0.04em] text-neutral-900 backdrop-blur-md transition-colors hover:border-neutral-900/45 hover:bg-neutral-900 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8660] dark:border-white/15 dark:bg-black/70 dark:text-neutral-200 dark:hover:border-white/45 dark:hover:bg-white/10 dark:hover:text-white sm:px-4"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{resolvedBackLabel}</span>
              <span className="sm:hidden">
                {lang === "fr" ? "Retour" : "Back"}
              </span>
            </button>
          </div>
        )}
      </div>

      <StellarGalaxyViewport
        active={Boolean(active)}
        projectedCardsRef={projectedCardsRef}
        spotlightOverrideRef={spotlightOverrideRef}
        demoRotateVelRef={demoRotateVelRef}
      />

      {/* Dynamic museum spotlights tracking Pip during intro, then following the mouse */}
      <ExhibitionSpotlights
        active={Boolean(active)}
        dimmed={Boolean(selectedCard)}
        pointerRef={pointerNormRef}
        spotlightOverrideRef={spotlightOverrideRef}
      />

      {/* Opening presentation + periodic project-to-project hops with ~11s disappearance */}
      <ExhibitionRoomPip
        active={Boolean(active)}
        paused={Boolean(selectedCard)}
        projectedCardsRef={projectedCardsRef}
        spotlightOverrideRef={spotlightOverrideRef}
        demoRotateVelRef={demoRotateVelRef}
      />

      {/* Theme-adapted SpotlightTabs (Dots) interactive exhibition category bar */}
      <SpotlightTabs
        activeCategory={activeCategory}
        onCategoryChange={setActiveCategory}
        pauseDemo={Boolean(selectedCard)}
        visible={Boolean(active) && !selectedCard}
      />

      <CardModal />
    </GlyphBackground>
  );
}

export function StellarCardGallerySingle({
  onBack,
  backLabel,
  active = true,
}: StellarCardGallerySingleProps) {
  return (
    <CardProvider>
      <ProjectsRoomContent
        onBack={onBack}
        backLabel={backLabel}
        active={active}
      />
    </CardProvider>
  );
}

export default StellarCardGallerySingle;
