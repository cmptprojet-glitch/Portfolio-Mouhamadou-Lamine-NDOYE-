import * as React from "react";
import { playNavClickSound, playNavHoverSound } from "./gallery-audio";
import { cn } from "./utils";

export type Language = "fr" | "en";

const STORAGE_KEY = "mln-portfolio-lang";

type LanguageContextValue = {
  lang: Language;
  setLang: (next: Language) => void;
  toggleLang: () => void;
};

const LanguageContext = React.createContext<LanguageContextValue | undefined>(
  undefined,
);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = React.useState<Language>(() => {
    if (typeof window === "undefined") return "fr";
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      return saved === "en" ? "en" : "fr";
    } catch {
      return "fr";
    }
  });

  const setLang = React.useCallback((next: Language) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage failures in private browsing
    }
  }, []);

  const toggleLang = React.useCallback(() => {
    setLangState((prev) => {
      const next: Language = prev === "fr" ? "en" : "fr";
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage failures
      }
      return next;
    });
  }, []);

  React.useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = React.useMemo(
    () => ({ lang, setLang, toggleLang }),
    [lang, setLang, toggleLang],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = React.useContext(LanguageContext);
  if (!ctx) {
    return {
      lang: "fr",
      setLang: () => {},
      toggleLang: () => {},
    };
  }
  return ctx;
}

type LanguageSwitcherProps = {
  compact?: boolean;
  className?: string;
};

export function LanguageSwitcher({
  compact = false,
  className,
}: LanguageSwitcherProps) {
  const { lang, setLang } = useLanguage();

  return (
    <div
      role="group"
      aria-label={lang === "fr" ? "Choix de la langue" : "Language selector"}
      className={cn(
        "pointer-events-auto inline-flex items-center rounded-xl border border-white/[0.14] bg-black/75 p-0.5 backdrop-blur-xl shadow-[0_10px_28px_rgba(0,0,0,0.72)]",
        compact ? "gap-0.5" : "gap-1",
        className,
      )}
    >
      {(["fr", "en"] as const).map((code) => {
        const active = lang === code;
        return (
          <button
            key={code}
            type="button"
            onMouseEnter={() => playNavHoverSound()}
            onClick={() => {
              if (lang !== code) {
                playNavClickSound();
                setLang(code);
              }
            }}
            aria-pressed={active}
            aria-label={code === "fr" ? "Français" : "English"}
            className={cn(
              "rounded-[9px] font-bold uppercase tracking-[0.1em] whitespace-nowrap shrink-0 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8660]",
              compact
                ? "min-h-[30px] px-2.5 py-1 text-[10px]"
                : "min-h-[34px] px-3 py-1 text-[11px]",
              active
                ? "bg-[#FF8660] text-black shadow-[0_0_14px_rgba(255,134,96,0.45)]"
                : "text-neutral-400 hover:bg-white/[0.06] hover:text-white",
            )}
          >
            {code.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
}
