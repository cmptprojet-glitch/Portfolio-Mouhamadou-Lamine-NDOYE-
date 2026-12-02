"use client";

import React, { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, Download, RotateCcw, X, ZoomIn, ZoomOut } from "lucide-react";
import { playFileTick, playFolderSound } from "../../lib/gallery-audio";
import { useLanguage } from "../../lib/i18n";
import { useTheme } from "../../lib/theme";
import { cn } from "../../lib/utils";

const themes = {
  black: {
    backFill: "#141416",
    backInsetColor: "0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.37 0",
    backInsetShadow:
      "0 24px 44px -12px rgba(23, 20, 14, 0.42), 0 10px 20px -6px rgba(23, 20, 14, 0.24), inset 0 1px 2px rgba(255,255,255,0.42), inset 0 -2px 8px rgba(0,0,0,0.45)",
    flapFill: "#292929",
    flapFillOpacity: 0.34,
    flapStroke: "#979797",
    flapInsetColor: "0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.08 0",
    cardFill: "#F1F1F1",
    cardStroke: "#E0E0E0",
    cardLineFill: "#D4D4D4",
    cardInsetColor: "0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1 0",
  },
  white: {
    backFill: "#ffffff",
    backInsetColor: "0 0 0 0 0.7 0 0 0 0 0.7 0 0 0 0 0.7 0 0 0 0.25 0",
    backInsetShadow:
      "0 0 28px -4px rgba(255, 134, 96, 0.38), inset 0 0 6px 2px rgba(255, 255, 255, 0.65)",
    flapFill: "#ffffff",
    flapFillOpacity: 0.72,
    flapStroke: "rgba(255, 134, 96, 0.72)",
    flapInsetColor: "0 0 0 0 0.6 0 0 0 0 0.6 0 0 0 0 0.6 0 0 0 0.12 0",
    cardFill: "#ffffff",
    cardStroke: "#e5e5e5",
    cardLineFill: "#d4d4d4",
    cardInsetColor: "0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.15 0",
  },
  blue: {
    backFill: "#50B1FD",
    backInsetColor: "0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.35 0",
    backInsetShadow: "inset 0 0 6px 2px rgba(255,255,255,0.35)",
    flapFill: "#3a9ae8",
    flapFillOpacity: 0.45,
    flapStroke: "#7ec8ff",
    flapInsetColor: "0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.12 0",
    cardFill: "#F1F1F1",
    cardStroke: "#E0E0E0",
    cardLineFill: "#D4D4D4",
    cardInsetColor: "0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1 0",
  },
} as const;

const sizeScales = {
  sm: 0.65,
  md: 1,
  lg: 1.35,
} as const;

type FolderDocument = {
  id: string;
  titleFr: string;
  titleEn: string;
  issuer: string;
  validity: string;
  imageSrc: string;
};

const ASSET_BASE = import.meta.env.BASE_URL || "./";

const FOLDER_DOCUMENTS: readonly FolderDocument[] = [
  {
    id: "social-media-marketing",
    titleFr: "Marketing des Réseaux Sociaux",
    titleEn: "Social Media Marketing",
    issuer: "HubSpot Academy",
    validity: "Sept. 2026 – Oct. 2028",
    imageSrc: `${ASSET_BASE}assets/aistudio/certification_content_marketing_d2bf80a5.png`,
  },
  {
    id: "digital-marketing",
    titleFr: "Marketing Digital",
    titleEn: "Digital Marketing",
    issuer: "HubSpot Academy",
    validity: "Sept. 2026 – Oct. 2028",
    imageSrc: `${ASSET_BASE}assets/aistudio/certification_marketing_digital_e832169f.png`,
  },
];

type FolderComponentProps = Omit<React.ComponentProps<"div">, "color"> & {
  color?: "black" | "white" | "blue";
  size?: "sm" | "md" | "lg";
  label?: string;
};

const BASE_WIDTH = 321;
const BASE_HEIGHT = 270;

const FLAP_PATH =
  "M0 25C0 11.1929 11.1929 0 25 0H136.084C143.044 0 149.689 2.90139 154.42 8.00608L178.08 33.5343C182.811 38.639 189.456 41.5404 196.416 41.5404H296C309.807 41.5404 321 52.7333 321 66.5404V216C321 229.807 309.807 241 296 241H25C11.1929 241 0 229.807 0 216V25Z";

const FolderComponent = ({
  color = "black",
  size = "md",
  label,
  className,
  ...props
}: FolderComponentProps) => {
  const { lang } = useLanguage();
  const { isDark } = useTheme();
  const resolvedLabel =
    label ?? (lang === "fr" ? "Mes certifications" : "My certifications");
  const baseTheme = themes[color] ?? themes.black;
  const theme =
    color === "white" && !isDark
      ? {
          ...baseTheme,
          backInsetShadow:
            "0 0 34px -8px rgba(234, 88, 12, 0.22), 0 22px 46px -14px rgba(23, 20, 14, 0.18), inset 0 1px 2px rgba(255, 255, 255, 0.95)",
          flapFillOpacity: 0.86,
          flapStroke: "#ea580c",
        }
      : color === "white" && isDark
        ? {
            ...baseTheme,
            backInsetShadow:
              "0 0 0 3px rgba(255, 134, 96, 0.14), 0 0 28px -6px rgba(255, 134, 96, 0.34), inset 0 0 6px 2px rgba(255, 255, 255, 0.65)",
            flapFillOpacity: 0.76,
            flapStroke: "rgba(255, 134, 96, 0.56)",
          }
        : baseTheme;
  const scale = sizeScales[size];
  const [isHovered, setIsHovered] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [carouselDirection, setCarouselDirection] = useState<1 | -1>(1);
  const [zoomLevel, setZoomLevel] = useState(1);
  const rawUid = useId();
  const uid = rawUid.replace(/:/g, "");
  const flapFilterId = `filter0_i_flap_${uid}`;
  const formattedCount = String(FOLDER_DOCUMENTS.length).padStart(2, "0");
  const activeDocument =
    activeIndex !== null ? FOLDER_DOCUMENTS[activeIndex] ?? null : null;

  useEffect(() => {
    setZoomLevel(1);
  }, [activeIndex]);

  const goToPrevious = React.useCallback(() => {
    playFileTick();
    setZoomLevel(1);
    setCarouselDirection(-1);
    setActiveIndex((prev) =>
      prev === null
        ? 0
        : (prev - 1 + FOLDER_DOCUMENTS.length) % FOLDER_DOCUMENTS.length,
    );
  }, []);

  const goToNext = React.useCallback(() => {
    playFileTick();
    setZoomLevel(1);
    setCarouselDirection(1);
    setActiveIndex((prev) =>
      prev === null ? 0 : (prev + 1) % FOLDER_DOCUMENTS.length,
    );
  }, []);

  useEffect(() => {
    if (activeIndex === null) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActiveIndex(null);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        goToPrevious();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        goToNext();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeIndex, goToNext, goToPrevious]);

  const handleToggle = () => {
    const nextOpen = !isOpen;
    setIsOpen(nextOpen);
    playFolderSound(nextOpen ? "open" : "close");
  };

  const handleMouseLeave = () => {
    if (activeIndex !== null) {
      return;
    }
    setIsHovered(false);
    if (isOpen) {
      setIsOpen(false);
      playFolderSound("close");
    }
  };

  return (
    <div
      data-slot="folder"
      className={cn(
        "relative w-full h-full flex flex-col items-center justify-center",
        className,
      )}
      {...props}
    >
      <div
        role="button"
        tabIndex={0}
        aria-expanded={isOpen}
        aria-label={
          isOpen
            ? lang === "fr"
              ? "Fermer le dossier"
              : "Close folder"
            : lang === "fr"
              ? "Ouvrir le dossier"
              : "Open folder"
        }
        className="relative cursor-pointer select-none focus:outline-none"
        style={{
          width: BASE_WIDTH * scale,
          height: BASE_HEIGHT * scale,
          touchAction: "manipulation",
          WebkitTapHighlightColor: "transparent",
        }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={handleMouseLeave}
        onClick={handleToggle}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            handleToggle();
          }
        }}
      >
        <div
          className="absolute top-1/2 left-1/2"
          style={{
            width: BASE_WIDTH,
            height: BASE_HEIGHT,
            transform: `translate(-50%, -50%) scale(${scale})`,
            perspective: 800 * scale,
          }}
        >
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
            <div
              style={{
                width: BASE_WIDTH,
                height: BASE_HEIGHT,
                borderRadius: 25,
                backgroundColor: theme.backFill,
                border:
                  color === "white"
                    ? isDark
                      ? "1.5px solid rgba(255, 134, 96, 0.56)"
                      : "1.5px solid #ea580c"
                    : "1px solid rgba(255, 255, 255, 0.14)",
                boxShadow: theme.backInsetShadow,
              }}
            />
          </div>

          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center">
            <motion.div
              className="absolute"
              animate={{
                y: isOpen ? -158 : isHovered ? -34 : -14,
                x: isOpen ? 56 : 26,
                rotate: isOpen ? 12 : isHovered ? 10 : 7,
              }}
              whileHover={isOpen ? { y: -172, scale: 1.04 } : undefined}
              transition={{
                type: "spring",
                stiffness: 120,
                damping: 13,
                delay: isOpen ? 0.08 : isHovered ? 0.08 : 0,
              }}
            >
              <DocumentCard
                doc={FOLDER_DOCUMENTS[1]}
                theme={theme}
                isOpen={isOpen}
                onPreview={() => {
                  playFileTick();
                  setCarouselDirection(1);
                  setActiveIndex(1);
                }}
              />
            </motion.div>

            <motion.div
              className="absolute"
              animate={{
                y: isOpen ? -164 : isHovered ? -42 : -20,
                x: isOpen ? -56 : -26,
                rotate: isOpen ? -12 : isHovered ? -9 : -6,
              }}
              whileHover={isOpen ? { y: -178, scale: 1.04 } : undefined}
              transition={{
                type: "spring",
                stiffness: 120,
                damping: 13,
                delay: 0,
              }}
            >
              <DocumentCard
                doc={FOLDER_DOCUMENTS[0]}
                theme={theme}
                isOpen={isOpen}
                onPreview={() => {
                  playFileTick();
                  setCarouselDirection(1);
                  setActiveIndex(0);
                }}
              />
            </motion.div>
          </div>

          <motion.div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 mt-4 pointer-events-none"
            style={{
              transformOrigin: "bottom center",
              transformStyle: "preserve-3d",
              width: 321,
              height: 241,
            }}
            animate={{ rotateX: isOpen ? -55 : isHovered ? -45 : -15 }}
            transition={{ type: "spring", stiffness: 120, damping: 14 }}
          >
            <div
              className="absolute inset-0"
              style={{
                backdropFilter: "blur(3px)",
                WebkitBackdropFilter: "blur(3px)",
                clipPath: `path('${FLAP_PATH}')`,
                WebkitClipPath: `path('${FLAP_PATH}')`,
                transform: "translateZ(0)",
                backfaceVisibility: "hidden",
                WebkitBackfaceVisibility: "hidden",
                willChange: "transform",
              }}
            />
            <svg
              className="absolute inset-0"
              style={
                color === "black"
                  ? { filter: "drop-shadow(0 8px 16px rgba(23, 20, 14, 0.26))" }
                  : color === "white" && !isDark
                    ? { filter: "drop-shadow(0 8px 16px rgba(23, 20, 14, 0.14))" }
                    : undefined
              }
              width="321"
              height="241"
              viewBox="0 0 321 241"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <g filter={`url(#${flapFilterId})`}>
                <path
                  d={FLAP_PATH}
                  fill={theme.flapFill}
                  fillOpacity={theme.flapFillOpacity}
                />
                <path
                  d="M25 0.5H136.084C142.905 0.5 149.417 3.3431 154.054 8.3457L177.713 33.874C182.539 39.0808 189.317 42.04 196.416 42.04H296C309.531 42.04 320.5 53.0092 320.5 66.54V216C320.5 229.531 309.531 240.5 296 240.5H25C11.469 240.5 0.5 229.531 0.5 216V25C0.5 11.469 11.469 0.5 25 0.5Z"
                  stroke={theme.flapStroke}
                />
              </g>
              <defs>
                <filter
                  id={flapFilterId}
                  x="-25.4"
                  y="-25.4"
                  width="371.8"
                  height="291.8"
                  filterUnits="userSpaceOnUse"
                  colorInterpolationFilters="sRGB"
                >
                  <feFlood floodOpacity="0" result="BackgroundImageFix" />
                  <feBlend
                    mode="normal"
                    in="SourceGraphic"
                    in2="BackgroundImageFix"
                    result="shape"
                  />
                  <feColorMatrix
                    in="SourceAlpha"
                    type="matrix"
                    values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
                    result="hardAlpha"
                  />
                  <feOffset />
                  <feGaussianBlur stdDeviation="2.65" />
                  <feComposite
                    in2="hardAlpha"
                    operator="arithmetic"
                    k2="-1"
                    k3="1"
                  />
                  <feColorMatrix type="matrix" values={theme.flapInsetColor} />
                  <feBlend
                    mode="normal"
                    in2="shape"
                    result="effect1_innerShadow_171_13"
                  />
                </filter>
              </defs>
            </svg>
          </motion.div>

          <motion.div
            initial={false}
            animate={{
              scale: isOpen ? 1 : 0,
              opacity: isOpen ? 1 : 0,
              y: isOpen ? 0 : 20,
            }}
            whileHover={isOpen ? { scale: 1.08, y: -4 } : undefined}
            transition={{
              type: "spring",
              stiffness: 260,
              damping: 20,
              delay: isOpen ? 0.16 : 0,
            }}
            onClick={(event) => {
              if (!isOpen) {
                return;
              }
              event.stopPropagation();
              playFileTick();
            }}
            title={`${FOLDER_DOCUMENTS.length} ${lang === "fr" ? "fichiers" : "files"}`}
            style={{
              pointerEvents: isOpen ? "auto" : "none",
              boxShadow:
                "0 8px 20px rgba(0, 0, 0, 0.24), 0 0 14px rgba(255, 134, 96, 0.25)",
            }}
            className="absolute -top-2 -right-12 z-30 flex cursor-help items-center gap-2 rounded-full border border-[#ea580c] bg-white px-2.5 py-1 transition-colors dark:border-[#FF8660]/60"
          >
            <span className="font-sans text-[8px] font-extrabold uppercase tracking-wide text-black">
              {lang === "fr" ? "Fichiers" : "Files"}
            </span>
            <span className="font-sans text-[12px] font-black leading-none text-black">
              {formattedCount}
            </span>
          </motion.div>
        </div>
      </div>

      {resolvedLabel && (
        <span className="mt-3.5 text-center text-xs font-semibold tracking-[0.04em] text-neutral-900 light-depth-text dark:font-medium dark:text-neutral-300/90 sm:text-sm">
          {resolvedLabel}
        </span>
      )}

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {activeDocument && activeIndex !== null && (
              <motion.div
                key="certification-preview-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={() => setActiveIndex(null)}
                className="fixed inset-0 z-[200] flex items-center justify-center bg-neutral-950/60 p-4 backdrop-blur-md dark:bg-black/80 sm:p-8"
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.94, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 8 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  onClick={(event) => event.stopPropagation()}
                  className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-neutral-900/15 bg-[#faf9f5]/95 p-3 shadow-2xl dark:border-white/15 dark:bg-neutral-950/95 sm:p-5"
                >
                  <div className="mb-3 flex items-center justify-between gap-4 px-1">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-neutral-900 dark:text-white sm:text-base">
                        {lang === "fr"
                          ? activeDocument.titleFr
                          : activeDocument.titleEn}
                      </h3>
                      <p className="text-xs text-neutral-600 dark:text-neutral-400">
                        {activeDocument.issuer} • {activeDocument.validity}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                      <button
                        type="button"
                        onClick={() => setZoomLevel((z) => Math.max(1, +(z - 0.5).toFixed(2)))}
                        disabled={zoomLevel <= 1}
                        title={lang === "fr" ? "Dézoomer" : "Zoom out"}
                        aria-label={lang === "fr" ? "Dézoomer" : "Zoom out"}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-900/15 bg-neutral-900/5 text-neutral-700 transition-colors hover:bg-neutral-900/10 hover:text-neutral-950 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/15 dark:bg-white/5 dark:text-neutral-300 dark:hover:bg-white/15 dark:hover:text-white"
                      >
                        <ZoomOut className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setZoomLevel((z) => Math.min(3, +(z + 0.5).toFixed(2)))}
                        disabled={zoomLevel >= 3}
                        title={lang === "fr" ? "Zoomer" : "Zoom in"}
                        aria-label={lang === "fr" ? "Zoomer" : "Zoom in"}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-900/15 bg-neutral-900/5 text-neutral-700 transition-colors hover:bg-neutral-900/10 hover:text-neutral-950 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/15 dark:bg-white/5 dark:text-neutral-300 dark:hover:bg-white/15 dark:hover:text-white"
                      >
                        <ZoomIn className="h-4 w-4" />
                      </button>
                      {zoomLevel > 1 && (
                        <button
                          type="button"
                          onClick={() => setZoomLevel(1)}
                          title={lang === "fr" ? "Réinitialiser le zoom" : "Reset zoom"}
                          aria-label={lang === "fr" ? "Réinitialiser le zoom" : "Reset zoom"}
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-900/15 bg-neutral-900/5 text-neutral-700 transition-colors hover:bg-neutral-900/10 hover:text-neutral-950 dark:border-white/15 dark:bg-white/5 dark:text-neutral-300 dark:hover:bg-white/15 dark:hover:text-white"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <a
                        href={activeDocument.imageSrc}
                        download={`${activeDocument.id}.png`}
                        onClick={() => playFileTick()}
                        title={
                          lang === "fr"
                            ? "Télécharger la certification"
                            : "Download certification"
                        }
                        aria-label={`${lang === "fr" ? "Télécharger" : "Download"} ${lang === "fr" ? activeDocument.titleFr : activeDocument.titleEn}`}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-900/15 bg-neutral-900/5 text-neutral-700 transition-colors hover:bg-neutral-900/10 hover:text-neutral-950 dark:border-white/15 dark:bg-white/5 dark:text-neutral-300 dark:hover:bg-white/15 dark:hover:text-white"
                      >
                        <Download className="h-4 w-4" />
                      </a>
                      <button
                        type="button"
                        onClick={() => setActiveIndex(null)}
                        title={lang === "fr" ? "Fermer" : "Close"}
                        aria-label={
                          lang === "fr"
                            ? "Fermer l'aperçu du certificat"
                            : "Close certificate preview"
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-900/15 bg-neutral-900/5 text-neutral-700 transition-colors hover:bg-neutral-900/10 hover:text-neutral-950 dark:border-white/15 dark:bg-white/5 dark:text-neutral-300 dark:hover:bg-white/15 dark:hover:text-white"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="relative overflow-hidden rounded-xl border border-neutral-900/10 bg-white dark:border-white/10 dark:bg-neutral-900">
                    <div
                      className={cn(
                        "max-h-[72vh] w-full",
                        zoomLevel > 1 ? "overflow-auto" : "overflow-hidden",
                      )}
                    >
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.img
                          key={activeDocument.id}
                          src={activeDocument.imageSrc}
                          alt={
                            lang === "fr"
                              ? activeDocument.titleFr
                              : activeDocument.titleEn
                          }
                          initial={{ opacity: 0, x: carouselDirection * 28 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: carouselDirection * -28 }}
                          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                          onClick={() =>
                            setZoomLevel((z) => (z > 1 ? 1 : 2))
                          }
                          style={{
                            width: `${zoomLevel * 100}%`,
                            maxWidth: "none",
                          }}
                          className={cn(
                            "mx-auto block h-auto max-h-[72vh] object-contain select-none transition-[width] duration-200",
                            zoomLevel > 1 ? "max-h-none cursor-zoom-out" : "w-full cursor-zoom-in",
                          )}
                        />
                      </AnimatePresence>
                    </div>

                    {FOLDER_DOCUMENTS.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={goToPrevious}
                          aria-label={
                            lang === "fr"
                              ? "Certification précédente"
                              : "Previous certification"
                          }
                          className="absolute top-1/2 left-2.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/65 text-white backdrop-blur-md transition-all hover:scale-105 hover:bg-black/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:left-3.5 sm:h-10 sm:w-10"
                        >
                          <ChevronLeft className="h-5 w-5" />
                        </button>
                        <button
                          type="button"
                          onClick={goToNext}
                          aria-label={
                            lang === "fr"
                              ? "Certification suivante"
                              : "Next certification"
                          }
                          className="absolute top-1/2 right-2.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/65 text-white backdrop-blur-md transition-all hover:scale-105 hover:bg-black/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:right-3.5 sm:h-10 sm:w-10"
                        >
                          <ChevronRight className="h-5 w-5" />
                        </button>
                      </>
                    )}
                  </div>

                  {FOLDER_DOCUMENTS.length > 1 && (
                    <div className="mt-3 flex items-center justify-center gap-2">
                      {FOLDER_DOCUMENTS.map((doc, idx) => (
                        <button
                          key={doc.id}
                          type="button"
                          onClick={() => {
                            if (idx === activeIndex) return;
                            playFileTick();
                            setCarouselDirection(idx > activeIndex ? 1 : -1);
                            setActiveIndex(idx);
                          }}
                          aria-label={`${lang === "fr" ? "Afficher" : "Show"} ${lang === "fr" ? doc.titleFr : doc.titleEn}`}
                          className={cn(
                            "h-1.5 rounded-full transition-all",
                            idx === activeIndex
                              ? "w-5 bg-neutral-900 dark:bg-white"
                              : "w-1.5 bg-neutral-900/25 hover:bg-neutral-900/55 dark:bg-white/30 dark:hover:bg-white/60",
                          )}
                        />
                      ))}
                    </div>
                  )}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </div>
  );
};

export default FolderComponent;

export { FolderComponent as Folder, FolderComponent as FolderCard };
export type { FolderComponentProps };

type Theme = {
  backFill: string;
  backInsetColor: string;
  backInsetShadow: string;
  flapFill: string;
  flapFillOpacity: number;
  flapStroke: string;
  flapInsetColor: string;
  cardFill: string;
  cardStroke: string;
  cardLineFill: string;
  cardInsetColor: string;
};

const DocumentCard = ({
  doc,
  theme,
  isOpen,
  onPreview,
}: {
  doc: FolderDocument;
  theme: Theme;
  isOpen: boolean;
  onPreview: () => void;
}) => {
  const { lang } = useLanguage();
  const docTitle = lang === "fr" ? doc.titleFr : doc.titleEn;
  return (
    <div
      data-slot="folder-card"
      role={isOpen ? "button" : undefined}
      tabIndex={isOpen ? 0 : -1}
      aria-label={isOpen ? `${lang === "fr" ? "Afficher" : "Show"} ${docTitle}` : undefined}
      onClick={(event) => {
        if (!isOpen) {
          return;
        }
        event.stopPropagation();
        onPreview();
      }}
      onKeyDown={(event) => {
        if (!isOpen) {
          return;
        }
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          event.stopPropagation();
          onPreview();
        }
      }}
      style={{
        backgroundColor: theme.cardFill,
        borderColor: theme.cardStroke,
        boxShadow:
          "inset 3px 5px 6px rgba(255,255,255,0.12), 0 10px 24px rgba(0,0,0,0.35)",
      }}
      className={cn(
        "group relative flex h-[214px] w-[164px] flex-col justify-between overflow-hidden rounded-[20px] border p-2.5 transition-shadow",
        isOpen ? "cursor-zoom-in hover:shadow-xl" : "pointer-events-none",
      )}
    >
      <div className="relative flex h-[126px] w-full items-center justify-center overflow-hidden rounded-[12px] bg-white p-1.5 shadow-sm">
        <img
          src={doc.imageSrc}
          alt={docTitle}
          draggable={false}
          className="h-full w-full object-contain"
        />
        {isOpen && (
          <div className="absolute right-1.5 bottom-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/75 text-white opacity-90 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
            <ZoomIn className="h-3 w-3" />
          </div>
        )}
      </div>

      <div className="flex flex-col gap-1 px-1 pb-0.5">
        <p className="line-clamp-2 text-[10px] font-semibold leading-tight text-neutral-900">
          {docTitle}
        </p>
        <div className="flex items-center justify-between text-[8px] font-medium text-neutral-600">
          <span>{doc.issuer}</span>
          <span>PNG</span>
        </div>
      </div>
    </div>
  );
};
