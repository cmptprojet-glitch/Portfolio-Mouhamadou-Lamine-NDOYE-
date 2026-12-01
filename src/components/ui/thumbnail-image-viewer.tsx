import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  ExternalLink,
  FileText,
  Heart,
  Maximize2,
  Minimize2,
  RotateCcw,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  playLikeSound,
  playModalCloseSound,
  playNavClickSound,
  playNavHoverSound,
  playThumbnailTick,
} from "../../lib/gallery-audio";
import { useLanguage } from "../../lib/i18n";
import { ProjectTooltipManager } from "./project-tooltip-manager";
import {
  CustomTooltip,
  type GuideTourStep,
} from "./strobi-project-guide";

export type GalleryBoardTile = {
  id: string;
  src: string;
  alt: string;
  title: string;
  subtitle?: string;
  targetSlideIndex?: number;
};

export type GalleryDescriptionContent = {
  eyebrow?: string;
  headline: string;
  paragraphs: string[];
  sections?: Array<{ heading: string; text: string }>;
  highlights: Array<{ label: string; value: string }>;
  linkUrl?: string;
  linkLabel?: string;
};

export type GalleryImage = {
  id?: string;
  src: string;
  alt: string;
  title: string;
  credit?: string;
  kind?: "image" | "board" | "description";
  boardTiles?: GalleryBoardTile[];
  descriptionContent?: GalleryDescriptionContent;
  tourSteps?: GuideTourStep[];
  disableTooltip?: boolean;
};

export type State = {
  active?: number;
  open?: boolean;
  expanded?: number;
  reveal?: number;
  previous?: number;
  blend?: number;
  selected?: string;
  query?: string;
  notice?: string;
  highlighted?: boolean;
};

export type Props = {
  cardId?: string;
  title?: string;
  subtitle?: string;
  createdAt?: string;
  purpose?: string;
  context?: string;
  state?: State;
  onStateChange?: (state: State) => void;
  onAction?: (action: string) => void;
  onClose?: () => void;
  liked?: boolean;
  likeCount?: number;
  onToggleLike?: () => void;
  seeking?: boolean;
  className?: string;
  images?: GalleryImage[];
};

const createPlaceholder = (bg1: string, bg2: string, label: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
      <defs>
        <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${bg1}" />
          <stop offset="100%" stop-color="${bg2}" />
        </linearGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#g)" />
      <circle cx="400" cy="210" r="75" fill="white" fill-opacity="0.15" />
      <path d="M0,380 L220,250 L440,390 L600,290 L800,410 L800,500 L0,500 Z" fill="white" fill-opacity="0.18" />
      <path d="M0,430 L310,330 L520,435 L800,355 L800,500 L0,500 Z" fill="white" fill-opacity="0.24" />
      <text x="400" y="472" font-family="system-ui, sans-serif" font-size="16" font-weight="600" fill="white" fill-opacity="0.75" text-anchor="middle" letter-spacing="3">${label}</text>
    </svg>`,
  )}`;

const sampleImages: GalleryImage[] = [
  {
    src: createPlaceholder("#171717", "#262626", "PROJECT 01"),
    alt: "Aperçu du projet 01",
    title: "Projet 01",
  },
];

function useStateValue(
  initial: State,
  controlled: State | undefined,
  notify: Props["onStateChange"],
) {
  const [local, update] = React.useState(initial);
  const value = controlled ?? local;
  const set = (patch: Partial<State>) => {
    const next = { ...value, ...patch };
    update(next);
    notify?.(next);
  };
  return [value, set] as const;
}

const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, Number.isFinite(n) ? n : min));

function ChevronLeft({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}

function ChevronRight({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.25;

function AnimatedZoomPercent({
  value,
  active,
  reducedMotion,
}: {
  value: number;
  active: boolean;
  reducedMotion: boolean;
}) {
  const [displayed, setDisplayed] = React.useState(value);
  const currentRef = React.useRef(value);

  React.useEffect(() => {
    if (reducedMotion) {
      currentRef.current = value;
      setDisplayed(value);
      return;
    }

    const from = currentRef.current;
    if (from === value) return;
    const duration = 260;
    const started = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - started) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Math.round(from + (value - from) * eased);
      currentRef.current = next;
      setDisplayed(next);
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        currentRef.current = value;
        setDisplayed(value);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [value, reducedMotion]);

  return (
    <motion.span
      key={value}
      initial={reducedMotion ? false : { scale: 1.18, y: -2 }}
      animate={{ scale: 1, y: 0 }}
      transition={{ duration: reducedMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
      className={`py-0.5 text-center font-mono text-[10px] font-semibold tabular-nums select-none transition-colors ${
        active ? "text-[#ea580c] dark:text-[#FF8660]" : "text-neutral-600 dark:text-neutral-300"
      }`}
    >
      {displayed}%
    </motion.span>
  );
}

export default function ThumbnailImageViewer({
  cardId = "default",
  title = "",
  subtitle,
  createdAt,
  purpose,
  context,
  images = sampleImages,
  state,
  onStateChange,
  onAction,
  onClose,
  liked: controlledLiked,
  likeCount: controlledLikeCount,
  onToggleLike,
  seeking = false,
  className = "",
}: Props) {
  const { lang } = useLanguage();
  const reduceMotion = Boolean(useReducedMotion());
  const [v, set] = useStateValue({ active: 0 }, state, onStateChange);
  const [localLiked, setLocalLiked] = React.useState(false);
  const [localLikeCount, setLocalLikeCount] = React.useState(0);
  const [activeTourIndex, setActiveTourIndex] = React.useState(0);
  const [tourCompleted, setTourCompleted] = React.useState(false);
  const [presentationOpen, setPresentationOpen] = React.useState(false);
  const [replayNonce, setReplayNonce] = React.useState(0);
  const [zoomLevel, setZoomLevel] = React.useState(1);
  const [zoomPulse, setZoomPulse] = React.useState(false);
  const [soloFullscreen, setSoloFullscreen] = React.useState(false);

  const active = clamp(v.active ?? 0, 0, Math.max(0, images.length - 1));
  const current = images[active];
  const modalRootRef = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const scrollStageRef = React.useRef<HTMLDivElement>(null);
  const tabs = React.useRef<HTMLDivElement>(null);
  const id = React.useId().replace(/:/g, "");

  const isLiked = controlledLiked ?? localLiked;
  const resolvedLikeCount = controlledLikeCount ?? localLikeCount;
  const displayTitle =
    title || current?.title || (lang === "fr" ? "Projet" : "Project");

  const isSoloImage =
    Boolean(current) &&
    current?.kind !== "board" &&
    current?.kind !== "description";

  const tourSlideIndex = React.useMemo(
    () => images.findIndex((im) => im.tourSteps && im.tourSteps.length > 0),
    [images],
  );

  React.useEffect(() => {
    setActiveTourIndex(0);
    setTourCompleted(false);
    setPresentationOpen(false);
    setReplayNonce(0);
    setZoomLevel(1);
    setSoloFullscreen(false);
  }, [cardId]);

  React.useEffect(() => {
    setZoomLevel(1);
    setPresentationOpen(false);
    setActiveTourIndex(0);
    if (!isSoloImage) {
      setSoloFullscreen(false);
    }
    if (scrollStageRef.current) {
      scrollStageRef.current.scrollTop = 0;
      scrollStageRef.current.scrollLeft = 0;
    }
  }, [active, cardId, isSoloImage]);

  // Allow Escape to exit solo full-page zoom view first before closing the whole project page
  React.useEffect(() => {
    if (!soloFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        playNavClickSound();
        setSoloFullscreen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [soloFullscreen]);

  const handleLikeClick = () => {
    const nextLiked = !isLiked;
    playLikeSound(nextLiked);
    if (onToggleLike) {
      onToggleLike();
    } else {
      setLocalLiked(nextLiked);
      setLocalLikeCount((prev) => Math.max(0, prev + (nextLiked ? 1 : -1)));
    }
  };

  const choose = (n: number) => {
    const next = (n + images.length) % Math.max(1, images.length);
    if (next !== active) {
      playThumbnailTick();
    }
    set({ active: next });
    onAction?.(images[next]?.title ?? "");
  };

  const handleTogglePresentation = () => {
    playNavClickSound();
    setPresentationOpen((prev) => {
      const next = !prev;
      if (next) {
        if (tourSlideIndex >= 0 && active !== tourSlideIndex) {
          set({ active: tourSlideIndex });
        }
        setActiveTourIndex(0);
        setTourCompleted(false);
        setReplayNonce((n) => n + 1);
      }
      return next;
    });
  };

  React.useEffect(() => {
    if (!zoomPulse) return;
    const t = window.setTimeout(() => setZoomPulse(false), 450);
    return () => window.clearTimeout(t);
  }, [zoomPulse]);

  const handleZoomIn = () => {
    playNavClickSound();
    setZoomPulse(true);
    setZoomLevel((z) => Math.min(MAX_ZOOM, Number((z + ZOOM_STEP).toFixed(2))));
  };

  const handleZoomOut = () => {
    playNavClickSound();
    setZoomLevel((z) => Math.max(MIN_ZOOM, Number((z - ZOOM_STEP).toFixed(2))));
  };

  const handleZoomReset = () => {
    playNavClickSound();
    setZoomLevel(1);
    if (scrollStageRef.current) {
      scrollStageRef.current.scrollTop = 0;
      scrollStageRef.current.scrollLeft = 0;
    }
  };

  const toggleSoloFullscreen = () => {
    playNavClickSound();
    setSoloFullscreen((prev) => !prev);
  };

  const activeStepTargetFrame = presentationOpen
    ? current?.tourSteps?.[activeTourIndex]?.targetFrameIndex
    : undefined;

  return (
    <section
      ref={modalRootRef}
      className={`w-full h-full flex flex-col overflow-hidden bg-[#faf9f5] text-neutral-900 dark:bg-[#050505] dark:text-[#e5e5e5] transition-colors ${
        soloFullscreen ? "p-0" : "px-4 py-3 sm:px-8 sm:py-4"
      } ${className}`}
      data-seeking={seeking}
    >
      {/* Full-Page Header (hidden in standalone solo image fullscreen mode) */}
      {!soloFullscreen && (
        <header className="flex items-start sm:items-center justify-between gap-2 sm:gap-3 mb-2.5 sm:mb-3 shrink-0 min-w-0">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 sm:gap-3 flex-wrap min-w-0">
              <h2 className="text-[clamp(1.05rem,2.2vw,1.5rem)] font-semibold tracking-tight text-neutral-900 dark:text-[#f5f5f5] leading-tight truncate max-w-full">
                {displayTitle}
              </h2>

              <CustomTooltip
                content={
                  isLiked
                    ? lang === "fr"
                      ? "Retirer des favoris"
                      : "Remove from favorites"
                    : lang === "fr"
                      ? "Aimer ce projet"
                      : "Like this project"
                }
                side="bottom"
              >
                <button
                  type="button"
                  onMouseEnter={() => playNavHoverSound()}
                  onClick={handleLikeClick}
                  aria-pressed={isLiked}
                  aria-label={`${isLiked ? (lang === "fr" ? "Retirer le J'aime" : "Unlike") : lang === "fr" ? "Aimer ce projet" : "Like this project"} (${resolvedLikeCount})`}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 sm:px-3 sm:py-1 text-[11px] sm:text-xs font-medium transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/40 dark:focus-visible:ring-white/60 ${
                    isLiked
                      ? "border-rose-500/45 bg-rose-500/12 text-rose-700 shadow-[0_0_16px_rgba(244,63,94,0.16)] dark:border-rose-400/50 dark:bg-rose-500/15 dark:text-rose-200 dark:shadow-[0_0_16px_rgba(244,63,94,0.2)]"
                      : "border-neutral-900/12 bg-white/85 text-neutral-600 hover:border-neutral-900/30 hover:text-neutral-950 dark:border-white/[0.1] dark:bg-[#171717]/80 dark:text-[#a3a3a3] dark:hover:border-white/25 dark:hover:text-[#f5f5f5]"
                  }`}
                >
                  <Heart
                    className={`w-3 h-3 sm:w-3.5 sm:h-3.5 transition-transform duration-200 ${
                      isLiked ? "fill-rose-500 text-rose-500 dark:fill-rose-400 dark:text-rose-400 scale-110" : ""
                    }`}
                    aria-hidden="true"
                  />
                  <span>
                    {isLiked
                      ? lang === "fr"
                        ? "Aimé"
                        : "Liked"
                      : lang === "fr"
                        ? "J'aime"
                        : "Like"}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`border-l pl-1.5 font-mono text-[10px] sm:text-[11px] tabular-nums ${
                      isLiked
                        ? "border-rose-500/25 text-rose-700 dark:border-rose-300/30 dark:text-rose-100"
                        : "border-neutral-900/12 text-neutral-700 dark:border-white/[0.12] dark:text-[#d4d4d4]"
                    }`}
                  >
                    {resolvedLikeCount}
                  </span>
                </button>
              </CustomTooltip>
            </div>

            {(createdAt || subtitle) && (
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs text-neutral-600 dark:text-[#a3a3a3]">
                {createdAt && <span>{createdAt}</span>}
                {createdAt && subtitle && <span aria-hidden="true">·</span>}
                {subtitle && <span className="truncate">{subtitle}</span>}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {!current?.disableTooltip && (
              <CustomTooltip
                content={
                  presentationOpen
                    ? lang === "fr"
                      ? "Masquer la présentation de l'assistant"
                      : "Hide assistant presentation"
                    : lang === "fr"
                      ? "Lancer la présentation avec Pip"
                      : "Start Pip walkthrough"
                }
                side="bottom"
              >
                <button
                  type="button"
                  onMouseEnter={() => playNavHoverSound()}
                  onClick={handleTogglePresentation}
                  aria-pressed={presentationOpen}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 sm:px-3.5 sm:py-1.5 text-[11px] sm:text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8660]/80 whitespace-nowrap ${
                    presentationOpen
                      ? "border-[#ea580c]/60 bg-[#FF8660]/18 text-[#9a3412] shadow-[0_0_16px_rgba(255,134,96,0.2)] dark:border-[#FF8660]/70 dark:bg-[#FF8660]/20 dark:text-[#ffc4ad] dark:shadow-[0_0_16px_rgba(255,134,96,0.25)]"
                      : "border-neutral-900/15 bg-white/90 text-neutral-900 hover:border-[#FF8660]/60 hover:bg-[#FF8660]/12 hover:text-[#9a3412] dark:border-white/[0.16] dark:bg-[#171717]/90 dark:text-[#f5f5f5] dark:hover:border-[#FF8660]/60 dark:hover:bg-[#FF8660]/15 dark:hover:text-[#ffd2be]"
                  }`}
                >
                  <Sparkles
                    className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-[#ea580c] dark:text-[#FF8660]"
                    aria-hidden="true"
                  />
                  <span>
                    {presentationOpen
                      ? lang === "fr"
                        ? "Masquer"
                        : "Hide"
                      : lang === "fr"
                        ? "Présenter"
                        : "Present"}
                  </span>
                </button>
              </CustomTooltip>
            )}

            <div className="font-mono text-[10px] sm:text-xs font-semibold tabular-nums text-neutral-900 bg-white/90 px-2 sm:px-2.5 py-1 rounded-md border border-neutral-900/12 dark:text-[#f5f5f5] dark:bg-[#171717]/85 dark:border-white/[0.08] whitespace-nowrap">
              {String(active + 1).padStart(2, "0")}
              <span className="text-neutral-500 dark:text-[#737373] font-normal">
                {" "}
                / {String(images.length).padStart(2, "0")}
              </span>
            </div>

            {onClose && (
              <CustomTooltip
                content={
                  lang === "fr" ? "Fermer l'aperçu (Échap)" : "Close preview (Esc)"
                }
                side="bottom"
              >
                <button
                  type="button"
                  onMouseEnter={() => playNavHoverSound()}
                  onClick={() => {
                    playModalCloseSound();
                    onClose();
                  }}
                  aria-label={
                    lang === "fr" ? "Fermer l'aperçu" : "Close preview"
                  }
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/90 text-neutral-900 border border-neutral-900/14 flex items-center justify-center hover:bg-neutral-900 hover:text-white hover:border-neutral-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/40 dark:bg-[#171717]/85 dark:text-[#f5f5f5] dark:border-white/[0.1] dark:hover:bg-white/15 dark:hover:border-white/30 dark:focus-visible:ring-white/60"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </CustomTooltip>
            )}
          </div>
        </header>
      )}

      {/* Main Full-Height Stage Viewport */}
      <div
        ref={stageRef}
        className={`relative flex-1 min-h-0 flex flex-col overflow-hidden bg-[#efede7] dark:bg-[#111214] isolate group ${
          soloFullscreen
            ? "rounded-none border-0"
            : "rounded-xl border border-neutral-900/10 dark:border-white/[0.08]"
        }`}
      >
        {/* Compact Vertical Side Controls for Zoom & Fullscreen */}
        {isSoloImage && (
          <div
            className={`absolute right-2.5 z-40 flex flex-col items-center gap-1 rounded-2xl border bg-white/92 p-1.5 backdrop-blur-md shadow-xl transition-colors dark:bg-[#0a0a0a]/88 ${
              zoomLevel > 1 || soloFullscreen
                ? "border-[#FF8660]/50 shadow-[0_0_24px_rgba(255,134,96,0.2)]"
                : "border-neutral-900/12 dark:border-white/[0.12]"
            } ${
              soloFullscreen && images.length > 1
                ? "top-3"
                : "top-1/2 -translate-y-1/2"
            }`}
          >
            <CustomTooltip
              content={lang === "fr" ? "Zoomer sur l'image" : "Zoom in"}
              side="left"
            >
              <button
                type="button"
                onMouseEnter={() => playNavHoverSound()}
                onClick={handleZoomIn}
                disabled={zoomLevel >= MAX_ZOOM}
                aria-label={lang === "fr" ? "Zoomer l'image" : "Zoom in image"}
                className={`inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-xl border transition-all disabled:opacity-35 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8660] ${
                  zoomLevel > 1 || zoomPulse
                    ? "border-[#FF8660] bg-[#FF8660] text-black shadow-[0_0_16px_rgba(255,134,96,0.55)] hover:bg-[#fb923c]"
                    : "border-neutral-900/12 bg-neutral-100 text-neutral-800 hover:border-[#FF8660]/60 hover:text-[#ea580c] dark:border-white/[0.12] dark:bg-[#141414] dark:text-neutral-200 dark:hover:text-[#FF8660]"
                }`}
              >
                <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </CustomTooltip>

            <AnimatedZoomPercent
              value={Math.round(zoomLevel * 100)}
              active={zoomLevel > 1}
              reducedMotion={reduceMotion}
            />

            <CustomTooltip content={lang === "fr" ? "Dézoomer" : "Zoom out"} side="left">
              <button
                type="button"
                onMouseEnter={() => playNavHoverSound()}
                onClick={handleZoomOut}
                disabled={zoomLevel <= MIN_ZOOM}
                aria-label={lang === "fr" ? "Dézoomer l'image" : "Zoom out image"}
                className="inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-xl border border-neutral-900/12 bg-neutral-100 text-neutral-800 transition-colors hover:border-[#FF8660]/55 hover:text-[#ea580c] disabled:opacity-35 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8660] dark:border-white/[0.12] dark:bg-[#141414] dark:text-neutral-200 dark:hover:text-[#FF8660]"
              >
                <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </CustomTooltip>

            {zoomLevel > 1 && (
              <CustomTooltip
                content={lang === "fr" ? "Réinitialiser à 100%" : "Reset to 100%"}
                side="left"
              >
                <button
                  type="button"
                  onMouseEnter={() => playNavHoverSound()}
                  onClick={handleZoomReset}
                  aria-label={
                    lang === "fr" ? "Réinitialiser le zoom" : "Reset zoom"
                  }
                  className="inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-xl border border-[#FF8660]/35 bg-[#FF8660]/12 text-[#9a3412] transition-colors hover:border-[#FF8660]/70 hover:text-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8660] dark:text-[#ffb499] dark:hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </CustomTooltip>
            )}

            <span
              aria-hidden="true"
              className="my-0.5 h-px w-4 bg-neutral-900/12 dark:bg-white/[0.14]"
            />

            <CustomTooltip
              content={
                soloFullscreen
                  ? lang === "fr"
                    ? "Revenir à la vue projet (Échap)"
                    : "Exit fullscreen (Esc)"
                  : lang === "fr"
                    ? "Afficher l'image en plein écran"
                    : "View image fullscreen"
              }
              side="left"
            >
              <button
                type="button"
                onMouseEnter={() => playNavHoverSound()}
                onClick={toggleSoloFullscreen}
                aria-pressed={soloFullscreen}
                aria-label={
                  soloFullscreen
                    ? lang === "fr"
                      ? "Quitter le mode plein écran"
                      : "Exit fullscreen mode"
                    : lang === "fr"
                      ? "Activer le mode plein écran"
                      : "Enter fullscreen mode"
                }
                className={`inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-xl border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8660] ${
                  soloFullscreen
                    ? "border-[#FF8660] bg-[#FF8660] text-black shadow-[0_0_18px_rgba(255,134,96,0.58)] hover:bg-[#fb923c]"
                    : "border-neutral-900/14 bg-neutral-100 text-neutral-800 hover:border-[#FF8660]/60 hover:bg-[#FF8660]/15 hover:text-[#ea580c] dark:border-white/[0.14] dark:bg-[#141414] dark:text-neutral-100 dark:hover:text-[#FF8660]"
                }`}
              >
                {soloFullscreen ? (
                  <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            </CustomTooltip>
          </div>
        )}

        {/* Scrollable / Giant Scaled Content Area */}
        <div
          ref={scrollStageRef}
          data-stage-scroll
          id={`${id}-panel`}
          role="tabpanel"
          aria-labelledby={`${id}-tab-${active}`}
          className={`stage-scrollbar relative flex-1 min-h-0 w-full overscroll-contain ${
            zoomLevel > 1
              ? soloFullscreen
                ? "overflow-auto p-0"
                : "overflow-auto p-1.5 sm:p-2"
              : soloFullscreen
                ? "overflow-y-auto overflow-x-hidden p-0"
                : "overflow-y-auto overflow-x-hidden p-1.5 sm:p-2"
          }`}
        >
          {current?.kind === "board" && current.boardTiles ? (
            /* 4-Panel Full-Screen Showcase with deliberate staggered reveal */
            <div
              className={`min-h-full w-full flex flex-col items-center justify-center ${
                presentationOpen && !current.disableTooltip
                  ? "pb-[168px] sm:pb-[162px]"
                  : "pb-2"
              }`}
            >
              <div
                data-project-board
                className="mx-auto grid w-full max-w-[1380px] grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5 items-stretch"
              >
                {current.boardTiles.slice(0, 4).map((tile, idx) => {
                  const isTargeted = activeStepTargetFrame === idx;
                  const destinationSlide =
                    tile.targetSlideIndex ??
                    (images.length > idx + 1 ? idx + 1 : undefined);
                  return (
                    <motion.button
                      key={tile.id}
                      type="button"
                      data-project-tile={idx}
                      initial={
                        reduceMotion
                          ? false
                          : { opacity: 0, y: 16, scale: 0.97 }
                      }
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{
                        duration: reduceMotion ? 0 : 0.48,
                        delay: reduceMotion ? 0 : 0.08 + idx * 0.09,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      onMouseEnter={() => playNavHoverSound()}
                      onClick={() => {
                        if (destinationSlide !== undefined) {
                          choose(destinationSlide);
                        }
                      }}
                      aria-label={`Ouvrir ${tile.title}`}
                      className={`relative flex w-full flex-col overflow-hidden rounded-xl border bg-white/90 p-2 sm:p-2.5 text-left transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/50 dark:bg-[#0d0d0d]/85 dark:focus-visible:ring-white/80 ${
                        isTargeted
                          ? "border-neutral-900/50 bg-white dark:border-white/60 dark:bg-[#141414]/90"
                          : "border-neutral-900/10 opacity-95 hover:opacity-100 hover:border-neutral-900/35 dark:border-white/[0.08] dark:opacity-90 dark:hover:border-white/30"
                      }`}
                      style={
                        isTargeted
                          ? {
                              borderColor: "rgba(255, 134, 96, 0.72)",
                              boxShadow: "0 0 28px -10px rgba(255, 134, 96, 0.58)",
                            }
                          : undefined
                      }
                    >
                      <div className="relative w-full aspect-[4/5] max-h-[calc(100dvh-310px)] overflow-hidden rounded-lg bg-[#e8e5de] dark:bg-[#050505]">
                        <img
                          src={tile.src}
                          alt={tile.alt}
                          draggable={false}
                          decoding="async"
                          className="h-full w-full object-contain select-none transition-transform duration-300"
                        />
                      </div>
                      <div className="mt-2.5 flex flex-col gap-0.5 px-0.5">
                        <span className="truncate text-xs sm:text-sm font-semibold text-neutral-900 dark:text-[#f5f5f5]">
                          {tile.title}
                        </span>
                        {tile.subtitle && (
                          <span className="truncate text-[10px] sm:text-xs text-neutral-600 dark:text-[#a3a3a3]">
                            {tile.subtitle}
                          </span>
                        )}
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          ) : current?.kind === "description" && current.descriptionContent ? (
            <div className="mx-auto w-full max-w-3xl rounded-xl border border-neutral-900/10 bg-white/95 p-5 sm:p-8 flex flex-col gap-6 dark:border-white/[0.08] dark:bg-[#0d0d0d]/90">
              <div className="space-y-3.5">
                {current.descriptionContent.eyebrow && (
                  <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-neutral-500 dark:text-[#a3a3a3]">
                    {current.descriptionContent.eyebrow}
                  </p>
                )}
                <h3 className="text-lg sm:text-2xl font-bold tracking-tight text-neutral-900 dark:text-[#f5f5f5]">
                  {current.descriptionContent.headline}
                </h3>
                <div className="space-y-3 text-xs sm:text-sm leading-relaxed text-neutral-700 dark:text-[#d4d4d4]">
                  {current.descriptionContent.paragraphs.map((p, idx) => (
                    <p key={idx}>{p}</p>
                  ))}
                </div>
              </div>
              {current.descriptionContent.linkUrl && (
                <div>
                  <a
                    href={current.descriptionContent.linkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onMouseEnter={() => playNavHoverSound()}
                    onClick={() => playNavClickSound()}
                    className="inline-flex items-center gap-2 rounded-full border border-neutral-900/20 bg-neutral-900/5 px-4 py-2 text-xs font-semibold text-neutral-900 transition-colors hover:border-neutral-900 hover:bg-neutral-900 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/40 dark:border-white/20 dark:bg-[#171717] dark:text-[#f5f5f5] dark:hover:border-white/50 dark:hover:bg-white dark:hover:text-black dark:focus-visible:ring-white/75"
                  >
                    <span>
                      {current.descriptionContent.linkLabel ||
                        current.descriptionContent.linkUrl}
                    </span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>
          ) : current ? (
            /* Giant Solo Full-Resolution Image View showing 100% of the artwork cleanly */
            <motion.div
              key={`${active}-${current.src}`}
              initial={
                reduceMotion
                  ? false
                  : { opacity: 0, scale: 0.965 }
              }
              animate={{ opacity: 1, scale: 1 }}
              transition={{
                duration: reduceMotion ? 0 : 0.44,
                delay: reduceMotion ? 0 : 0.14,
                ease: [0.22, 1, 0.36, 1],
              }}
              className={
                zoomLevel > 1
                  ? "flex items-center justify-center min-w-full min-h-full"
                  : "h-full w-full flex items-center justify-center"
              }
              style={
                zoomLevel > 1
                  ? {
                      width: `${Math.round(zoomLevel * 100)}%`,
                      height: `${Math.round(zoomLevel * 100)}%`,
                    }
                  : undefined
              }
            >
              <img
                data-solo-artwork
                src={current.src}
                alt={current.alt}
                draggable={false}
                decoding="async"
                className="h-full w-full object-contain rounded-lg select-none"
              />
            </motion.div>
          ) : (
            <div className="w-full h-full flex items-center justify-center text-xs text-neutral-600 dark:text-[#a3a3a3]">
              {lang === "fr"
                ? "Aucune image à afficher."
                : "No image to display."}
            </div>
          )}
        </div>

        {/* Standalone full-screen prev/next side arrows (only when chrome is hidden in soloFullscreen) */}
        {soloFullscreen && images.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Image précédente"
              onMouseEnter={() => playNavHoverSound()}
              onClick={() => choose(active - 1)}
              className="absolute left-3 top-1/2 -translate-y-1/2 z-40 w-10 h-10 rounded-full bg-white/90 text-neutral-900 backdrop-blur-md shadow-lg flex items-center justify-center hover:scale-105 hover:border-neutral-900/45 active:scale-95 transition-all border border-neutral-900/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/50 dark:bg-[#141414]/85 dark:text-[#f5f5f5] dark:hover:border-white/45 dark:border-white/[0.16] dark:focus-visible:ring-white/70"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              aria-label="Image suivante"
              onMouseEnter={() => playNavHoverSound()}
              onClick={() => choose(active + 1)}
              className="absolute right-3 top-1/2 -translate-y-1/2 z-40 w-10 h-10 rounded-full bg-white/90 text-neutral-900 backdrop-blur-md shadow-lg flex items-center justify-center hover:scale-105 hover:border-neutral-900/45 active:scale-95 transition-all border border-neutral-900/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/50 dark:bg-[#141414]/85 dark:text-[#f5f5f5] dark:hover:border-white/45 dark:border-white/[0.16] dark:focus-visible:ring-white/70"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}

        {/* ProjectTooltipManager pinned to stageRef viewport */}
        <ProjectTooltipManager
          cardId={cardId}
          slideKey={`${active}-${current?.id ?? current?.title ?? "slide"}-${soloFullscreen ? "fs" : "std"}`}
          projectTitle={displayTitle}
          purpose={purpose}
          context={context}
          stageRef={stageRef}
          cursorRootRef={modalRootRef}
          allowTooltip={!current?.disableTooltip && !soloFullscreen}
          presentationOpen={presentationOpen}
          onPresentationOpenChange={setPresentationOpen}
          tourCompleted={tourCompleted}
          replayNonce={replayNonce}
          tourSteps={current?.tourSteps}
          activeTourIndex={activeTourIndex}
          onTourIndexChange={setActiveTourIndex}
          onTourComplete={() => setTourCompleted(true)}
        />
      </div>

      {/* Caption / credit bar (hidden in standalone solo fullscreen) */}
      {!soloFullscreen && (current?.credit || (images.length > 1 && current?.title)) && (
        <div
          className="flex items-center justify-between gap-2 mt-2 shrink-0 min-w-0"
          aria-live="polite"
        >
          <span className="text-[11px] sm:text-sm font-medium text-neutral-900 dark:text-[#e5e5e5] truncate min-w-0">
            {images.length > 1 ? current?.title : ""}
          </span>
          {current?.credit && (
            <span className="text-[10px] sm:text-[11px] text-neutral-600 dark:text-[#a3a3a3] whitespace-nowrap shrink-0">
              {current.credit}
            </span>
          )}
        </div>
      )}

      {/* Thumbnails Carousel Strip with Prev / Next buttons flanking Left and Right */}
      {!soloFullscreen && images.length > 1 && (
        <div className="mt-2 sm:mt-2.5 flex items-center gap-2 sm:gap-3 shrink-0">
          <CustomTooltip content="Image précédente" side="top">
            <button
              type="button"
              aria-label="Image précédente"
              onMouseEnter={() => playNavHoverSound()}
              onClick={() => choose(active - 1)}
              className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-full bg-white/90 text-neutral-900 border border-neutral-900/14 flex items-center justify-center hover:border-neutral-900/45 hover:bg-neutral-900/5 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/40 dark:bg-[#141414]/90 dark:text-[#f5f5f5] dark:border-white/[0.14] dark:hover:border-white/45 dark:hover:bg-white/10 dark:focus-visible:ring-white/60"
            >
              <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </CustomTooltip>

          <div
            className="flex-1 min-w-0 rounded-lg sm:rounded-xl border border-neutral-900/10 bg-[#f0ede6]/95 px-3 sm:px-4 py-2 flex flex-wrap items-center justify-center sm:justify-start gap-2 sm:gap-2.5 overflow-hidden dark:border-white/[0.08] dark:bg-[#0d0d0d]/90"
            role="tablist"
            aria-label="Images du projet"
            ref={tabs}
            onKeyDown={(e) => {
              let next = active;
              if (e.key === "ArrowRight") next = (active + 1) % images.length;
              else if (e.key === "ArrowLeft")
                next = (active - 1 + images.length) % images.length;
              else if (e.key === "Home") next = 0;
              else if (e.key === "End") next = images.length - 1;
              else return;
              e.preventDefault();
              choose(next);
              tabs.current
                ?.querySelectorAll<HTMLButtonElement>("button")
                [next]?.focus();
            }}
          >
            {images.map((im, i) => {
              const isSelected = active === i;
              return (
                <button
                  key={im.id || im.src || i}
                  type="button"
                  id={`${id}-tab-${i}`}
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={`${id}-panel`}
                  aria-label={im.title}
                  tabIndex={isSelected ? 0 : -1}
                  onMouseEnter={() => playNavHoverSound()}
                  onClick={() => choose(i)}
                  className={`relative shrink-0 w-[clamp(52px,10vw,80px)] aspect-[3/2] rounded-md sm:rounded-lg overflow-hidden transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/60 dark:focus-visible:ring-white/70 ${
                    isSelected
                      ? "ring-2 ring-neutral-900/80 ring-offset-2 ring-offset-[#faf9f5] opacity-100 shadow-md dark:ring-white/80 dark:ring-offset-[#0a0a0a]"
                      : "opacity-60 hover:opacity-95 border border-neutral-900/15 dark:opacity-55 dark:hover:opacity-90 dark:border-white/[0.1]"
                  }`}
                >
                  {im.kind === "board" && im.boardTiles ? (
                    <div className="grid h-full w-full grid-cols-2 grid-rows-2 gap-px bg-neutral-200 dark:bg-[#141414]">
                      {im.boardTiles.slice(0, 4).map((tile) => (
                        <img
                          key={tile.id}
                          src={tile.src}
                          alt=""
                          draggable={false}
                          className="h-full w-full object-cover"
                        />
                      ))}
                    </div>
                  ) : im.kind === "description" ? (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-0.5 bg-neutral-100 text-neutral-900 dark:bg-[#141414] dark:text-[#e5e5e5]">
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="text-[8px] font-medium tracking-wider uppercase text-neutral-600 dark:text-[#a3a3a3]">
                        Notes
                      </span>
                    </div>
                  ) : (
                    <img
                      src={im.src}
                      alt=""
                      draggable={false}
                      className="w-full h-full object-cover"
                    />
                  )}
                  <span className="absolute bottom-1 left-1.5 text-[9px] font-mono font-semibold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </button>
              );
            })}
          </div>

          <CustomTooltip content="Image suivante" side="top">
            <button
              type="button"
              aria-label="Image suivante"
              onMouseEnter={() => playNavHoverSound()}
              onClick={() => choose(active + 1)}
              className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-full bg-white/90 text-neutral-900 border border-neutral-900/14 flex items-center justify-center hover:border-neutral-900/45 hover:bg-neutral-900/5 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/40 dark:bg-[#141414]/90 dark:text-[#f5f5f5] dark:border-white/[0.14] dark:hover:border-white/45 dark:hover:bg-white/10 dark:focus-visible:ring-white/60"
            >
              <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </CustomTooltip>
        </div>
      )}
    </section>
  );
}
