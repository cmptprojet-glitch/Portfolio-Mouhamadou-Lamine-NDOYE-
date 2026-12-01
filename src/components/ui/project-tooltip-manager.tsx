"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  X,
} from "lucide-react";
import {
  playAvatarMoveWhoosh,
  playAvatarPopSound,
} from "../../lib/gallery-audio";
import { useLanguage } from "../../lib/i18n";
import {
  PIP_GESTURES,
  type PipGesture,
  pickPresentationGesture,
} from "./pip-gestures";
import { PipRobot } from "./pip-robot";
import { type GuideTourStep } from "./strobi-project-guide";

export type ProjectTooltipManagerProps = {
  cardId: string;
  slideKey: string;
  projectTitle: string;
  purpose?: string;
  context?: string;
  /** Visible viewport container of the project stage */
  stageRef: React.RefObject<HTMLElement | null>;
  /** Full modal/card container used to track the cursor across the entire project */
  cursorRootRef?: React.RefObject<HTMLElement | null>;
  /** Data attribute used on grid tiles to resolve exact anchor bounding boxes */
  tileAttribute?: string;
  /** When false, the avatar hovers & follows the cursor without opening any tooltip */
  allowTooltip?: boolean;
  /** Controlled open state for manual presentation mode */
  presentationOpen?: boolean;
  /** Callback when Pip or the close control toggles manual presentation */
  onPresentationOpenChange?: (open: boolean) => void;
  /** True once the step-by-step tour has finished its single pass */
  tourCompleted?: boolean;
  /** Nonce incremented when the user clicks "Présenter" */
  replayNonce?: number;
  tourSteps?: GuideTourStep[];
  activeTourIndex?: number;
  onTourIndexChange?: (index: number) => void;
  onTourComplete?: () => void;
};

type TrailNode = {
  x: number;
  y: number;
  t: number;
  r: number;
};

type StageRect = {
  w: number;
  h: number;
};

type AvatarPoint = {
  x: number;
  y: number;
};

type ArtworkBox = {
  left: number;
  top: number;
  width: number;
  height: number;
};

type TailSide = "left" | "right" | "top" | "bottom";

type ComputedBubbleLayout = {
  style: React.CSSProperties;
  tailSide: TailSide;
  tailOffsetPx: number;
  gazeSide: "left" | "right";
};

function buildPerimeterInspectionPoints(
  box: ArtworkBox,
  stage: StageRect,
): Array<{ avatar: AvatarPoint; focus: AvatarPoint }> {
  const pad = 26;
  const clampX = (x: number) => Math.max(pad, Math.min(stage.w - pad, x));
  const clampY = (y: number) => Math.max(pad, Math.min(stage.h - pad, y));

  const cx = box.left + box.width * 0.5;
  const cy = box.top + box.height * 0.46;
  const insetMargin = 18;

  const leftEdge = clampX(box.left - insetMargin);
  const rightEdge = clampX(box.left + box.width + insetMargin);
  const topEdge = clampY(box.top + 14);
  const bottomEdge = clampY(box.top + box.height - 14);

  return [
    {
      avatar: { x: leftEdge, y: clampY(box.top + box.height * 0.25) },
      focus: { x: box.left + box.width * 0.35, y: box.top + box.height * 0.35 },
    },
    {
      avatar: { x: clampX(box.left + box.width * 0.28), y: topEdge },
      focus: { x: cx, y: cy },
    },
    {
      avatar: { x: clampX(box.left + box.width * 0.72), y: topEdge },
      focus: { x: cx, y: cy },
    },
    {
      avatar: { x: rightEdge, y: clampY(box.top + box.height * 0.3) },
      focus: { x: box.left + box.width * 0.65, y: box.top + box.height * 0.4 },
    },
    {
      avatar: { x: rightEdge, y: clampY(box.top + box.height * 0.75) },
      focus: { x: box.left + box.width * 0.6, y: box.top + box.height * 0.62 },
    },
    {
      avatar: { x: clampX(box.left + box.width * 0.7), y: bottomEdge },
      focus: { x: cx, y: cy },
    },
    {
      avatar: { x: clampX(box.left + box.width * 0.3), y: bottomEdge },
      focus: { x: cx, y: cy },
    },
    {
      avatar: { x: leftEdge, y: clampY(box.top + box.height * 0.72) },
      focus: { x: box.left + box.width * 0.35, y: box.top + box.height * 0.6 },
    },
  ];
}

/**
 * Computes exact pixel coordinates for the directional chat bubble inside the project
 * gallery bounds so it never clips and never hides the 4-panel artwork row.
 */
function computeGalleryPlacement(
  stage: StageRect,
  avatarSize: number,
  targetPoint: AvatarPoint,
  preferBelowAnchor: boolean,
): ComputedBubbleLayout {
  const pad = 12;
  const isCompact = stage.w < 560;
  const avatarOnLeft = targetPoint.x < stage.w * 0.5;
  const avatarOnTop = targetPoint.y < stage.h * 0.62;

  const bubbleWidth = isCompact
    ? Math.min(310, Math.max(210, stage.w - pad * 2))
    : Math.min(360, Math.max(260, stage.w * 0.48));

  // When posters are arranged horizontally along the top row, place the chat bubble cleanly below
  // the glowing avatar so all 4 posters remain completely unobstructed.
  if (preferBelowAnchor || isCompact) {
    const clampedLeft = Math.max(
      pad,
      Math.min(stage.w - bubbleWidth - pad, targetPoint.x - bubbleWidth / 2),
    );
    const tailOffsetPx = Math.max(
      22,
      Math.min(bubbleWidth - 22, targetPoint.x - clampedLeft),
    );

    if (preferBelowAnchor && targetPoint.y + avatarSize * 0.65 + 145 <= stage.h) {
      return {
        style: {
          left: clampedLeft,
          top: targetPoint.y + avatarSize * 0.7,
          width: bubbleWidth,
        },
        tailSide: "top",
        tailOffsetPx,
        gazeSide: avatarOnLeft ? "right" : "left",
      };
    }

    if (avatarOnTop && !preferBelowAnchor) {
      return {
        style: {
          left: clampedLeft,
          top: Math.min(
            Math.max(pad, stage.h - 170),
            targetPoint.y + avatarSize * 0.72,
          ),
          width: bubbleWidth,
        },
        tailSide: "top",
        tailOffsetPx,
        gazeSide: avatarOnLeft ? "right" : "left",
      };
    }

    return {
      style: {
        left: clampedLeft,
        bottom: Math.min(
          Math.max(pad, stage.h - 160),
          Math.max(pad, stage.h - targetPoint.y + avatarSize * 0.68),
        ),
        width: bubbleWidth,
      },
      tailSide: "bottom",
      tailOffsetPx,
      gazeSide: avatarOnLeft ? "right" : "left",
    };
  }

  const gap = avatarSize * 0.78;
  const rawLeft = avatarOnLeft
    ? targetPoint.x + gap
    : targetPoint.x - gap - bubbleWidth;
  const clampedLeft = Math.max(
    pad,
    Math.min(stage.w - bubbleWidth - pad, rawLeft),
  );

  const estimatedBubbleH = 164;
  const rawTop = avatarOnTop
    ? Math.max(pad, targetPoint.y - 24)
    : Math.max(pad, targetPoint.y - estimatedBubbleH + 24);
  const clampedTop = Math.max(
    pad,
    Math.min(stage.h - estimatedBubbleH - pad, rawTop),
  );

  const tailOffsetPx = Math.max(
    20,
    Math.min(estimatedBubbleH - 24, targetPoint.y - clampedTop),
  );

  return {
    style: { left: clampedLeft, top: clampedTop, width: bubbleWidth },
    tailSide: avatarOnLeft ? "left" : "right",
    tailOffsetPx,
    gazeSide: avatarOnLeft ? "right" : "left",
  };
}

/**
 * ProjectTooltipManager
 *
 * Positions the Strobi avatar and directional chat bubble inside the project image
 * gallery, executes a single-pass step-by-step flight tour (no infinite looping),
 * and transitions to live cursor-following across the entire project once finished.
 */
const PIP_ACCENT_COLOR = "#FF8660";
const PIP_TRAIL_SECONDARY = "#F97316";

// Pip introduces himself only once per session; subsequent presentations go straight to the artwork.
let hasPipIntroducedGlobally = false;

function buildCreatorAssistantSteps(
  cardId: string,
  projectTitle: string,
  purpose?: string,
  context?: string,
  includeSelfIntro = false,
): GuideTourStep[] {
  const resolvedPurpose =
    purpose ||
    `Ce visuel (« ${projectTitle} ») met en scène une direction artistique pensée pour capter l'attention dès le premier regard.`;
  const resolvedContext =
    context ||
    "Conception visuelle & création de contenu · Composition équilibrée et contrastes maîtrisés.";

  return [
    {
      id: `${cardId}-welcome`,
      xPct: 24,
      yPct: 72,
      title: includeSelfIntro
        ? "Assistant Pip · Accueil"
        : `Présentation · ${projectTitle}`,
      body: includeSelfIntro
        ? `Coucou ! Je suis Pip, votre assistant créateur de contenu. Laissez-moi vous présenter « ${projectTitle} ».`
        : `Analysons ensemble « ${projectTitle} » et sa composition visuelle.`,
      gesture: includeSelfIntro ? "wave" : "explain",
    },
    {
      id: `${cardId}-question`,
      xPct: 76,
      yPct: 30,
      title: "Intention créative",
      body: `Pourquoi cette approche visuelle ? ${resolvedPurpose}`,
      gesture: "question",
    },
    {
      id: `${cardId}-highlight`,
      xPct: 76,
      yPct: 74,
      title: "Point clé du projet",
      body: `À retenir : ${resolvedContext}`,
      gesture: "exclaim",
    },
    {
      id: `${cardId}-explore`,
      xPct: 26,
      yPct: 32,
      title: "Exploration libre !",
      body: "Effet garanti ! Zoomez ou déplacez votre curseur sur l'œuvre, je vous accompagne dans chaque détail.",
      gesture: "surprised",
    },
  ];
}

export function ProjectTooltipManager({
  cardId,
  slideKey,
  projectTitle,
  purpose,
  context,
  stageRef,
  cursorRootRef,
  tileAttribute = "data-project-tile",
  allowTooltip = true,
  presentationOpen,
  onPresentationOpenChange,
  tourCompleted: _tourCompleted = false,
  replayNonce = 0,
  tourSteps,
  activeTourIndex,
  onTourIndexChange,
  onTourComplete,
}: ProjectTooltipManagerProps) {
  const reduceMotion = Boolean(useReducedMotion());

  const [internalBubbleOpen, setInternalBubbleOpen] = React.useState(false);
  const bubbleOpen =
    allowTooltip && (presentationOpen ?? internalBubbleOpen);
  const setBubbleOpen = React.useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      const resolved =
        typeof next === "function" ? next(bubbleOpen) : next;
      if (presentationOpen === undefined) {
        setInternalBubbleOpen(resolved);
      }
      onPresentationOpenChange?.(resolved);
    },
    [bubbleOpen, presentationOpen, onPresentationOpenChange],
  );

  const [includeSelfIntro, setIncludeSelfIntro] = React.useState(false);
  const prevBubbleOpenRef = React.useRef(false);

  React.useEffect(() => {
    if (bubbleOpen && !prevBubbleOpenRef.current) {
      if (!hasPipIntroducedGlobally) {
        hasPipIntroducedGlobally = true;
        setIncludeSelfIntro(true);
      } else {
        setIncludeSelfIntro(false);
      }
    }
    prevBubbleOpenRef.current = bubbleOpen;
  }, [bubbleOpen]);

  const [internalStep, setInternalStep] = React.useState(0);
  const [inspectIdx, setInspectIdx] = React.useState(0);
  const [stepScanPhase, setStepScanPhase] = React.useState(0);
  const [pipClickNonce, setPipClickNonce] = React.useState(0);
  const [pipHovered, setPipHovered] = React.useState(false);
  const [stageDims, setStageDims] = React.useState<StageRect>({ w: 960, h: 640 });
  const [measuredTileAnchor, setMeasuredTileAnchor] = React.useState<{
    point: AvatarPoint;
    focus: AvatarPoint;
    tileBox: ArtworkBox;
    isHorizontalRow: boolean;
  } | null>(null);
  const [measuredArtworkBox, setMeasuredArtworkBox] =
    React.useState<ArtworkBox | null>(null);
  const [pointerData, setPointerData] = React.useState<{
    avatar: AvatarPoint;
    cursor: AvatarPoint;
  } | null>(null);

  const overlayRef = React.useRef<HTMLDivElement | null>(null);
  const trailCanvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const avatarCenterRef = React.useRef<HTMLSpanElement | null>(null);
  const glowRef = React.useRef<HTMLSpanElement | null>(null);

  const resolvedTourSteps = React.useMemo(() => {
    if (tourSteps && tourSteps.length > 0) {
      return tourSteps;
    }
    return buildCreatorAssistantSteps(
      cardId,
      projectTitle,
      purpose,
      context,
      includeSelfIntro,
    );
  }, [tourSteps, cardId, projectTitle, purpose, context, includeSelfIntro]);

  const hasTour = Boolean(allowTooltip && resolvedTourSteps.length > 0);
  const stepIndex = hasTour
    ? Math.min(activeTourIndex ?? internalStep, resolvedTourSteps.length - 1)
    : 0;
  const activeStep = hasTour ? resolvedTourSteps[stepIndex] : undefined;

  // Follow the cursor smoothly whenever the presentation bubble is closed
  const shouldFollowCursor = !bubbleOpen || !allowTooltip;

  const setStepIndex = React.useCallback(
    (next: number) => {
      if (resolvedTourSteps.length === 0) return;
      const clamped = Math.max(0, Math.min(resolvedTourSteps.length - 1, next));
      setInternalStep(clamped);
      onTourIndexChange?.(clamped);
    },
    [onTourIndexChange, resolvedTourSteps],
  );

  // Measure the visible stage container continuously
  React.useEffect(() => {
    const target = stageRef.current ?? overlayRef.current;
    if (!target) return;
    const sync = () => {
      setStageDims({
        w: Math.max(240, target.clientWidth),
        h: Math.max(180, target.clientHeight),
      });
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(target);
    return () => ro.disconnect();
  }, [stageRef, slideKey]);

  // Measure exact [data-project-tile] bounds inside the visible stage during active presentation
  React.useLayoutEffect(() => {
    const stageEl = stageRef.current;
    if (
      !stageEl ||
      !activeStep ||
      !bubbleOpen ||
      activeStep.targetFrameIndex === undefined
    ) {
      setMeasuredTileAnchor(null);
      return;
    }

    const tileEl = stageEl.querySelector<HTMLElement>(
      `[${tileAttribute}="${activeStep.targetFrameIndex}"]`,
    );
    if (!tileEl) {
      setMeasuredTileAnchor(null);
      return;
    }

    const computeTilePoint = () => {
      const stageRect = stageEl.getBoundingClientRect();
      const tileRect = tileEl.getBoundingClientRect();
      if (stageRect.width <= 0 || stageRect.height <= 0 || tileRect.width <= 0) {
        setMeasuredTileAnchor(null);
        return;
      }

      const relLeft = tileRect.left - stageRect.left;
      const relTop = tileRect.top - stageRect.top;
      const tileBox: ArtworkBox = {
        left: relLeft,
        top: relTop,
        width: tileRect.width,
        height: tileRect.height,
      };
      const tileFocus: AvatarPoint = {
        x: relLeft + tileRect.width * 0.5,
        y: relTop + tileRect.height * 0.42,
      };
      const isHorizontalRow = stageRect.width >= 600;

      if (isHorizontalRow) {
        // 4 side-by-side panels: hover cleanly along the bottom border of the targeted panel
        const anchorX = Math.max(
          28,
          Math.min(stageRect.width - 28, relLeft + tileRect.width * 0.5),
        );
        const anchorY = Math.max(
          28,
          Math.min(stageRect.height - 156, relTop + tileRect.height - 4),
        );
        setMeasuredTileAnchor({
          point: { x: anchorX, y: anchorY },
          focus: tileFocus,
          tileBox,
          isHorizontalRow: true,
        });
      } else {
        const isLeftTile = relLeft + tileRect.width / 2 < stageRect.width * 0.5;
        const anchorX = Math.max(
          26,
          Math.min(
            stageRect.width - 26,
            relLeft + tileRect.width * (isLeftTile ? 0.34 : 0.66),
          ),
        );
        const anchorY = Math.max(
          26,
          Math.min(stageRect.height - 26, relTop + tileRect.height * 0.42),
        );
        setMeasuredTileAnchor({
          point: { x: anchorX, y: anchorY },
          focus: tileFocus,
          tileBox,
          isHorizontalRow: false,
        });
      }
    };

    computeTilePoint();
    const scrollHost = stageEl.querySelector("[data-stage-scroll]");
    scrollHost?.addEventListener("scroll", computeTilePoint, { passive: true });
    return () => {
      scrollHost?.removeEventListener("scroll", computeTilePoint);
    };
  }, [
    stageRef,
    tileAttribute,
    activeStep,
    bubbleOpen,
    stageDims.w,
    stageDims.h,
    slideKey,
  ]);

  // Measure overall board or solo artwork bounds for deterministic perimeter inspection
  React.useLayoutEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl) {
      setMeasuredArtworkBox(null);
      return;
    }

    const measureArtwork = () => {
      const targetEl =
        stageEl.querySelector<HTMLElement>("[data-solo-artwork]") ??
        stageEl.querySelector<HTMLElement>("[data-project-board]");
      if (!targetEl) {
        setMeasuredArtworkBox(null);
        return;
      }
      const stageRect = stageEl.getBoundingClientRect();
      const targetRect = targetEl.getBoundingClientRect();
      if (stageRect.width <= 0 || stageRect.height <= 0 || targetRect.width <= 0) {
        setMeasuredArtworkBox(null);
        return;
      }
      setMeasuredArtworkBox({
        left: targetRect.left - stageRect.left,
        top: targetRect.top - stageRect.top,
        width: targetRect.width,
        height: targetRect.height,
      });
    };

    measureArtwork();
    const timer = window.setTimeout(measureArtwork, 180);
    const scrollHost = stageEl.querySelector("[data-stage-scroll]");
    scrollHost?.addEventListener("scroll", measureArtwork, { passive: true });
    return () => {
      window.clearTimeout(timer);
      scrollHost?.removeEventListener("scroll", measureArtwork);
    };
  }, [stageRef, slideKey, stageDims.w, stageDims.h]);

  // Reset step index when changing card/slide without auto-opening or auto-advancing
  React.useEffect(() => {
    setInternalStep(0);
    setInspectIdx(0);
    setStepScanPhase(0);
    if (presentationOpen === undefined) {
      setInternalBubbleOpen(false);
    }
  }, [cardId, slideKey, replayNonce, presentationOpen]);

  // Subtle analytical sub-scan around the active poster during manual step inspection
  React.useEffect(() => {
    if (!hasTour || !bubbleOpen || reduceMotion) {
      setStepScanPhase(0);
      return;
    }
    setStepScanPhase(0);
    const timer = window.setInterval(() => {
      setStepScanPhase((prev) => (prev + 1) % 3);
    }, 1600);
    return () => window.clearInterval(timer);
  }, [hasTour, bubbleOpen, reduceMotion, stepIndex]);

  // Cursor tracking across the entire project once presentation completes or on hover-only slides
  React.useEffect(() => {
    if (!shouldFollowCursor) {
      setPointerData(null);
      return;
    }

    const rootEl = cursorRootRef?.current ?? stageRef.current;
    if (!rootEl) return;

    const handlePointerMove = (e: PointerEvent) => {
      const stageEl = stageRef.current ?? overlayRef.current;
      if (!stageEl) return;
      const rect = stageEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      // Stay comfortably offset to the bottom-right of the cursor so clicks are never blocked
      const pad = 26;
      const offsetX = 36;
      const offsetY = 40;
      const rawCursorX = e.clientX - rect.left;
      const rawCursorY = e.clientY - rect.top;
      const relX = Math.max(pad, Math.min(rect.width - pad, rawCursorX + offsetX));
      const relY = Math.max(pad, Math.min(rect.height - pad, rawCursorY + offsetY));
      setPointerData({
        avatar: { x: relX, y: relY },
        cursor: { x: rawCursorX, y: rawCursorY },
      });
    };

    const handlePointerLeave = () => {
      setPointerData(null);
    };

    rootEl.addEventListener("pointermove", handlePointerMove, { passive: true });
    rootEl.addEventListener("pointerleave", handlePointerLeave);
    return () => {
      rootEl.removeEventListener("pointermove", handlePointerMove);
      rootEl.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, [shouldFollowCursor, cursorRootRef, stageRef]);

  // Deterministic perimeter inspection path around the board / solo image when pointer isn't steering
  React.useEffect(() => {
    if (!shouldFollowCursor || pointerData || reduceMotion) return;
    const timer = window.setInterval(() => {
      setInspectIdx((prev) => (prev + 1) % 8);
    }, 2200);
    return () => window.clearInterval(timer);
  }, [shouldFollowCursor, pointerData, reduceMotion]);

  // 60fps 2D canvas luminous motion trail + spotlight halo
  React.useEffect(() => {
    const canvas = trailCanvasRef.current;
    const container = overlayRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const TRAIL_TTL_MS = 520;
    const nodes: TrailNode[] = [];
    let rafId = 0;

    const syncCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncCanvas();
    const ro = new ResizeObserver(syncCanvas);
    ro.observe(container);

    const draw = (now: number) => {
      const cRect = container.getBoundingClientRect();
      const w = cRect.width;
      const h = cRect.height;
      ctx.clearRect(0, 0, w, h);

      const centerEl = avatarCenterRef.current;
      if (centerEl && w > 0 && h > 0) {
        const aRect = centerEl.getBoundingClientRect();
        const cx = aRect.left - cRect.left;
        const cy = aRect.top - cRect.top;

        if (glowRef.current) {
          glowRef.current.style.transform = `translate3d(${cx}px, ${cy}px, 0) translate(-50%, -50%)`;
        }

        const last = nodes[nodes.length - 1];
        const dist = last ? Math.hypot(cx - last.x, cy - last.y) : 99;
        if (!reduceMotion && dist >= 2.2) {
          nodes.push({ x: cx, y: cy, t: now, r: 14 });
        }
      }

      while (nodes.length > 0 && now - nodes[0]!.t > TRAIL_TTL_MS) {
        nodes.shift();
      }
      if (nodes.length > 28) {
        nodes.splice(0, nodes.length - 28);
      }

      for (let i = 0; i < nodes.length; i++) {
        const pt = nodes[i]!;
        const life = 1 - (now - pt.t) / TRAIL_TTL_MS;
        if (life <= 0) continue;
        const progress = (i + 1) / nodes.length;
        const radius = Math.max(2, pt.r * life * (0.35 + 0.65 * progress));

        ctx.globalAlpha = life * life * progress * 0.36;
        ctx.fillStyle = PIP_ACCENT_COLOR;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, radius * 1.45, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = life * life * progress * 0.55;
        ctx.fillStyle = PIP_TRAIL_SECONDARY;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, radius * 0.54, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [reduceMotion]);

  const avatarSize = stageDims.w < 460 ? 48 : 56;
  const pipScale = stageDims.w < 460 ? 0.24 : 0.28;

  // Compute deterministic avatar target point & exact gaze focus target
  const { targetPoint, gazeFocus } = React.useMemo<{
    targetPoint: AvatarPoint;
    gazeFocus: AvatarPoint;
  }>(() => {
    if (shouldFollowCursor && pointerData) {
      return {
        targetPoint: pointerData.avatar,
        gazeFocus: pointerData.cursor,
      };
    }

    if (activeStep && bubbleOpen) {
      if (measuredTileAnchor) {
        // Subtle side-to-side analytical glide along the targeted poster while watching its center/upper details
        const scanOffsets = [-0.14, 0, 0.14];
        const scanShift =
          (scanOffsets[stepScanPhase] ?? 0) * measuredTileAnchor.tileBox.width;
        const avatarX = Math.max(
          28,
          Math.min(stageDims.w - 28, measuredTileAnchor.point.x + scanShift),
        );
        const focusOffsetsY = [-0.08, 0.02, -0.05];
        const focusShiftY =
          (focusOffsetsY[stepScanPhase] ?? 0) *
          measuredTileAnchor.tileBox.height;
        return {
          targetPoint: { x: avatarX, y: measuredTileAnchor.point.y },
          gazeFocus: {
            x: measuredTileAnchor.focus.x - scanShift * 0.35,
            y: measuredTileAnchor.focus.y + focusShiftY,
          },
        };
      }
      const ax = (activeStep.xPct / 100) * stageDims.w;
      const ay = Math.max(48, Math.min(stageDims.h - 32, (activeStep.yPct / 100) * stageDims.h));
      return {
        targetPoint: { x: ax, y: ay },
        gazeFocus: { x: ax, y: Math.max(20, ay - 120) },
      };
    }

    if (shouldFollowCursor) {
      const box: ArtworkBox = measuredArtworkBox ?? {
        left: stageDims.w * 0.16,
        top: stageDims.h * 0.12,
        width: stageDims.w * 0.68,
        height: stageDims.h * 0.72,
      };
      const path = buildPerimeterInspectionPoints(box, stageDims);
      const wp = path[inspectIdx % path.length]!;
      return {
        targetPoint: wp.avatar,
        gazeFocus: wp.focus,
      };
    }

    const fallbackBox: ArtworkBox = measuredArtworkBox ?? {
      left: stageDims.w * 0.16,
      top: stageDims.h * 0.12,
      width: stageDims.w * 0.68,
      height: stageDims.h * 0.72,
    };
    return {
      targetPoint: {
        x: Math.min(stageDims.w - 30, fallbackBox.left + fallbackBox.width * 0.76),
        y: Math.min(stageDims.h - 30, fallbackBox.top + fallbackBox.height - 16),
      },
      gazeFocus: {
        x: fallbackBox.left + fallbackBox.width * 0.5,
        y: fallbackBox.top + fallbackBox.height * 0.45,
      },
    };
  }, [
    shouldFollowCursor,
    pointerData,
    activeStep,
    bubbleOpen,
    measuredTileAnchor,
    stepScanPhase,
    measuredArtworkBox,
    stageDims,
    inspectIdx,
  ]);

  const gazeVector = React.useMemo(() => {
    const dx = gazeFocus.x - targetPoint.x;
    const dy = gazeFocus.y - targetPoint.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) {
      return { x: 0, y: -0.4 };
    }
    return {
      x: Math.max(-1, Math.min(1, dx / Math.max(48, dist))),
      y: Math.max(-1, Math.min(1, dy / Math.max(48, dist))),
    };
  }, [gazeFocus.x, gazeFocus.y, targetPoint.x, targetPoint.y]);

  const bubbleLayout = React.useMemo(
    () =>
      computeGalleryPlacement(
        stageDims,
        avatarSize,
        targetPoint,
        Boolean(measuredTileAnchor?.isHorizontalRow),
      ),
    [stageDims, avatarSize, targetPoint, measuredTileAnchor?.isHorizontalRow],
  );

  const { lang } = useLanguage();
  const resolvedPurpose =
    purpose ||
    (lang === "fr"
      ? `Ce projet (« ${projectTitle} ») est en attente de description : son objectif principal sera détaillé ici prochainement.`
      : `This project ("${projectTitle}") is awaiting description: its main objective will be detailed here soon.`);
  const resolvedContext =
    context ||
    (lang === "fr"
      ? "Cadre de création à venir dès l'ajout de mes réalisations."
      : "Creative background coming soon.");

  const canInteractWithAvatar = allowTooltip;

  const activeGesture: PipGesture = React.useMemo(() => {
    if (pipHovered) {
      return "wave";
    }
    if (activeStep && bubbleOpen) {
      return (
        activeStep.gesture ??
        pickPresentationGesture(
          stepIndex,
          resolvedTourSteps.length,
          activeStep.title,
          activeStep.body,
          Boolean(activeStep.linkUrl),
        )
      );
    }
    if (shouldFollowCursor) {
      if (pointerData) return "explain";
      if (inspectIdx === 1 || inspectIdx === 5) return "question";
      if (inspectIdx === 3 || inspectIdx === 7) return "exclaim";
      return "idle";
    }
    return "idle";
  }, [
    pipHovered,
    activeStep,
    bubbleOpen,
    stepIndex,
    resolvedTourSteps.length,
    shouldFollowCursor,
    pointerData,
    inspectIdx,
  ]);

  const gestureLabel = PIP_GESTURES[activeGesture]?.label ?? "Assistant";

  return (
    <div
      ref={overlayRef}
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
      aria-live="polite"
    >
      {/* 2D Canvas Luminous Orange Motion Trail */}
      <canvas
        ref={trailCanvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      {/* Ambient Orange Spotlight Halo tracking Pip */}
      <span
        ref={glowRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 h-36 w-36 rounded-full transition-opacity duration-300"
        style={{
          background:
            "radial-gradient(circle, rgba(255, 134, 96, 0.34) 0%, rgba(249, 115, 22, 0.14) 44%, transparent 72%)",
          filter: "blur(8px)",
          mixBlendMode: "screen",
        }}
      />

      {/* Flying / Inspecting / Cursor-Following Pip Assistant */}
      <motion.div
        initial={
          reduceMotion
            ? {
                left: targetPoint.x,
                top: targetPoint.y,
                opacity: 1,
                scale: 1,
              }
            : {
                left: targetPoint.x,
                top: targetPoint.y,
                opacity: 0,
                scale: 0.35,
              }
        }
        animate={{
          left: targetPoint.x,
          top: targetPoint.y,
          opacity: 1,
          scale: 1,
        }}
        transition={
          reduceMotion
            ? { duration: 0 }
            : shouldFollowCursor && pointerData
              ? {
                  left: { type: "spring", stiffness: 170, damping: 22, mass: 0.65 },
                  top: { type: "spring", stiffness: 170, damping: 22, mass: 0.65 },
                  opacity: { duration: 0.25 },
                  scale: { duration: 0.25 },
                }
              : {
                  left: { type: "spring", stiffness: 95, damping: 18, mass: 0.9 },
                  top: { type: "spring", stiffness: 95, damping: 18, mass: 0.9 },
                  opacity: { duration: 0.35, ease: "easeOut" },
                  scale: { duration: 0.4, ease: [0.22, 1, 0.36, 1] },
                }
        }
        onMouseEnter={canInteractWithAvatar ? () => setPipHovered(true) : undefined}
        onMouseLeave={canInteractWithAvatar ? () => setPipHovered(false) : undefined}
        className="absolute z-30 -translate-x-1/2 -translate-y-1/2"
      >
        <div className="relative flex items-center justify-center">
          <span
            ref={avatarCenterRef}
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 h-0 w-0"
          />
          <PipRobot
            scale={pipScale}
            gesture={activeGesture}
            gestureTrigger={pipClickNonce + stepIndex}
            excited={Boolean(bubbleOpen || pipHovered)}
            interactive={canInteractWithAvatar}
            gazeTarget={gazeVector}
            onClick={
              canInteractWithAvatar
                ? () => {
                    playAvatarPopSound(0);
                    setPipClickNonce((n) => n + 1);
                    setBubbleOpen((prev) => !prev);
                  }
                : undefined
            }
            ariaLabel={
              canInteractWithAvatar
                ? bubbleOpen
                  ? "Masquer la présentation de l'assistant Pip"
                  : "Afficher la présentation de l'assistant Pip"
                : undefined
            }
          />
        </div>
      </motion.div>

      {/* Directional Chat Bubble in Obsidian + Pip Orange Accent */}
      <AnimatePresence mode="wait">
        {canInteractWithAvatar && bubbleOpen && (
          <motion.div
            key={
              activeStep
                ? `step-${cardId}-${activeStep.id}-${replayNonce}`
                : `single-${cardId}-${slideKey}`
            }
            role="status"
            initial={
              reduceMotion
                ? { opacity: 1 }
                : {
                    opacity: 0,
                    scale: 0.92,
                    x:
                      bubbleLayout.tailSide === "left"
                        ? -12
                        : bubbleLayout.tailSide === "right"
                          ? 12
                          : 0,
                    y:
                      bubbleLayout.tailSide === "top"
                        ? -8
                        : bubbleLayout.tailSide === "bottom"
                          ? 8
                          : 4,
                  }
            }
            animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{
              duration: reduceMotion ? 0 : 0.3,
              ease: [0.22, 1, 0.36, 1],
            }}
            style={{
              ...bubbleLayout.style,
              borderColor: "rgba(255, 134, 96, 0.5)",
            }}
            className="pointer-events-auto absolute z-30 rounded-2xl border bg-white/95 px-3.5 py-3 text-left text-neutral-900 shadow-[0_20px_48px_-12px_rgba(0,0,0,0.2),0_0_26px_-10px_rgba(255,134,96,0.34)] backdrop-blur-xl dark:bg-[#0a0a0a]/95 dark:text-neutral-100 dark:shadow-[0_20px_48px_-12px_rgba(0,0,0,0.95),0_0_26px_-10px_rgba(255,134,96,0.42)] sm:px-4 sm:py-3.5"
          >
            {/* Header row */}
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{
                    backgroundColor: PIP_ACCENT_COLOR,
                    boxShadow: `0 0 10px ${PIP_ACCENT_COLOR}`,
                  }}
                />
                <span className="truncate text-[10px] font-semibold uppercase tracking-[0.12em] text-neutral-800 dark:text-neutral-200">
                  {activeStep
                    ? activeStep.title
                    : lang === "fr"
                      ? "Assistant Pip · Créateur de contenu"
                      : "Pip Assistant · Content Creator"}
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <span className="hidden text-[9px] font-medium uppercase tracking-[0.08em] text-[#ea580c] dark:text-[#ff9f7d] sm:inline">
                  {gestureLabel}
                </span>
                {hasTour && resolvedTourSteps.length > 0 && (
                  <span className="font-mono text-[10px] tabular-nums text-neutral-500 dark:text-neutral-400">
                    {String(stepIndex + 1).padStart(2, "0")}/
                    {String(resolvedTourSteps.length).padStart(2, "0")}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setBubbleOpen(false)}
                  aria-label={
                    lang === "fr"
                      ? "Fermer la présentation"
                      : "Close presentation"
                  }
                  className="flex h-5 w-5 items-center justify-center rounded-md text-neutral-500 transition-colors hover:bg-neutral-900/10 hover:text-neutral-950 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-neutral-400 dark:text-neutral-400 dark:hover:bg-white/10 dark:hover:text-neutral-100"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Speech Content */}
            {activeStep ? (
              <div className="space-y-2">
                <p className="text-[11.5px] leading-relaxed text-neutral-800 dark:text-neutral-100 sm:text-[12.5px]">
                  {activeStep.body}
                </p>

                {activeStep.linkUrl && (
                  <a
                    href={activeStep.linkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-900/20 bg-neutral-900/5 px-2.5 py-1.5 text-[11px] font-semibold text-neutral-900 transition-colors hover:border-neutral-900 hover:bg-neutral-900 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/40 dark:border-white/25 dark:bg-white/10 dark:text-white dark:hover:border-white/50 dark:hover:bg-white dark:hover:text-black dark:focus-visible:ring-white/75"
                  >
                    <span>{activeStep.linkLabel || activeStep.linkUrl}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </a>
                )}

                {resolvedTourSteps.length > 1 && (
                  <div className="flex items-center justify-between gap-2 border-t border-neutral-900/10 pt-2 dark:border-white/[0.1]">
                    <div className="flex items-center gap-1">
                      {resolvedTourSteps.map((s, idx) => {
                        const active = idx === stepIndex;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => {
                              playAvatarMoveWhoosh(0.45, (s.xPct / 100) * 2 - 1);
                              setStepIndex(idx);
                            }}
                            aria-label={`Étape ${idx + 1} : ${s.title}`}
                            className={`h-1.5 rounded-full transition-all focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-neutral-700 dark:focus-visible:ring-white/70 ${
                              active
                                ? "w-5"
                                : "w-1.5 bg-neutral-900/20 hover:bg-neutral-900/45 dark:bg-white/25 dark:hover:bg-white/50"
                            }`}
                            style={
                              active
                                ? { backgroundColor: PIP_ACCENT_COLOR }
                                : undefined
                            }
                          />
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          const prev = Math.max(0, stepIndex - 1);
                          const prevStep = resolvedTourSteps[prev];
                          if (prevStep && prev !== stepIndex) {
                            playAvatarMoveWhoosh(
                              0.45,
                              (prevStep.xPct / 100) * 2 - 1,
                            );
                          }
                          setStepIndex(prev);
                        }}
                        disabled={stepIndex === 0}
                        aria-label="Explication précédente"
                        className="flex h-6 w-6 items-center justify-center rounded-md border border-neutral-900/15 bg-neutral-900/[0.04] text-neutral-700 transition-colors hover:bg-neutral-900/10 hover:text-neutral-950 disabled:pointer-events-none disabled:opacity-35 dark:border-white/15 dark:bg-white/[0.05] dark:text-neutral-300 dark:hover:bg-white/15 dark:hover:text-white"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (stepIndex >= resolvedTourSteps.length - 1) {
                            playAvatarPopSound(0);
                            setBubbleOpen(false);
                            onTourComplete?.();
                          } else {
                            const next = stepIndex + 1;
                            const nextStep = resolvedTourSteps[next];
                            if (nextStep) {
                              playAvatarMoveWhoosh(
                                0.45,
                                (nextStep.xPct / 100) * 2 - 1,
                              );
                            }
                            setStepIndex(next);
                          }
                        }}
                        aria-label={
                          stepIndex >= resolvedTourSteps.length - 1
                            ? "Terminer la présentation"
                            : "Explication suivante"
                        }
                        className="flex h-6 w-6 items-center justify-center rounded-md border border-neutral-900/15 bg-neutral-900/[0.04] text-neutral-700 transition-colors hover:bg-neutral-900/10 hover:text-neutral-950 dark:border-white/15 dark:bg-white/[0.05] dark:text-neutral-300 dark:hover:bg-white/15 dark:hover:text-white"
                      >
                        <ChevronRight
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
                <p className="light-depth-text text-[11px] leading-relaxed text-neutral-800 dark:text-neutral-200 sm:text-xs">
                  {resolvedPurpose}
                </p>
                <p className="light-depth-text mt-1.5 border-t border-neutral-900/12 pt-1.5 text-[10px] leading-snug text-neutral-700 dark:border-white/[0.08] dark:text-neutral-400 sm:text-[11px]">
                  <span className="font-semibold text-neutral-950 dark:text-neutral-300">
                    {lang === "fr" ? "Cadre : " : "Scope: "}
                  </span>
                  {resolvedContext}
                </p>
              </>
            )}

            {/* Directional speech tail pointing toward Pip */}
            {bubbleLayout.tailSide === "left" && (
              <span
                aria-hidden="true"
                className="absolute -left-[6.5px] h-3 w-3 -translate-y-1/2 rotate-45 border-b border-l bg-white dark:bg-[#0a0a0a]"
                style={{
                  top: bubbleLayout.tailOffsetPx,
                  borderColor: "rgba(255, 134, 96, 0.5)",
                }}
              />
            )}
            {bubbleLayout.tailSide === "right" && (
              <span
                aria-hidden="true"
                className="absolute -right-[6.5px] h-3 w-3 -translate-y-1/2 rotate-45 border-r border-t bg-white dark:bg-[#0a0a0a]"
                style={{
                  top: bubbleLayout.tailOffsetPx,
                  borderColor: "rgba(255, 134, 96, 0.5)",
                }}
              />
            )}
            {bubbleLayout.tailSide === "top" && (
              <span
                aria-hidden="true"
                className="absolute -top-[6.5px] h-3 w-3 -translate-x-1/2 rotate-45 border-l border-t bg-white dark:bg-[#0a0a0a]"
                style={{
                  left: bubbleLayout.tailOffsetPx,
                  borderColor: "rgba(255, 134, 96, 0.5)",
                }}
              />
            )}
            {bubbleLayout.tailSide === "bottom" && (
              <span
                aria-hidden="true"
                className="absolute -bottom-[6.5px] h-3 w-3 -translate-x-1/2 rotate-45 border-b border-r bg-white dark:bg-[#0a0a0a]"
                style={{
                  left: bubbleLayout.tailOffsetPx,
                  borderColor: "rgba(255, 134, 96, 0.5)",
                }}
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default ProjectTooltipManager;
