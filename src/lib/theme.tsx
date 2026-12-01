import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { playNavClickSound, playNavHoverSound } from "./gallery-audio";
import { useLanguage } from "./i18n";
import { cn } from "./utils";

export type ThemeMode = "dark" | "light";

const STORAGE_KEY = "mln-portfolio-theme";

type ThemeContextValue = {
  theme: ThemeMode;
  isDark: boolean;
  setTheme: (next: ThemeMode) => void;
  toggleTheme: () => void;
};

const ThemeContext = React.createContext<ThemeContextValue | undefined>(
  undefined,
);

function applyThemeToDom(mode: ThemeMode) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (mode === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }
  root.style.colorScheme = mode;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = React.useState<ThemeMode>(() => {
    if (typeof window === "undefined") return "dark";
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      return saved === "light" ? "light" : "dark";
    } catch {
      return "dark";
    }
  });

  React.useLayoutEffect(() => {
    applyThemeToDom(theme);
  }, [theme]);

  const setTheme = React.useCallback((next: ThemeMode) => {
    setThemeState(next);
    applyThemeToDom(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage failures
    }
  }, []);

  const toggleTheme = React.useCallback(() => {
    setThemeState((prev) => {
      const next: ThemeMode = prev === "dark" ? "light" : "dark";
      applyThemeToDom(next);
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage failures
      }
      return next;
    });
  }, []);

  const value = React.useMemo<ThemeContextValue>(
    () => ({
      theme,
      isDark: theme === "dark",
      setTheme,
      toggleTheme,
    }),
    [theme, setTheme, toggleTheme],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = React.useContext(ThemeContext);
  if (!ctx) {
    return {
      theme: "dark",
      isDark: true,
      setTheme: () => {},
      toggleTheme: () => {},
    };
  }
  return ctx;
}

type ThemeSwitcherProps = {
  compact?: boolean;
  className?: string;
};

export function ThemeSwitcher({
  compact = false,
  className,
}: ThemeSwitcherProps) {
  const { theme, setTheme } = useTheme();
  const { lang } = useLanguage();

  return (
    <div
      role="group"
      aria-label={lang === "fr" ? "Mode d'affichage" : "Color theme"}
      className={cn(
        "pointer-events-auto inline-flex items-center rounded-xl border border-neutral-900/[0.12] bg-white/85 p-0.5 backdrop-blur-xl shadow-[0_8px_22px_rgba(0,0,0,0.08)] dark:border-white/[0.14] dark:bg-black/75 dark:shadow-[0_10px_28px_rgba(0,0,0,0.72)]",
        compact ? "gap-0.5" : "gap-1",
        className,
      )}
    >
      {(["dark", "light"] as const).map((mode) => {
        const active = theme === mode;
        const label =
          mode === "dark"
            ? lang === "fr"
              ? "Mode sombre"
              : "Dark mode"
            : lang === "fr"
              ? "Mode clair"
              : "Light mode";

        return (
          <button
            key={mode}
            type="button"
            onMouseEnter={() => playNavHoverSound()}
            onClick={() => {
              if (theme !== mode) {
                playNavClickSound();
                setTheme(mode);
              }
            }}
            aria-pressed={active}
            aria-label={label}
            title={label}
            className={cn(
              "inline-flex items-center justify-center rounded-[9px] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8660]",
              compact ? "h-[30px] w-[30px]" : "h-[34px] w-[34px]",
              active
                ? "bg-[#FF8660] text-black shadow-[0_0_12px_rgba(255,134,96,0.45)]"
                : "text-neutral-600 hover:bg-neutral-900/[0.06] hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-white/[0.06] dark:hover:text-white",
            )}
          >
            {mode === "dark" ? (
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Sun className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        );
      })}
    </div>
  );
}
