"use client";

import * as React from "react";
import {
  MotionConfig,
  animate,
  cancelFrame,
  frame,
  motionValue,
  useInView,
  useReducedMotion,
  type MotionValue,
} from "motion/react";

import { cn } from "../../lib/utils";

const CHARACTERS =
  "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const MAX_WAVES = 12;
const TRAIL = 12;
const TRAIL_LIFE = 700;
const WAVE_LIFE = 4;
const WAVE_GAP = 0.3;
const WAVE_SPEED = 560;
const WAVE_SLOWDOWN = 0.66;
const WAVE_EDGE = 10;
const WAVE_TAIL = 30;
const DRIFT = [-30, 12] as const;
const ACTIVITY_DECAY = 900;

const VERTEX = `
attribute vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const FRAGMENT = `
precision highp float;
uniform sampler2D atlas;
uniform vec2 size;
uniform vec2 cell;
uniform float dpr;
uniform float count;
uniform float time;
uniform float rest;
uniform float haze;
uniform float hoverInk;
uniform float activity;
uniform vec2 drift;
uniform vec3 color;
uniform vec3 accent;
uniform vec4 waves[${MAX_WAVES * 2}];
uniform vec3 waveColors[${MAX_WAVES}];
uniform vec4 trail[${TRAIL}];
uniform vec3 trailColors[${TRAIL}];

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float smoothNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float clouds(vec2 p) {
  float v = 0.0;
  float a = 0.55;
  for (int i = 0; i < 4; i++) {
    v += a * smoothNoise(p);
    p = p * 2.02 + vec2(17.1, 9.4);
    a *= 0.5;
  }
  return v;
}

float outline(float kind, float angle, float phase) {
  if (kind < 0.5) return 1.0;
  if (kind < 1.5) {
    float s = sin(angle);
    float c = cos(angle);
    return (2.0 - 2.0 * s + s * sqrt(abs(c)) / (s + 1.4)) * 0.42;
  }
  return 1.0 + 0.14 * sin(3.0 * angle + phase) + 0.08 * sin(5.0 * angle - phase * 1.3);
}

void main() {
  vec2 pixel = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  vec2 index = floor(pixel / cell);
  vec2 point = (index + 0.5) * cell / dpr;

  float ring = 0.0;
  vec3 ringColor = accent;
  for (int i = 0; i < ${MAX_WAVES}; i++) {
    vec4 a = waves[i * 2];
    vec4 b = waves[i * 2 + 1];
    if (a.w <= 0.0) continue;
    vec2 v = point - a.xy;
    float angle = atan(-v.y, v.x);
    float shape = mix(1.0, outline(b.x, angle, b.z), b.y);
    shape *= 1.0 + 0.07 * sin(3.0 * angle + b.z + b.w) + 0.05 * sin(5.0 * angle - b.z * 1.7 - b.w * 1.3) + 0.03 * sin(9.0 * angle + b.w * 2.1);
    float d = length(v) - a.z * shape;
    float k = d > 0.0 ? d / ${WAVE_EDGE.toFixed(1)} : d / ${WAVE_TAIL.toFixed(1)};
    float w = exp(-k * k) * a.w;
    if (w > ring) {
      ring = w;
      ringColor = waveColors[i];
    }
  }

  float hover = 0.0;
  vec3 hoverColorSum = vec3(0.0);
  for (int i = 0; i < ${TRAIL}; i++) {
    vec4 t = trail[i];
    if (t.w <= 0.0) continue;
    vec2 v = point - t.xy;
    float w = t.w * exp(-dot(v, v) / (2.0 * t.z * t.z));
    hover += w;
    hoverColorSum += w * trailColors[i];
  }
  vec3 hoverTint = hover > 0.001 ? mix(color, hoverColorSum / hover, 0.85) : color;
  hover = min(hover, 1.0);

  mat2 turn = mat2(0.82, 0.57, -0.57, 0.82);
  vec2 q = turn * (point - drift);
  float blob = smoothNoise(vec2(q.x / 140.0, q.y / 80.0) + vec2(time * 0.04, 0.0)) * 0.62
    + smoothNoise(vec2(q.x / 62.0, q.y / 36.0) + vec2(3.7, time * 0.06)) * 0.38;
  float grain = smoothNoise(vec2(q.x / 30.0, q.y / 14.0) + vec2(time * 0.2, 7.3));
  float cloud = blob * (0.82 + 0.24 * grain);
  float mask = pow(smoothstep(0.42 - 0.2 * activity, 0.82, cloud), 2.1);

  float seed = hash(index);
  float epoch = floor(time * 0.08 * (0.4 + seed) + seed * 97.0);
  float character = floor(hash(index + epoch * 0.137) * count);
  vec2 local = fract(pixel / cell);
  float ink = pow(texture2D(atlas, vec2((character + local.x) / count, local.y)).a, 1.6);

  float baseVal = clamp(rest + haze * mask * (1.0 + 0.35 * activity), 0.0, 1.0);
  float hoverVal = clamp(hoverInk * hover * (0.72 + 0.28 * mask), 0.0, 1.0 - baseVal);
  float grey = ink * (baseVal + hoverVal);
  vec3 baseAndHoverColor = (baseVal + hoverVal) > 0.0001
    ? (color * baseVal + hoverTint * hoverVal) / (baseVal + hoverVal)
    : color;
  float waveInk = ink * ring * 0.78;
  float alpha = grey + waveInk - grey * waveInk;
  vec3 tint = baseAndHoverColor * grey * (1.0 - waveInk) + ringColor * waveInk;
  gl_FragColor = vec4(tint, alpha);
}
`;

type Wave = {
  x: number;
  y: number;
  kind: number;
  phase: number;
  strength: number;
  color?: string;
  age: MotionValue<number>;
};

type GlyphBackgroundProps = React.ComponentProps<"div"> & {
  glowColor?: string;
  shapeColor?: string;
  waveColors?: readonly string[];
  fontSize?: number;
  interactive?: boolean;
};

function usePageVisible() {
  return React.useSyncExternalStore(
    (onStoreChange) => {
      document.addEventListener("visibilitychange", onStoreChange);
      return () => {
        document.removeEventListener("visibilitychange", onStoreChange);
      };
    },
    () => document.visibilityState !== "hidden",
    () => true,
  );
}

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
}

function toRgb(color: string): [number, number, number] {
  const probe = document.createElement("canvas").getContext("2d");
  if (!probe) return [0.9, 0.9, 0.9];
  probe.fillStyle = color;
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
  return [r! / 255, g! / 255, b! / 255];
}

function toWaveRgb(color: string, isDark: boolean): [number, number, number] {
  const [r, g, b] = toRgb(color);
  if (!isDark) {
    // Preserve deep saturated warm hues cleanly against the stone canvas
    return [r * 0.84, g * 0.78, b * 0.74];
  }
  const peak = Math.max(r, g, b, 0.001);
  // Normalize chroma peak so saturated hues match the crisp luminance of #e5e5e5 on #000000
  let nr = Math.min(1, r / peak);
  let ng = Math.min(1, g / peak);
  let nb = Math.min(1, b / peak);
  const lum = 0.2126 * nr + 0.7152 * ng + 0.0722 * nb;
  const targetLum = 0.56;
  if (lum < targetLum) {
    const lift = Math.min(0.28, (targetLum - lum) * 0.65);
    nr = nr + (1 - nr) * lift;
    ng = ng + (1 - ng) * lift;
    nb = nb + (1 - nb) * lift;
  }
  return [nr, ng, nb];
}

function drawAtlas(cellWidth: number, cellHeight: number, font: string) {
  const atlas = document.createElement("canvas");
  atlas.width = Math.ceil(cellWidth * CHARACTERS.length);
  atlas.height = Math.ceil(cellHeight);
  const context = atlas.getContext("2d")!;
  context.font = font;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = "#fff";
  for (let i = 0; i < CHARACTERS.length; i++)
    context.fillText(CHARACTERS[i]!, (i + 0.5) * cellWidth, cellHeight / 2);
  return atlas;
}

type FrameData = {
  width: number;
  height: number;
  dpr: number;
  cell: [number, number];
  time: number;
  activity: number;
  drift: [number, number];
  color: [number, number, number];
  accent: [number, number, number];
  waves: Float32Array;
  waveColors: Float32Array;
  trail: Float32Array;
  trailColors: Float32Array;
  rest: number;
  haze: number;
  hoverInk: number;
};

function createRenderer(gl: WebGLRenderingContext) {
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  const program = gl.createProgram();
  if (!vertex || !fragment || !program) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const at = (name: string) => gl.getUniformLocation(program, name);
  const uniforms = {
    atlas: at("atlas"),
    size: at("size"),
    cell: at("cell"),
    dpr: at("dpr"),
    count: at("count"),
    time: at("time"),
    rest: at("rest"),
    haze: at("haze"),
    hoverInk: at("hoverInk"),
    activity: at("activity"),
    drift: at("drift"),
    color: at("color"),
    accent: at("accent"),
    waves: at("waves"),
    waveColors: at("waveColors"),
    trail: at("trail"),
    trailColors: at("trailColors"),
  };
  gl.uniform1i(uniforms.atlas, 0);
  gl.uniform1f(uniforms.count, CHARACTERS.length);
  gl.uniform1f(uniforms.rest, 0.015);
  gl.uniform1f(uniforms.haze, 0.17);
  gl.uniform1f(uniforms.hoverInk, 0.48);

  return {
    atlas(image: HTMLCanvasElement) {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        image,
      );
    },
    draw(frameData: FrameData) {
      gl.viewport(0, 0, frameData.width, frameData.height);
      gl.uniform2f(uniforms.size, frameData.width, frameData.height);
      gl.uniform2f(uniforms.cell, ...frameData.cell);
      gl.uniform1f(uniforms.dpr, frameData.dpr);
      gl.uniform1f(uniforms.time, frameData.time);
      gl.uniform1f(uniforms.rest, frameData.rest);
      gl.uniform1f(uniforms.haze, frameData.haze);
      gl.uniform1f(uniforms.hoverInk, frameData.hoverInk);
      gl.uniform1f(uniforms.activity, frameData.activity);
      gl.uniform2f(uniforms.drift, ...frameData.drift);
      gl.uniform3f(uniforms.color, ...frameData.color);
      gl.uniform3f(uniforms.accent, ...frameData.accent);
      gl.uniform4fv(uniforms.waves, frameData.waves);
      gl.uniform3fv(uniforms.waveColors, frameData.waveColors);
      gl.uniform4fv(uniforms.trail, frameData.trail);
      gl.uniform3fv(uniforms.trailColors, frameData.trailColors);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
    },
  };
}

function GlyphBackgroundContent({
  ref,
  glowColor,
  shapeColor,
  waveColors,
  fontSize = 10,
  interactive = true,
  className,
  children,
  onPointerMove,
  onPointerDown,
  ...props
}: GlyphBackgroundProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  React.useImperativeHandle(ref, () => containerRef.current as HTMLDivElement);

  const inView = useInView(containerRef);
  const pageVisible = usePageVisible();
  const reduce = Boolean(useReducedMotion());
  const playing = inView && pageVisible && !reduce;

  const wavesRef = React.useRef<Wave[]>([]);
  const trailRef = React.useRef<{ x: number; y: number; t: number; color?: string }[]>([]);
  const boundsRef = React.useRef<{ left: number; top: number; width: number; height: number }>({
    left: 0,
    top: 0,
    width: 0,
    height: 0,
  });
  const trailColorStateRef = React.useRef<{ color?: string; swappedAt: number }>({
    color: undefined,
    swappedAt: -1000,
  });
  const drawRef = React.useRef<(time: number) => void>(
    () => {},
  );
  const timeRef = React.useRef(0);
  const resizeRef = React.useRef(() => {});
  const activityRef = React.useRef({ value: 0, at: 0 });

  const options = { glowColor, shapeColor, waveColors, fontSize };
  const optionsRef = React.useRef(options);
  React.useLayoutEffect(() => {
    optionsRef.current = options;
  });

  const spawn = (x: number, y: number) => {
    const kind = 1 + Math.floor(Math.random() * 2);
    const phase = Math.random() * Math.PI * 2;
    const palette = optionsRef.current.waveColors;
    const pickedColor =
      palette && palette.length > 0
        ? palette[Math.floor(Math.random() * palette.length)]
        : undefined;
    for (const [delay, strength] of [
      [0, 1],
      [WAVE_GAP, 0.55],
    ] as const) {
      const wave: Wave = {
        x,
        y,
        kind,
        phase,
        strength,
        color: pickedColor,
        age: motionValue(0),
      };
      wavesRef.current = [...wavesRef.current.slice(1 - MAX_WAVES), wave];
      animate(wave.age, WAVE_LIFE, {
        duration: WAVE_LIFE,
        delay,
        ease: "linear",
      }).then(() => {
        wavesRef.current = wavesRef.current.filter((w) => w !== wave);
      });
    }
  };

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const gl = canvas.getContext("webgl", {
      premultipliedAlpha: true,
      preserveDrawingBuffer: false,
      antialias: false,
      powerPreference: "default",
      failIfMajorPerformanceCaveat: false,
    });
    const renderer = gl ? createRenderer(gl) : null;
    if (!renderer) return;

    let contextLost = false;
    const handleContextLost = (event: Event) => {
      event.preventDefault();
      contextLost = true;
    };
    const handleContextRestored = () => {
      contextLost = false;
      resize();
      draw(timeRef.current);
    };
    canvas.addEventListener("webglcontextlost", handleContextLost);
    canvas.addEventListener("webglcontextrestored", handleContextRestored);

    let width = 0;
    let height = 0;
    let dpr = 1;
    let cell: [number, number] = [7, 13];
    let colorKey = "";
    let lastDark = document.documentElement.classList.contains("dark");
    let cachedCssColor = "";
    let color: [number, number, number] = lastDark ? [0.9, 0.9, 0.9] : [0.09, 0.09, 0.09];
    let accent: [number, number, number] = lastDark ? [0.9, 0.9, 0.9] : [0.09, 0.09, 0.09];
    const waves = new Float32Array(MAX_WAVES * 8);
    const waveRgb = new Float32Array(MAX_WAVES * 3);
    const trail = new Float32Array(TRAIL * 4);
    const trailRgb = new Float32Array(TRAIL * 3);
    const waveColorCache = new Map<string, [number, number, number]>();

    const syncCssColor = () => {
      const isDark = document.documentElement.classList.contains("dark");
      const defaultInk = isDark ? "#e5e5e5" : "#171717";
      cachedCssColor = getComputedStyle(container).color || defaultInk;
      colorKey = "";
    };

    const resize = () => {
      const rect = container.getBoundingClientRect();
      boundsRef.current = {
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
      };
      width = rect.width;
      height = rect.height;
      dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 1.5));
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      const { fontSize: size } = optionsRef.current;
      const font = `${size * dpr}px Menlo, ui-monospace, SFMono-Regular, Consolas, monospace`;
      const measure = document.createElement("canvas").getContext("2d")!;
      measure.font = font;
      cell = [
        Math.max(1, Math.round(measure.measureText("0").width)),
        Math.max(1, Math.round(size * 1.25 * dpr)),
      ];
      renderer.atlas(drawAtlas(cell[0], cell[1], font));
      syncCssColor();
    };

    const draw = (time: number) => {
      if (contextLost || width === 0 || height === 0) return;
      const isDark = document.documentElement.classList.contains("dark");
      if (isDark !== lastDark) {
        lastDark = isDark;
        syncCssColor();
        waveColorCache.clear();
      }
      const { glowColor: glow, shapeColor: shape } = optionsRef.current;
      const defaultInk = isDark ? "#e5e5e5" : "#171717";
      const text = cachedCssColor || defaultInk;
      const key = `${isDark ? "d" : "l"}|${glow ?? text}|${shape ?? text}`;
      if (key !== colorKey) {
        colorKey = key;
        color = toRgb(glow ?? text);
        accent = toRgb(shape ?? text);
      }
      waves.fill(0);
      wavesRef.current.forEach((wave, i) => {
        const age = wave.age.get();
        if (age <= 0) return;
        const radius = (WAVE_SPEED * age) / (1 + WAVE_SLOWDOWN * age);
        const fade =
          Math.min(1, age / 0.05) *
          Math.exp(-Math.max(0, age - 0.4) / 1.3) *
          Math.min(1, (WAVE_LIFE - age) / 0.5);
        waves[i * 8] = wave.x;
        waves[i * 8 + 1] = wave.y;
        waves[i * 8 + 2] = radius;
        waves[i * 8 + 3] = fade * wave.strength;
        waves[i * 8 + 4] = wave.kind;
        waves[i * 8 + 5] = 0.12 + 0.5 * Math.min(1, age / 2.2);
        waves[i * 8 + 6] = wave.phase;
        waves[i * 8 + 7] = age * 3;

        let rgb = accent;
        if (wave.color) {
          let cached = waveColorCache.get(wave.color);
          if (!cached) {
            cached = toWaveRgb(wave.color, isDark);
            waveColorCache.set(wave.color, cached);
          }
          rgb = cached;
        }
        waveRgb[i * 3] = rgb[0];
        waveRgb[i * 3 + 1] = rgb[1];
        waveRgb[i * 3 + 2] = rgb[2];
      });
      trail.fill(0);
      trailRef.current.forEach((point, i) => {
        const age = (time - point.t) / TRAIL_LIFE;
        if (age < 0 || age >= 1) return;
        trail[i * 4] = point.x;
        trail[i * 4 + 1] = point.y;
        trail[i * 4 + 2] = 44 + 28 * age;
        trail[i * 4 + 3] = 0.56 * (1 - age) * (1 - age);

        let rgb = color;
        if (point.color) {
          let cached = waveColorCache.get(point.color);
          if (!cached) {
            cached = toWaveRgb(point.color, isDark);
            waveColorCache.set(point.color, cached);
          }
          rgb = cached;
        }
        trailRgb[i * 3] = rgb[0];
        trailRgb[i * 3 + 1] = rgb[1];
        trailRgb[i * 3 + 2] = rgb[2];
      });
      const seconds = time / 1000;
      const energy = activityRef.current;
      const activity =
        energy.value *
        Math.exp(-Math.max(0, time - energy.at) / ACTIVITY_DECAY);
      renderer.draw({
        activity,
        width: canvas.width,
        height: canvas.height,
        dpr,
        cell,
        time: seconds,
        drift: [DRIFT[0] * seconds, DRIFT[1] * seconds],
        color,
        accent,
        waves,
        waveColors: waveRgb,
        trail,
        trailColors: trailRgb,
        rest: isDark ? 0.015 : 0.036,
        haze: isDark ? 0.17 : 0.145,
        hoverInk: isDark ? 0.48 : 0.44,
      });
    };

    drawRef.current = draw;
    resizeRef.current = resize;
    resize();
    draw(timeRef.current);
    const observer = new ResizeObserver(() => {
      resize();
      draw(timeRef.current);
    });
    observer.observe(container);
    const themeObserver = new MutationObserver(() => {
      syncCssColor();
      waveColorCache.clear();
      draw(timeRef.current);
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    const syncBoundsScroll = () => {
      const rect = container.getBoundingClientRect();
      boundsRef.current = {
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
      };
    };
    window.addEventListener("scroll", syncBoundsScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", syncBoundsScroll);
      observer.disconnect();
      themeObserver.disconnect();
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      canvas.removeEventListener("webglcontextrestored", handleContextRestored);
      renderer.dispose();
      drawRef.current = () => {};
      resizeRef.current = () => {};
    };
  }, []);

  React.useEffect(() => {
    resizeRef.current();
    drawRef.current(timeRef.current);
  }, [fontSize]);

  React.useEffect(() => {
    drawRef.current(timeRef.current);
  }, [glowColor, shapeColor]);

  React.useEffect(() => {
    if (!playing) return;
    const tick = ({ delta }: { delta: number }) => {
      timeRef.current += Math.min(delta, 64);
      drawRef.current(timeRef.current);
    };
    frame.render(tick, true);
    return () => cancelFrame(tick);
  }, [playing]);

  const point = (event: React.PointerEvent<HTMLDivElement>) => {
    let b = boundsRef.current;
    if (b.width <= 0 || b.height <= 0) {
      const rect = event.currentTarget.getBoundingClientRect();
      b = { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
      boundsRef.current = b;
    }
    return { x: event.clientX - b.left, y: event.clientY - b.top };
  };

  const hasPositionClass =
    typeof className === "string" &&
    /\b(static|fixed|absolute|relative|sticky)\b/.test(className);

  return (
    <div
      ref={containerRef}
      data-slot="glyph-background"
      className={cn(
        !hasPositionClass && "relative",
        "size-full overflow-hidden",
        className,
      )}
      {...props}
      onPointerMove={(event) => {
        onPointerMove?.(event);
        if (!interactive || reduce) return;
        const { x, y } = point(event);
        const now = timeRef.current;
        const trail = trailRef.current;
        const last = trail[trail.length - 1];
        const energy = activityRef.current;
        const current =
          energy.value *
          Math.exp(-Math.max(0, now - energy.at) / ACTIVITY_DECAY);
        activityRef.current = {
          value: Math.min(
            1,
            current + (last ? Math.hypot(x - last.x, y - last.y) : 0) / 600,
          ),
          at: now,
        };
        if (last && Math.hypot(x - last.x, y - last.y) < 14) return;
        const palette = optionsRef.current.waveColors;
        if (palette && palette.length > 0) {
          if (
            !trailColorStateRef.current.color ||
            now - trailColorStateRef.current.swappedAt >= 320
          ) {
            trailColorStateRef.current = {
              color: palette[Math.floor(Math.random() * palette.length)],
              swappedAt: now,
            };
          }
        } else {
          trailColorStateRef.current = {
            color: undefined,
            swappedAt: -1000,
          };
        }
        while (trail.length > 0 && now - trail[0]!.t >= TRAIL_LIFE) {
          trail.shift();
        }
        if (trail.length >= TRAIL) {
          trail.shift();
        }
        trail.push({ x, y, t: now, color: trailColorStateRef.current.color });
      }}
      onPointerDown={(event) => {
        onPointerDown?.(event);
        if (!interactive || reduce) return;
        const { x, y } = point(event);
        spawn(x, y);
      }}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
      />
      {children}
    </div>
  );
}

function GlyphBackground(props: GlyphBackgroundProps) {
  return (
    <MotionConfig reducedMotion="user">
      <GlyphBackgroundContent {...props} />
    </MotionConfig>
  );
}

export { GlyphBackground, type GlyphBackgroundProps };

export default GlyphBackground;
