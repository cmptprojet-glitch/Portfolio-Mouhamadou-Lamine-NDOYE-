import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useLanguage } from "../../lib/i18n";
import { PipHands, PipRobot, type PipGesture } from "./pip-robot";

export interface ProjectedGalleryCard {
  id: string;
  title: string;
  x: number;
  y: number;
  halfW: number;
  halfH: number;
  visible: boolean;
  matchesFilter: boolean;
}

export interface SpotlightOverride {
  active: boolean;
  x: number;
  y: number;
}

interface TrailNode {
  x: number;
  y: number;
  born: number;
  strength: number;
}

interface EmberMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  born: number;
  ttl: number;
  radius: number;
}

interface SoftRing {
  x: number;
  y: number;
  born: number;
  ttl: number;
  maxRadius: number;
}

type FlightPhase =
  | "intro_wait"
  | "intro_arrive"
  | "intro_welcome"
  | "intro_demo"
  | "intro_farewell"
  | "dive"
  | "inside"
  | "emerge"
  | "hop"
  | "vanish_dive"
  | "hidden";

type IntroCueStep = "welcome" | "demo" | "farewell";

interface IntroCue {
  step: IntroCueStep;
  text: string;
}

const DISAPPEAR_INTERVAL_SEC = 11.0;
const PIP_TUTORIAL_DONE_KEY = "mln-projects-pip-tutorial-done";

function hasDonePipTutorialSession(): boolean {
  try {
    return typeof window !== "undefined" &&
      window.sessionStorage.getItem(PIP_TUTORIAL_DONE_KEY) === "1";
  } catch {
    return false;
  }
}

function markPipTutorialDoneSession(): void {
  try {
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(PIP_TUTORIAL_DONE_KEY, "1");
    }
  } catch {
    // Ignore storage access restrictions
  }
}

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const easeInOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;

const easeInOutQuint = (t: number) =>
  t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2;

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

const INTRO_TEXTS = {
  fr: {
    welcome: "Bienvenue dans la salle des projets !",
    demo: "Vous pouvez cliquer ou toucher un projet et naviguer avec votre souris ou votre téléphone.",
    farewell: "Bonne recherche !",
  },
  en: {
    welcome: "Welcome to the projects gallery!",
    demo: "Feel free to click or tap any project and explore the 360° room with your mouse or mobile touch.",
    farewell: "Enjoy exploring!",
  },
} as const;

function pickNearbyCard(
  cards: ProjectedGalleryCard[],
  w: number,
  h: number,
  fromPos: { x: number; y: number },
  excludeId?: string | null,
  maxDistance = 360,
): ProjectedGalleryCard | null {
  const marginX = Math.max(76, w * 0.12);
  const marginTop = Math.max(88, h * 0.14);
  const marginBottom = Math.max(108, h * 0.18);

  const inBounds = cards.filter(
    (c) =>
      c.visible &&
      c.matchesFilter &&
      c.x >= marginX &&
      c.x <= w - marginX &&
      c.y >= marginTop &&
      c.y <= h - marginBottom &&
      (!excludeId || c.id !== excludeId),
  );

  const nearby = inBounds.filter((c) => {
    const d = Math.hypot(c.x - fromPos.x, c.y - fromPos.y);
    return d >= 56 && d <= maxDistance;
  });

  const pool =
    nearby.length > 0
      ? nearby
      : inBounds.length > 0
        ? inBounds
            .sort(
              (a, b) =>
                Math.hypot(a.x - fromPos.x, a.y - fromPos.y) -
                Math.hypot(b.x - fromPos.x, b.y - fromPos.y),
            )
            .slice(0, 3)
        : cards
            .filter(
              (c) =>
                c.visible &&
                c.x >= marginX &&
                c.x <= w - marginX &&
                c.y >= marginTop &&
                c.y <= h - marginBottom &&
                (!excludeId || c.id !== excludeId),
            )
            .slice(0, 3);

  if (pool.length === 0) return null;
  return pool[Math.floor(Math.random() * pool.length)] ?? null;
}

/**
 * Smooth warm orange color curve from tail to head.
 */
function trailColorAt(u: number, alpha: number): string {
  const r = Math.round(lerp(194, 255, u));
  const g = Math.round(lerp(65, 198, Math.pow(u, 1.15)));
  const b = Math.round(lerp(14, 152, Math.pow(u, 1.6)));
  return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
}

export function ExhibitionRoomPip({
  active,
  paused,
  projectedCardsRef,
  spotlightOverrideRef,
  demoRotateVelRef,
}: {
  active: boolean;
  paused: boolean;
  projectedCardsRef: React.MutableRefObject<ProjectedGalleryCard[]>;
  spotlightOverrideRef: React.MutableRefObject<SpotlightOverride>;
  demoRotateVelRef: React.MutableRefObject<number>;
}) {
  const { lang } = useLanguage();
  const reduceMotion = Boolean(useReducedMotion());
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pipRigRef = useRef<HTMLDivElement>(null);
  const hasPresentedOnceRef = useRef(hasDonePipTutorialSession());
  const skipIntroFnRef = useRef<(() => void) | null>(null);

  const [gestureState, setGestureState] = useState<{
    gesture: PipGesture;
    nonce: number;
  }>({ gesture: "idle", nonce: 1 });
  const [introCue, setIntroCue] = useState<IntroCue | null>(null);
  const [canHit, setCanHit] = useState(true);
  const [isDizzy, setIsDizzy] = useState(false);

  const canHitRef = useRef(true);
  const isDizzyRef = useRef(false);
  const dizzyResetTimerRef = useRef<number>(0);
  isDizzyRef.current = isDizzy;

  useEffect(() => {
    return () => {
      if (dizzyResetTimerRef.current) {
        window.clearTimeout(dizzyResetTimerRef.current);
      }
    };
  }, []);

  const setPhaseGesture = (gesture: PipGesture) => {
    setGestureState((prev) => ({ gesture, nonce: prev.nonce + 1 }));
  };

  useEffect(() => {
    if (!active || paused) {
      // Release spotlight/rotation if modal opened or left Projects mid-intro
      if (paused && hasPresentedOnceRef.current === false) {
        spotlightOverrideRef.current.active = false;
        demoRotateVelRef.current = 0;
        setIntroCue(null);
      }
      return;
    }

    if (reduceMotion) {
      hasPresentedOnceRef.current = true;
      markPipTutorialDoneSession();
      spotlightOverrideRef.current.active = false;
      demoRotateVelRef.current = 0;
      setIntroCue(null);
      if (pipRigRef.current) {
        pipRigRef.current.style.opacity = "0";
      }
      setCanHit(false);
      return;
    }

    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let disposed = false;
    let width = Math.max(container.clientWidth, 1);
    let height = Math.max(container.clientHeight, 1);

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(rect.width, 1);
      height = Math.max(rect.height, 1);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(container);

    const trail: TrailNode[] = [];
    const motes: EmberMote[] = [];
    const rings: SoftRing[] = [];

    const spawnSubtlePortal = (x: number, y: number, now: number) => {
      rings.push({
        x,
        y,
        born: now,
        ttl: 0.72,
        maxRadius: 42,
      });
      for (let i = 0; i < 5; i++) {
        const angle = (i / 5) * Math.PI * 2 + Math.random() * 0.5;
        const speed = 26 + Math.random() * 40;
        motes.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 8,
          born: now,
          ttl: 0.55 + Math.random() * 0.3,
          radius: 1.4 + Math.random() * 1.4,
        });
      }
      if (motes.length > 48) motes.splice(0, motes.length - 48);
    };

    const spawnTrailMote = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      now: number,
    ) => {
      if (Math.random() > 0.35) return;
      motes.push({
        x: x + (Math.random() - 0.5) * 6,
        y: y + (Math.random() - 0.5) * 6,
        vx: -vx * 0.08 + (Math.random() - 0.5) * 18,
        vy: -vy * 0.08 + (Math.random() - 0.5) * 18 - 4,
        born: now,
        ttl: 0.45 + Math.random() * 0.25,
        radius: 1.2 + Math.random() * 1.3,
      });
      if (motes.length > 48) motes.splice(0, motes.length - 48);
    };

    const getStageCenter = () => ({
      x: width * 0.5,
      y: clamp(height * 0.45, 130, height - 150),
    });

    const stage = getStageCenter();
    const shouldPresent = !hasPresentedOnceRef.current;

    let posX = shouldPresent ? width * 0.92 : stage.x;
    let posY = shouldPresent ? height * 0.28 : stage.y;
    let prevX = posX;
    let prevY = posY;
    let dirX = -1;
    let dirY = 0;
    let curScale = shouldPresent ? 0.36 : 0.14;
    let curOpacity = 0;
    let curTilt = 0;

    let phase: FlightPhase = shouldPresent ? "intro_wait" : "hidden";
    let phaseStart = performance.now() / 1000;
    let phaseDuration = shouldPresent ? 0.55 : 2.8;
    let startPt = { x: posX, y: posY };
    let ctrlPt = { x: posX, y: posY };
    let endPt = { x: posX, y: posY };
    let targetCardId: string | null = null;
    let lastCardId: string | null = null;
    let lastTrailSample = 0;
    let lastPortalStamp = 0;
    let lastPaintedRigOpacity = -1;
    let canvasHasInk = true;

    if (shouldPresent) {
      // Spotlight immediately points at stage center ready for Pip's arrival
      spotlightOverrideRef.current.active = true;
      spotlightOverrideRef.current.x = 0.5;
      spotlightOverrideRef.current.y = clamp(stage.y / height, 0.2, 0.7);
      demoRotateVelRef.current = 0;
      setCanHit(false);
      canHitRef.current = false;
    } else {
      spotlightOverrideRef.current.active = false;
      demoRotateVelRef.current = 0;
      setCanHit(false);
      canHitRef.current = false;
    }

    const beginPhase = (nextPhase: FlightPhase, now: number) => {
      phase = nextPhase;
      phaseStart = now;
      const cards = projectedCardsRef.current;

      if (nextPhase === "intro_arrive") {
        const center = getStageCenter();
        startPt = { x: width * 0.92, y: clamp(height * 0.26, 95, height * 0.45) };
        endPt = { x: center.x, y: center.y };
        ctrlPt = {
          x: lerp(startPt.x, endPt.x, 0.48),
          y: Math.min(startPt.y, endPt.y) - 52,
        };
        posX = startPt.x;
        posY = startPt.y;
        phaseDuration = 1.35;
        spotlightOverrideRef.current.active = true;
        setPhaseGesture("exclaim");
        setIntroCue(null);
      } else if (nextPhase === "intro_welcome") {
        const center = getStageCenter();
        startPt = { x: center.x, y: center.y };
        endPt = { x: center.x, y: center.y };
        phaseDuration = 2.7;
        spotlightOverrideRef.current.active = true;
        demoRotateVelRef.current = 0;
        if (!canHitRef.current) {
          canHitRef.current = true;
          setCanHit(true);
        }
        hasPresentedOnceRef.current = true;
        markPipTutorialDoneSession();
        setPhaseGesture("wave");
        setIntroCue({
          step: "welcome",
          text: INTRO_TEXTS[lang].welcome,
        });
      } else if (nextPhase === "intro_demo") {
        const center = getStageCenter();
        startPt = { x: center.x, y: center.y };
        endPt = { x: center.x, y: center.y };
        phaseDuration = 4.4;
        spotlightOverrideRef.current.active = true;
        setPhaseGesture("happy");
        setIntroCue({
          step: "demo",
          text: INTRO_TEXTS[lang].demo,
        });
      } else if (nextPhase === "intro_farewell") {
        const center = getStageCenter();
        startPt = { x: center.x, y: center.y };
        endPt = { x: center.x, y: center.y };
        phaseDuration = 2.1;
        spotlightOverrideRef.current.active = true;
        demoRotateVelRef.current = 0;
        setPhaseGesture("wave");
        setIntroCue({
          step: "farewell",
          text: INTRO_TEXTS[lang].farewell,
        });
      } else if (nextPhase === "dive") {
        // Release spotlights back to mouse cursor once farewell finishes
        hasPresentedOnceRef.current = true;
        markPipTutorialDoneSession();
        spotlightOverrideRef.current.active = false;
        demoRotateVelRef.current = 0;
        setIntroCue(null);

        const card = pickNearbyCard(
          cards,
          width,
          height,
          { x: posX, y: posY },
          lastCardId,
          Math.min(420, width * 0.44),
        );
        if (!card) {
          beginPhase("hidden", now);
          return;
        }
        startPt = { x: posX, y: posY };
        targetCardId = card.id;
        lastCardId = card.id;
        endPt = { x: card.x, y: card.y };
        ctrlPt = {
          x: lerp(startPt.x, endPt.x, 0.45),
          y: Math.min(startPt.y, endPt.y) - 44,
        };
        phaseDuration = 1.45;
        setPhaseGesture("idle");
      } else if (nextPhase === "inside") {
        phaseDuration = 0.45;
        if (canHitRef.current) {
          canHitRef.current = false;
          setCanHit(false);
        }
      } else if (nextPhase === "emerge") {
        const card =
          pickNearbyCard(
            cards,
            width,
            height,
            { x: width * 0.5, y: height * 0.5 },
            lastCardId,
            Math.min(420, width * 0.45),
          ) ??
          pickNearbyCard(cards, width, height, { x: width * 0.5, y: height * 0.5 }, null, 540);

        if (!card) {
          beginPhase("hidden", now);
          return;
        }
        targetCardId = card.id;
        lastCardId = card.id;
        posX = card.x;
        posY = card.y;
        startPt = { x: card.x, y: card.y };
        endPt = {
          x: card.x,
          y: clamp(
            card.y - Math.max(36, card.halfH * 0.46),
            88,
            height - 115,
          ),
        };
        phaseDuration = 1.25;
        if (!canHitRef.current) {
          canHitRef.current = true;
          setCanHit(true);
        }
        setPhaseGesture("happy");
        spawnSubtlePortal(card.x, card.y, now);
      } else if (nextPhase === "hop") {
        const nextCard = pickNearbyCard(
          cards,
          width,
          height,
          { x: posX, y: posY },
          lastCardId,
          Math.min(340, width * 0.36),
        );
        if (!nextCard) {
          beginPhase("vanish_dive", now);
          return;
        }
        startPt = { x: posX, y: posY };
        targetCardId = nextCard.id;
        lastCardId = nextCard.id;
        endPt = {
          x: nextCard.x,
          y: clamp(
            nextCard.y - Math.max(34, nextCard.halfH * 0.44),
            88,
            height - 115,
          ),
        };
        phaseDuration = 1.75;
        setPhaseGesture("surprised");
      } else if (nextPhase === "vanish_dive") {
        const card = targetCardId
          ? cards.find((c) => c.id === targetCardId && c.visible)
          : undefined;
        startPt = { x: posX, y: posY };
        endPt = card
          ? { x: card.x, y: card.y }
          : { x: posX, y: posY + 24 };
        phaseDuration = 1.05;
        setPhaseGesture("idle");
        if (canHitRef.current) {
          canHitRef.current = false;
          setCanHit(false);
        }
      } else if (nextPhase === "hidden") {
        curOpacity = 0;
        curScale = 0.14;
        phaseDuration = DISAPPEAR_INTERVAL_SEC;
        if (canHitRef.current) {
          canHitRef.current = false;
          setCanHit(false);
        }
      }
    };

    skipIntroFnRef.current = () => {
      if (disposed) return;
      hasPresentedOnceRef.current = true;
      markPipTutorialDoneSession();
      spotlightOverrideRef.current.active = false;
      demoRotateVelRef.current = 0;
      setIntroCue(null);
      beginPhase("dive", performance.now() / 1000);
    };

    let rafId = 0;
    let lastFrame = performance.now() / 1000;

    const tick = (nowMs: number) => {
      if (disposed) return;
      const now = nowMs / 1000;
      const dt = Math.min(0.05, Math.max(0.001, now - lastFrame));
      lastFrame = now;

      if (isDizzyRef.current) {
        phaseStart += dt;
      }

      const elapsed = now - phaseStart;
      const progress = clamp(elapsed / phaseDuration, 0, 1);

      const liveCard = targetCardId
        ? projectedCardsRef.current.find(
            (c) => c.id === targetCardId && c.visible,
          )
        : undefined;

      prevX = posX;
      prevY = posY;

      if (phase === "intro_wait") {
        curOpacity = 0;
        curScale = 0.36;
        const center = getStageCenter();
        spotlightOverrideRef.current.active = true;
        spotlightOverrideRef.current.x = center.x / width;
        spotlightOverrideRef.current.y = center.y / height;
        if (progress >= 1) beginPhase("intro_arrive", now);
      } else if (phase === "intro_arrive") {
        const e = easeOutCubic(progress);
        const u = 1 - e;
        posX = u * u * startPt.x + 2 * u * e * ctrlPt.x + e * e * endPt.x;
        posY = u * u * startPt.y + 2 * u * e * ctrlPt.y + e * e * endPt.y;
        curScale = lerp(0.36, 0.44, e);
        curOpacity = clamp(progress * 3, 0, 1);
        spotlightOverrideRef.current.active = true;
        spotlightOverrideRef.current.x = clamp(posX / width, 0.12, 0.88);
        spotlightOverrideRef.current.y = clamp(posY / height, 0.14, 0.82);
        if (progress >= 1) beginPhase("intro_welcome", now);
      } else if (phase === "intro_welcome") {
        const center = getStageCenter();
        posX = center.x + Math.sin(elapsed * 1.4) * 4;
        posY = center.y + Math.sin(elapsed * 2.1) * 4;
        curScale = 0.44;
        curOpacity = 1;
        spotlightOverrideRef.current.active = true;
        spotlightOverrideRef.current.x = clamp(posX / width, 0.12, 0.88);
        spotlightOverrideRef.current.y = clamp(posY / height, 0.14, 0.82);
        if (progress >= 1) beginPhase("intro_demo", now);
      } else if (phase === "intro_demo") {
        const center = getStageCenter();
        posX = center.x + Math.sin(elapsed * 1.5) * 5;
        posY = center.y + Math.sin(elapsed * 2.2) * 4.5;
        curScale = 0.44;
        curOpacity = 1;
        spotlightOverrideRef.current.active = true;
        spotlightOverrideRef.current.x = clamp(posX / width, 0.12, 0.88);
        spotlightOverrideRef.current.y = clamp(posY / height, 0.14, 0.82);
        // Gently turn the gallery right then back left to show 360° exploration
        demoRotateVelRef.current = Math.sin(progress * Math.PI * 2) * 0.28;
        if (progress >= 1) beginPhase("intro_farewell", now);
      } else if (phase === "intro_farewell") {
        const center = getStageCenter();
        posX = center.x + Math.sin(elapsed * 1.4) * 3.5;
        posY = center.y + Math.sin(elapsed * 2.0) * 3.5;
        curScale = 0.44;
        curOpacity = 1;
        demoRotateVelRef.current = 0;
        spotlightOverrideRef.current.active = true;
        spotlightOverrideRef.current.x = clamp(posX / width, 0.12, 0.88);
        spotlightOverrideRef.current.y = clamp(posY / height, 0.14, 0.82);
        if (progress >= 1) beginPhase("dive", now);
      } else if (phase === "dive") {
        if (liveCard) {
          endPt.x = clamp(liveCard.x, 76, width - 76);
          endPt.y = clamp(liveCard.y, 84, height - 100);
        }
        const e = easeInOutQuint(progress);
        const u = 1 - e;
        posX = u * u * startPt.x + 2 * u * e * ctrlPt.x + e * e * endPt.x;
        posY = u * u * startPt.y + 2 * u * e * ctrlPt.y + e * e * endPt.y;
        curScale = lerp(0.4, 0.14, Math.pow(e, 1.35));
        curOpacity = e < 0.7 ? 1 : lerp(1, 0, (e - 0.7) / 0.3);

        if (e > 0.86 && now - lastPortalStamp > 0.7) {
          lastPortalStamp = now;
          spawnSubtlePortal(endPt.x, endPt.y, now);
        }
        if (progress >= 1) beginPhase("inside", now);
      } else if (phase === "inside") {
        curOpacity = 0;
        curScale = 0.14;
        if (progress >= 1) beginPhase("emerge", now);
      } else if (phase === "emerge") {
        if (liveCard) {
          startPt.x = clamp(liveCard.x, 76, width - 76);
          startPt.y = clamp(liveCard.y, 84, height - 100);
          endPt.x = startPt.x;
          endPt.y = clamp(
            liveCard.y - Math.max(36, liveCard.halfH * 0.46),
            88,
            height - 115,
          );
        }
        const e = easeOutCubic(progress);
        posX = lerp(startPt.x, endPt.x, e);
        posY = lerp(startPt.y, endPt.y, e);
        curScale = lerp(0.14, 0.36, clamp(progress * 1.2, 0, 1));
        curOpacity = clamp(progress * 2.8, 0, 1);

        if (progress >= 1) beginPhase("hop", now);
      } else if (phase === "hop") {
        if (liveCard) {
          endPt.x = clamp(liveCard.x, 76, width - 76);
          endPt.y = clamp(
            liveCard.y - Math.max(34, liveCard.halfH * 0.44),
            88,
            height - 115,
          );
        }
        const e = easeInOutSine(progress);
        const dist = Math.hypot(endPt.x - startPt.x, endPt.y - startPt.y);
        const jumpHeight = clamp(dist * 0.24, 38, 76);
        posX = lerp(startPt.x, endPt.x, e);
        posY =
          lerp(startPt.y, endPt.y, e) -
          Math.sin(Math.PI * progress) * jumpHeight;
        curScale = 0.36 + Math.sin(Math.PI * progress) * 0.03;
        curOpacity = 1;

        if (progress >= 1) beginPhase("vanish_dive", now);
      } else if (phase === "vanish_dive") {
        if (liveCard) {
          endPt.x = clamp(liveCard.x, 76, width - 76);
          endPt.y = clamp(liveCard.y, 84, height - 100);
        }
        const e = easeInOutQuint(progress);
        posX = lerp(startPt.x, endPt.x, e);
        posY = lerp(startPt.y, endPt.y, e);
        curScale = lerp(0.36, 0.12, Math.pow(e, 1.25));
        curOpacity = e < 0.55 ? 1 : lerp(1, 0, (e - 0.55) / 0.45);

        if (e > 0.78 && now - lastPortalStamp > 0.7) {
          lastPortalStamp = now;
          spawnSubtlePortal(endPt.x, endPt.y, now);
        }
        if (progress >= 1) beginPhase("hidden", now);
      } else if (phase === "hidden") {
        curOpacity = 0;
        curScale = 0.14;
        if (progress >= 1) beginPhase("emerge", now);
      }

      const vx = (posX - prevX) / dt;
      const vy = (posY - prevY) / dt;
      const speed = Math.hypot(vx, vy);

      if (speed > 8) {
        const inv = 1 / speed;
        dirX = lerp(dirX, vx * inv, 1 - Math.exp(-9.5 * dt));
        dirY = lerp(dirY, vy * inv, 1 - Math.exp(-9.5 * dt));
      }

      const targetTilt = clamp((vx / 360) * 6.5, -7, 7);
      curTilt = lerp(curTilt, targetTilt, 1 - Math.exp(-8.5 * dt));

      // Anchor trail strictly BEHIND Pip along negative motion vector (never over face)
      const isMovingActively =
        phase === "intro_arrive" ||
        phase === "dive" ||
        phase === "emerge" ||
        phase === "hop" ||
        phase === "vanish_dive";
      if (
        isMovingActively &&
        curOpacity > 0.2 &&
        speed > 20 &&
        now - lastTrailSample > 0.024
      ) {
        lastTrailSample = now;
        const tailX = posX - dirX * 18;
        const tailY = posY - dirY * 18 + 3;
        trail.push({
          x: tailX,
          y: tailY,
          born: now,
          strength: clamp(0.42 + speed / 420, 0.42, 1.0),
        });
        spawnTrailMote(tailX, tailY, vx, vy, now);
        if (trail.length > 48) {
          trail.splice(0, trail.length - 48);
        }
      }

      // Position Pip rig (explicitly z-10 above canvas z-0)
      const rig = pipRigRef.current;
      if (rig) {
        if (curOpacity > 0.002 || lastPaintedRigOpacity > 0.002) {
          const visualScale = curScale / 0.42;
          rig.style.opacity = curOpacity.toFixed(3);
          rig.style.transform = `translate3d(${posX.toFixed(1)}px, ${posY.toFixed(1)}px, 0) translate(-50%, -50%) scale(${visualScale.toFixed(3)}) rotate(${curTilt.toFixed(1)}deg)`;
          lastPaintedRigOpacity = curOpacity;
        }
      }

      const trailLife = 1.05;
      while (trail.length > 0 && now - trail[0]!.born > trailLife) {
        trail.shift();
      }

      const hasCanvasWork =
        trail.length > 2 || rings.length > 0 || motes.length > 0;
      if (!hasCanvasWork && !canvasHasInk) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      // Draw smooth, curved orange gradient trail strictly behind Pip
      ctx.clearRect(0, 0, width, height);
      canvasHasInk = hasCanvasWork;

      if (trail.length > 2) {
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        for (let i = 1; i < trail.length - 1; i++) {
          const p0 = trail[i - 1]!;
          const p1 = trail[i]!;
          const p2 = trail[i + 1]!;
          const midPrevX = (p0.x + p1.x) * 0.5;
          const midPrevY = (p0.y + p1.y) * 0.5;
          const midNextX = (p1.x + p2.x) * 0.5;
          const midNextY = (p1.y + p2.y) * 0.5;

          const segAge = now - p1.born;
          const lifeRatio = clamp(1 - segAge / trailLife, 0, 1);
          if (lifeRatio <= 0.01) continue;

          const u = i / trail.length;
          const smoothAlpha = Math.pow(lifeRatio, 1.45) * Math.pow(u, 0.85);
          const s = p1.strength;

          ctx.strokeStyle = trailColorAt(u * 0.65, smoothAlpha * 0.24);
          ctx.lineWidth = (3 + 15 * u) * lifeRatio * s;
          ctx.beginPath();
          ctx.moveTo(midPrevX, midPrevY);
          ctx.quadraticCurveTo(p1.x, p1.y, midNextX, midNextY);
          ctx.stroke();

          ctx.strokeStyle = trailColorAt(u, smoothAlpha * 0.68);
          ctx.lineWidth = (1.5 + 6.5 * u) * lifeRatio * s;
          ctx.beginPath();
          ctx.moveTo(midPrevX, midPrevY);
          ctx.quadraticCurveTo(p1.x, p1.y, midNextX, midNextY);
          ctx.stroke();
        }
        ctx.restore();
      }

      for (let i = rings.length - 1; i >= 0; i--) {
        const ring = rings[i]!;
        const age = now - ring.born;
        if (age >= ring.ttl) {
          rings.splice(i, 1);
          continue;
        }
        const k = age / ring.ttl;
        const r = lerp(8, ring.maxRadius, easeOutCubic(k));
        const a = Math.pow(1 - k, 2) * 0.42;
        ctx.strokeStyle = `rgba(255, 134, 96, ${a.toFixed(3)})`;
        ctx.lineWidth = 1.6 * (1 - k) + 0.6;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, r, 0, Math.PI * 2);
        ctx.stroke();
      }

      for (let i = motes.length - 1; i >= 0; i--) {
        const sp = motes[i]!;
        const age = now - sp.born;
        if (age >= sp.ttl) {
          motes.splice(i, 1);
          continue;
        }
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vx *= Math.pow(0.35, dt);
        sp.vy += 16 * dt;

        const life = 1 - age / sp.ttl;
        ctx.fillStyle = trailColorAt(life, life * 0.62);
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.radius * (0.5 + 0.5 * life), 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      disposed = true;
      skipIntroFnRef.current = null;
      spotlightOverrideRef.current.active = false;
      demoRotateVelRef.current = 0;
      setIntroCue(null);
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [
    active,
    paused,
    reduceMotion,
    projectedCardsRef,
    spotlightOverrideRef,
    demoRotateVelRef,
  ]);

  if (!active || paused) return null;

  return (
    <div
      ref={containerRef}
      className="pointer-events-none fixed inset-0 z-[17] overflow-hidden"
    >
      {/* Trail canvas explicitly stacked behind Pip (z-0 vs z-10) */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full"
      />

      <div
        ref={pipRigRef}
        className="pointer-events-none absolute left-0 top-0 z-10 will-change-transform"
        style={{ opacity: 0 }}
      >
        <div
          className={
            canHit
              ? "pointer-events-auto flex flex-col items-center"
              : "pointer-events-none flex flex-col items-center"
          }
        >
          <PipRobot
            scale={0.42}
            gesture={gestureState.gesture}
            gestureTrigger={gestureState.nonce}
            mood="idle"
            gazeTarget={gestureState.gesture === "wave" ? { x: 0, y: 0 } : null}
            interactive
            allowDizzy
            onDizzy={() => {
              setIsDizzy(true);
              if (dizzyResetTimerRef.current) {
                window.clearTimeout(dizzyResetTimerRef.current);
              }
              dizzyResetTimerRef.current = window.setTimeout(() => {
                setIsDizzy(false);
              }, 3400);
            }}
            onClick={() => {
              const pool: PipGesture[] = ["wave", "happy", "surprised", "exclaim"];
              const next =
                pool[(pool.indexOf(gestureState.gesture) + 1) % pool.length] ??
                "wave";
              setPhaseGesture(next);
            }}
            ariaLabel="Pip explorant la salle d'exposition 3D"
          />
          <PipHands
            scale={0.42}
            waving={gestureState.gesture === "wave"}
            className="-mt-2"
          />
        </div>
      </div>

      {/* Opening presentation speech bubble anchored cleanly above Pip under spotlight */}
      <AnimatePresence mode="wait">
        {introCue && (
          <motion.div
            key={`${introCue.step}-${lang}`}
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto absolute left-1/2 top-[calc(45%-126px)] z-20 w-[min(90vw,360px)] -translate-x-1/2 -translate-y-full rounded-2xl border border-[#FF8660]/60 bg-white/95 px-4 py-3 text-center shadow-[0_0_28px_rgba(255,134,96,0.22),0_18px_42px_rgba(0,0,0,0.18)] backdrop-blur-xl dark:bg-[#0a0a0a]/92 dark:shadow-[0_0_28px_rgba(255,134,96,0.25),0_18px_42px_rgba(0,0,0,0.9)]"
          >
            <p className="text-sm font-medium leading-relaxed text-neutral-900 dark:text-white">
              {INTRO_TEXTS[lang][introCue.step]}
            </p>
            <div className="mt-2 flex items-center justify-end border-t border-neutral-900/10 pt-1.5 dark:border-white/10">
              <button
                type="button"
                onClick={() => skipIntroFnRef.current?.()}
                className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#ea580c] transition-colors hover:text-neutral-950 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#FF8660] dark:text-[#FF8660] dark:hover:text-white"
              >
                {lang === "fr" ? "Passer" : "Skip"}
              </button>
            </div>
            <span
              aria-hidden="true"
              className="absolute -bottom-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-b border-r border-[#FF8660]/60 bg-white dark:bg-[#0a0a0a]"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
