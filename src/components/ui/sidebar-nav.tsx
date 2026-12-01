import * as React from "react";
import {
  ChevronDown,
  FolderOpen,
  Mail,
  User,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  playNavClickSound,
  playNavHoverSound,
  playSfxPreviewTick,
  useSfxVolume,
} from "../../lib/gallery-audio";
import { LanguageSwitcher, useLanguage } from "../../lib/i18n";
import { TextScaleControl } from "../../lib/text-scale";
import { ThemeSwitcher } from "../../lib/theme";
import { clamp, lerp } from "../../lib/spotlight/math";
import {
  CAUSTIC,
  DOT_FLASH,
  DOT_GHOST,
  DOT_HOT_FOOT,
  DOT_HOT_TOP,
  DOT_INK,
  DOT_UNLIT,
  ICON_LIT,
  TAB_DIM,
  TAB_HOVER,
  TAB_LIT,
  type RGB,
} from "../../lib/spotlight/palette";
import { cn } from "../../lib/utils";
import styles from "./sidebar-nav.module.css";

type NavEntry = {
  id: string;
  labelFr: string;
  labelEn: string;
  href: string;
  kind: "initial" | "icon";
  icon?: "projets" | "about" | "contact";
};

const SIDEBAR_ITEMS: readonly NavEntry[] = [
  {
    id: "",
    labelFr: "Accueil",
    labelEn: "Home",
    href: "#",
    kind: "initial",
  },
  {
    id: "projets",
    labelFr: "Projets",
    labelEn: "Projects",
    href: "#projets",
    kind: "icon",
    icon: "projets",
  },
  {
    id: "qui-suis-je",
    labelFr: "À propos",
    labelEn: "About",
    href: "#qui-suis-je",
    kind: "icon",
    icon: "about",
  },
  {
    id: "contact",
    labelFr: "Contacts",
    labelEn: "Contact",
    href: "#contact",
    kind: "icon",
    icon: "contact",
  },
];

type SidebarNavProps = {
  activeId?: string;
  onNavigate?: (id: string) => void;
  visible?: boolean;
};

type Spring = { x: number; v: number; k: number; c: number };

const pull = (s: Spring, target: number, dt: number) => {
  s.v += (s.k * (target - s.x) - s.c * s.v) * dt;
  s.x += s.v * dt;
};

const mixRgb = (a: RGB, b: RGB, u: number) =>
  `rgb(${Math.round(lerp(a[0], b[0], u))},${Math.round(lerp(a[1], b[1], u))},${Math.round(lerp(a[2], b[2], u))})`;

const smooth = (u: number) => {
  const v = clamp(u);
  return v * v * (3 - 2 * v);
};

const rgbChan = (a: RGB, b: RGB, u: number) =>
  `${Math.round(lerp(a[0], b[0], u))},${Math.round(lerp(a[1], b[1], u))},${Math.round(lerp(a[2], b[2], u))}`;

const PILL_RES = 2;
const PILL_W = 198;
const PILL_H = 44;
const INNER_PITCH = 8;

const LIGHT_TAB_DIM: RGB = [82, 82, 91];
const LIGHT_TAB_LIT: RGB = [17, 17, 19];
const LIGHT_TAB_HOVER: RGB = [24, 24, 27];
const LIGHT_ICON_LIT: RGB = [234, 88, 12];
const LIGHT_DOT_INK: RGB = [39, 39, 42];
const LIGHT_DOT_UNLIT = "24,24,27";

const INNER_SPARKS = Array.from({ length: 14 }, (_, i) => ({
  x: 0.56 + ((i * 37) % 100) / 230,
  y: 0.14 + ((i * 53) % 100) / 140,
  r: 0.75 + (i % 3) * 0.45,
  speed: 0.8 + (i % 4) * 0.38,
  phase: i * 1.15,
}));

function drawInnerPillOrange(
  g: CanvasRenderingContext2D,
  T: number,
  W: number,
  H: number,
  focus: number,
  pulse: number,
  isDark: boolean,
) {
  g.setTransform(PILL_RES, 0, 0, PILL_RES, 0, 0);
  g.clearRect(0, 0, W, H);

  const f = clamp(focus);
  const cy = H * 0.5;
  const cx = W * 0.83;

  const inkRgb = isDark ? DOT_INK : LIGHT_DOT_INK;
  const unlitChan = isDark ? DOT_UNLIT : LIGHT_DOT_UNLIT;
  const ghostChan = isDark ? DOT_GHOST : LIGHT_DOT_UNLIT;

  // Confine dot-matrix orange animation cleanly to the empty right half of the bubble
  const leftClearLimit = W * 0.54;
  for (let x = Math.round(leftClearLimit); x <= W - 6; x += INNER_PITCH) {
    const rightFactor = smooth((x - leftClearLimit) / (W - leftClearLimit - 6));
    for (let y = 7; y <= H - 7; y += INNER_PITCH) {
      const dist = Math.hypot((x - cx) * 0.62, y - cy);
      const wave = 0.5 + 0.5 * Math.sin(T * 2.8 - dist * 0.18 + x * 0.05);
      const radial = smooth(1 - dist / (W * 0.34));
      const energy = clamp(
        rightFactor * (0.35 + 0.65 * radial) * (0.48 + 0.52 * wave + 0.45 * pulse),
      );

      if (energy >= 0.28) {
        const dotR = lerp(1.0, 2.35, energy) * (1 + 0.16 * pulse);
        const accent: RGB = [
          lerp(lerp(DOT_HOT_TOP[0], DOT_HOT_FOOT[0], rightFactor), DOT_FLASH[0], clamp(pulse)),
          lerp(lerp(DOT_HOT_TOP[1], DOT_HOT_FOOT[1], rightFactor), DOT_FLASH[1], clamp(pulse)),
          lerp(lerp(DOT_HOT_TOP[2], DOT_HOT_FOOT[2], rightFactor), DOT_FLASH[2], clamp(pulse)),
        ];
        g.fillStyle = `rgba(${rgbChan(inkRgb, accent, smooth(0.45 + 0.55 * f))},${(energy * 0.92 * f).toFixed(3)})`;
        g.beginPath();
        g.arc(x, y, dotR, 0, Math.PI * 2);
        g.fill();
      } else {
        g.fillStyle = `rgba(${unlitChan},${(0.14 * rightFactor).toFixed(3)})`;
        g.beginPath();
        g.arc(x, y, 0.95, 0, Math.PI * 2);
        g.fill();
      }

      if (energy > 0.16 && energy < 0.36) {
        g.strokeStyle = `rgba(${ghostChan},${(0.28 * energy * f).toFixed(3)})`;
        g.lineWidth = 0.85;
        g.setLineDash([1.5, 1.8]);
        g.beginPath();
        g.arc(x, y, 2.5, 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);
      }
    }
  }

  // Soft warm orange embers drifting subtly inside the right empty half
  INNER_SPARKS.forEach((sp) => {
    const px =
      (sp.x + 0.04 * Math.sin(T * sp.speed + sp.phase)) * W;
    const py =
      (sp.y + 0.1 * Math.cos(T * sp.speed * 0.85 + sp.phase)) * H;
    const alpha =
      (0.28 + 0.52 * (0.5 + 0.5 * Math.sin(T * 2.4 + sp.phase))) *
      f *
      (1 + 0.35 * pulse);
    g.fillStyle = `rgba(${DOT_HOT_FOOT[0]},${DOT_HOT_FOOT[1]},${DOT_HOT_FOOT[2]},${clamp(alpha).toFixed(3)})`;
    g.beginPath();
    g.arc(px, py, sp.r, 0, Math.PI * 2);
    g.fill();
  });
}

function renderItemIcon(item: NavEntry) {
  if (item.kind === "initial") {
    return (
      <span data-part="icon" className={styles.initialBadge}>
        MLN
      </span>
    );
  }
  if (item.icon === "projets") {
    return (
      <FolderOpen
        data-part="icon"
        className={styles.navIcon}
        strokeWidth={1.65}
        aria-hidden="true"
      />
    );
  }
  if (item.icon === "about") {
    return (
      <User
        data-part="icon"
        className={styles.navIcon}
        strokeWidth={1.65}
        aria-hidden="true"
      />
    );
  }
  return (
    <Mail
      data-part="icon"
      className={styles.navIcon}
      strokeWidth={1.65}
      aria-hidden="true"
    />
  );
}

export function SidebarNav({
  activeId = "",
  onNavigate,
  visible = true,
}: SidebarNavProps) {
  const { lang } = useLanguage();
  const { volume, setVolume } = useSfxVolume();
  const reduceMotion = Boolean(useReducedMotion());
  const [open, setOpen] = React.useState(false);
  const lastNonZeroVolRef = React.useRef<number>(volume > 0 ? volume : 0.2);

  if (volume > 0.01) {
    lastNonZeroVolRef.current = volume;
  }

  const containerRef = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const innerBeamRef = React.useRef<HTMLCanvasElement>(null);
  const hoverPillRef = React.useRef<HTMLDivElement>(null);
  const activePillRef = React.useRef<HTMLDivElement>(null);
  const causticRef = React.useRef<HTMLDivElement>(null);
  const tabRefs = React.useRef<(HTMLAnchorElement | null)[]>([]);

  const activeIdx = Math.max(
    0,
    SIDEBAR_ITEMS.findIndex((item) => item.id === activeId),
  );

  const stateRef = React.useRef({
    act: activeIdx,
    hov: -1,
    dirK: 0,
    Y: [] as number[],
    Ht: [] as number[],
    pillW: PILL_W,
    pillH: PILL_H,
    T: { x: 0, v: 0, k: 300, c: 0 } as Spring,
    B: { x: 44, v: 0, k: 300, c: 0 } as Spring,
    HT: { x: 0, v: 0, k: 420, c: 36 } as Spring,
    HB: { x: 44, v: 0, k: 420, c: 36 } as Spring,
    HO: { x: 0, v: 0, k: 200, c: 26 } as Spring,
    FO: { x: 1, v: 0 },
    BM: 22,
    bloomed: true,
    pulse: 0,
    lit: SIDEBAR_ITEMS.map((_, i): number => (i === activeIdx ? 1 : 0)),
    start: null as number | null,
    last: null as number | null,
    beamT: 0,
  });

  // Sync external route changes into spring target
  React.useEffect(() => {
    const s = stateRef.current;
    if (activeIdx !== s.act) {
      s.dirK = activeIdx > s.act ? 1 : -1;
      s.act = activeIdx;
      s.pulse = 1;
    }
  }, [activeIdx]);

  // Close on Escape or click outside when deployed
  React.useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        playNavClickSound();
        setOpen(false);
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      const root = containerRef.current;
      if (root && !root.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("pointerdown", handlePointerDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [open]);

  // 60fps inner-pill orange dots + dual-spring loop while expanded
  React.useEffect(() => {
    if (!open) {
      stateRef.current.hov = -1;
      stateRef.current.start = null;
      stateRef.current.last = null;
      return;
    }

    const stage = stageRef.current;
    const innerBeam = innerBeamRef.current;
    const hoverPill = hoverPillRef.current;
    const activePill = activePillRef.current;
    const caustic = causticRef.current;
    if (!stage || !innerBeam || !hoverPill || !activePill || !caustic) {
      return;
    }
    const g = innerBeam.getContext("2d");
    if (!g) return;

    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    let disposed = false;

    const measure = () => {
      const s = stateRef.current;
      const ys: number[] = [];
      const hs: number[] = [];
      tabRefs.current.forEach((el) => {
        if (!el) return;
        ys.push(el.offsetTop);
        hs.push(el.offsetHeight);
      });
      if (ys.length === SIDEBAR_ITEMS.length) {
        s.Y = ys;
        s.Ht = hs;
        const w = Math.max(stage.offsetWidth, PILL_W);
        const h = hs[s.act] ?? PILL_H;
        s.pillW = w;
        s.pillH = h;
        if (
          innerBeam.width !== w * PILL_RES ||
          innerBeam.height !== h * PILL_RES
        ) {
          innerBeam.width = w * PILL_RES;
          innerBeam.height = h * PILL_RES;
        }
      }
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage);

    const frame = (now: number) => {
      if (disposed) return;
      const s = stateRef.current;
      const isDark = document.documentElement.classList.contains("dark");
      if (s.Y.length !== SIDEBAR_ITEMS.length) {
        measure();
      }
      if (s.Y.length === SIDEBAR_ITEMS.length) {
        const T = now / 1000;
        const reduced = query.matches;
        if (s.start === null) {
          s.start = T;
          s.beamT = T;
          s.T.x = s.Y[s.act];
          s.B.x = s.Y[s.act] + s.Ht[s.act];
          s.HT.x = s.T.x;
          s.HB.x = s.B.x;
          s.BM = (s.T.x + s.B.x) / 2;
        }
        const dt = s.last === null ? 1 / 60 : Math.min(0.04, T - s.last);
        s.last = T;
        if (!reduced) s.beamT = T;

        const lead = s.dirK > 0 ? "B" : "T";
        const kT = lead === "T" ? 230 : 150;
        const kB = lead === "B" ? 230 : 150;
        s.T.k += (kT - s.T.k) * Math.min(1, dt * 6);
        s.B.k += (kB - s.B.k) * Math.min(1, dt * 6);
        s.T.c = 2 * Math.sqrt(s.T.k);
        s.B.c = 2 * Math.sqrt(s.B.k);
        pull(s.T, s.Y[s.act], dt);
        pull(s.B, s.Y[s.act] + s.Ht[s.act], dt);
        if (reduced) {
          s.T.x = s.Y[s.act];
          s.B.x = s.Y[s.act] + s.Ht[s.act];
          s.T.v = 0;
          s.B.v = 0;
        }

        const hv = s.hov >= 0 && s.hov !== s.act;
        if (hv) {
          pull(s.HT, s.Y[s.hov], dt);
          pull(s.HB, s.Y[s.hov] + s.Ht[s.hov], dt);
          if (reduced) {
            s.HT.x = s.Y[s.hov];
            s.HB.x = s.Y[s.hov] + s.Ht[s.hov];
            s.HT.v = 0;
            s.HB.v = 0;
          }
        }
        pull(s.HO, hv ? 1 : 0, dt);

        const speed = Math.abs(s.T.v) + Math.abs(s.B.v);
        const fT = speed > 35 ? 0.25 : 1;
        s.FO.v += (90 * (fT - s.FO.x) - 17 * s.FO.v) * dt;
        s.FO.x += s.FO.v * dt;
        const fo = clamp(s.FO.x, 0, 1.25);
        if (fo > 0.75 && !s.bloomed) {
          s.bloomed = true;
          s.pulse = 1;
        }
        if (fo < 0.4) s.bloomed = false;
        s.pulse *= Math.pow(0.12, dt);

        const h = s.B.x - s.T.x;
        const midT = s.T.x + h / 2;
        s.BM += (midT - s.BM) * Math.min(1, dt * 9);
        if (reduced) {
          s.BM = midT;
        }

        s.lit.forEach((l, i) => {
          s.lit[i] = l + ((i === s.act ? 1 : 0) - l) * Math.min(1, dt * 9);
        });

        const f = clamp(fo);
        activePill.style.setProperty("--y", `${s.T.x.toFixed(2)}px`);
        activePill.style.setProperty("--h", `${Math.max(18, h).toFixed(2)}px`);
        hoverPill.style.setProperty("--y", `${s.HT.x.toFixed(2)}px`);
        hoverPill.style.setProperty(
          "--h",
          `${Math.max(18, s.HB.x - s.HT.x).toFixed(2)}px`,
        );
        hoverPill.style.opacity = `${clamp(s.HO.x).toFixed(3)}`;

        drawInnerPillOrange(
          g,
          s.beamT,
          s.pillW,
          s.pillH,
          fo,
          s.pulse,
          isDark,
        );

        caustic.style.background = `radial-gradient(62% 110% at 88% 50%,rgba(${CAUSTIC},${(0.24 * f + 0.34 * s.pulse).toFixed(3)}),transparent 78%)`;

        const dim = isDark ? TAB_DIM : LIGHT_TAB_DIM;
        const litC = isDark ? TAB_LIT : LIGHT_TAB_LIT;
        const hovC = isDark ? TAB_HOVER : LIGHT_TAB_HOVER;
        const icoC = isDark ? ICON_LIT : LIGHT_ICON_LIT;

        tabRefs.current.forEach((tab, i) => {
          if (!tab) return;
          const top = s.Y[i];
          const ht = s.Ht[i];
          const c = top + ht / 2;
          const cov = clamp(1 - Math.abs(c - s.BM) / (ht * 0.72));
          const over = clamp(
            (Math.min(s.T.x + h, top + ht) - Math.max(s.T.x, top)) / ht,
          );
          const gate = clamp((over - 0.4) / 0.45);
          const lit = s.lit[i];
          const k = Math.max(cov * 0.6, lit) * gate;
          const hk = s.hov === i && i !== s.act ? 0.55 : 0;
          const v = Math.max(k, hk);
          tab.style.color =
            hk > k ? mixRgb(dim, hovC, v) : mixRgb(dim, litC, v);

          const icon = tab.querySelector<HTMLElement>('[data-part="icon"]');
          if (icon) {
            const iconIntensity = Math.max(lit * gate, hk > 0 ? 0.85 : 0);
            if (i === 0) {
              icon.style.color =
                iconIntensity > 0.05 ? mixRgb(dim, icoC, iconIntensity) : "";
              icon.style.borderColor =
                iconIntensity > 0.05
                  ? `rgba(255,134,96,${(0.22 + 0.45 * iconIntensity).toFixed(2)})`
                  : "";
            } else {
              icon.style.color =
                iconIntensity > 0.02 ? mixRgb(dim, icoC, iconIntensity) : "";
            }
          }
        });
      }
      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [open]);

  const handleLinkClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    id: string,
    index: number,
  ) => {
    event.preventDefault();
    playNavClickSound();
    const s = stateRef.current;
    if (index !== s.act) {
      s.dirK = index > s.act ? 1 : -1;
      s.act = index;
      s.pulse = 1;
    }
    onNavigate?.(id);
    setOpen(false);
  };

  const sfxPercent = Math.round(volume * 100);

  return (
    <aside
      ref={containerRef}
      aria-label={lang === "fr" ? "Menu de navigation" : "Navigation menu"}
      aria-hidden={!visible}
      className={cn(styles.container, visible ? styles.visible : styles.hidden)}
    >
      <AnimatePresence initial={false}>
        {!open ? (
          <motion.button
            key="mln-collapsed"
            type="button"
            initial={
              reduceMotion ? false : { opacity: 0, x: 18, scale: 0.96 }
            }
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={
              reduceMotion
                ? undefined
                : { opacity: 0, x: 24, scale: 0.95 }
            }
            transition={{
              duration: reduceMotion ? 0 : 0.28,
              ease: [0.22, 1, 0.36, 1],
            }}
            onMouseEnter={() => playNavHoverSound()}
            onClick={() => {
              playNavClickSound();
              setOpen(true);
            }}
            aria-expanded={false}
            aria-label={lang === "fr" ? "Ouvrir le menu MLN" : "Open MLN menu"}
            className={styles.triggerBtn}
          >
            <span className={styles.triggerDot} aria-hidden="true" />
            <span>MLN</span>
            <ChevronDown className="h-3.5 w-3.5 text-neutral-500 dark:text-neutral-400" aria-hidden="true" />
          </motion.button>
        ) : (
          <motion.div
            key="mln-expanded"
            initial={
              reduceMotion ? false : { opacity: 0, x: 80 }
            }
            animate={{ opacity: 1, x: 0 }}
            exit={
              reduceMotion ? undefined : { opacity: 0, x: 76 }
            }
            transition={{
              duration: reduceMotion ? 0 : 0.5,
              ease: [0.22, 1, 0.36, 1],
            }}
            className={styles.panel}
          >
            <div className={styles.shellRim} aria-hidden="true" />

            <div className={styles.panelHeader}>
              <button
                type="button"
                onMouseEnter={() => playNavHoverSound()}
                onClick={() => {
                  playNavClickSound();
                  onNavigate?.("");
                  setOpen(false);
                }}
                aria-label={
                  lang === "fr"
                    ? "Accueil — Mouhamadou Lamine NDOYE"
                    : "Home — Mouhamadou Lamine NDOYE"
                }
                className={styles.brandBtn}
              >
                <span className={styles.triggerDot} aria-hidden="true" />
                <span>M.L.N.</span>
              </button>

              <button
                type="button"
                onMouseEnter={() => playNavHoverSound()}
                onClick={() => {
                  playNavClickSound();
                  setOpen(false);
                }}
                aria-label={lang === "fr" ? "Réduire le menu" : "Close menu"}
                className={styles.closeBtn}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className={styles.headerDivider} aria-hidden="true" />

            <div ref={stageRef} className={styles.listStage}>
              <div
                ref={hoverPillRef}
                className={`${styles.pill} ${styles.hoverPill}`}
                aria-hidden="true"
              />
              <div
                ref={activePillRef}
                className={`${styles.pill} ${styles.activePill}`}
                aria-hidden="true"
              >
                <div ref={causticRef} className={styles.caustic} />
                <canvas
                  ref={innerBeamRef}
                  width={PILL_W * PILL_RES}
                  height={PILL_H * PILL_RES}
                  className={styles.innerBeamCanvas}
                />
              </div>

              <nav
                aria-label={
                  lang === "fr" ? "Navigation principale" : "Main navigation"
                }
                className={styles.navList}
              >
                {SIDEBAR_ITEMS.map((item, i) => {
                  const isActive = activeId === item.id;
                  const label = lang === "fr" ? item.labelFr : item.labelEn;
                  return (
                    <motion.a
                      key={item.id || "accueil"}
                      ref={(el) => {
                        tabRefs.current[i] = el;
                      }}
                      href={item.href}
                      initial={
                        reduceMotion ? false : { opacity: 0, x: 18 }
                      }
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        duration: reduceMotion ? 0 : 0.34,
                        delay: reduceMotion ? 0 : 0.1 + i * 0.055,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      aria-current={isActive ? "page" : undefined}
                      onPointerEnter={() => {
                        const s = stateRef.current;
                        if (s.hov !== i && i !== s.act) {
                          playNavHoverSound();
                        }
                        s.hov = i;
                      }}
                      onPointerLeave={() => {
                        stateRef.current.hov = -1;
                      }}
                      onClick={(e) => handleLinkClick(e, item.id, i)}
                      className={styles.navItem}
                    >
                      {renderItemIcon(item)}
                      <span>{label}</span>
                    </motion.a>
                  );
                })}
              </nav>
            </div>

            <div className={styles.headerDivider} aria-hidden="true" />

            <div className={styles.controlsStack}>
              <div className={styles.langFooter}>
                <span className={styles.langLabel}>
                  {lang === "fr" ? "Thème" : "Theme"}
                </span>
                <ThemeSwitcher compact />
              </div>

              <div className={styles.langFooter}>
                <span className={styles.langLabel}>
                  {lang === "fr" ? "Langue" : "Lang"}
                </span>
                <LanguageSwitcher compact />
              </div>

              {activeId !== "" && (
                <div className={styles.langFooter}>
                  <span className={styles.langLabel}>
                    {lang === "fr" ? "Texte" : "Text"}
                  </span>
                  <TextScaleControl compact />
                </div>
              )}

              <div className={styles.sfxRow}>
                <button
                  type="button"
                  onClick={() => {
                    if (volume <= 0.01) {
                      setVolume(lastNonZeroVolRef.current);
                      playSfxPreviewTick();
                    } else {
                      setVolume(0);
                    }
                  }}
                  aria-label={
                    volume <= 0.01
                      ? lang === "fr"
                        ? "Activer les effets sonores"
                        : "Unmute sound effects"
                      : lang === "fr"
                        ? "Couper les effets sonores"
                        : "Mute sound effects"
                  }
                  className={styles.sfxMuteBtn}
                >
                  {volume <= 0.01 ? (
                    <VolumeX className="h-3.5 w-3.5 text-[#ea580c] dark:text-[#ff8660]" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={volume}
                  aria-label={
                    lang === "fr"
                      ? "Volume des effets sonores"
                      : "Sound effects volume"
                  }
                  onChange={(e) => {
                    const next = Number.parseFloat(e.target.value);
                    setVolume(next);
                    if (next > 0.02) playSfxPreviewTick();
                  }}
                  className={styles.sfxSlider}
                />
                <span className={styles.sfxPct}>{sfxPercent}%</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </aside>
  );
}
