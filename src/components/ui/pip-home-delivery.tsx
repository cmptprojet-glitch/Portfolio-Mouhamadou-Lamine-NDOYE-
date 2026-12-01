import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import { AboutCtaButton } from "./about-cta-button";
import type { PipGesture } from "./pip-gestures";
import { PipHands, PipRobot } from "./pip-robot";
import { playAvatarPopSound } from "../../lib/gallery-audio";
import { cn } from "../../lib/utils";

export interface PipHomeDeliveryProps {
  active: boolean;
  onNavigate: (route: string) => void;
  aboutBtnRef?: React.Ref<HTMLButtonElement>;
  className?: string;
}

type DeliveryPhase = "idle" | "flying" | "landed" | "waving" | "settled";

export function PipHomeDelivery({
  active,
  onNavigate,
  aboutBtnRef,
  className,
}: PipHomeDeliveryProps) {
  const reduceMotion = Boolean(useReducedMotion());
  const [phase, setPhase] = React.useState<DeliveryPhase>(() =>
    reduceMotion ? "settled" : "idle",
  );
  const [btnHovered, setBtnHovered] = React.useState(false);
  const [gesture, setGesture] = React.useState<PipGesture>("idle");
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const trailPointsRef = React.useRef<Array<{ x: number; y: number; alpha: number }>>([]);
  const carrierRef = React.useRef<HTMLDivElement>(null);
  const rootRef = React.useRef<HTMLDivElement>(null);

  // Trigger flight delivery once active turns true
  React.useEffect(() => {
    if (!active) {
      if (reduceMotion) {
        setPhase("settled");
      }
      return;
    }
    if (reduceMotion) {
      setPhase("settled");
      return;
    }

    setPhase("flying");

    // Flight takes ~1.45s, then lands
    const tLand = window.setTimeout(() => {
      setPhase("landed");
      try {
        playAvatarPopSound();
      } catch {
        // audio might be waiting on user gesture
      }
      setGesture("wave");
    }, 1450);

    // Wave for 2.2s after landing, then settle
    const tSettle = window.setTimeout(() => {
      setPhase("settled");
      setGesture("idle");
    }, 3700);

    return () => {
      window.clearTimeout(tLand);
      window.clearTimeout(tSettle);
    };
  }, [active, reduceMotion]);

  // Orange motion trail canvas tracking carrier element during flight
  React.useEffect(() => {
    if (reduceMotion || phase !== "flying") return;
    const canvas = canvasRef.current;
    const carrier = carrierRef.current;
    const root = rootRef.current;
    if (!canvas || !carrier || !root) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const rect = root.getBoundingClientRect();
      canvas.width = Math.max(1, rect.width) * dpr;
      canvas.height = Math.max(1, rect.height) * dpr;
    };
    resize();

    const draw = () => {
      const rootRect = root.getBoundingClientRect();
      const carrierRect = carrier.getBoundingClientRect();

      // Sample center-top of Pip for trail
      const curX = carrierRect.left + carrierRect.width * 0.75 - rootRect.left;
      const curY = carrierRect.top + 28 - rootRect.top;

      if (rootRect.width > 0 && rootRect.height > 0) {
        trailPointsRef.current.push({ x: curX, y: curY, alpha: 1 });
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, rootRect.width, rootRect.height);

      // Render glowing orange trail
      const points = trailPointsRef.current;
      for (let i = points.length - 1; i >= 0; i--) {
        const pt = points[i]!;
        pt.alpha *= 0.88;
        if (pt.alpha < 0.02) {
          points.splice(i, 1);
          continue;
        }

        ctx.fillStyle = `rgba(255, 134, 96, ${pt.alpha * 0.72})`;
        ctx.shadowColor = "rgba(255, 134, 96, 0.85)";
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4.5 * pt.alpha + 1, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(rafId);
      trailPointsRef.current = [];
    };
  }, [phase, reduceMotion]);

  // Hover reactions when settled
  const handleMouseEnter = () => {
    setBtnHovered(true);
    if (phase === "settled") {
      setGesture("wave");
    }
  };

  const handleMouseLeave = () => {
    setBtnHovered(false);
    if (phase === "settled") {
      setGesture("idle");
    }
  };

  const isDelivered = phase === "landed" || phase === "waving" || phase === "settled";
  const showSubtitle = phase === "waving" || phase === "settled";

  return (
    <div
      ref={rootRef}
      className={cn(
        "relative mt-14 flex flex-col items-center sm:mt-16",
        className,
      )}
    >
      {/* Orange motion trail canvas overlay during flight */}
      {!reduceMotion && phase === "flying" && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-32 -inset-y-24 z-0 h-[calc(100%+192px)] w-[calc(100%+256px)]"
        />
      )}

      {/* Flight & Placement Carrier: flies in from top-right holding the button, drops it into resting place */}
      <motion.div
        ref={carrierRef}
        initial={
          reduceMotion
            ? false
            : {
                x: 320,
                y: -110,
                scale: 0.86,
                rotate: -14,
                opacity: 0,
              }
        }
        animate={
          phase === "flying"
            ? {
                x: 0,
                y: 0,
                scale: 1,
                rotate: 0,
                opacity: 1,
              }
            : phase === "landed"
              ? {
                  x: 0,
                  y: [0, 9, -4, 0],
                  scale: [1, 1.05, 0.98, 1],
                  rotate: [0, 2, -1, 0],
                  opacity: 1,
                }
              : {
                  x: 0,
                  y: 0,
                  scale: 1,
                  rotate: 0,
                  opacity: active ? 1 : 0,
                }
        }
        transition={
          phase === "flying"
            ? {
                duration: 1.45,
                ease: [0.16, 1, 0.3, 1],
              }
            : phase === "landed"
              ? {
                  duration: 0.55,
                  ease: "easeOut",
                }
              : {
                duration: 0.35,
              }
        }
        className={cn(
          "relative z-10",
          isDelivered ? "pointer-events-auto" : "pointer-events-none",
        )}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        {/* Pip sitting / holding the top of the button */}
        <div className="pointer-events-none absolute -top-[35px] right-[20px] z-[5] sm:-top-[37px] sm:right-[22px]">
          <PipRobot
            scale={0.24}
            gesture={gesture}
            excited={btnHovered || gesture !== "idle" || phase === "flying"}
          />
        </div>

        {/* Pip hands gripping the border of the bubble */}
        <div className="pointer-events-none absolute -top-[5px] right-[18px] z-20 sm:right-[20px]">
          <PipHands scale={0.26} waving={gesture === "wave"} />
        </div>

        {/* The CTA button held and deposited by Pip */}
        <AboutCtaButton
          ref={aboutBtnRef}
          label="Qui suis-je ?"
          onClick={() => onNavigate("qui-suis-je")}
          className="relative z-10 shadow-[0_12px_28px_rgba(0,0,0,0.65)]"
        />
      </motion.div>

      {/* Subtitle appears classically in subtle slide & fade in vibrant orange */}
      <motion.p
        initial={reduceMotion ? false : { opacity: 0, y: 8 }}
        animate={{
          opacity: showSubtitle ? 1 : 0,
          y: showSubtitle ? 0 : 8,
        }}
        transition={{
          duration: reduceMotion ? 0 : 0.85,
          delay: reduceMotion ? 0 : 0.35,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="mt-3.5 text-center text-xs font-normal tracking-normal text-[#ff8660] sm:text-[13px]"
      >
        « Apprenez à mieux me connaître »
      </motion.p>
    </div>
  );
}
