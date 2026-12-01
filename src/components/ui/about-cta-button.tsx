/*
 * From Uiverse.io by Gaurav-WebDev - https://uiverse.io/Gaurav-WebDev/tall-mayfly-60
 * MIT License, Copyright (c) Gaurav-WebDev (Gaurav Sharma)
 */

import * as React from "react";
import { useReducedMotion } from "motion/react";
import {
  playCtaConfirmSound,
  playCtaScrambleHoverSound,
} from "../../lib/gallery-audio";
import { cn } from "../../lib/utils";

const CHARS = "!@#$%^&*()_+-=[]{}|;:,.<>?/~`░▒▓█▀▄■□▪▫●○◆◇◈◊※†‡";

function randomChar() {
  return CHARS[Math.floor(Math.random() * CHARS.length)]!;
}

function scrambleWord(target: string, progress: number) {
  const reveal = Math.floor(progress * target.length);
  return target
    .split("")
    .map((ch, i) => {
      if (i < reveal) return ch;
      if (ch === " ") return " ";
      return randomChar();
    })
    .join("");
}

type AboutCtaButtonProps = {
  label?: string;
  onClick?: () => void;
  className?: string;
  variant?: "dark" | "light" | "surface";
  ref?: React.Ref<HTMLButtonElement>;
};

export function AboutCtaButton({
  ref,
  label = "Qui suis-je ?",
  onClick,
  className,
  variant = "dark",
}: AboutCtaButtonProps) {
  const reduceMotion = Boolean(useReducedMotion());
  const [display, setDisplay] = React.useState<string>(label);
  const frameRef = React.useRef<number>(0);

  React.useEffect(() => {
    setDisplay(label);
    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, [label]);

  const triggerScramble = () => {
    playCtaScrambleHoverSound();
    if (reduceMotion) return;
    if (frameRef.current) cancelAnimationFrame(frameRef.current);

    const duration = 600;
    const started = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - started) / duration);
      setDisplay(progress >= 1 ? label : scrambleWord(label, progress));
      if (progress < 1) {
        frameRef.current = requestAnimationFrame(tick);
      }
    };

    frameRef.current = requestAnimationFrame(tick);
  };

  return (
    <button
      ref={ref}
      type="button"
      onClick={() => {
        playCtaConfirmSound();
        onClick?.();
      }}
      onMouseEnter={triggerScramble}
      onFocus={triggerScramble}
      aria-label={label}
      className={cn(
        "uiverse-mayfly-btn",
        variant === "light" && "uiverse-mayfly-btn-light",
        variant === "surface" && "uiverse-mayfly-btn-surface",
        className,
      )}
    >
      <span className="uiverse-mayfly-txt" aria-hidden="true">
        {display}
      </span>
    </button>
  );
}
