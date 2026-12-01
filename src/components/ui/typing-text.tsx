"use client";

import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import { playKeystrokeSound, unlockGalleryAudio } from "../../lib/gallery-audio";
import { cn } from "../../lib/utils";
import {
  FigmaCursorTarget,
  type FigmaSelectionConfig,
} from "./figma-cursor-selection";

type TypingTextContextValue = {
  isTyping: boolean;
};

const TypingTextContext = React.createContext<TypingTextContextValue>({
  isTyping: false,
});

export type TypingTextProps = {
  text: string;
  delay?: number;
  holdDelay?: number;
  duration?: number;
  loop?: boolean;
  start?: boolean;
  cursorsActive?: boolean;
  soundEnabled?: boolean;
  replayOnClick?: boolean;
  onComplete?: () => void;
  selections?: readonly FigmaSelectionConfig[];
  align?: "center" | "left";
  className?: string;
  children?: React.ReactNode;
};

export function TypingText({
  text,
  delay = 0,
  holdDelay = 1000,
  duration = 75,
  loop = false,
  start = true,
  cursorsActive,
  soundEnabled = false,
  replayOnClick = false,
  onComplete,
  selections = [],
  align = "center",
  className,
  children,
}: TypingTextProps) {
  const reduceMotion = Boolean(useReducedMotion());
  const lines = React.useMemo(() => text.split("\n"), [text]);
  const lineStartIndices = React.useMemo(() => {
    const starts = new Set<number>();
    let acc = 0;
    lines.forEach((line, idx) => {
      if (idx > 0) starts.add(acc);
      acc += line.length;
    });
    return starts;
  }, [lines]);
  const totalChars = React.useMemo(
    () => lines.reduce((sum, line) => sum + line.length, 0),
    [lines],
  );

  const [count, setCount] = React.useState<number>(
    reduceMotion && start ? totalChars : 0,
  );
  const [runKey, setRunKey] = React.useState(0);
  const onCompleteRef = React.useRef(onComplete);
  onCompleteRef.current = onComplete;
  const soundEnabledRef = React.useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  React.useEffect(() => {
    if (!start) {
      setCount(0);
      return;
    }

    if (reduceMotion) {
      setCount(totalChars);
      onCompleteRef.current?.();
      return;
    }

    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;
    setCount(0);

    let current = 0;
    let direction: "typing" | "erasing" = "typing";

    const step = () => {
      if (cancelled) return;

      if (direction === "typing") {
        if (current < totalChars) {
          if (soundEnabledRef.current) {
            playKeystrokeSound(lineStartIndices.has(current));
          }
          current += 1;
          setCount(current);
          if (current === totalChars) {
            onCompleteRef.current?.();
          }
          timeoutId = setTimeout(step, duration);
        } else if (loop) {
          direction = "erasing";
          timeoutId = setTimeout(step, holdDelay);
        }
      } else {
        if (current > 0) {
          current -= 1;
          setCount(current);
          timeoutId = setTimeout(step, Math.max(30, Math.round(duration * 0.6)));
        } else {
          direction = "typing";
          timeoutId = setTimeout(step, Math.max(300, delay));
        }
      }
    };

    timeoutId = setTimeout(step, delay);

    return () => {
      cancelled = true;
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [delay, duration, holdDelay, lineStartIndices, loop, reduceMotion, runKey, start, totalChars]);

  const replay = () => {
    if (!replayOnClick || reduceMotion || !start) return;
    if (soundEnabled) unlockGalleryAudio();
    setRunKey((k) => k + 1);
  };

  let remaining = count;
  let activeLineIndex = 0;

  const renderedLines = lines.map((line, index) => {
    const visibleLength = Math.max(0, Math.min(line.length, remaining));
    remaining -= visibleLength;
    if (visibleLength > 0 || index === 0) {
      activeLineIndex = index;
    }
    return {
      full: line,
      visibleLength,
    };
  });

  const isTyping = start && count < totalChars;
  const isFinished = start && count >= totalChars;
  const showCursors = cursorsActive ?? isFinished;

  return (
    <TypingTextContext.Provider value={{ isTyping }}>
      <h1
        onClick={replayOnClick ? replay : undefined}
        aria-label={lines.join(" ")}
        className={cn(
          "flex cursor-default select-none flex-col gap-1 sm:gap-2",
          align === "left"
            ? "items-start text-left"
            : "items-center text-center",
          className,
        )}
      >
        {renderedLines.map(({ full, visibleLength }, lineIndex) => {
          const showCursorHere = lineIndex === activeLineIndex;
          const lineSelections = selections
            .filter((s) => s.lineIndex === lineIndex)
            .sort((a, b) => a.start - b.start);

          const segments: Array<{
            key: string;
            text: string;
            selection?: FigmaSelectionConfig;
          }> = [];

          let cursorPos = 0;
          for (const sel of lineSelections) {
            if (sel.start > cursorPos) {
              const segEnd = Math.min(sel.start, visibleLength);
              if (segEnd > cursorPos) {
                segments.push({
                  key: `plain-${cursorPos}`,
                  text: full.slice(cursorPos, segEnd),
                });
              }
            }
            if (visibleLength > sel.start) {
              segments.push({
                key: `sel-${sel.id}`,
                text: full.slice(sel.start, Math.min(sel.end, visibleLength)),
                selection: sel,
              });
            }
            cursorPos = Math.max(cursorPos, sel.end);
          }

          if (visibleLength > cursorPos) {
            segments.push({
              key: `plain-tail-${cursorPos}`,
              text: full.slice(cursorPos, visibleLength),
            });
          }

          return (
            <span
              key={`${runKey}-${lineIndex}`}
              aria-hidden="true"
              className={cn(
                "inline-flex min-h-[1.06em] items-center whitespace-nowrap",
                align === "left" ? "justify-start" : "justify-center",
              )}
            >
              {segments.map((seg) =>
                seg.selection ? (
                  <FigmaCursorTarget
                    key={seg.key}
                    config={seg.selection}
                    active={showCursors}
                  >
                    <span>{seg.text}</span>
                  </FigmaCursorTarget>
                ) : (
                  <span key={seg.key}>{seg.text}</span>
                ),
              )}
              {start && showCursorHere ? children : null}
            </span>
          );
        })}
      </h1>
    </TypingTextContext.Provider>
  );
}

export type TypingTextCursorProps = {
  className?: string;
};

export function TypingTextCursor({ className }: TypingTextCursorProps) {
  const { isTyping } = React.useContext(TypingTextContext);
  const reduceMotion = Boolean(useReducedMotion());

  if (reduceMotion) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "ml-1.5 inline-block h-[0.82em] w-[0.07em] min-w-[3px] rounded-full bg-current opacity-80",
          className,
        )}
      />
    );
  }

  return (
    <motion.span
      aria-hidden="true"
      animate={isTyping ? { opacity: 1 } : { opacity: [1, 1, 0, 0] }}
      transition={
        isTyping
          ? { duration: 0.1 }
          : {
              duration: 0.95,
              repeat: Infinity,
              ease: "easeInOut",
              times: [0, 0.45, 0.55, 1],
            }
      }
      className={cn(
        "ml-1.5 inline-block h-[0.82em] w-[0.07em] min-w-[3px] rounded-full bg-current",
        className,
      )}
    />
  );
}
