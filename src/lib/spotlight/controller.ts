import { playNavClickSound, playNavHoverSound } from "../gallery-audio";
import { drawBeam } from "./beam";
import { BEAM_W, CURSOR_TIP_X, CURSOR_TIP_Y } from "./geometry";
import { clamp, lerp } from "./math";
import {
  BEAM_OPACITY,
  CAUSTIC_FOCUS,
  CAUSTIC_PULSE,
  COVER,
  COVER_SPAN,
  CURSOR_PRESSED,
  FLOOR_ALPHA,
  FLOOR_FOCUS,
  FLOOR_LEFT,
  FLOOR_PULSE,
  FLOOR_WIDTH,
  GLOW,
  GLOW_ALPHA,
  GLOW_ON,
  HOVER_LIT,
  ICON_ON,
  RIM_OPACITY,
  RIM_OPACITY_GAIN,
  RIM_WIDTH,
  TILT_MAX,
} from "./motion";
import {
  CAUSTIC,
  FLOOR,
  ICON_GLOW,
  ICON_LIT,
  TAB_DIM,
  TAB_DIM_LIGHT,
  TAB_HOVER,
  TAB_HOVER_LIGHT,
  TAB_LIT,
  type RGB,
} from "./palette";
import {
  barLeft,
  createSpotlight,
  layout,
  select,
  step,
  touch,
} from "./spotlight";

const REDUCED = "(prefers-reduced-motion: reduce)";
const FONT = '500 15.5px "Host Grotesk"';
const FONT_WAIT = 2000;

function part<T extends Element>(root: Element, name: string): T {
  const el = root.querySelector<T>(`[data-part="${name}"]`);
  if (!el) throw new Error(`spotlight-tabs: missing [data-part="${name}"]`);
  return el;
}

function parts<T extends Element>(root: Element, name: string): T[] {
  return [...root.querySelectorAll<T>(`[data-part="${name}"]`)];
}

const mix = (a: RGB, b: RGB, u: number) =>
  `rgb(${Math.round(lerp(a[0], b[0], u))},${Math.round(lerp(a[1], b[1], u))},${Math.round(lerp(a[2], b[2], u))})`;

export interface MountSpotlightOptions {
  initialIndex?: number;
  allowDemo?: () => boolean;
  isActive?: () => boolean;
  onSelect?: (index: number) => void;
  onPipHop?: (index: number) => void;
}

export interface MountSpotlightHandle {
  cleanup: () => void;
  wake: () => void;
}

export function mountSpotlightTabs(
  scene: HTMLElement,
  options: MountSpotlightOptions = {},
): MountSpotlightHandle {
  const beam = part<HTMLCanvasElement>(scene, "beam");
  const floor = part<HTMLElement>(scene, "floor");
  const bar = part<HTMLElement>(scene, "bar");
  const rimlight = part<HTMLElement>(scene, "rimlight");
  const hover = part<HTMLElement>(scene, "hover");
  const active = part<HTMLElement>(scene, "active");
  const caustic = part<HTMLElement>(scene, "caustic");
  const tablist = part<HTMLElement>(scene, "tablist");
  const tabs = parts<HTMLButtonElement>(scene, "tab");
  const icons = tabs.map((tab) => part<SVGSVGElement>(tab, "icon"));
  const probes = parts<HTMLElement>(scene, "probe");
  const cursor = part<SVGSVGElement>(scene, "cursor");
  const pipPerch = scene.querySelector<HTMLElement>('[data-part="pip-perch"]');
  const g = beam.getContext("2d");
  if (!g) return { cleanup: () => {}, wake: () => {} };

  const query = window.matchMedia(REDUCED);
  const s = createSpotlight();
  if (typeof options.initialIndex === "number" && options.initialIndex >= 0) {
    s.act = options.initialIndex;
  }

  let raf = 0;
  let disposed = false;
  let fontsReady = false;
  let isDark = document.documentElement.classList.contains("dark");
  let trackedAct = s.act;
  let pipInitialized = false;
  let pipFromX = 0;
  let pipToX = 0;
  let pipCurX = 0;
  let pipHopStart = -1;
  const PIP_HOP_MS = 560;

  const isSceneActive = () =>
    !disposed &&
    document.visibilityState !== "hidden" &&
    (options.isActive ? options.isActive() : true);

  const triggerPipHop = (targetIdx: number, now: number) => {
    if (s.X[targetIdx] === undefined || s.Wd[targetIdx] === undefined) return;
    pipFromX = pipCurX;
    pipToX = s.X[targetIdx] + s.Wd[targetIdx] * 0.5;
    pipHopStart = now;
    options.onPipHop?.(targetIdx);
  };

  const last = new WeakMap<Element, Map<string, string>>();
  const css = (
    el: HTMLElement | SVGElement,
    prop: string,
    value: string | number,
  ) => {
    const v = String(value);
    let seen = last.get(el);
    if (!seen) last.set(el, (seen = new Map()));
    if (seen.get(prop) === v) return;
    seen.set(prop, v);
    if (v === "") el.style.removeProperty(prop);
    else el.style.setProperty(prop, v);
  };
  const attr = (el: Element, name: string, value: string) => {
    if (el.getAttribute(name) !== value) el.setAttribute(name, value);
  };

  const enter = (i: number) => () => {
    if (s.hov !== i && i !== s.act) {
      playNavHoverSound();
    }
    s.hov = i;
    touch(s, performance.now());
  };
  const leave = () => {
    s.hov = -1;
  };
  const click = (i: number) => () => {
    playNavClickSound();
    if (i === s.act) {
      triggerPipHop(i, performance.now());
    }
    select(s, i);
    touch(s, performance.now());
    options.onSelect?.(i);
  };
  const onKey = () => {
    if (s.demo) s.hov = -1;
    touch(s, performance.now());
  };
  const onTabKey = (e: KeyboardEvent) => {
    const n = tabs.length;
    const from = tabs.indexOf(document.activeElement as HTMLButtonElement);
    const at = from < 0 ? s.act : from;
    const to =
      e.key === "ArrowRight"
        ? (at + 1) % n
        : e.key === "ArrowLeft"
          ? (at + n - 1) % n
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? n - 1
              : -1;
    if (to < 0 || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    playNavClickSound();
    select(s, to);
    tabs[to].focus();
    options.onSelect?.(to);
  };

  const listeners = tabs.map((tab, i) => {
    const on = { enter: enter(i), click: click(i) };
    tab.addEventListener("pointerenter", on.enter);
    tab.addEventListener("pointerleave", leave);
    tab.addEventListener("click", on.click);
    return on;
  });
  tablist.addEventListener("keydown", onTabKey);
  window.addEventListener("keydown", onKey);

  const applyLayout = () => {
    layout(
      s,
      probes.map((p) => p.offsetWidth),
    );
    css(bar, "--x", barLeft(s));
    css(bar, "--w", s.BW);
    tabs.forEach((tab, i) => {
      css(tab, "--x", s.X[i]);
      css(tab, "--w", s.Wd[i]);
    });
  };

  const probeObserver =
    typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(() => {
          if (disposed || s.start === null) return;
          applyLayout();
          if (s.X[s.act] !== undefined && s.Wd[s.act] !== undefined) {
            pipCurX = s.X[s.act] + s.Wd[s.act] * 0.5;
            pipFromX = pipCurX;
            pipToX = pipCurX;
          }
        })
      : null;
  if (probeObserver) {
    probes.forEach((p) => probeObserver.observe(p));
  }

  const frame = (now: number) => {
    raf = 0;
    if (!isSceneActive()) {
      s.last = null;
      return;
    }
    if (s.start === null) {
      applyLayout();
    }

    const reduced = query.matches;
    const demoAllowed = options.allowDemo ? options.allowDemo() : true;
    const { w, fo } = step(s, now, reduced, demoAllowed, (idx) => {
      options.onSelect?.(idx);
    });
    const f = clamp(fo);

    if (pipPerch && s.X[s.act] !== undefined && s.Wd[s.act] !== undefined) {
      const targetCenterX = s.X[s.act] + s.Wd[s.act] * 0.5;
      if (!pipInitialized) {
        pipInitialized = true;
        trackedAct = s.act;
        pipCurX = targetCenterX;
        pipFromX = targetCenterX;
        pipToX = targetCenterX;
      } else if (trackedAct !== s.act) {
        trackedAct = s.act;
        triggerPipHop(s.act, now);
      }

      let py = 0;
      let sx = 1;
      let sy = 1;
      let rot = 0;

      if (reduced || pipHopStart < 0) {
        pipCurX = targetCenterX;
      } else {
        const u = clamp((now - pipHopStart) / PIP_HOP_MS);
        const eased =
          u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
        pipCurX = lerp(pipFromX, pipToX, eased);
        const span = Math.abs(pipToX - pipFromX);
        const arcH = span < 4 ? 16 : clamp(18 + span * 0.085, 20, 34);
        py = -Math.sin(Math.PI * u) * arcH;
        const stretch = Math.sin(Math.PI * u) * 0.08;
        const squash = u > 0.85 ? Math.sin(((u - 0.85) / 0.15) * Math.PI) * 0.11 : 0;
        sx = 1 - stretch + squash;
        sy = 1 + stretch - squash;
        rot = Math.sin(Math.PI * u) * Math.sign(pipToX - pipFromX || 0) * 8;
        if (u >= 1) {
          pipHopStart = -1;
          pipCurX = pipToX;
        }
      }

      css(pipPerch, "--pip-x", pipCurX.toFixed(2));
      css(pipPerch, "--pip-y", py.toFixed(2));
      css(pipPerch, "--pip-sx", sx.toFixed(3));
      css(pipPerch, "--pip-sy", sy.toFixed(3));
      css(pipPerch, "--pip-rot", `${rot.toFixed(2)}deg`);
    }

    if (s.demo) {
      css(cursor, "display", "");
      css(cursor, "--x", s.cx - CURSOR_TIP_X);
      css(cursor, "--y", s.cy - CURSOR_TIP_Y);
      css(cursor, "transform", `scale(${s.down ? CURSOR_PRESSED : 1})`);
    } else {
      css(cursor, "display", "none");
    }

    css(active, "--x", s.L.x);
    css(active, "--w", w);
    css(hover, "--x", s.HL.x);
    css(hover, "--w", s.HR.x - s.HL.x);
    css(hover, "opacity", clamp(s.HO.x));

    css(beam, "--x", s.BM - BEAM_W / 2);
    css(beam, "opacity", lerp(BEAM_OPACITY[0], BEAM_OPACITY[1], f));
    css(
      beam,
      "transform",
      `skewX(${clamp(s.SK, -TILT_MAX, TILT_MAX).toFixed(2)}deg)`,
    );
    const tabDim = isDark ? TAB_DIM : TAB_DIM_LIGHT;
    const tabHover = isDark ? TAB_HOVER : TAB_HOVER_LIGHT;

    drawBeam(
      g,
      s.beamT,
      w,
      fo,
      s.pulse,
      s.BM,
      clamp(s.SK, -TILT_MAX, TILT_MAX),
      isDark,
    );

    css(floor, "--x", s.BM - w * FLOOR_LEFT);
    css(floor, "--w", w * FLOOR_WIDTH);
    css(
      floor,
      "background",
      `radial-gradient(closest-side,rgba(${FLOOR},${(FLOOR_ALPHA + FLOOR_FOCUS * f + FLOOR_PULSE * s.pulse).toFixed(3)}),transparent)`,
    );

    const rw = w * lerp(RIM_WIDTH[0], RIM_WIDTH[1], f);
    css(rimlight, "--x", s.BM - barLeft(s) - rw / 2);
    css(rimlight, "--w", rw);
    css(rimlight, "opacity", (RIM_OPACITY + RIM_OPACITY_GAIN * f).toFixed(3));
    css(
      caustic,
      "background",
      `radial-gradient(60% 90% at 50% 0%,rgba(${CAUSTIC},${(CAUSTIC_FOCUS * f + CAUSTIC_PULSE * s.pulse).toFixed(3)}),transparent 70%)`,
    );

    tabs.forEach((tab, i) => {
      const c = s.X[i] + s.Wd[i] / 2;
      const cov = clamp(
        1 - Math.abs(c - (s.L.x + w / 2)) / (s.Wd[i] * COVER_SPAN),
      );
      const lit = s.lit[i];
      const over = clamp(
        (Math.min(s.L.x + w, s.X[i] + s.Wd[i]) - Math.max(s.L.x, s.X[i])) /
          s.Wd[i],
      );
      const gate = clamp((over - 0.45) / 0.45);
      const k = Math.max(cov * COVER, lit) * gate;
      const hk = s.hov === i && i !== s.act ? HOVER_LIT : 0;
      const v = Math.max(k, hk);

      css(
        tab,
        "color",
        hk > k ? mix(tabDim, tabHover, v) : mix(tabDim, TAB_LIT, v),
      );
      css(icons[i], "color", lit > ICON_ON ? mix(tabDim, ICON_LIT, lit * gate) : "");
      css(
        icons[i],
        "filter",
        lit > GLOW_ON
          ? `drop-shadow(0 0 calc(${GLOW * lit} * var(--u)) rgba(${ICON_GLOW},${GLOW_ALPHA * lit}))`
          : "none",
      );
      attr(tab, "aria-selected", String(i === s.act));
      attr(tab, "tabindex", i === s.act ? "0" : "-1");
    });

    attr(scene, "data-ready", "");
    if (isSceneActive()) {
      raf = requestAnimationFrame(frame);
    } else {
      s.last = null;
    }
  };

  const wake = () => {
    if (!fontsReady || raf || !isSceneActive()) return;
    s.last = null;
    raf = requestAnimationFrame(frame);
  };

  const themeObserver = new MutationObserver(() => {
    isDark = document.documentElement.classList.contains("dark");
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });

  const onVisibilityChange = () => {
    if (document.visibilityState === "hidden") {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      s.last = null;
    } else {
      wake();
    }
  };
  document.addEventListener("visibilitychange", onVisibilityChange);

  const fontReady = document.fonts
    ? Promise.race([
        document.fonts.load(FONT),
        new Promise((r) => setTimeout(r, FONT_WAIT)),
      ])
    : Promise.resolve();
  fontReady
    .catch(() => {})
    .then(() => {
      if (disposed) return;
      fontsReady = true;
      wake();
    });

  return {
    wake,
    cleanup: () => {
      disposed = true;
      cancelAnimationFrame(raf);
      probeObserver?.disconnect();
      themeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      tabs.forEach((tab, i) => {
        tab.removeEventListener("pointerenter", listeners[i].enter);
        tab.removeEventListener("pointerleave", leave);
        tab.removeEventListener("click", listeners[i].click);
      });
      tablist.removeEventListener("keydown", onTabKey);
      window.removeEventListener("keydown", onKey);
    },
  };
}
