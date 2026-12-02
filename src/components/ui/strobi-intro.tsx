"use client";

import * as React from "react";
import { motion, type TargetAndTransition, type Transition } from "motion/react";
import {
  playAvatarAlignSound,
  playAvatarMorphSound,
  playAvatarMoveWhoosh,
  playAvatarPopSound,
  playCursorSelectSound,
  unlockGalleryAudio,
} from "../../lib/gallery-audio";
import type { CursorPlacement, FigmaSelectionConfig } from "./figma-cursor-selection";

export type IntroStage =
  | "blackout"
  | "roam"
  | "align"
  | "typing"
  | "morph"
  | "fly"
  | "cursors"
  | "deliver"
  | "done";

type StrobiAvatarSpec = {
  name?: string;
  body?: {
    primary?: {
      type?: string;
      width?: number;
      height?: number;
      roundness?: number;
    };
  };
  colors?: {
    body?: string;
    eyes?: string;
  };
  face?: {
    eyes?: {
      width?: number;
      height?: number;
      gap?: number;
      shiftY?: number;
    };
    nose?: { enabled?: boolean };
    mouth?: { enabled?: boolean };
  };
};

const DEFAULT_STROBI_SPEC: StrobiAvatarSpec = {
  name: "Strobi",
  body: {
    primary: {
      type: "sphere",
      width: 240,
      height: 240,
      roundness: 1,
    },
  },
  colors: {
    body: "#5b7fe5",
    eyes: "#111316",
  },
  face: {
    eyes: {
      width: 1,
      height: 1,
      gap: 1,
      shiftY: -0.058333333333333334,
    },
    nose: { enabled: false },
    mouth: { enabled: false },
  },
};

// Left-to-right spatial order matching the 5 targets on MOUHAMADOU / LAMINE / NDOYE
const ORDERED_IDS = [
  "ai-enthusiast", // #2563EB (MOU - top left)
  "vibe-coder", // #EC4899 (LA - bottom left)
  "organized", // #EA580C (ND - bottom left)
  "student", // #16A34A (INE - bottom right)
  "content-creator", // #38BDF8 (DOU - top right)
] as const;

type RoamWaypoint = {
  x: number[];
  y: number[];
  scale: number[];
  rotate: number[];
  gazeX: number[];
  gazeY: number[];
  times: number[];
  duration: number;
  delay: number;
};

// Each character enters from a distinct edge OUTSIDE the screen (-0.14..1.16),
// traces a unique chaotic crisscrossing path, and ends near its upper rally point.
const ROAM_PATHS: Record<string, RoamWaypoint> = {
  "ai-enthusiast": {
    // Enters from Left edge
    x: [-0.14, 0.24, 0.64, 0.14, 0.44, 0.22],
    y: [0.46, 0.78, 0.56, 0.24, 0.40, 0.22],
    scale: [0.68, 1.10, 0.90, 1.08, 0.94, 1],
    rotate: [-22, 16, -14, 18, -8, 0],
    gazeX: [4, -3, 4, -2, 3, 0],
    gazeY: [2, -3, 2, -2, 1, 0],
    times: [0, 0.18, 0.42, 0.64, 0.84, 1],
    duration: 3.35,
    delay: 0.0,
  },
  "vibe-coder": {
    // Enters from Bottom-Left edge
    x: [0.16, 0.56, 0.14, 0.48, 0.24, 0.36],
    y: [1.15, 0.32, 0.64, 0.78, 0.38, 0.24],
    scale: [0.62, 1.06, 1.14, 0.88, 1.05, 1],
    rotate: [18, -16, 14, -15, 9, 0],
    gazeX: [-3, 4, -3, 3, -2, 0],
    gazeY: [-4, 2, -3, 2, -1, 0],
    times: [0, 0.22, 0.45, 0.67, 0.86, 1],
    duration: 3.55,
    delay: 0.14,
  },
  organized: {
    // Enters from Top-Center edge
    x: [0.52, 0.76, 0.22, 0.70, 0.36, 0.50],
    y: [-0.15, 0.72, 0.74, 0.28, 0.46, 0.21],
    scale: [0.72, 0.92, 1.12, 0.90, 1.08, 1],
    rotate: [-14, 20, -18, 14, -8, 0],
    gazeX: [3, -4, 4, -3, 2, 0],
    gazeY: [4, -2, 3, -3, 1, 0],
    times: [0, 0.20, 0.46, 0.68, 0.86, 1],
    duration: 3.45,
    delay: 0.24,
  },
  student: {
    // Enters from Bottom-Right edge
    x: [0.84, 0.30, 0.52, 0.86, 0.58, 0.64],
    y: [1.16, 0.26, 0.74, 0.46, 0.32, 0.24],
    scale: [0.64, 1.08, 0.90, 1.10, 0.95, 1],
    rotate: [-18, 14, -16, 16, -6, 0],
    gazeX: [-4, -2, 4, -3, 2, 0],
    gazeY: [-3, 3, -2, 3, -1, 0],
    times: [0, 0.24, 0.48, 0.70, 0.88, 1],
    duration: 3.60,
    delay: 0.10,
  },
  "content-creator": {
    // Enters from Right edge
    x: [1.15, 0.20, 0.54, 0.82, 0.66, 0.76],
    y: [0.42, 0.58, 0.18, 0.72, 0.38, 0.22],
    scale: [0.66, 1.05, 0.94, 1.12, 0.96, 1],
    rotate: [22, -16, 18, -12, 8, 0],
    gazeX: [-4, 3, -4, 3, -2, 0],
    gazeY: [2, 3, -2, 2, -1, 0],
    times: [0, 0.19, 0.41, 0.65, 0.85, 1],
    duration: 3.40,
    delay: 0.28,
  },
};

function getArrowTransform(placement: CursorPlacement): string {
  switch (placement) {
    case "top-left-inward":
      return "scaleY(-1)";
    case "top-right-inward":
      return "scale(-1, -1)";
    case "bottom-left-outward":
      return "scaleX(-1)";
    case "bottom-right":
    case "bottom-left":
    default:
      return "none";
  }
}

type StrobiIntroProps = {
  stage: IntroStage;
  selections: readonly FigmaSelectionConfig[];
  heroRef: React.RefObject<HTMLDivElement | null>;
};

type Point = { x: number; y: number };

type TrailNode = {
  x: number;
  y: number;
  t: number;
  r: number;
};

export function StrobiIntro({ stage, selections, heroRef }: StrobiIntroProps) {
  const [spec, setSpec] = React.useState<StrobiAvatarSpec>(DEFAULT_STROBI_SPEC);
  const [viewport, setViewport] = React.useState<{ w: number; h: number }>(() => ({
    w: typeof window !== "undefined" ? window.innerWidth : 1280,
    h: typeof window !== "undefined" ? window.innerHeight : 720,
  }));
  const [heroTop, setHeroTop] = React.useState<number | null>(null);
  const [targetPoints, setTargetPoints] = React.useState<Record<string, Point>>({});

  const trailCanvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const avatarCenterRefs = React.useRef<Array<HTMLSpanElement | null>>([]);
  const stageRef = React.useRef<IntroStage>(stage);
  stageRef.current = stage;

  React.useEffect(() => {
    let active = true;
    const baseUrl = import.meta.env.BASE_URL || "./";
    fetch(`${baseUrl}assets/aistudio/strobi.avatar_539d055f.json`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: StrobiAvatarSpec | null) => {
        if (active && data) {
          setSpec(data);
        }
      })
      .catch(() => {
        // Fallback to DEFAULT_STROBI_SPEC already loaded
      });
    return () => {
      active = false;
    };
  }, []);

  // Unlock AudioContext cleanly on any user interaction without queueing suspended sounds
  React.useEffect(() => {
    const handleUnlock = () => unlockGalleryAudio();
    window.addEventListener("pointerdown", handleUnlock, { passive: true });
    window.addEventListener("keydown", handleUnlock, { passive: true });
    window.addEventListener("touchstart", handleUnlock, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", handleUnlock);
      window.removeEventListener("keydown", handleUnlock);
      window.removeEventListener("touchstart", handleUnlock);
    };
  }, []);

  React.useEffect(() => {
    const updateSize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  React.useLayoutEffect(() => {
    const measureHero = () => {
      if (heroRef.current) {
        const rect = heroRef.current.getBoundingClientRect();
        if (rect.height > 0) {
          setHeroTop(rect.top);
        }
      }
    };
    measureHero();
    window.addEventListener("resize", measureHero);
    return () => window.removeEventListener("resize", measureHero);
  }, [heroRef, stage]);

  // Measure the exact [data-cursor-anchor] click point for each letter group
  React.useLayoutEffect(() => {
    if (stage !== "morph" && stage !== "fly" && stage !== "cursors") return;
    const next: Record<string, Point> = {};
    for (const sel of selections) {
      const anchor = document.querySelector<HTMLElement>(
        `[data-cursor-anchor="${sel.id}"]`,
      );
      if (anchor) {
        const rect = anchor.getBoundingClientRect();
        next[sel.id] = {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
        };
      }
    }
    setTargetPoints(next);
  }, [stage, selections, viewport.w, viewport.h]);

  const orderedSelections = React.useMemo(() => {
    return ORDERED_IDS.map((id) => selections.find((s) => s.id === id)).filter(
      (s): s is FigmaSelectionConfig => Boolean(s),
    );
  }, [selections]);

  const targetPointsRef = React.useRef(targetPoints);
  targetPointsRef.current = targetPoints;

  // Procedural avatar audio cues synchronized with each stage + stereo pan
  React.useEffect(() => {
    const timers: number[] = [];

    if (stage === "roam") {
      orderedSelections.forEach((sel) => {
        const roam = ROAM_PATHS[sel.id] ?? ROAM_PATHS["organized"]!;
        const pan = (roam.x[0] ?? 0.5) * 2 - 1;
        const ms = Math.round((roam.delay + 0.14) * 1000);
        timers.push(window.setTimeout(() => playAvatarPopSound(pan), ms));
      });
    } else if (stage === "align") {
      orderedSelections.forEach((_, index) => {
        const pan = (index - 2) * 0.25;
        const ms = Math.round((index * 0.11 + 0.78) * 1000);
        timers.push(window.setTimeout(() => playAvatarAlignSound(pan), ms));
      });
    } else if (stage === "morph") {
      timers.push(window.setTimeout(() => playAvatarMorphSound(), 120));
    } else if (stage === "cursors") {
      orderedSelections.forEach((sel, index) => {
        const pt = targetPointsRef.current[sel.id];
        const winW = typeof window !== "undefined" ? window.innerWidth : 1280;
        const pan = pt ? (pt.x / Math.max(1, winW)) * 2 - 1 : (index - 2) * 0.25;
        const ms = Math.round(((sel.delay ?? 0) + 0.08) * 1000);
        timers.push(window.setTimeout(() => playCursorSelectSound(pan), ms));
      });
    }

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [stage, orderedSelections]);

  // Subtle luminous motion trail + velocity-synced movement whoosh audio
  React.useEffect(() => {
    const canvas = trailCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const TRAIL_TTL_MS = 340;
    const trails: TrailNode[][] = orderedSelections.map(() => []);
    const lastAudioSample = orderedSelections.map(() => ({
      x: 0,
      y: 0,
      t: 0,
      initialized: false,
      lastWhooshAt: -1000,
    }));
    let lastGlobalWhooshAt = -1000;
    let rafId = 0;

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(window.innerWidth * dpr));
      canvas.height = Math.max(1, Math.round(window.innerHeight * dpr));
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    const drawTrail = (now: number) => {
      const curStage = stageRef.current;
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      const emitActive =
        curStage === "roam" ||
        curStage === "align" ||
        curStage === "morph" ||
        curStage === "fly";
      const motionAudioActive =
        curStage === "roam" || curStage === "align" || curStage === "fly";

      const isSmall = w < 640;
      const sphereRadius =
        Math.max(40, Math.min(68, w * (isSmall ? 0.115 : 0.055))) * 0.34;
      const cursorTrailRadius = 6;

      orderedSelections.forEach((sel, idx) => {
        const list = trails[idx]!;
        const sample = lastAudioSample[idx]!;
        const centerEl = avatarCenterRefs.current[idx];

        if (emitActive && centerEl) {
          const rect = centerEl.getBoundingClientRect();
          const cx = rect.left;
          const cy = rect.top;

          if (motionAudioActive && cx > -40 && cx < w + 40 && cy > -40 && cy < h + 40) {
            if (!sample.initialized) {
              sample.x = cx;
              sample.y = cy;
              sample.t = now;
              sample.initialized = true;
            } else {
              const dt = (now - sample.t) / 1000;
              if (dt >= 0.045) {
                const dist = Math.hypot(cx - sample.x, cy - sample.y);
                const speed = dist / dt;
                sample.x = cx;
                sample.y = cy;
                sample.t = now;

                if (
                  speed > 430 &&
                  now - sample.lastWhooshAt >= 560 &&
                  now - lastGlobalWhooshAt >= 210
                ) {
                  sample.lastWhooshAt = now;
                  lastGlobalWhooshAt = now;
                  const speedNorm = Math.min(1, (speed - 320) / 900);
                  const pan = (cx / Math.max(1, w)) * 2 - 1;
                  playAvatarMoveWhoosh(speedNorm, pan);
                }
              }
            }
          } else if (!motionAudioActive) {
            sample.initialized = false;
          }

          const last = list[list.length - 1];
          const movedDist = last ? Math.hypot(cx - last.x, cy - last.y) : 99;
          if (
            cx >= -80 &&
            cx <= w + 80 &&
            cy >= -80 &&
            cy <= h + 80 &&
            movedDist >= 3
          ) {
            list.push({
              x: cx,
              y: cy,
              t: now,
              r:
                curStage === "morph" || curStage === "fly"
                  ? cursorTrailRadius
                  : sphereRadius,
            });
          }
        }

        // Prune expired points
        while (list.length > 0 && now - list[0]!.t > TRAIL_TTL_MS) {
          list.shift();
        }
        if (list.length > 22) {
          list.splice(0, list.length - 22);
        }

        // Draw soft fading ribbon/beads behind character
        for (let i = 0; i < list.length; i++) {
          const pt = list[i]!;
          const life = 1 - (now - pt.t) / TRAIL_TTL_MS;
          if (life <= 0) continue;
          const progressFactor = (i + 1) / list.length;
          const alpha = life * life * progressFactor * 0.28;
          const radius = Math.max(1.8, pt.r * life * (0.45 + 0.55 * progressFactor));

          ctx.globalAlpha = alpha;
          ctx.fillStyle = sel.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(drawTrail);
    };

    rafId = window.requestAnimationFrame(drawTrail);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resizeCanvas);
    };
  }, [orderedSelections]);

  if (stage === "done" || stage === "deliver") return null;

  const isSmallScreen = viewport.w < 640;
  const avatarSize = Math.round(
    Math.max(40, Math.min(68, viewport.w * (isSmallScreen ? 0.115 : 0.055))),
  );
  const rowGap = Math.round(
    Math.max(12, Math.min(34, viewport.w * (isSmallScreen ? 0.036 : 0.024))),
  );
  const rowStep = avatarSize + rowGap;

  // Position aligned avatars clearly above the 3-line hero name
  const defaultAlignY = isSmallScreen
    ? viewport.h * 0.25
    : Math.max(avatarSize * 1.15, viewport.h * 0.22);
  const alignY =
    heroTop !== null
      ? Math.max(avatarSize * 0.85, heroTop - avatarSize * 0.92 - 10)
      : defaultAlignY;

  const eyeColor = spec.colors?.eyes ?? "#111316";
  const eyeWidthFactor = spec.face?.eyes?.width ?? 1;
  const eyeHeightFactor = spec.face?.eyes?.height ?? 1;
  const eyeGapFactor = spec.face?.eyes?.gap ?? 1;
  const eyeShiftY = spec.face?.eyes?.shiftY ?? -0.058333333333333334;
  const roundness = spec.body?.primary?.roundness ?? 1;
  const borderRadius = `${Math.round(roundness * 50)}%`;

  const eyeW = Math.max(4.5, avatarSize * 0.125 * eyeWidthFactor);
  const eyeH = Math.max(6, avatarSize * 0.165 * eyeHeightFactor);
  const eyeGap = Math.max(4, avatarSize * 0.115 * eyeGapFactor);
  const eyeTopPct = (0.5 + eyeShiftY) * 100;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
    >
      {/* Lightweight 2D trail canvas rendered directly behind the avatars */}
      <canvas
        ref={trailCanvasRef}
        className="pointer-events-none absolute inset-0"
      />

      {orderedSelections.map((sel, index) => {
        const roam = ROAM_PATHS[sel.id] ?? ROAM_PATHS["organized"]!;
        const alignX = viewport.w / 2 + (index - 2) * rowStep;
        const morphDest = targetPoints[sel.id] ?? { x: alignX, y: alignY };
        const arrowTransform = getArrowTransform(sel.placement);

        const isVisible = stage !== "blackout";
        const isRoaming = stage === "roam";
        const isAligned = stage === "align" || stage === "typing";
        const isMorphing = stage === "morph";
        const isFlying = stage === "fly";
        const isCursors = stage === "cursors";

        let animateProps: TargetAndTransition;
        let transitionProps: Transition;

        if (stage === "blackout") {
          animateProps = {
            x: roam.x[0]! * viewport.w,
            y: roam.y[0]! * viewport.h,
            scale: roam.scale[0],
            rotate: roam.rotate[0],
            opacity: 0,
          };
          transitionProps = { duration: 0.2 };
        } else if (isRoaming) {
          animateProps = {
            x: roam.x.map((vx) => vx * viewport.w),
            y: roam.y.map((vy) => vy * viewport.h),
            scale: roam.scale,
            rotate: roam.rotate,
            opacity: [0, 1, 1, 1, 1, 1],
          };
          transitionProps = {
            duration: roam.duration,
            delay: roam.delay,
            ease: "easeInOut",
            times: roam.times,
          };
        } else if (isAligned) {
          animateProps = {
            x: alignX,
            y: stage === "typing" ? [alignY, alignY - 4, alignY] : alignY,
            scale: 1,
            rotate: 0,
            opacity: 1,
          };
          transitionProps =
            stage === "typing"
              ? {
                  y: {
                    duration: 1.25,
                    delay: index * 0.1,
                    repeat: Infinity,
                    ease: "easeInOut",
                  },
                  x: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
                  rotate: { duration: 0.3 },
                  scale: { duration: 0.3 },
                }
              : {
                  duration: 1.05,
                  delay: index * 0.11,
                  ease: [0.22, 1, 0.36, 1],
                };
        } else if (isMorphing) {
          // Stay in the aligned row while slowly transforming from sphere to cursor
          animateProps = {
            x: alignX,
            y: alignY,
            scale: 1,
            rotate: 0,
            opacity: 1,
          };
          transitionProps = {
            duration: 0.5,
            ease: "easeOut",
          };
        } else if (isFlying) {
          // Glide cleanly to the exact click corner on the letter groups
          animateProps = {
            x: morphDest.x,
            y: morphDest.y,
            scale: 1,
            rotate: 0,
            opacity: 1,
          };
          transitionProps = {
            duration: 1.05,
            delay: index * 0.08,
            ease: [0.22, 1, 0.36, 1],
          };
        } else {
          // "cursors": hold right on the click spot until sel.delay when FigmaCursorTarget clicks
          animateProps = {
            x: morphDest.x,
            y: morphDest.y,
            scale: 1,
            rotate: 0,
            opacity: 0,
          };
          transitionProps = {
            opacity: {
              duration: 0.14,
              delay: Math.max(0, (sel.delay ?? 0) + 0.08),
              ease: "easeOut",
            },
            x: { duration: 0.1 },
            y: { duration: 0.1 },
          };
        }

        const showSphere = !isMorphing && !isFlying && !isCursors;
        const showCursor = isMorphing || isFlying || isCursors;

        return (
          <motion.div
            key={sel.id}
            initial={{
              x: roam.x[0]! * viewport.w,
              y: roam.y[0]! * viewport.h,
              scale: roam.scale[0],
              rotate: roam.rotate[0],
              opacity: 0,
            }}
            animate={animateProps}
            transition={transitionProps}
            className="absolute left-0 top-0 will-change-transform"
          >
            {/* Zero-size origin marker at exact visual center (x, y) for accurate trail sampling */}
            <span
              ref={(el) => {
                avatarCenterRefs.current[index] = el;
              }}
              className="pointer-events-none absolute left-0 top-0 h-0 w-0"
            />
            {/* Strobi Sphere Body (centered on (x, y)) */}
            <motion.div
              animate={{
                scale: showSphere ? 1 : 0.18,
                rotate: showSphere ? 0 : -24,
                opacity: isVisible && showSphere ? 1 : 0,
              }}
              transition={{
                duration: isMorphing ? 0.78 : 0.35,
                delay: isMorphing ? index * 0.08 : 0,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="relative -translate-x-1/2 -translate-y-1/2"
              style={{
                width: avatarSize,
                height: avatarSize,
                borderRadius,
                background: `radial-gradient(circle at 32% 28%, color-mix(in srgb, ${sel.color} 55%, white) 0%, ${sel.color} 52%, color-mix(in srgb, ${sel.color} 42%, #04060a) 100%)`,
                boxShadow: `0 12px 28px -6px ${sel.color}70, inset 0 2px 5px rgba(255,255,255,0.34), inset 0 -6px 12px rgba(0,0,0,0.35)`,
              }}
            >
              {/* Subtle specular highlight */}
              <span className="pointer-events-none absolute left-[22%] top-[18%] h-[18%] w-[24%] -rotate-12 rounded-full bg-white/30 blur-[1px]" />

              {/* Strobi Eyes (nose & mouth disabled per avatar JSON) */}
              <motion.div
                animate={
                  isRoaming
                    ? {
                        x: roam.gazeX,
                        y: roam.gazeY,
                      }
                    : stage === "typing"
                      ? { x: 0, y: 3 }
                      : { x: 0, y: 0 }
                }
                transition={{
                  duration: isRoaming ? roam.duration : 0.45,
                  ease: "easeInOut",
                }}
                className="absolute inset-x-0 flex items-center justify-center"
                style={{
                  top: `${eyeTopPct}%`,
                  transform: "translateY(-50%)",
                  gap: `${eyeGap}px`,
                }}
              >
                {[0, 1].map((eyeIdx) => (
                  <motion.span
                    key={eyeIdx}
                    animate={{
                      scaleY: [1, 1, 0.14, 1],
                    }}
                    transition={{
                      duration: 2.6,
                      delay: index * 0.35 + 0.6,
                      repeat: Infinity,
                      times: [0, 0.88, 0.94, 1],
                    }}
                    className="block rounded-full"
                    style={{
                      width: eyeW,
                      height: eyeH,
                      backgroundColor: eyeColor,
                      boxShadow: "inset 0 1px 1px rgba(255,255,255,0.12)",
                    }}
                  />
                ))}
              </motion.div>
            </motion.div>

            {/* Morphed Figma Cursor SVG (grows slowly from the sphere's center) */}
            <motion.div
              initial={{ opacity: 0, scale: 0.2 }}
              animate={{
                opacity: showCursor ? 1 : 0,
                scale: showCursor ? [0.2, 1.16, 1] : 0.2,
              }}
              transition={{
                duration: isMorphing ? 0.88 : 0.3,
                delay: isMorphing ? index * 0.08 + 0.12 : 0,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 26 28"
                className="h-5 w-5 drop-shadow-md sm:h-6 sm:w-6"
                style={{ transform: arrowTransform }}
              >
                <path
                  strokeWidth="2"
                  stroke="white"
                  fill={sel.color}
                  d="M6.383 27L1 1L24 15L12.745 17.5L6.383 27Z"
                />
              </svg>
            </motion.div>
          </motion.div>
        );
      })}
    </div>
  );
}
