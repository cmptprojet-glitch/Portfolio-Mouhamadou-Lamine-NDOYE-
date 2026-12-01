import * as React from "react";
import { useReducedMotion } from "motion/react";
import { playDizzySound } from "../../lib/gallery-audio";
import { cn } from "../../lib/utils";
import {
  PIP_GESTURES,
  type PipGesture,
  type PipMood,
} from "./pip-gestures";
import styles from "./pip-robot.module.css";

export type { PipGesture, PipMood };

const TAU = Math.PI * 2;
const COLS = 19;
const ROWS = 14;
const PITCH = 8;
const DOT = 5.4;
const RADIUS = 1.8;
const GLOW_R = 4.2;
const OX = (164 - (COLS - 1) * PITCH) / 2;
const OY = (124 - (ROWS - 1) * PITCH) / 2;
const SCREEN = { w: 164, h: 124, dpr: 2 };

const UNLIT = "rgba(255, 255, 255, 0.045)";
const LIT_ORANGE = (v: number) => `rgba(255, 138, 72, ${v})`;
const GLOW_ORANGE = (v: number) => `rgba(255, 110, 40, ${v * 0.88})`;

const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const smoothstep = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const hash = (i: number) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

type EyePattern = string[] | { left: string[]; right: string[] };

const EYES: Record<PipMood, EyePattern> = {
  idle: [
    "..###..",
    ".#####.",
    "#######",
    "#######",
    "#######",
    "#######",
    ".#####.",
    "..###..",
    ".......",
  ],
  blink: [
    ".......",
    ".......",
    ".......",
    ".......",
    "#######",
    ".......",
    ".......",
    ".......",
    ".......",
  ],
  read: [
    ".......",
    ".......",
    ".......",
    ".#####.",
    "#######",
    "#######",
    ".#####.",
    ".......",
    ".......",
  ],
  star: [
    "...#...",
    "...#...",
    "..###..",
    "#######",
    "..###..",
    "..#.#..",
    ".#...#.",
    ".......",
    ".......",
  ],
  heart: [
    ".......",
    ".##.##.",
    "#######",
    "#######",
    ".#####.",
    "..###..",
    "...#...",
    ".......",
    ".......",
  ],
  happy: [
    ".......",
    ".......",
    "..###..",
    ".#...#.",
    "#.....#",
    ".......",
    ".......",
    ".......",
    ".......",
  ],
  surprised: [
    ".#####.",
    "##...##",
    "##...##",
    "##.#.##",
    "##.#.##",
    "##...##",
    "##...##",
    ".#####.",
    ".......",
  ],
  curious: {
    left: [
      "..###..",
      ".#####.",
      "#######",
      "#######",
      "#######",
      ".#####.",
      "..###..",
      ".......",
      ".......",
    ],
    right: [
      "..###..",
      ".#...#.",
      ".......",
      ".#####.",
      "#######",
      "#######",
      ".#####.",
      ".......",
      ".......",
    ],
  },
  exclaim: [
    "...#...",
    "..###..",
    ".#####.",
    "#######",
    ".#####.",
    "..###..",
    "...#...",
    ".......",
    ".......",
  ],
  dizzy: [
    ".#####.",
    "#.....#",
    "#.###.#",
    "#.#.#.#",
    "#.##..#",
    "#.....#",
    ".#####.",
    ".......",
    ".......",
  ],
};

const EYE_COLS = [2, 10] as const;
const FIXED_MOODS: readonly PipMood[] = [
  "happy",
  "heart",
  "star",
  "surprised",
  "dizzy",
];

function buildBitmap(mood: PipMood, gx: number, gy: number): Float32Array {
  const grid = new Float32Array(COLS * ROWS);
  const entry = EYES[mood];
  const canShift = !FIXED_MOODS.includes(mood);
  const shiftX = canShift ? gx : 0;
  const shiftY = canShift ? gy : 0;

  EYE_COLS.forEach((ex, idx) => {
    const pattern = Array.isArray(entry)
      ? entry
      : idx === 0
        ? entry.left
        : entry.right;
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 7; c++) {
        if (pattern[r]?.[c] === "#") {
          const x = ex + c + shiftX;
          const y = 2 + r + shiftY;
          if (x >= 0 && x < COLS && y >= 0 && y < ROWS) {
            grid[y * COLS + x] = 1;
          }
        }
      }
    }
  });
  return grid;
}

function buildDizzySpiralGrid(timeSec: number): Float32Array {
  const grid = new Float32Array(COLS * ROWS);
  const spin = timeSec * 10.5;
  EYE_COLS.forEach((ex, eyeIdx) => {
    const cx = ex + 3;
    const cy = 5.5;
    const dir = eyeIdx === 0 ? 1 : -1;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 7; c++) {
        const dx = ex + c - cx;
        const dy = 2 + r - cy;
        const dist = Math.hypot(dx, dy);
        if (dist > 3.65) continue;
        const angle = Math.atan2(dy, dx);
        const spiralWave = Math.sin(angle * 2 - dist * 1.45 + spin * dir);
        const core = dist < 0.85 ? 1 : 0;
        const val = Math.max(core, spiralWave > -0.15 ? clamp((spiralWave + 0.35) / 1.2) : 0);
        if (val > 0.08) {
          const gx = ex + c;
          const gy = 2 + r;
          if (gx >= 0 && gx < COLS && gy >= 0 && gy < ROWS) {
            grid[gy * COLS + gx] = val;
          }
        }
      }
    }
  });
  return grid;
}

function drawOrangeLED(
  led: CanvasRenderingContext2D,
  glow: CanvasRenderingContext2D,
  fromGrid: Float32Array,
  toGrid: Float32Array,
  k: number,
) {
  [led, glow].forEach((ctx) => {
    ctx.setTransform(SCREEN.dpr, 0, 0, SCREEN.dpr, 0, 0);
    ctx.clearRect(0, 0, SCREEN.w, SCREEN.h);
  });

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const i = y * COLS + x;
      const kk = smoothstep(clamp((k - hash(i) * 0.4) / 0.6));
      const v = lerp(fromGrid[i]!, toGrid[i]!, kk);
      const px = OX + x * PITCH;
      const py = OY + y * PITCH;

      led.fillStyle = UNLIT;
      led.beginPath();
      led.roundRect(px - DOT / 2, py - DOT / 2, DOT, DOT, RADIUS);
      led.fill();

      if (v > 0.01) {
        led.fillStyle = LIT_ORANGE(v);
        led.beginPath();
        led.roundRect(px - DOT / 2, py - DOT / 2, DOT, DOT, RADIUS);
        led.fill();

        glow.fillStyle = GLOW_ORANGE(v);
        glow.beginPath();
        glow.arc(px, py, GLOW_R, 0, TAU);
        glow.fill();
      }
    }
  }
}

function OverheadGestureBadge({ gesture }: { gesture: PipGesture }) {
  const spec = PIP_GESTURES[gesture];
  if (spec.badgeKind === "none") return null;

  if (spec.badgeKind === "dizzy") {
    return (
      <div className={styles.overheadStage} aria-hidden="true">
        <div className={styles.dizzyOrbit}>
          <svg viewBox="0 0 120 42" className={styles.dizzyRing} fill="none">
            <ellipse
              cx="60"
              cy="21"
              rx="46"
              ry="13"
              stroke="#FF8660"
              strokeWidth="3.2"
              strokeDasharray="16 10"
              strokeLinecap="round"
              opacity="0.92"
            />
            <path
              d="M16 18L19.5 11L23 18L30 21.5L23 25L19.5 32L16 25L9 21.5Z"
              fill="#FDBA74"
            />
            <path
              d="M100 10L102.5 4.5L105 10L110.5 12.5L105 15L102.5 20.5L100 15L94.5 12.5Z"
              fill="#FF8660"
            />
            <circle cx="60" cy="8" r="3.4" fill="#FFE0C8" />
          </svg>
        </div>
      </div>
    );
  }

  if (spec.badgeKind === "happy") {
    return (
      <div className={styles.overheadStage} aria-hidden="true">
        <div className={styles.glyphGroup}>
          <svg
            viewBox="0 0 28 28"
            className={cn(styles.glyphLeft, "h-6 w-6")}
            fill="none"
          >
            <path
              d="M14 2L16.8 11.2L26 14L16.8 16.8L14 26L11.2 16.8L2 14L11.2 11.2L14 2Z"
              fill="#FDBA74"
            />
          </svg>
          <svg
            viewBox="0 0 42 38"
            className={cn(styles.happyBurst, "h-10 w-11")}
            fill="none"
          >
            <path
              d="M21 34C21 34 5 23.8 5 12.8C5 7.9 8.8 4 13.6 4C16.8 4 19.6 5.7 21 8.2C22.4 5.7 25.2 4 28.4 4C33.2 4 37 7.9 37 12.8C37 23.8 21 34 21 34Z"
              fill="#FF8660"
              stroke="#FFD5BC"
              strokeWidth="2.2"
            />
          </svg>
          <svg
            viewBox="0 0 28 28"
            className={cn(styles.glyphRight, "h-5 w-5")}
            fill="none"
          >
            <path
              d="M14 2L16.8 11.2L26 14L16.8 16.8L14 26L11.2 16.8L2 14L11.2 11.2L14 2Z"
              fill="#FF8660"
            />
          </svg>
        </div>
      </div>
    );
  }

  if (spec.badgeKind === "question") {
    return (
      <div className={styles.overheadStage} aria-hidden="true">
        <div className={styles.glyphGroup}>
          <svg
            viewBox="0 0 36 46"
            className={cn(styles.glyphLeft, "h-9 w-7")}
            fill="none"
          >
            <path
              d="M9.5 14.5C9.5 9.2 13.7 6 19 6C24.2 6 28 9.2 28 13.8C28 17.6 25.4 19.7 22.3 21.6C19.8 23.1 19 24.4 19 27.2V28.5"
              stroke="#FF8660"
              strokeWidth="5.4"
              strokeLinecap="round"
            />
            <circle cx="19" cy="37.5" r="3.2" fill="#FF8660" />
          </svg>
          <svg
            viewBox="0 0 44 58"
            className={cn(styles.glyphPrimary, "h-14 w-11")}
            fill="none"
          >
            <path
              d="M11 18.5C11 11.4 16.4 7 23 7C29.7 7 34.5 11.2 34.5 17C34.5 21.8 31.1 24.5 27.2 26.8C24 28.8 22.8 30.6 22.8 34.2V36"
              stroke="#FF8660"
              strokeWidth="6.4"
              strokeLinecap="round"
            />
            <path
              d="M11 18.5C11 11.4 16.4 7 23 7C29.7 7 34.5 11.2 34.5 17C34.5 21.8 31.1 24.5 27.2 26.8C24 28.8 22.8 30.6 22.8 34.2V36"
              stroke="#FFD0B0"
              strokeWidth="2.1"
              strokeLinecap="round"
              opacity="0.7"
            />
            <circle cx="22.8" cy="46.5" r="3.9" fill="#FF8660" />
          </svg>
          <svg
            viewBox="0 0 36 46"
            className={cn(styles.glyphRight, "h-8 w-6")}
            fill="none"
          >
            <path
              d="M9.5 14.5C9.5 9.2 13.7 6 19 6C24.2 6 28 9.2 28 13.8C28 17.6 25.4 19.7 22.3 21.6C19.8 23.1 19 24.4 19 27.2V28.5"
              stroke="#FB923C"
              strokeWidth="5.4"
              strokeLinecap="round"
            />
            <circle cx="19" cy="37.5" r="3.2" fill="#FB923C" />
          </svg>
        </div>
      </div>
    );
  }

  if (spec.badgeKind === "exclaim") {
    return (
      <div className={styles.overheadStage} aria-hidden="true">
        <div className={styles.glyphGroup}>
          <svg
            viewBox="0 0 28 28"
            className={cn(styles.glyphLeft, "h-6 w-6")}
            fill="none"
          >
            <path
              d="M14 2L16.8 11.2L26 14L16.8 16.8L14 26L11.2 16.8L2 14L11.2 11.2L14 2Z"
              fill="#FDBA74"
            />
          </svg>
          <svg
            viewBox="0 0 36 58"
            className={cn(styles.glyphPrimary, "h-14 w-9")}
            fill="none"
          >
            <path
              d="M18 7V35"
              stroke="#FF8660"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <path
              d="M18 7V35"
              stroke="#FFE0C8"
              strokeWidth="2.2"
              strokeLinecap="round"
              opacity="0.75"
            />
            <circle cx="18" cy="47" r="4.2" fill="#FF8660" />
          </svg>
          <svg
            viewBox="0 0 28 28"
            className={cn(styles.glyphRight, "h-5 w-5")}
            fill="none"
          >
            <path
              d="M14 2L16.8 11.2L26 14L16.8 16.8L14 26L11.2 16.8L2 14L11.2 11.2L14 2Z"
              fill="#FF8660"
            />
          </svg>
        </div>
      </div>
    );
  }

  if (spec.badgeKind === "shock") {
    return (
      <div className={styles.overheadStage} aria-hidden="true">
        <svg
          viewBox="0 0 110 52"
          className={cn(styles.shockRays, "h-11 w-24")}
          fill="none"
        >
          <path
            d="M55 6V26M31 12L41 30M79 12L69 30M15 26L28 38M95 26L82 38"
            stroke="#FF8660"
            strokeWidth="5.2"
            strokeLinecap="round"
          />
          <path
            d="M55 6V26M31 12L41 30M79 12L69 30"
            stroke="#FFE2CC"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.75"
          />
        </svg>
      </div>
    );
  }

  // "spark" for explain / active narration
  return (
    <div className={styles.overheadStage} aria-hidden="true">
      <div className={styles.glyphGroup}>
        <svg
          viewBox="0 0 28 28"
          className={cn(styles.sparkAccent, "h-7 w-7")}
          fill="none"
        >
          <path
            d="M14 2L16.8 11.2L26 14L16.8 16.8L14 26L11.2 16.8L2 14L11.2 11.2L14 2Z"
            fill="#FF8660"
          />
        </svg>
      </div>
    </div>
  );
}

export type PipRobotProps = {
  scale?: number;
  mood?: Exclude<PipMood, "blink">;
  gesture?: PipGesture;
  gestureTrigger?: number;
  excited?: boolean;
  interactive?: boolean;
  allowDizzy?: boolean;
  dizzyTrigger?: number;
  onDizzy?: () => void;
  gazeTarget?: { x: number; y: number } | null;
  onClick?: () => void;
  ariaLabel?: string;
  className?: string;
};

export function PipRobot({
  scale = 0.5,
  mood = "idle",
  gesture = "idle",
  gestureTrigger = 0,
  excited = false,
  interactive = true,
  allowDizzy = true,
  dizzyTrigger = 0,
  onDizzy,
  gazeTarget = null,
  onClick,
  ariaLabel,
  className,
}: PipRobotProps) {
  const reduceMotion = Boolean(useReducedMotion());
  const wrapRef = React.useRef<HTMLDivElement>(null);
  const pipRef = React.useRef<HTMLDivElement>(null);
  const antennaRef = React.useRef<HTMLDivElement>(null);
  const waveArmRef = React.useRef<HTMLDivElement>(null);
  const glowRef = React.useRef<HTMLDivElement>(null);
  const haloRef = React.useRef<HTMLDivElement>(null);
  const earLeftLightRef = React.useRef<HTMLElement>(null);
  const earRightLightRef = React.useRef<HTMLElement>(null);
  const ledRef = React.useRef<HTMLCanvasElement>(null);
  const ledGlowRef = React.useRef<HTMLCanvasElement>(null);

  const [internalDizzy, setInternalDizzy] = React.useState(false);
  const dizzyTimerRef = React.useRef<number>(0);
  const longPressTimerRef = React.useRef<number>(0);
  const longPressFiredRef = React.useRef(false);
  const shakeSamplesRef = React.useRef<
    Array<{ x: number; y: number; t: number }>
  >([]);
  const lastDizzyAtRef = React.useRef(0);

  const triggerDizzy = React.useCallback(() => {
    if (!allowDizzy) return;
    const now = performance.now();
    if (now - lastDizzyAtRef.current < 900) return;
    lastDizzyAtRef.current = now;
    setInternalDizzy(true);
    playDizzySound();
    onDizzy?.();
    if (dizzyTimerRef.current) {
      window.clearTimeout(dizzyTimerRef.current);
    }
    dizzyTimerRef.current = window.setTimeout(() => {
      setInternalDizzy(false);
    }, 3400);
  }, [allowDizzy, onDizzy]);

  React.useEffect(() => {
    if (dizzyTrigger > 0) {
      triggerDizzy();
    }
  }, [dizzyTrigger, triggerDizzy]);

  React.useEffect(() => {
    return () => {
      if (dizzyTimerRef.current) window.clearTimeout(dizzyTimerRef.current);
      if (longPressTimerRef.current) window.clearTimeout(longPressTimerRef.current);
    };
  }, []);

  const effectiveGesture: PipGesture = internalDizzy ? "dizzy" : gesture;
  const gestureSpec = PIP_GESTURES[effectiveGesture];
  const effectiveMood: Exclude<PipMood, "blink"> =
    effectiveGesture !== "idle" ? gestureSpec.mood : mood;
  const effectiveExcited = excited || gestureSpec.excited;

  const moodRef = React.useRef(effectiveMood);
  const excitedRef = React.useRef(effectiveExcited);
  const gestureRef = React.useRef<PipGesture>(effectiveGesture);
  const gestureStartedAtRef = React.useRef<number>(
    typeof performance !== "undefined" ? performance.now() / 1000 : 0,
  );
  const gazeTargetRef = React.useRef(gazeTarget);
  const hoveredRef = React.useRef(false);

  moodRef.current = effectiveMood;
  excitedRef.current = effectiveExcited;
  gazeTargetRef.current = gazeTarget;

  if (gestureRef.current !== effectiveGesture) {
    gestureRef.current = effectiveGesture;
    gestureStartedAtRef.current =
      typeof performance !== "undefined" ? performance.now() / 1000 : 0;
  }

  React.useEffect(() => {
    gestureStartedAtRef.current = performance.now() / 1000;
  }, [gestureTrigger, effectiveGesture]);

  React.useEffect(() => {
    const ledCanvas = ledRef.current;
    const ledGlowCanvas = ledGlowRef.current;
    if (!ledCanvas || !ledGlowCanvas) return;

    const led = ledCanvas.getContext("2d");
    const ledGlow = ledGlowCanvas.getContext("2d");
    if (!led || !ledGlow) return;

    if (reduceMotion) {
      const staticGrid = buildBitmap(moodRef.current, 0, 0);
      drawOrangeLED(led, ledGlow, staticGrid, staticGrid, 1);
      const active = excitedRef.current || hoveredRef.current;
      if (glowRef.current) glowRef.current.style.opacity = active ? "1" : "0.48";
      if (haloRef.current) haloRef.current.style.opacity = active ? "0.95" : "0.42";
      [earLeftLightRef.current, earRightLightRef.current].forEach((el) => {
        if (el) el.style.opacity = active ? "1" : "0.52";
      });
      if (waveArmRef.current) {
        waveArmRef.current.style.transform =
          gestureRef.current === "wave"
            ? "translate(0px, 0px) scale(1) rotate(18deg)"
            : "translate(-14px, 14px) scale(0.7) rotate(-10deg)";
      }
      return;
    }

    let pointerX = 0;
    let pointerY = 0;
    let hasPointer = false;
    let lastPointerAt = -10;
    let centerX = 0;
    let centerY = 0;
    let centerValid = false;

    const syncWrapCenter = () => {
      const wrapEl = wrapRef.current;
      if (!wrapEl) return;
      const rect = wrapEl.getBoundingClientRect();
      centerX = rect.left + rect.width * 0.5;
      centerY = rect.top + rect.height * 0.48;
      centerValid = rect.width > 0 && rect.height > 0;
    };
    syncWrapCenter();
    const wrapObserver =
      typeof ResizeObserver !== "undefined" && wrapRef.current
        ? new ResizeObserver(syncWrapCenter)
        : null;
    if (wrapObserver && wrapRef.current) {
      wrapObserver.observe(wrapRef.current);
    }

    const onPointerMove = (e: PointerEvent) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
      hasPointer = true;
      lastPointerAt = performance.now() / 1000;
      if (!centerValid) syncWrapCenter();
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("scroll", syncWrapCenter, { passive: true });

    let currentExpr: PipMood = moodRef.current;
    let prevExpr: PipMood = moodRef.current;
    let exprChangedAt = performance.now() / 1000;
    let nextBlinkAt = exprChangedAt + 2.4 + Math.random() * 2.2;
    let blinkEndAt = -1;
    let prevTy = 0;
    let prevRot = 0;
    let smoothGx = 0;
    let smoothGy = 0;
    let smoothX = 0;
    let smoothY = 0;
    let smoothRot = 0;
    let smoothScaleX = 1;
    let smoothScaleY = 1;
    let smoothAnt = 0;
    let prevTime = exprChangedAt;
    let hoverBlend = 0;
    let waveBlend = gestureRef.current === "wave" ? 1 : 0;
    let questionBlend = gestureRef.current === "question" ? 1 : 0;
    let dizzyBlend = gestureRef.current === "dizzy" ? 1 : 0;
    let lastLedKey = "";
    let rafId = 0;

    const tick = (nowMs: number) => {
      const t = nowMs / 1000;
      const dt = Math.min(0.04, Math.max(0.001, t - prevTime));
      prevTime = t;

      const curGesture = gestureRef.current;
      const gestureElapsed = Math.max(0, t - gestureStartedAtRef.current);

      const isDirectHover = hoveredRef.current;
      const isExcited = excitedRef.current || isDirectHover;
      hoverBlend +=
        ((isDirectHover || excitedRef.current ? 1 : 0) - hoverBlend) *
        (1 - Math.exp(-7.5 * dt));
      waveBlend +=
        ((curGesture === "wave" ? 1 : 0) - waveBlend) *
        (1 - Math.exp(-8.5 * dt));
      questionBlend +=
        ((curGesture === "question" ? 1 : 0) - questionBlend) *
        (1 - Math.exp(-7.5 * dt));
      dizzyBlend +=
        ((curGesture === "dizzy" ? 1 : 0) - dizzyBlend) *
        (1 - Math.exp(-8 * dt));

      const baseMood: PipMood =
        isDirectHover && moodRef.current === "idle" ? "happy" : moodRef.current;

      // Natural blinking cadence when in idle/read/curious/exclaim
      let wantExpr: PipMood = baseMood;
      if (
        baseMood === "idle" ||
        baseMood === "read" ||
        baseMood === "curious" ||
        baseMood === "exclaim"
      ) {
        if (t >= nextBlinkAt && blinkEndAt < 0) {
          blinkEndAt = t + 0.13;
        }
        if (blinkEndAt > 0) {
          if (t < blinkEndAt) {
            wantExpr = "blink";
          } else {
            blinkEndAt = -1;
            nextBlinkAt = t + 2.6 + Math.random() * 2.8;
          }
        }
      } else {
        blinkEndAt = -1;
      }

      if (wantExpr !== currentExpr) {
        prevExpr = currentExpr;
        currentExpr = wantExpr;
        exprChangedAt = t;
      }

      // Smoothed gaze calculation (explicit normalized gazeTarget overrides pointer)
      let targetGx = 0;
      let targetGy = 0;
      const explicitGaze = gazeTargetRef.current;
      if (explicitGaze) {
        targetGx = clamp(explicitGaze.x, -1, 1) * 2.1;
        targetGy = clamp(explicitGaze.y, -1, 1) * 1.9;
      } else if (centerValid && hasPointer && t - lastPointerAt < 6) {
        const dx = pointerX - centerX;
        const dy = pointerY - centerY;
        const dist = Math.hypot(dx, dy);
        targetGx = (dx / Math.max(dist, 1)) * Math.min(1, dist / 240) * 2.1;
        targetGy = (dy / Math.max(dist, 1)) * Math.min(1, dist / 240) * 1.9;
      } else {
        targetGx = 1.15 * Math.sin(((t * TAU) / 6.5) * 1.3);
        targetGy = 0.45 * Math.sin((t * TAU) / 6.5);
      }

      const gazeSmooth = 1 - Math.exp(-12 * dt);
      smoothGx = lerp(smoothGx, targetGx, gazeSmooth);
      smoothGy = lerp(smoothGy, targetGy, gazeSmooth);

      const rx = Math.round(smoothGx);
      const ry = Math.round(smoothGy);
      const fadeDur =
        currentExpr === "dizzy"
          ? 0.16
          : currentExpr === "blink" || prevExpr === "blink"
            ? 0.09
            : 0.28;
      const k = clamp((t - exprChangedAt) / fadeDur);
      const isDizzyExpr = currentExpr === "dizzy" || prevExpr === "dizzy";
      const ledKey = isDizzyExpr
        ? `dz-${t.toFixed(3)}`
        : `${prevExpr}|${currentExpr}|${rx}|${ry}|${k >= 1 ? "1" : k.toFixed(2)}`;
      if (ledKey !== lastLedKey) {
        lastLedKey = ledKey;
        const fromGrid =
          prevExpr === "dizzy" ? buildDizzySpiralGrid(t) : buildBitmap(prevExpr, rx, ry);
        const toGrid =
          currentExpr === "dizzy" ? buildDizzySpiralGrid(t) : buildBitmap(currentExpr, rx, ry);
        drawOrangeLED(led, ledGlow, fromGrid, toGrid, k);
      }

      // Distinct character kinematics per gesture (filtered via exponential damping)
      let gestureX = 0;
      let gestureY = 0;
      let gestureRot = 0;
      let targetScaleX = 1;
      let targetScaleY = 1;
      let antennaExtra = 0;

      if (curGesture === "dizzy") {
        const spinPhase = t * 7.8;
        gestureX = Math.sin(spinPhase) * 7.5 * dizzyBlend;
        gestureY = Math.cos(spinPhase * 1.15) * 4.2 * dizzyBlend;
        gestureRot = Math.sin(t * 5.8) * 14 * dizzyBlend;
        const wobble = Math.sin(t * 9.2) * 0.055 * dizzyBlend;
        targetScaleX = 1 + wobble;
        targetScaleY = 1 - wobble;
        antennaExtra = Math.cos(spinPhase) * 24 * dizzyBlend;
      } else if (curGesture === "surprised" && gestureElapsed < 1.35) {
        const decay = Math.exp(-3.1 * gestureElapsed);
        const hop = Math.sin(gestureElapsed * 12);
        gestureY = -12 * decay * Math.max(0, Math.cos(gestureElapsed * 5.8));
        gestureRot = -9.5 * decay * Math.cos(gestureElapsed * 6.8);
        const squash = 0.1 * decay * hop;
        targetScaleX = 1 - squash * 0.85;
        targetScaleY = 1 + squash;
        antennaExtra = 18 * decay * Math.sin(gestureElapsed * 10.5);
      } else if (curGesture === "exclaim" && gestureElapsed < 1.2) {
        const decay = Math.exp(-3.4 * gestureElapsed);
        const bounce = Math.abs(Math.sin(gestureElapsed * 9.2));
        gestureY = -9.5 * decay * bounce;
        gestureRot = 4.0 * decay * Math.sin(gestureElapsed * 9.5);
        targetScaleX = 1 - 0.05 * decay * Math.sin(gestureElapsed * 10);
        targetScaleY = 1 + 0.07 * decay * Math.sin(gestureElapsed * 10);
        antennaExtra = -12 * decay * Math.sin(gestureElapsed * 9.5);
      } else if (curGesture === "happy") {
        const hop = Math.abs(Math.sin(t * 5.4));
        gestureY = -5.5 * hop;
        gestureRot = 5.2 * Math.sin(t * 5.4);
        targetScaleX = 1 + 0.036 * Math.cos(t * 10.8);
        targetScaleY = 1 - 0.036 * Math.cos(t * 10.8);
        antennaExtra = 8 * Math.sin(t * 5.8);
      } else if (curGesture === "explain") {
        gestureRot = 2.6 * Math.sin(t * 2.8);
        gestureY = -2.2 * Math.abs(Math.sin(t * 2.4));
      }

      const swayPhase = t * 3.8;
      const swayIntensity =
        curGesture === "question" ? 0.3 : curGesture === "dizzy" ? 0.2 : 1;
      const swayRot =
        hoverBlend * swayIntensity * 6.2 * Math.sin(swayPhase) +
        waveBlend * 4.8 * Math.sin(t * 5.2) -
        questionBlend * 11;
      const targetX = hoverBlend * swayIntensity * 2.0 * Math.sin(swayPhase) + gestureX;
      const swayLift =
        hoverBlend * swayIntensity * (2.4 + 1.8 * Math.abs(Math.sin(swayPhase)));
      const targetBob = 2.1 * Math.sin((t * TAU) / 2.4) - swayLift + gestureY;
      const targetRot = clamp(smoothGx / 2.1, -1, 1) * 4.0 + swayRot + gestureRot;

      const bodyAlpha = 1 - Math.exp(-10.5 * dt);
      const scaleAlpha = 1 - Math.exp(-12 * dt);
      smoothX = lerp(smoothX, targetX, bodyAlpha);
      smoothY = lerp(smoothY, targetBob, bodyAlpha);
      smoothRot = lerp(smoothRot, targetRot, bodyAlpha);
      smoothScaleX = lerp(smoothScaleX, targetScaleX, scaleAlpha);
      smoothScaleY = lerp(smoothScaleY, targetScaleY, scaleAlpha);

      const velY = smoothY - prevTy;
      const velRot = smoothRot - prevRot;
      prevTy = smoothY;
      prevRot = smoothRot;

      if (pipRef.current) {
        pipRef.current.style.transform = `translate3d(${smoothX.toFixed(2)}px, ${smoothY.toFixed(2)}px, 0) rotate(${smoothRot.toFixed(2)}deg) scale(${smoothScaleX.toFixed(3)}, ${smoothScaleY.toFixed(3)})`;
      }
      if (antennaRef.current) {
        const targetAnt =
          -velRot * 3.2 -
          velY * 1.1 +
          (2.6 + 3.8 * hoverBlend) * Math.sin((t * TAU) / 2.4 + 1) +
          antennaExtra -
          questionBlend * 6;
        smoothAnt = lerp(smoothAnt, targetAnt, scaleAlpha);
        antennaRef.current.style.transform = `rotate(${smoothAnt.toFixed(2)}deg)`;
      }
      if (waveArmRef.current) {
        const waveSwing = Math.sin(t * 8.6) * 23;
        const tx = lerp(-14, 2, waveBlend);
        const ty = lerp(14, -2, waveBlend);
        const s = lerp(0.68, 1, waveBlend);
        const r = lerp(-12, 16 + waveSwing, waveBlend);
        waveArmRef.current.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${s.toFixed(3)}) rotate(${r.toFixed(2)}deg)`;
      }

      const pulse = 0.5 + 0.5 * Math.sin(t * TAU * (isExcited ? 1.45 : 0.45));
      const glowLevel =
        curGesture === "dizzy"
          ? 0.5 + 0.5 * Math.abs(Math.sin(t * 12))
          : curGesture === "surprised" || curGesture === "exclaim"
            ? 0.94 + 0.06 * pulse
            : isExcited
              ? 0.85 + 0.15 * pulse
              : 0.38 + 0.24 * pulse;
      if (glowRef.current) glowRef.current.style.opacity = glowLevel.toFixed(3);
      if (haloRef.current) haloRef.current.style.opacity = (glowLevel * 0.94).toFixed(3);
      if (curGesture === "dizzy") {
        const alt = 0.5 + 0.5 * Math.sin(t * 14);
        if (earLeftLightRef.current) earLeftLightRef.current.style.opacity = alt.toFixed(3);
        if (earRightLightRef.current) earRightLightRef.current.style.opacity = (1 - alt).toFixed(3);
      } else {
        [earLeftLightRef.current, earRightLightRef.current].forEach((el) => {
          if (el) el.style.opacity = (isExcited ? 0.96 : 0.45 + 0.25 * pulse).toFixed(3);
        });
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      wrapObserver?.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", syncWrapCenter);
      window.cancelAnimationFrame(rafId);
    };
  }, [reduceMotion, effectiveMood]);

  const handlePointerMoveShake = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!allowDizzy || !interactive) return;
    const now = performance.now();
    const samples = shakeSamplesRef.current;
    samples.push({ x: e.clientX, y: e.clientY, t: now });
    while (samples.length > 0 && now - samples[0]!.t > 560) {
      samples.shift();
    }
    if (samples.length < 6) return;

    let reversals = 0;
    let prevSignX = 0;
    let prevSignY = 0;
    let anchor = samples[0]!;
    for (let i = 1; i < samples.length; i++) {
      const pt = samples[i]!;
      const dx = pt.x - anchor.x;
      const dy = pt.y - anchor.y;
      if (Math.abs(dx) >= 9) {
        const sx = Math.sign(dx);
        if (prevSignX !== 0 && sx !== prevSignX) {
          reversals += 1;
        }
        prevSignX = sx;
        anchor = pt;
      } else if (Math.abs(dy) >= 9) {
        const sy = Math.sign(dy);
        if (prevSignY !== 0 && sy !== prevSignY) {
          reversals += 1;
        }
        prevSignY = sy;
        anchor = pt;
      }
    }

    if (reversals >= 4) {
      shakeSamplesRef.current = [];
      triggerDizzy();
    }
  };

  const cancelLongPress = () => {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = 0;
    }
  };

  const isClickable = Boolean(onClick);
  const canPointerReact = interactive || isClickable;

  return (
    <div
      ref={wrapRef}
      role={isClickable ? "button" : undefined}
      tabIndex={isClickable ? 0 : undefined}
      aria-label={isClickable ? ariaLabel ?? "Interagir avec l'assistant Pip" : undefined}
      aria-hidden={isClickable ? undefined : true}
      onPointerDown={
        canPointerReact
          ? () => {
              longPressFiredRef.current = false;
              cancelLongPress();
              if (allowDizzy) {
                longPressTimerRef.current = window.setTimeout(() => {
                  longPressFiredRef.current = true;
                  triggerDizzy();
                }, 520);
              }
            }
          : undefined
      }
      onPointerUp={canPointerReact ? cancelLongPress : undefined}
      onPointerCancel={canPointerReact ? cancelLongPress : undefined}
      onPointerMove={canPointerReact ? handlePointerMoveShake : undefined}
      onClick={(e) => {
        if (longPressFiredRef.current) {
          longPressFiredRef.current = false;
          e.stopPropagation();
          return;
        }
        onClick?.();
      }}
      onKeyDown={
        isClickable
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick?.();
              }
            }
          : undefined
      }
      onMouseEnter={
        interactive
          ? () => {
              hoveredRef.current = true;
            }
          : undefined
      }
      onMouseLeave={
        interactive
          ? () => {
              hoveredRef.current = false;
              cancelLongPress();
              shakeSamplesRef.current = [];
            }
          : undefined
      }
      className={cn(
        styles.wrapper,
        canPointerReact && styles.interactive,
        isClickable &&
          "rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8660]",
        className,
      )}
      style={{
        width: `${Math.round(200 * scale)}px`,
        height: `${Math.round(172 * scale)}px`,
      }}
    >
      <div
        className={styles.scaler}
        style={{ transform: `scale(${scale})` }}
      >
        <div ref={pipRef} className={styles.pip}>
          <OverheadGestureBadge
            key={`${effectiveGesture}-${gestureTrigger}-${internalDizzy ? "dz" : "nm"}`}
            gesture={effectiveGesture}
          />

          {/* Articulated waving hand beside Pip's right cheek */}
          <div
            ref={waveArmRef}
            className={cn(
              styles.waveArm,
              gestureSpec.showWaveHand && styles.waveArmActive,
            )}
            aria-hidden="true"
          >
            <div className={styles.waveThumb} />
            <div className={styles.wavePalm}>
              <div className={styles.waveFinger} style={{ left: 10 }} />
              <div className={styles.waveFinger} style={{ left: 17 }} />
              <div className={styles.waveFinger} style={{ left: 24 }} />
            </div>
          </div>

          <div className={cn(styles.ear, styles.earLeft)}>
            <i className={styles.earSlot} />
            <b ref={earLeftLightRef} className={styles.earLight} />
          </div>
          <div className={cn(styles.ear, styles.earRight)}>
            <i className={styles.earSlot} />
            <b ref={earRightLightRef} className={styles.earLight} />
          </div>
          <div ref={antennaRef} className={styles.antenna}>
            <div className={styles.stem} />
            <div ref={haloRef} className={styles.halo} />
            <div className={styles.ball} />
            <div ref={glowRef} className={styles.glow} />
          </div>
          <div className={styles.head}>
            <div className={styles.spec} />
            <div className={styles.bezel} />
            <div className={styles.screen}>
              <canvas
                ref={ledGlowRef}
                className={styles.ledGlow}
                width={SCREEN.w * SCREEN.dpr}
                height={SCREEN.h * SCREEN.dpr}
              />
              <canvas
                ref={ledRef}
                className={styles.led}
                width={SCREEN.w * SCREEN.dpr}
                height={SCREEN.h * SCREEN.dpr}
              />
              <div className={styles.glass} />
              <div className={styles.arc} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PipHands({
  scale = 0.5,
  waving = false,
  className,
}: {
  scale?: number;
  waving?: boolean;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(styles.handsWrap, className)}
      style={{
        width: `${Math.round(200 * scale)}px`,
        height: `${Math.round(32 * scale)}px`,
      }}
    >
      <div
        className={styles.handsScaler}
        style={{ transform: `scale(${scale})` }}
      >
        <div className={cn(styles.hand, styles.handLeft)}>
          <div className={styles.palm} />
          <div className={styles.finger} style={{ left: 16 }} />
          <div className={styles.finger} style={{ left: 24 }} />
          <div className={styles.finger} style={{ left: 32 }} />
        </div>
        <div
          className={cn(
            styles.hand,
            styles.handRight,
            waving && styles.handRightWaving,
          )}
        >
          <div className={styles.palm} />
          <div className={styles.finger} style={{ left: 16 }} />
          <div className={styles.finger} style={{ left: 24 }} />
          <div className={styles.finger} style={{ left: 32 }} />
        </div>
      </div>
    </div>
  );
}
