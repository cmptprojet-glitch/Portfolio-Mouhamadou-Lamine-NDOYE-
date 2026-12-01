/*
 * From Uiverse.io by Darlley - https://uiverse.io/Darlley/lazy-seahorse-31
 * MIT License, Copyright (c) Darlley (Darlley)
 */

"use client";

import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "../../lib/utils";

export type CursorPlacement =
  | "top-left-inward"
  | "top-right-inward"
  | "bottom-left"
  | "bottom-left-outward"
  | "bottom-right";

export type FigmaSelectionConfig = {
  id: string;
  lineIndex: number;
  start: number;
  end: number;
  label: string;
  color: string;
  textColor?: string;
  placement: CursorPlacement;
  delay?: number;
};

type FigmaCursorTargetProps = {
  config: FigmaSelectionConfig;
  active: boolean;
  children: React.ReactNode;
};

const CYCLE_DURATION = 6.5;

export function FigmaCursorTarget({
  config,
  active,
  children,
}: FigmaCursorTargetProps) {
  const reduceMotion = Boolean(useReducedMotion());
  const { color, textColor = "#FFFFFF", label, placement, delay = 0 } = config;

  // Arrow tip & badge geometry per corner so labels stay inside viewport and clear of text
  const layout = React.useMemo(() => {
    switch (placement) {
      case "top-left-inward":
        return {
          // Tip points down-left at top edge of target; badge extends up-right
          anchorClass: "-top-2 left-1 sm:-top-3 sm:left-2",
          enterOffset: { x: -24, y: -22 },
          restOffset: { x: -4, y: -5 },
          arrowScale: "scale-y-[-1]",
          arrowWrapperClass: "items-start",
          badgeOffsetClass: "bottom-full left-3 -mb-1",
        };
      case "top-right-inward":
        return {
          // Tip points down-right at top-right edge of target; badge extends up-left
          anchorClass: "-top-2 right-1 sm:-top-3 sm:right-2",
          enterOffset: { x: 24, y: -22 },
          restOffset: { x: 4, y: -5 },
          arrowScale: "scale-x-[-1] scale-y-[-1]",
          arrowWrapperClass: "items-end",
          badgeOffsetClass: "bottom-full right-3 -mb-1",
        };
      case "bottom-left":
        return {
          // Classic tip pointing up-left at bottom of target; badge extends down-right below line
          anchorClass: "-bottom-2 left-2 sm:-bottom-3 sm:left-3",
          enterOffset: { x: 28, y: 26 },
          restOffset: { x: 4, y: 5 },
          arrowScale: "",
          arrowWrapperClass: "items-start",
          badgeOffsetClass: "top-full left-4 -mt-1",
        };
      case "bottom-left-outward":
        return {
          // Mirrored tip pointing up-right at bottom-left of target; badge extends down-left into open left space
          anchorClass: "-bottom-2 -left-2 sm:-bottom-3 sm:-left-3",
          enterOffset: { x: -30, y: 24 },
          restOffset: { x: -5, y: 5 },
          arrowScale: "scale-x-[-1]",
          arrowWrapperClass: "items-end",
          badgeOffsetClass: "top-full right-4 -mt-1",
        };
      case "bottom-right":
        return {
          // Classic tip pointing up-left at bottom-right of target; badge extends down-right
          anchorClass: "-bottom-2 -right-2 sm:-bottom-3 sm:-right-3",
          enterOffset: { x: 30, y: 24 },
          restOffset: { x: 5, y: 5 },
          arrowScale: "",
          arrowWrapperClass: "items-start",
          badgeOffsetClass: "top-full left-4 -mt-1",
        };
    }
  }, [placement]);

  const [settled, setSettled] = React.useState(false);

  React.useEffect(() => {
    if (!active) {
      setSettled(false);
    }
  }, [active]);

  const showStatic = active && reduceMotion;
  const isAmbient = settled && !showStatic;

  // Subtle organic drift offsets around restOffset per corner
  const driftX = layout.restOffset.x >= 0 ? 4 : -4;
  const driftY = layout.restOffset.y >= 0 ? 3 : -3;

  return (
    <span
      data-cursor-target={config.id}
      data-cursor-placement={placement}
      className="relative inline-flex items-center"
    >
      {children}

      {/* Exact click-point anchor measured by StrobiIntro for pixel-accurate landing */}
      <span
        data-cursor-anchor={config.id}
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute z-0 h-5 w-5 sm:h-6 sm:w-6",
          layout.anchorClass,
        )}
      />

      {/* Figma Selection Box with 4 corner handles — stays permanently visible once selected */}
      {active && (
        <motion.span
          key={isAmbient ? "box-ambient" : "box-enter"}
          aria-hidden="true"
          initial={{ opacity: showStatic || isAmbient ? 1 : 0 }}
          animate={
            showStatic
              ? { opacity: 1 }
              : isAmbient
                ? { opacity: [1, 0.82, 1] }
                : { opacity: [0, 0, 1] }
          }
          transition={
            showStatic
              ? undefined
              : isAmbient
                ? {
                    duration: 4.8,
                    delay: delay * 0.5,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }
                : {
                    duration: 0.72,
                    delay,
                    ease: "easeOut",
                    times: [0, 0.45, 1],
                  }
          }
          className="pointer-events-none absolute -inset-x-1.5 -inset-y-0.5 z-10 sm:-inset-x-2 sm:-inset-y-1"
          style={{
            border: `2px solid ${color}`,
            backgroundColor: `${color}14`,
          }}
        >
          <span
            className="absolute -left-1 -top-1 h-2 w-2 bg-white sm:-left-1.5 sm:-top-1.5 sm:h-2.5 sm:w-2.5"
            style={{ border: `2px solid ${color}` }}
          />
          <span
            className="absolute -right-1 -top-1 h-2 w-2 bg-white sm:-right-1.5 sm:-top-1.5 sm:h-2.5 sm:w-2.5"
            style={{ border: `2px solid ${color}` }}
          />
          <span
            className="absolute -bottom-1 -left-1 h-2 w-2 bg-white sm:-bottom-1.5 sm:-left-1.5 sm:h-2.5 sm:w-2.5"
            style={{ border: `2px solid ${color}` }}
          />
          <span
            className="absolute -bottom-1 -right-1 h-2 w-2 bg-white sm:-bottom-1.5 sm:-right-1.5 sm:h-2.5 sm:w-2.5"
            style={{ border: `2px solid ${color}` }}
          />
        </motion.span>
      )}

      {/* Animated Cursor + Role Label — clicks in at (0, 0) then stays visible permanently */}
      {active && (
        <motion.span
          key={isAmbient ? "cursor-ambient" : "cursor-enter"}
          aria-hidden="true"
          initial={
            showStatic || isAmbient
              ? {
                  opacity: 1,
                  x: layout.restOffset.x,
                  y: layout.restOffset.y,
                  scale: 1,
                }
              : {
                  opacity: 0,
                  x: 0,
                  y: 0,
                  scale: 1,
                }
          }
          animate={
            showStatic
              ? {
                  opacity: 1,
                  x: layout.restOffset.x,
                  y: layout.restOffset.y,
                  scale: 1,
                }
              : isAmbient
                ? {
                    opacity: 1,
                    x: [
                      layout.restOffset.x,
                      layout.restOffset.x + driftX,
                      layout.restOffset.x - driftX * 0.6,
                      layout.restOffset.x,
                    ],
                    y: [
                      layout.restOffset.y,
                      layout.restOffset.y - driftY,
                      layout.restOffset.y + driftY * 0.6,
                      layout.restOffset.y,
                    ],
                    scale: [1, 1, 0.93, 1],
                  }
                : {
                    opacity: [0, 1, 1, 1, 1],
                    x: [0, 0, 0, layout.restOffset.x, layout.restOffset.x],
                    y: [0, 0, 0, layout.restOffset.y, layout.restOffset.y],
                    scale: [1, 1, 0.85, 1, 1],
                  }
          }
          transition={
            showStatic
              ? undefined
              : isAmbient
                ? {
                    duration: CYCLE_DURATION,
                    delay: delay * 0.6,
                    repeat: Infinity,
                    ease: "easeInOut",
                    times: [0, 0.34, 0.68, 1],
                  }
                : {
                    duration: 1.45,
                    delay,
                    ease: [0.22, 1, 0.36, 1],
                    times: [0, 0.08, 0.35, 0.62, 1],
                  }
          }
          onAnimationComplete={() => {
            if (!showStatic && !settled) {
              setSettled(true);
            }
          }}
          className={cn(
            "pointer-events-none absolute z-20 flex flex-col",
            layout.anchorClass,
            layout.arrowWrapperClass,
          )}
        >
          <span className="relative inline-block">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 26 28"
              className={cn("h-5 w-5 drop-shadow-md sm:h-6 sm:w-6", layout.arrowScale)}
            >
              <path
                strokeWidth="2"
                stroke="white"
                fill={color}
                d="M6.383 27L1 1L24 15L12.745 17.5L6.383 27Z"
              />
            </svg>

            <span
              className={cn(
                "absolute whitespace-nowrap px-2.5 py-1 text-[11px] font-semibold leading-none tracking-normal shadow-lg sm:text-xs",
                layout.badgeOffsetClass,
              )}
              style={{
                backgroundColor: color,
                color: textColor,
              }}
            >
              {label}
            </span>
          </span>
        </motion.span>
      )}
    </span>
  );
}
