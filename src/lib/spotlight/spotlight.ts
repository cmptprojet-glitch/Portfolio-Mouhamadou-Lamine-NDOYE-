import {
  BAR_END,
  CENTER,
  CURSOR_HIT_BOTTOM,
  CURSOR_HIT_TOP,
  CURSOR_ON_BAR_Y,
  CURSOR_ON_TAB,
  CURSOR_REST_X,
  CURSOR_REST_Y,
  TAB_GAP,
  TAB_START,
} from "./geometry";
import { clamp } from "./math";
import {
  BLOOM,
  CLICK_WINDOW,
  CURSOR_RATE,
  DEMO,
  DEMO_DURATION,
  DT_FIRST,
  DT_MAX,
  FADE_C,
  FADE_K,
  FOCUS_C,
  FOCUS_K,
  FOCUS_MAX,
  FOCUS_THIN,
  FOLLOW_RATE,
  HOVER_C,
  HOVER_K,
  LIT_RATE,
  PILL_DAMPING,
  PILL_K0,
  PILL_K_LEAD,
  PILL_K_RATE,
  PILL_K_TRAIL,
  PRESS,
  PULSE_DECAY,
  REARM,
  SPEED_THIN,
  TILT,
  TILT_RATE,
} from "./motion";

export interface Spring {
  x: number;
  v: number;
  k: number;
  c: number;
}

const spring = (k: number, c: number): Spring => ({ x: 0, v: 0, k, c });

function pull(s: Spring, target: number, dt: number) {
  s.v += (s.k * (target - s.x) - s.c * s.v) * dt;
  s.x += s.v * dt;
}

export interface Spotlight {
  X: number[];
  Wd: number[];
  BW: number;
  L: Spring;
  R: Spring;
  HL: Spring;
  HR: Spring;
  HO: Spring;
  FO: { x: number; v: number };
  BM: number;
  SK: number;
  bloomed: boolean;
  pulse: number;
  act: number;
  hov: number;
  dirK: number;
  lit: number[];
  user: boolean;
  lastUser: number;
  start: number | null;
  last: number | null;
  beamT: number;
  demoK: number;
  cx: number;
  cy: number;
  demo: boolean;
  demoDone: boolean;
  down: boolean;
}

export function createSpotlight(): Spotlight {
  return {
    X: [],
    Wd: [],
    BW: 0,
    L: spring(PILL_K0, 0),
    R: spring(PILL_K0, 0),
    HL: spring(HOVER_K, HOVER_C),
    HR: spring(HOVER_K, HOVER_C),
    HO: spring(FADE_K, FADE_C),
    FO: { x: 1, v: 0 },
    BM: 0,
    SK: 0,
    bloomed: true,
    pulse: 0,
    act: 0,
    hov: -1,
    dirK: 0,
    lit: [],
    user: false,
    lastUser: -9,
    start: null,
    last: null,
    beamT: 0,
    demoK: -1,
    cx: CURSOR_REST_X,
    cy: CURSOR_REST_Y,
    demo: true,
    demoDone: false,
    down: false,
  };
}

export function layout(s: Spotlight, widths: number[]) {
  let x = TAB_START;
  s.X = [];
  s.Wd = [];
  widths.forEach((w) => {
    s.X.push(x);
    s.Wd.push(w);
    x += w + TAB_GAP;
  });
  s.BW = x + BAR_END;
  s.lit = widths.map((_, i) => (i === s.act ? 1 : 0));
}

export const barLeft = (s: Spotlight) => CENTER - s.BW / 2;

export function select(s: Spotlight, i: number) {
  if (i === s.act) return;
  s.dirK = i > s.act ? 1 : -1;
  s.act = i;
}

export function touch(s: Spotlight, now: number) {
  s.user = true;
  s.demoDone = true;
  s.lastUser = now / 1000;
}

export function step(
  s: Spotlight,
  now: number,
  reduced: boolean,
  allowDemo = true,
  onDemoSelect?: (i: number) => void,
) {
  const T = now / 1000;
  if (s.start === null) {
    s.start = T;
    s.beamT = T;
    s.L.x = s.X[s.act] ?? s.X[0] ?? 0;
    s.R.x = (s.X[s.act] ?? s.X[0] ?? 0) + (s.Wd[s.act] ?? s.Wd[0] ?? 0);
    s.BM = barLeft(s) + (s.L.x + s.R.x) / 2;
    s.HL.x = s.L.x;
    s.HR.x = s.R.x;
  }
  const dt = s.last === null ? DT_FIRST : Math.min(DT_MAX, T - s.last);
  s.last = T;
  if (!reduced) s.beamT = T;

  let tx = s.cx;
  let ty = s.cy;
  s.down = false;

  const elapsed = T - s.start;
  if (elapsed >= DEMO_DURATION) {
    s.demoDone = true;
  }

  s.demo = allowDemo && !reduced && !s.demoDone && !s.user;

  if (s.demo) {
    const t = elapsed;
    let target: number | null = null;
    for (let k = 0; k < DEMO.length; k++) {
      const [tt, i, c] = DEMO[k];
      if (t >= tt) {
        target = i;
        if (c && s.demoK !== k && t < tt + CLICK_WINDOW) {
          s.demoK = k;
          select(s, i);
          onDemoSelect?.(i);
        }
      }
    }
    if (target !== null && s.X[target] !== undefined) {
      tx = barLeft(s) + s.X[target] + s.Wd[target] * CURSOR_ON_TAB;
      ty = CURSOR_ON_BAR_Y;
    } else {
      tx = CURSOR_REST_X;
      ty = CURSOR_REST_Y;
    }
    s.down = DEMO.some((d) => d[2] && t >= d[0] && t < d[0] + PRESS);
    s.cx += (tx - s.cx) * Math.min(1, dt * CURSOR_RATE);
    s.cy += (ty - s.cy) * Math.min(1, dt * CURSOR_RATE);
    const bx = s.cx - barLeft(s);
    s.hov = -1;
    if (s.cy > CURSOR_HIT_TOP && s.cy < CURSOR_HIT_BOTTOM) {
      s.X.forEach((x, i) => {
        if (bx >= x && bx <= x + s.Wd[i]) s.hov = i;
      });
    }
  } else if (!s.user) {
    s.hov = -1;
  }

  const { L, R, HL, HR, HO, FO } = s;
  const lead = s.dirK > 0 ? "R" : "L";
  const kL = lead === "L" ? PILL_K_LEAD : PILL_K_TRAIL;
  const kR = lead === "R" ? PILL_K_LEAD : PILL_K_TRAIL;
  L.k += (kL - L.k) * Math.min(1, dt * PILL_K_RATE);
  R.k += (kR - R.k) * Math.min(1, dt * PILL_K_RATE);
  L.c = 2 * Math.sqrt(L.k) * PILL_DAMPING;
  R.c = 2 * Math.sqrt(R.k) * PILL_DAMPING;
  pull(L, s.X[s.act], dt);
  pull(R, s.X[s.act] + s.Wd[s.act], dt);
  if (reduced) {
    snap(L, s.X[s.act]);
    snap(R, s.X[s.act] + s.Wd[s.act]);
  }

  const hv = s.hov >= 0 && s.hov !== s.act;
  if (hv) {
    pull(HL, s.X[s.hov], dt);
    pull(HR, s.X[s.hov] + s.Wd[s.hov], dt);
    if (reduced) {
      snap(HL, s.X[s.hov]);
      snap(HR, s.X[s.hov] + s.Wd[s.hov]);
    }
  }
  pull(HO, hv ? 1 : 0, dt);

  const speed = Math.abs(L.v) + Math.abs(R.v);
  const fT = speed > SPEED_THIN ? FOCUS_THIN : 1;
  FO.v += (FOCUS_K * (fT - FO.x) - FOCUS_C * FO.v) * dt;
  FO.x += FO.v * dt;
  const fo = clamp(FO.x, 0, FOCUS_MAX);
  if (fo > BLOOM && !s.bloomed) {
    s.bloomed = true;
    s.pulse = 1;
  }
  if (fo < REARM) s.bloomed = false;
  s.pulse *= Math.pow(PULSE_DECAY, dt);

  const w = R.x - L.x;
  const midT = barLeft(s) + L.x + w / 2;
  s.BM += (midT - s.BM) * Math.min(1, dt * FOLLOW_RATE);
  s.SK += ((midT - s.BM) * TILT - s.SK) * Math.min(1, dt * TILT_RATE);
  if (reduced) {
    s.BM = midT;
    s.SK = 0;
  }

  s.lit.forEach((l, i) => {
    s.lit[i] = l + ((i === s.act ? 1 : 0) - l) * Math.min(1, dt * LIT_RATE);
  });
  return { w, fo };
}

function snap(s: Spring, x: number) {
  s.x = x;
  s.v = 0;
}
