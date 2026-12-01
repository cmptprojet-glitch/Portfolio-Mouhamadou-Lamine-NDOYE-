import * as React from "react";
import { playNavClickSound, playNavHoverSound } from "./gallery-audio";
import { useLanguage } from "./i18n";
import { cn } from "./utils";

export type TextScaleLevel = "normal" | "large";

const STORAGE_KEY = "mln-portfolio-text-scale";

const SCALE_FACTORS: Record<TextScaleLevel, number> = {
  normal: 1,
  large: 1.15,
};

type TextScaleContextValue = {
  level: TextScaleLevel;
  factor: number;
  setLevel: (next: TextScaleLevel) => void;
};

const TextScaleContext = React.createContext<TextScaleContextValue | undefined>(
  undefined,
);

export function TextScaleProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [level, setLevelState] = React.useState<TextScaleLevel>(() => {
    if (typeof window === "undefined") return "normal";
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "large" || saved === "xlarge") {
        return "large";
      }
      if (saved === "normal") {
        return "normal";
      }
    } catch {
      // Ignore storage errors
    }
    return "normal";
  });

  const setLevel = React.useCallback((next: TextScaleLevel) => {
    setLevelState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const value = React.useMemo<TextScaleContextValue>(
    () => ({
      level,
      factor: SCALE_FACTORS[level],
      setLevel,
    }),
    [level, setLevel],
  );

  return (
    <TextScaleContext.Provider value={value}>
      {children}
    </TextScaleContext.Provider>
  );
}

export function useTextScale(): TextScaleContextValue {
  const ctx = React.useContext(TextScaleContext);
  if (!ctx) {
    return {
      level: "normal",
      factor: 1,
      setLevel: () => {},
    };
  }
  return ctx;
}

const LEVELS: readonly {
  id: TextScaleLevel;
  chip: string;
  fr: string;
  en: string;
}[] = [
  { id: "normal", chip: "A", fr: "Taille standard", en: "Standard text" },
  { id: "large", chip: "A+", fr: "Texte agrandi (+15%)", en: "Large text (+15%)" },
];

type TextScaleControlProps = {
  compact?: boolean;
  className?: string;
};

export function TextScaleControl({
  compact = false,
  className,
}: TextScaleControlProps) {
  const { level, setLevel } = useTextScale();
  const { lang } = useLanguage();

  return (
    <div
      role="group"
      aria-label={
        lang === "fr" ? "Taille du texte pour la lecture" : "Reading text size"
      }
      className={cn(
        "pointer-events-auto inline-flex items-center rounded-xl border border-neutral-900/[0.16] bg-white/88 p-0.5 backdrop-blur-xl shadow-[0_8px_22px_rgba(0,0,0,0.09)] dark:border-white/[0.14] dark:bg-black/75 dark:shadow-[0_10px_28px_rgba(0,0,0,0.72)]",
        compact ? "gap-0.5" : "gap-1",
        className,
      )}
    >
      {LEVELS.map((entry) => {
        const active = level === entry.id;
        const label = lang === "fr" ? entry.fr : entry.en;
        return (
          <button
            key={entry.id}
            type="button"
            onMouseEnter={() => playNavHoverSound()}
            onClick={() => {
              if (level !== entry.id) {
                playNavClickSound();
                setLevel(entry.id);
              }
            }}
            aria-pressed={active}
            aria-label={label}
            title={label}
            className={cn(
              "inline-flex items-center justify-center rounded-[9px] font-bold tracking-tight transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8660]",
              compact
                ? "h-[28px] px-2 text-[11px]"
                : "h-[34px] px-2.5 text-xs",
              active
                ? "bg-[#ea580c] text-white shadow-[0_0_12px_rgba(234,88,12,0.35)] dark:bg-[#FF8660] dark:text-black dark:shadow-[0_0_12px_rgba(255,134,96,0.45)]"
                : "text-neutral-700 hover:bg-neutral-900/[0.07] hover:text-neutral-950 dark:text-neutral-300 dark:hover:bg-white/[0.08] dark:hover:text-white",
            )}
          >
            {entry.chip}
          </button>
        );
      })}
    </div>
  );
}
