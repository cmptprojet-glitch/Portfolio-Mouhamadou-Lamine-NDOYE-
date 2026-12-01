export const DT_FIRST = 1 / 60;
export const DT_MAX = 0.04;

export const DEMO: readonly (readonly [number, number, 0 | 1])[] = [
  [0.25, 1, 0],
  [0.65, 1, 1],
  [1.25, 0, 0],
  [1.65, 0, 1],
];
export const DEMO_DURATION = 2.15;
export const LOOP = 10.6;
export const LOOP_REARM = 0.05;
export const CLICK_WINDOW = 0.2;
export const PRESS = 0.16;
export const CURSOR_PRESSED = 0.9;
export const CURSOR_RATE = 7.5;
export const HAND_BACK = 4;

export const PILL_K0 = 300;
export const PILL_K_LEAD = 230;
export const PILL_K_TRAIL = 150;
export const PILL_K_RATE = 6;
export const PILL_DAMPING = 1.0;

export const HOVER_K = 420;
export const HOVER_C = 36;
export const FADE_K = 200;
export const FADE_C = 26;

export const SPEED_THIN = 35;
export const FOCUS_THIN = 0.12;
export const FOCUS_K = 90;
export const FOCUS_C = 17;
export const FOCUS_MAX = 1.25;
export const BLOOM = 0.75;
export const REARM = 0.4;
export const PULSE_DECAY = 0.12;

export const FOLLOW_RATE = 9;
export const TILT_RATE = 6;
export const TILT = -0.05;
export const TILT_MAX = 10;

export const BEAM_OPACITY: readonly [number, number] = [0.45, 1];
export const RIM_WIDTH: readonly [number, number] = [0.3, 0.9];
export const RIM_OPACITY = 0.35;
export const RIM_OPACITY_GAIN = 0.65;

export const FLOOR_LEFT = 0.6;
export const FLOOR_WIDTH = 1.2;
export const FLOOR_ALPHA = 0.16;
export const FLOOR_FOCUS = 0.2;
export const FLOOR_PULSE = 0.24;

export const CAUSTIC_FOCUS = 0.16;
export const CAUSTIC_PULSE = 0.26;

export const LIT_RATE = 9;
export const COVER_SPAN = 0.7;
export const COVER = 0.6;
export const HOVER_LIT = 0.45;
export const ICON_ON = 0.02;
export const GLOW_ON = 0.05;
export const GLOW = 7;
export const GLOW_ALPHA = 0.55;
