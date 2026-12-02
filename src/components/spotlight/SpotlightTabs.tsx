import { useEffect, useRef, useState } from "react";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { playNavClickSound, playNavHoverSound } from "../../lib/gallery-audio";
import { useLanguage } from "../../lib/i18n";
import { mountSpotlightTabs } from "../../lib/spotlight/controller";
import { TABS, type ProjectTabCategory } from "../../lib/spotlight/tabs";
import { PipHands, PipRobot } from "../ui/pip-robot";
import { Beam } from "./Beam";
import { Cursor } from "./Cursor";
import { TabBar } from "./TabBar";
import styles from "./SpotlightTabs.module.css";

export interface SpotlightTabsProps {
  activeCategory?: ProjectTabCategory;
  onCategoryChange?: (category: ProjectTabCategory) => void;
  pauseDemo?: boolean;
  visible?: boolean;
}

export function SpotlightTabs({
  activeCategory = "all",
  onCategoryChange,
  pauseDemo = false,
  visible = true,
}: SpotlightTabsProps) {
  const { lang } = useLanguage();
  const sceneRef = useRef<HTMLDivElement>(null);
  const onCategoryChangeRef = useRef(onCategoryChange);
  const pauseDemoRef = useRef(pauseDemo);
  const [expanded, setExpanded] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [activityTick, setActivityTick] = useState(0);
  const [pipHopNonce, setPipHopNonce] = useState(0);
  const [pipHopping, setPipHopping] = useState(false);
  const hopResetTimerRef = useRef<number>(0);
  const expandedRef = useRef(expanded);

  const visibleRef = useRef(visible);
  const controllerRef = useRef<ReturnType<typeof mountSpotlightTabs> | null>(null);

  onCategoryChangeRef.current = onCategoryChange;
  pauseDemoRef.current = pauseDemo;
  expandedRef.current = expanded;
  visibleRef.current = visible;

  const initialIndex = Math.max(
    0,
    TABS.findIndex((t) => t.id === activeCategory),
  );
  const activeTab = TABS[initialIndex] ?? TABS[0];
  const activeTabLabel = lang === "fr" ? activeTab.labelFr : activeTab.labelEn;

  const handlePipHop = () => {
    setPipHopNonce((n) => n + 1);
    setPipHopping(true);
    setActivityTick((n) => n + 1);
    if (hopResetTimerRef.current) {
      window.clearTimeout(hopResetTimerRef.current);
    }
    hopResetTimerRef.current = window.setTimeout(() => {
      setPipHopping(false);
    }, 760);
  };

  useEffect(() => {
    return () => {
      if (hopResetTimerRef.current) {
        window.clearTimeout(hopResetTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    const handle = mountSpotlightTabs(scene, {
      initialIndex,
      allowDemo: () => !pauseDemoRef.current && expandedRef.current,
      isActive: () =>
        visibleRef.current && expandedRef.current && !pauseDemoRef.current,
      onSelect: (idx) => {
        const next = TABS[idx];
        if (next) {
          onCategoryChangeRef.current?.(next.id);
        }
      },
      onPipHop: () => {
        handlePipHop();
      },
    });
    controllerRef.current = handle;
    return () => {
      controllerRef.current = null;
      handle.cleanup();
    };
    // Mount controller once per component lifecycle
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (visible && expanded && !pauseDemo) {
      controllerRef.current?.wake();
    }
  }, [visible, expanded, pauseDemo]);

  // Automatically retract bottom filter bar after 8 seconds of inactivity
  useEffect(() => {
    if (!visible || !expanded || pauseDemo || hovered) return;
    const timer = window.setTimeout(() => {
      setExpanded(false);
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [visible, expanded, pauseDemo, hovered, activityTick]);

  const showBar = visible && expanded;
  const showCollapsedBlock = visible && !expanded;

  const markActivity = () => setActivityTick((n) => n + 1);

  return (
    <>
      <div
        className={`${styles.root} ${!showBar ? styles.retracted : ""}`}
        onPointerEnter={() => {
          setHovered(true);
          markActivity();
        }}
        onPointerLeave={() => {
          setHovered(false);
          markActivity();
        }}
        onPointerDown={markActivity}
        onKeyDown={markActivity}
        style={{
          opacity: showBar ? 1 : 0,
          transform: showBar
            ? "translate3d(0, 0, 0) scale(1)"
            : "translate3d(18%, 24px, 0) scale(0.92)",
          transition:
            "opacity 320ms cubic-bezier(0.22, 1, 0.36, 1), transform 360ms cubic-bezier(0.22, 1, 0.36, 1)",
          pointerEvents: "none",
        }}
        aria-hidden={!showBar}
      >
        <div className={styles.stage}>
          <div ref={sceneRef} className={styles.scene}>
            <Beam />
            <TabBar
              initialIndex={initialIndex}
              pipHopping={pipHopping}
              pipHopNonce={pipHopNonce}
            />
            <Cursor />
          </div>
        </div>
      </div>

      {/* Bottom-right control: cleanly separated below the category bar */}
      {visible && (
        <div
          className={`pointer-events-none fixed right-4 z-30 flex items-center gap-2 sm:right-8 ${
            showCollapsedBlock ? "bottom-5 sm:bottom-6" : "bottom-2.5 sm:bottom-3"
          }`}
        >
          {showCollapsedBlock ? (
            <button
              type="button"
              onMouseEnter={() => playNavHoverSound()}
              onClick={() => {
                playNavClickSound();
                setExpanded(true);
                markActivity();
              }}
              aria-label={
                lang === "fr"
                  ? "Déployer la barre des catégories de projets"
                  : "Expand project category bar"
              }
              className="pointer-events-auto relative inline-flex min-h-[44px] items-center gap-2.5 rounded-xl border border-neutral-900/15 bg-white/85 px-4 py-2 text-xs font-medium tracking-[0.02em] text-neutral-800 shadow-[0_12px_32px_rgba(23,23,23,0.14)] backdrop-blur-xl transition-colors duration-200 hover:border-[#ea580c]/55 hover:bg-white hover:text-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff8660] dark:border-white/[0.14] dark:bg-black/80 dark:text-neutral-200 dark:shadow-[0_14px_36px_rgba(0,0,0,0.75)] dark:hover:border-[#ff8660]/55 dark:hover:bg-neutral-900/90 dark:hover:text-white"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-7 left-1/2 flex -translate-x-1/2 flex-col items-center"
              >
                <PipRobot
                  scale={0.17}
                  mood="idle"
                  interactive={false}
                  allowDizzy={false}
                />
                <PipHands scale={0.17} className="-mt-1" />
              </span>
              <SlidersHorizontal
                className="h-3.5 w-3.5 text-[#ea580c] dark:text-[#ff8660]"
                aria-hidden="true"
              />
              <span>{activeTabLabel}</span>
            </button>
          ) : (
            <button
              type="button"
              onMouseEnter={() => playNavHoverSound()}
              onClick={() => {
                playNavClickSound();
                setExpanded(false);
              }}
              aria-label={
                lang === "fr"
                  ? "Réduire la barre des catégories en bas à droite"
                  : "Minimize category bar to bottom right"
              }
              className="pointer-events-auto inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-neutral-900/12 bg-white/85 px-3 py-1.5 text-xs font-medium text-neutral-700 shadow-[0_10px_28px_rgba(23,23,23,0.12)] backdrop-blur-xl transition-colors duration-200 hover:border-neutral-900/30 hover:bg-white hover:text-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff8660] dark:border-white/[0.12] dark:bg-black/75 dark:text-neutral-300 dark:shadow-[0_10px_28px_rgba(0,0,0,0.7)] dark:hover:border-white/25 dark:hover:bg-neutral-900/90 dark:hover:text-white sm:min-h-[38px]"
            >
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{lang === "fr" ? "Réduire" : "Hide"}</span>
            </button>
          )}
        </div>
      )}
    </>
  );
}
