"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { PipGesture } from "./pip-gestures";

export type StrobiAvatarSpec = {
  body?: {
    primary?: {
      roundness?: number;
    };
  };
  colors?: {
    eyes?: string;
  };
  face?: {
    eyes?: {
      width?: number;
      height?: number;
      gap?: number;
      shiftY?: number;
    };
  };
};

export const DEFAULT_STROBI_SPEC: StrobiAvatarSpec = {
  body: { primary: { roundness: 1 } },
  colors: { eyes: "#111316" },
  face: {
    eyes: {
      width: 1,
      height: 1,
      gap: 1,
      shiftY: -0.058333333333333334,
    },
  },
};

// All Strobi cursor colors EXCEPT pink (#EC4899)
export const NON_PINK_AVATAR_COLORS = [
  { color: "#2563EB", role: "Passionné d'IA" },
  { color: "#38BDF8", role: "Créateur de contenu" },
  { color: "#16A34A", role: "Étudiant" },
  { color: "#EA580C", role: "Autodidacte" },
] as const;

export function pickGuideAvatarForId(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return NON_PINK_AVATAR_COLORS[hash % NON_PINK_AVATAR_COLORS.length]!;
}

export type GuideTourStep = {
  id: string;
  targetFrameIndex?: number;
  xPct: number;
  yPct: number;
  title: string;
  body: string;
  gesture?: PipGesture;
  linkUrl?: string;
  linkLabel?: string;
};

export function useStrobiAvatarSpec(): StrobiAvatarSpec {
  const [spec, setSpec] = React.useState<StrobiAvatarSpec>(DEFAULT_STROBI_SPEC);

  React.useEffect(() => {
    let active = true;
    const baseUrl = import.meta.env.BASE_URL || "./";
    fetch(`${baseUrl}assets/aistudio/strobi.avatar_539d055f.json`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: StrobiAvatarSpec | null) => {
        if (active && data) setSpec(data);
      })
      .catch(() => {
        // Keep synchronous fallback spec
      });
    return () => {
      active = false;
    };
  }, []);

  return spec;
}

type StrobiAvatarSphereProps = {
  color: string;
  size: number;
  spec: StrobiAvatarSpec;
  gazeSide: "left" | "right";
  gazeVector?: { x: number; y: number };
  scanning?: boolean;
  interactive?: boolean;
  bubbleOpen?: boolean;
  onToggleBubble?: () => void;
  centerMarkerRef?: React.RefObject<HTMLSpanElement | null>;
};

/**
 * Strobi spherical character with pulsing spotlight aura and expressive 2D eye-tracking.
 */
export function StrobiAvatarSphere({
  color,
  size,
  spec,
  gazeSide,
  gazeVector,
  scanning = false,
  interactive = true,
  bubbleOpen = false,
  onToggleBubble,
  centerMarkerRef,
}: StrobiAvatarSphereProps) {
  const reduceMotion = Boolean(useReducedMotion());

  const eyeColor = spec.colors?.eyes ?? "#111316";
  const eyeWidthFactor = spec.face?.eyes?.width ?? 1;
  const eyeHeightFactor = spec.face?.eyes?.height ?? 1;
  const eyeGapFactor = spec.face?.eyes?.gap ?? 1;
  const eyeShiftY = spec.face?.eyes?.shiftY ?? -0.058333333333333334;
  const roundness = spec.body?.primary?.roundness ?? 1;

  const eyeW = Math.max(4.5, size * 0.125 * eyeWidthFactor);
  const eyeH = Math.max(6, size * 0.165 * eyeHeightFactor);
  const eyeGap = Math.max(4, size * 0.115 * eyeGapFactor);
  const eyeTopPct = (0.5 + eyeShiftY) * 100;

  const gx = gazeVector
    ? Math.max(-1, Math.min(1, gazeVector.x))
    : gazeSide === "right"
      ? 0.55
      : -0.55;
  const gy = gazeVector ? Math.max(-1, Math.min(1, gazeVector.y)) : -0.35;

  const baseEyeX = gx * (size * 0.115);
  const baseEyeY = gy * (size * 0.09);
  const scanAmpX = scanning ? size * 0.045 : size * 0.018;
  const scanAmpY = scanning ? size * 0.032 : size * 0.012;

  return (
    <motion.div
      animate={
        reduceMotion
          ? undefined
          : {
              y: [0, -6, 0, 3.5, 0],
              x: [0, 2.5, 0, -2.5, 0],
              rotate: gx * 6,
            }
      }
      transition={{
        y: { duration: 3.6, repeat: Infinity, ease: "easeInOut" },
        x: { duration: 3.6, repeat: Infinity, ease: "easeInOut" },
        rotate: { type: "spring", stiffness: 160, damping: 18 },
      }}
      className="relative flex items-center justify-center"
    >
      {/* Pulsing luminous halo ring around avatar for effortless eye-tracking */}
      <motion.span
        aria-hidden="true"
        animate={
          reduceMotion
            ? undefined
            : { scale: [0.95, 1.24, 0.95], opacity: [0.55, 0.85, 0.55] }
        }
        transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -inset-2.5 rounded-full"
        style={{
          background: `radial-gradient(circle, ${color}55 0%, ${color}18 60%, transparent 78%)`,
        }}
      />

      <button
        type="button"
        disabled={!interactive}
        onClick={() => {
          if (interactive) onToggleBubble?.();
        }}
        aria-label={
          interactive
            ? bubbleOpen
              ? "Masquer la présentation du projet"
              : "Afficher la présentation du projet"
            : "Avatar Strobi en survol"
        }
        aria-expanded={interactive ? bubbleOpen : undefined}
        className={`relative shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 ${
          interactive ? "pointer-events-auto cursor-pointer" : "pointer-events-none"
        }`}
        style={{
          width: size,
          height: size,
          borderRadius: `${Math.round(roundness * 50)}%`,
          background: `radial-gradient(circle at 32% 28%, color-mix(in srgb, ${color} 55%, white) 0%, ${color} 54%, color-mix(in srgb, ${color} 44%, #04060a) 100%)`,
          boxShadow: `0 0 0 1.5px rgba(255,255,255,0.48), 0 0 24px ${color}cc, 0 10px 26px rgba(0,0,0,0.68), inset 0 2px 5px rgba(255,255,255,0.42), inset 0 -6px 12px rgba(0,0,0,0.35)`,
        }}
      >
        <span
          ref={centerMarkerRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-0 w-0"
        />

        <span className="pointer-events-none absolute left-[22%] top-[18%] h-[18%] w-[24%] -rotate-12 rounded-full bg-white/35 blur-[1px]" />

        <motion.span
          animate={
            reduceMotion
              ? { x: baseEyeX, y: baseEyeY }
              : {
                  x: [baseEyeX - scanAmpX, baseEyeX + scanAmpX, baseEyeX - scanAmpX],
                  y: [baseEyeY - scanAmpY * 0.5, baseEyeY + scanAmpY, baseEyeY - scanAmpY * 0.5],
                }
          }
          transition={
            reduceMotion
              ? { duration: 0 }
              : {
                  duration: scanning ? 2.1 : 2.9,
                  repeat: Infinity,
                  ease: "easeInOut",
                }
          }
          className="pointer-events-none absolute inset-x-0 flex items-center justify-center"
          style={{
            top: `${eyeTopPct}%`,
            transform: "translateY(-50%)",
            gap: `${eyeGap}px`,
          }}
        >
          {[0, 1].map((eyeIdx) => (
            <motion.span
              key={eyeIdx}
              animate={
                reduceMotion ? undefined : { scaleY: [1, 1, 0.14, 1] }
              }
              transition={{
                duration: 2.8,
                delay: 0.6,
                repeat: Infinity,
                times: [0, 0.89, 0.945, 1],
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
        </motion.span>
      </button>
    </motion.div>
  );
}

type CustomTooltipProps = {
  content: string;
  side?: "top" | "bottom" | "left";
  children: React.ReactNode;
};

/**
 * Custom styled dark glassmorphic tooltip for interactive controls
 */
export function CustomTooltip({
  content,
  side = "top",
  children,
}: CustomTooltipProps) {
  const [open, setOpen] = React.useState(false);

  const posClass =
    side === "left"
      ? "right-full top-1/2 -translate-y-1/2 mr-2"
      : side === "top"
        ? "bottom-full left-1/2 -translate-x-1/2 mb-2"
        : "top-full left-1/2 -translate-x-1/2 mt-2";

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {children}
      <AnimatePresence>
        {open && (
          <motion.span
            role="tooltip"
            initial={{
              opacity: 0,
              x: side === "left" ? 4 : 0,
              y: side === "left" ? 0 : side === "top" ? 4 : -4,
              scale: 0.95,
            }}
            animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
            exit={{
              opacity: 0,
              x: side === "left" ? 3 : 0,
              y: side === "left" ? 0 : side === "top" ? 3 : -3,
              scale: 0.96,
            }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className={`pointer-events-none absolute z-40 whitespace-nowrap rounded-lg border border-neutral-900/15 bg-white/95 px-2.5 py-1 text-[11px] font-medium text-neutral-900 shadow-lg backdrop-blur-md dark:border-white/15 dark:bg-[#0d0f14]/95 dark:text-neutral-100 ${posClass}`}
          >
            {content}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}
