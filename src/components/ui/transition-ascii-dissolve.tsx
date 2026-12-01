"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { cn } from "../../lib/utils";

export interface AsciiDissolveTransitionProps {
  /** outgoing content, visible where the front hasn't swept yet */
  from: ReactNode;
  /** incoming content, visible where the front has already swept */
  to: ReactNode;
  /** controlled front position, 0 (all `from`) .. 1 (all `to`) */
  value?: number;
  /** initial front position when uncontrolled. Default 0.35 */
  defaultValue?: number;
  /** called with the new front position on every drag/keyboard change */
  onValueChange?: (value: number) => void;
  /** accessible name for the slider */
  label?: string;
  /** enable pointer/keyboard scrubbing overlay (disable when scroll-driven) */
  interactive?: boolean;
  /** show rounded card border around the transition container */
  bordered?: boolean;
  /** sweep direction for the ASCII dissolve frontier */
  direction?: "horizontal" | "vertical-up";
  /** extra classes merged onto the rendered root element */
  className?: string;
}

const CELL = 12;
const BAND_PX = 90;
const CHARSET = "░▒▓█#%@*+=-:. ";

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

interface Tokens {
  fg: string;
  muted: string;
  border: string;
  accent: string;
}

function readTokens(el?: HTMLElement | null): Tokens {
  const cs = getComputedStyle(el ?? document.documentElement);
  const get = (name: string, fallback: string) =>
    cs.getPropertyValue(name).trim() || fallback;
  return {
    fg: get("--foreground", "#f5f5f5"),
    muted: get("--ns-muted", "#737373"),
    border: get("--border", "rgba(229, 229, 229, 0.14)"),
    accent: get("--ns-accent", "#ffffff"),
  };
}

function useTokens(ref: React.RefObject<HTMLDivElement | null>): Tokens {
  const [tokens, setTokens] = useState<Tokens>(() =>
    typeof document === "undefined"
      ? {
          fg: "#f5f5f5",
          muted: "#737373",
          border: "rgba(229, 229, 229, 0.14)",
          accent: "#ffffff",
        }
      : readTokens(ref.current),
  );
  useEffect(() => {
    const sync = () => setTokens(readTokens(ref.current));
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "style"],
    });
    return () => mo.disconnect();
  }, [ref]);
  return tokens;
}

function randomGlyph(): string {
  return CHARSET[Math.floor(Math.random() * CHARSET.length)]!;
}

export function AsciiDissolveTransition({
  from,
  to,
  value,
  defaultValue = 0.35,
  onValueChange,
  label = "Dissolve transition",
  interactive = true,
  bordered = true,
  direction = "horizontal",
  className = "",
}: AsciiDissolveTransitionProps) {
  const uid = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tokens = useTokens(wrapRef);

  const isControlled = value !== undefined;
  const [inner, setInner] = useState(defaultValue);
  const front = isControlled ? (value as number) : inner;

  const [dragging, setDragging] = useState(false);
  const [focused, setFocused] = useState(false);
  const [size, setSize] = useState({ width: 1, height: 1 });
  const reducedRef = useRef(false);

  useEffect(() => {
    reducedRef.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
  }, []);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;

    const updateSize = () => {
      const rect = wrap.getBoundingClientRect();
      setSize({
        width: Math.max(1, rect.width),
        height: Math.max(1, rect.height),
      });
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, []);

  function commit(next: number) {
    const clamped = Math.max(0, Math.min(1, next));
    if (!isControlled) setInner(clamped);
    onValueChange?.(clamped);
  }

  function posFromPointer(clientX: number, clientY: number): number {
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect) return front;
    if (direction === "vertical-up") {
      if (rect.height === 0) return front;
      return Math.max(0, Math.min(1, (rect.bottom - clientY) / rect.height));
    }
    if (rect.width === 0) return front;
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  }

  function handlePointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    commit(posFromPointer(e.clientX, e.clientY));
  }

  function handlePointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    if (dragging) commit(posFromPointer(e.clientX, e.clientY));
  }

  function endDrag() {
    setDragging(false);
  }

  function handleKeyDown(e: ReactKeyboardEvent<HTMLDivElement>) {
    let next = front;
    if (direction === "vertical-up") {
      if (e.key === "ArrowDown") next -= 0.02;
      else if (e.key === "ArrowUp") next += 0.02;
      else if (e.key === "PageDown") next -= 0.1;
      else if (e.key === "PageUp") next += 0.1;
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = 1;
      else return;
    } else {
      if (e.key === "ArrowLeft") next -= 0.02;
      else if (e.key === "ArrowRight") next += 0.02;
      else if (e.key === "PageDown") next -= 0.1;
      else if (e.key === "PageUp") next += 0.1;
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = 1;
      else return;
    }
    e.preventDefault();
    commit(next);
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size.width * dpr;
    canvas.height = size.height * dpr;
  }, [size]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = size.width;
    const h = size.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cols = Math.ceil(w / CELL);
    const rows = Math.ceil(h / CELL);
    const frontX = front * w;
    const frontY = (1 - front) * h;

    let raf = 0;

    const draw = () => {
      ctx.clearRect(0, 0, w, h);

      // Hide seam & noise cleanly at exact resting endpoints 0 and 1
      if (front > 0.005 && front < 0.995) {
        const halfBand = BAND_PX;
        ctx.font = `${CELL - 2}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        for (let gy = 0; gy < rows; gy++) {
          for (let gx = 0; gx < cols; gx++) {
            const cx = gx * CELL + CELL / 2;
            const cy = gy * CELL + CELL / 2;
            const dist =
              direction === "vertical-up"
                ? Math.abs(cy - frontY)
                : Math.abs(cx - frontX);
            if (dist > halfBand) continue;
            const density = 1 - smoothstep(dist / halfBand);
            if (density < 0.02) continue;

            // Smooth white (#F5F5F5) -> warm peach (#FDBA74) -> luminous orange (#FF8660 / #F97316) gradient toward the transition frontier
            const orangeMix = 1 - smoothstep(Math.min(1, dist / (halfBand * 0.85)));
            const hotMix = 1 - smoothstep(Math.min(1, dist / (halfBand * 0.34)));
            const r = Math.round(245 + (255 - 245) * orangeMix);
            const g = Math.round(245 + (178 - 245) * orangeMix + (122 - 178) * hotMix);
            const b = Math.round(245 + (116 - 245) * orangeMix + (64 - 116) * hotMix);

            ctx.globalAlpha = density;
            ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
            ctx.fillText(randomGlyph(), cx, cy);
          }
        }
        ctx.globalAlpha = 1;

        // Luminous white-to-orange gradient seam line
        ctx.save();
        ctx.strokeStyle = "rgba(255, 134, 96, 0.78)";
        ctx.shadowColor = "rgba(249, 115, 22, 0.65)";
        ctx.shadowBlur = 10;
        ctx.lineWidth = dragging || focused ? 2.2 : 1.75;
        ctx.beginPath();
        if (direction === "vertical-up") {
          ctx.moveTo(0, Math.round(frontY) + 0.5);
          ctx.lineTo(w, Math.round(frontY) + 0.5);
        } else {
          ctx.moveTo(Math.round(frontX) + 0.5, 0);
          ctx.lineTo(Math.round(frontX) + 0.5, h);
        }
        ctx.stroke();
        ctx.restore();
      }

      if (!reducedRef.current && (dragging || focused)) {
        raf = requestAnimationFrame(draw);
      }
    };

    draw();
    return () => cancelAnimationFrame(raf);
  }, [tokens, front, dragging, focused, size, direction]);

  return (
    <div
      ref={wrapRef}
      className={cn(
        "ns-tad relative overflow-hidden",
        bordered && "rounded-[1.5rem] border border-[rgba(229,229,229,0.14)]",
        className,
      )}
    >
      {/* incoming panel — always full, sits underneath */}
      <div
        className={cn(
          "pointer-events-none absolute inset-0",
          front < 0.5 && "[&_*]:!pointer-events-none",
        )}
        aria-hidden={front < 0.5}
      >
        {to}
      </div>

      {/* outgoing panel — hard-clipped to the unswept region */}
      <div
        className={cn(
          "pointer-events-none absolute inset-0",
          front >= 0.5 && "[&_*]:!pointer-events-none",
        )}
        aria-hidden={front >= 0.5}
        style={{
          clipPath:
            direction === "vertical-up"
              ? `inset(0 0 ${front * 100}% 0)`
              : `inset(0 0 0 ${front * 100}%)`,
        }}
      >
        {from}
      </div>

      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 h-full w-full"
      />

      {interactive && (
        <div
          id={`${uid}-handle`}
          role="slider"
          tabIndex={0}
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(front * 100)}
          aria-valuetext={`${Math.round(front * 100)}% resolved`}
          aria-orientation={
            direction === "vertical-up" ? "vertical" : "horizontal"
          }
          className={cn(
            "ns-tad-handle absolute inset-0 z-20 outline-none",
            direction === "vertical-up"
              ? "cursor-row-resize touch-pan-x"
              : "cursor-col-resize touch-pan-y",
          )}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onKeyDown={handleKeyDown}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            setDragging(false);
          }}
        />
      )}
    </div>
  );
}

export default AsciiDissolveTransition;
