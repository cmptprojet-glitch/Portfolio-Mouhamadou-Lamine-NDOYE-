import * as React from "react";
import { Menu, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { playNavClickSound, playNavHoverSound } from "../../lib/gallery-audio";
import { cn } from "../../lib/utils";

const NAV_ITEMS = [
  { id: "qui-suis-je", label: "À propos", href: "#qui-suis-je" },
  { id: "projets", label: "Les projets", href: "#projets" },
  { id: "contact", label: "Les contacts", href: "#contact" },
] as const;

const MOBILE_DRAWER_ITEMS = [
  { id: "", label: "Accueil", href: "#" },
  ...NAV_ITEMS,
] as const;

type TopNavProps = {
  activeId?: string;
  onNavigate?: (id: string) => void;
  visible?: boolean;
};

export function TopNav({
  activeId: controlledActiveId,
  onNavigate,
  visible = true,
}: TopNavProps) {
  const reduceMotion = Boolean(useReducedMotion());
  const [internalActiveId, setInternalActiveId] = React.useState<string>(() => {
    if (typeof window === "undefined") return "";
    return window.location.hash.replace("#", "");
  });
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const menuButtonRef = React.useRef<HTMLButtonElement>(null);
  const closeButtonRef = React.useRef<HTMLButtonElement>(null);

  const activeId = controlledActiveId ?? internalActiveId;

  React.useEffect(() => {
    const syncFromHash = () => {
      setInternalActiveId(window.location.hash.replace("#", ""));
      setMobileMenuOpen(false);
    };
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, []);

  React.useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    const handleResize = () => {
      if (window.innerWidth >= 640) {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleResize);

    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 50);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleResize);
      window.clearTimeout(focusTimer);
    };
  }, [mobileMenuOpen]);

  const closeMobileMenu = () => {
    playNavClickSound();
    setMobileMenuOpen(false);
    window.requestAnimationFrame(() => {
      menuButtonRef.current?.focus();
    });
  };

  const handleLinkClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    id: string,
  ) => {
    event.preventDefault();
    playNavClickSound();
    setInternalActiveId(id);
    setMobileMenuOpen(false);

    if (onNavigate) {
      onNavigate(id);
      return;
    }

    if (!id) {
      window.history.pushState(null, "", window.location.pathname);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const target = document.getElementById(id);
    window.location.hash = id;
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <>
      <header
        aria-hidden={!visible}
        className={cn(
          "fixed inset-x-0 top-0 z-20 border-b border-white/[0.08] bg-black/60 backdrop-blur-md transition-all duration-700 ease-out",
          visible
            ? "translate-y-0 opacity-100"
            : "pointer-events-none -translate-y-3 opacity-0",
        )}
      >
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-6 px-5 sm:h-16 sm:px-10">
          <a
            href="#"
            onMouseEnter={() => playNavHoverSound()}
            onClick={(event) => handleLinkClick(event, "")}
            aria-label="Accueil — Mouhamadou Lamine NDOYE"
            className="group inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap text-sm font-bold text-neutral-100 transition-colors duration-200 hover:text-white focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-neutral-400 focus-visible:ring-offset-4 focus-visible:ring-offset-black"
          >
            <span className="inline-flex items-center tracking-[0.06em] transition-all duration-300 ease-out group-hover:tracking-[0.02em]">
              <span>M</span>
              <span className="inline-block max-w-[0.45em] overflow-hidden opacity-100 transition-all duration-300 ease-out group-hover:max-w-0 group-hover:opacity-0">
                .
              </span>
              <span className="hidden sm:inline-block max-w-0 overflow-hidden font-medium text-neutral-300 opacity-0 transition-all duration-300 ease-out group-hover:max-w-[14ch] group-hover:pr-[0.35em] group-hover:opacity-100">
                ouhamadou
              </span>
              <span>L</span>
              <span className="inline-block max-w-[0.45em] overflow-hidden opacity-100 transition-all duration-300 ease-out group-hover:max-w-0 group-hover:opacity-0">
                .
              </span>
              <span className="hidden sm:inline-block max-w-0 overflow-hidden font-medium text-neutral-300 opacity-0 transition-all duration-300 ease-out group-hover:max-w-[10ch] group-hover:pr-[0.35em] group-hover:opacity-100">
                amine
              </span>
              <span>N</span>
              <span className="hidden sm:inline-block max-w-0 overflow-hidden font-bold text-neutral-100 opacity-0 transition-all duration-300 ease-out group-hover:max-w-[8ch] group-hover:opacity-100">
                DOYE
              </span>
              <span className="inline-block max-w-[0.45em] overflow-hidden opacity-100 transition-all duration-300 ease-out group-hover:max-w-0 group-hover:opacity-0">
                .
              </span>
            </span>
          </a>

          <nav
            aria-label="Navigation principale"
            className="hidden items-center gap-8 sm:flex"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeId === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  onMouseEnter={() => playNavHoverSound()}
                  onClick={(event) => handleLinkClick(event, item.id)}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "relative inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap text-sm font-medium tracking-[0.01em] transition-colors duration-150",
                    "after:absolute after:inset-x-0 after:bottom-2.5 after:h-px after:origin-left after:bg-neutral-200 after:transition-transform after:duration-200 after:ease-out motion-reduce:after:transition-none",
                    "focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-neutral-400 focus-visible:ring-offset-4 focus-visible:ring-offset-black",
                    isActive
                      ? "text-white after:scale-x-100"
                      : "text-neutral-400 hover:text-neutral-100 after:scale-x-0 hover:after:scale-x-100",
                  )}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <button
            ref={menuButtonRef}
            type="button"
            onMouseEnter={() => playNavHoverSound()}
            onClick={() => {
              playNavClickSound();
              setMobileMenuOpen(true);
            }}
            aria-label="Ouvrir le menu de navigation"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            className="-mr-2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-transparent text-neutral-300 transition-colors duration-150 hover:border-white/[0.12] hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-neutral-400 focus-visible:ring-offset-2 focus-visible:ring-offset-black sm:hidden"
          >
            <Menu className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </header>

      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 sm:hidden">
            {/* Dark glass backdrop */}
            <motion.div
              aria-hidden="true"
              onClick={closeMobileMenu}
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.25, ease: "easeOut" }}
              className="absolute inset-0 bg-black/65 backdrop-blur-sm"
            />

            {/* Slide-out dark glass-morphism drawer */}
            <motion.aside
              id="mobile-nav-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Menu de navigation mobile"
              initial={reduceMotion ? false : { x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{
                duration: reduceMotion ? 0 : 0.36,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="absolute inset-y-2 right-2 flex w-[min(19.5rem,calc(100vw-1rem))] flex-col overflow-hidden rounded-[1.5rem] border border-[rgba(229,229,229,0.14)] bg-[#0d0d0d]/85 shadow-[-20px_0_50px_-15px_rgba(0,0,0,0.95)] backdrop-blur-xl"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 20% 0%, rgba(255, 255, 255, 0.05) 0%, rgba(13, 13, 13, 0.85) 55%)",
              }}
            >
              <div className="flex h-14 items-center justify-between border-b border-[rgba(229,229,229,0.08)] px-5">
                <span className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-400">
                  Navigation
                </span>
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={closeMobileMenu}
                  aria-label="Fermer le menu de navigation"
                  className="-mr-2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-transparent text-neutral-400 transition-colors duration-150 hover:border-[rgba(229,229,229,0.14)] hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-neutral-400"
                >
                  <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>

              <nav
                aria-label="Navigation mobile"
                className="flex flex-1 flex-col gap-2 p-4"
              >
                {MOBILE_DRAWER_ITEMS.map((item) => {
                  const isActive = activeId === item.id;
                  return (
                    <a
                      key={item.id || "accueil"}
                      href={item.href}
                      onMouseEnter={() => playNavHoverSound()}
                      onClick={(event) => handleLinkClick(event, item.id)}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "flex min-h-[48px] items-center justify-between rounded-2xl border px-4 text-sm font-medium tracking-[0.02em] transition-all duration-200",
                        "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-neutral-400",
                        isActive
                          ? "border-[rgba(229,229,229,0.22)] bg-[#141414]/90 text-white shadow-inner"
                          : "border-transparent text-neutral-400 hover:border-[rgba(229,229,229,0.1)] hover:bg-white/[0.04] hover:text-neutral-100",
                      )}
                    >
                      <span>{item.label}</span>
                      <span
                        aria-hidden="true"
                        className={cn(
                          "h-1.5 w-1.5 rounded-full transition-opacity duration-200",
                          isActive ? "bg-neutral-100 opacity-100" : "opacity-0",
                        )}
                      />
                    </a>
                  );
                })}
              </nav>

              <div className="border-t border-[rgba(229,229,229,0.08)] px-5 py-4">
                <p className="text-xs font-medium tracking-wide text-neutral-400">
                  Mouhamadou Lamine NDOYE
                </p>
                <p className="mt-0.5 text-[11px] text-neutral-500">
                  Bachelor Data IA · ECE
                </p>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
