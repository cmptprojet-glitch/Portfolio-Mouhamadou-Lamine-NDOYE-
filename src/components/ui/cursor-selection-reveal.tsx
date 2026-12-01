import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "../../lib/utils";

export type RevealDirection =
  | "top-left-to-bottom-right"
  | "top-right-to-bottom-left";

type RevealStage =
  | "idle"
  | "entering"
  | "clicking"
  | "dragging"
  | "revealed"
  | "done";

type CursorSelectionRevealProps = {
  active: boolean;
  color: string;
  direction?: RevealDirection;
  startDelayMs?: number;
  className?: string;
  children: React.ReactNode;
};

export function CursorSelectionReveal({
  active,
  color,
  direction = "top-left-to-bottom-right",
  startDelayMs = 800,
  className,
  children,
}: CursorSelectionRevealProps) {
  const reduceMotion = Boolean(useReducedMotion());
  const [stage, setStage] = React.useState<RevealStage>(() =>
    reduceMotion && active ? "done" : "idle",
  );

  React.useEffect(() => {
    if (!active) {
      setStage("idle");
      return;
    }

    if (reduceMotion) {
      setStage("done");
      return;
    }

    setStage("idle");

    const t0 = startDelayMs;
    const timers = [
      window.setTimeout(() => setStage("entering"), t0),
      window.setTimeout(() => setStage("clicking"), t0 + 620),
      window.setTimeout(() => setStage("dragging"), t0 + 1000),
      window.setTimeout(() => setStage("revealed"), t0 + 2420),
      window.setTimeout(() => setStage("done"), t0 + 3150),
    ];

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [active, reduceMotion, startDelayMs]);

  const cardVisible = stage === "revealed" || stage === "done";
  const selectionVisible = stage === "dragging" || stage === "revealed";
  const selectionFull =
    stage === "dragging" || stage === "revealed" || stage === "done";
  const cursorVisible =
    stage === "entering" ||
    stage === "clicking" ||
    stage === "dragging" ||
    stage === "revealed";
  const cursorAtEnd =
    stage === "dragging" || stage === "revealed" || stage === "done";

  const isTopRightToBottomLeft = direction === "top-right-to-bottom-left";

  const startLeft = isTopRightToBottomLeft ? "100%" : "0%";
  const endLeft = isTopRightToBottomLeft ? "0%" : "100%";
  const enterOffsetX = isTopRightToBottomLeft ? 34 : -34;
  const enterOffsetY = -26;

  return (
    <div className={cn("relative", className)}>
      <motion.div
        className={cardVisible ? "pointer-events-auto" : "pointer-events-none"}
        initial={reduceMotion ? false : { opacity: 0, scale: 0.96 }}
        animate={{
          opacity: cardVisible ? 1 : 0,
          scale: cardVisible ? 1 : 0.96,
        }}
        transition={{
          duration: reduceMotion ? 0 : 0.6,
          ease: [0.22, 1, 0.36, 1],
        }}
      >
        {children}
      </motion.div>

      {/* Cadre de sélection aux dimensions de l'élément */}
      {!reduceMotion && (
        <motion.div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute top-0 z-20",
            isTopRightToBottomLeft ? "right-0" : "left-0",
          )}
          initial={{ opacity: 0, width: "0%", height: "0%" }}
          animate={{
            opacity: selectionVisible ? 1 : 0,
            width: selectionFull ? "100%" : "0%",
            height: selectionFull ? "100%" : "0%",
          }}
          transition={{
            opacity: { duration: 0.4, ease: "easeOut" },
            width: {
              duration: stage === "dragging" ? 1.35 : 0.25,
              ease: [0.22, 1, 0.36, 1],
            },
            height: {
              duration: stage === "dragging" ? 1.35 : 0.25,
              ease: [0.22, 1, 0.36, 1],
            },
          }}
          style={{
            border: `2px solid ${color}`,
            backgroundColor: `${color}14`,
          }}
        >
          <span
            className="absolute -left-1 -top-1 h-2 w-2 bg-white"
            style={{ border: `2px solid ${color}` }}
          />
          <span
            className="absolute -right-1 -top-1 h-2 w-2 bg-white"
            style={{ border: `2px solid ${color}` }}
          />
          <span
            className="absolute -bottom-1 -left-1 h-2 w-2 bg-white"
            style={{ border: `2px solid ${color}` }}
          />
          <span
            className="absolute -bottom-1 -right-1 h-2 w-2 bg-white"
            style={{ border: `2px solid ${color}` }}
          />
        </motion.div>
      )}

      {/* Onde de clic au point de départ de la sélection */}
      {!reduceMotion && stage === "clicking" && (
        <motion.span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute top-0 z-20 -ml-2 -mt-2 h-4 w-4 rounded-full",
            isTopRightToBottomLeft ? "left-full" : "left-0",
          )}
          style={{ border: `2px solid ${color}` }}
          initial={{ opacity: 0.85, scale: 0.4 }}
          animate={{ opacity: 0, scale: 2.2 }}
          transition={{ duration: 0.42, ease: "easeOut" }}
        />
      )}

      {/* Curseur uniquement (sans étiquette en bas) */}
      {!reduceMotion && (
        <motion.div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute z-30 -mt-0.5",
            isTopRightToBottomLeft ? "-ml-[22px]" : "-ml-0.5",
          )}
          initial={{
            opacity: 0,
            left: startLeft,
            top: "0%",
            x: enterOffsetX,
            y: enterOffsetY,
            scale: 1,
          }}
          animate={{
            opacity: cursorVisible ? 1 : 0,
            left: cursorAtEnd ? endLeft : startLeft,
            top: cursorAtEnd ? "100%" : "0%",
            x: stage === "idle" ? enterOffsetX : 0,
            y: stage === "idle" ? enterOffsetY : 0,
            scale:
              stage === "clicking"
                ? [1, 0.82, 1]
                : stage === "revealed"
                  ? [1, 0.9, 1]
                  : 1,
          }}
          transition={{
            opacity: { duration: 0.35, ease: "easeOut" },
            x: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
            y: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
            left: {
              duration: stage === "dragging" ? 1.35 : 0.25,
              ease: [0.22, 1, 0.36, 1],
            },
            top: {
              duration: stage === "dragging" ? 1.35 : 0.25,
              ease: [0.22, 1, 0.36, 1],
            },
            scale: { duration: 0.32, ease: "easeInOut" },
          }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 26 28"
            className={cn(
              "h-6 w-6 drop-shadow-md",
              isTopRightToBottomLeft && "scale-x-[-1]",
            )}
          >
            <path
              strokeWidth="2"
              stroke="white"
              fill={color}
              d="M6.383 27L1 1L24 15L12.745 17.5L6.383 27Z"
            />
          </svg>
        </motion.div>
      )}
    </div>
  );
}
