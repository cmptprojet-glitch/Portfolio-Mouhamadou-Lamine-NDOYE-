export type RGB = readonly [number, number, number];

// Dark transparent theme adaptation:
// Cool silver resting labels, pure white active labels, luminous coral active icons,
// bright pearl thread when moving fast, and subtle white grid dots on transparent black.
export const TAB_DIM: RGB = [152, 152, 162];
export const TAB_DIM_LIGHT: RGB = [78, 78, 88];
export const TAB_LIT: RGB = [255, 255, 255];
export const TAB_HOVER: RGB = [242, 242, 246];
export const TAB_HOVER_LIGHT: RGB = [20, 20, 24];
export const ICON_LIT: RGB = [255, 134, 96];
export const ICON_GLOW = "255,122,85";
export const FLOOR = "255,120,90";
export const CAUSTIC = "255,130,92";

export const DOT_INK: RGB = [235, 235, 244];
export const DOT_INK_LIGHT: RGB = [38, 38, 44];
export const DOT_HOT_TOP: RGB = [255, 146, 110];
export const DOT_HOT_FOOT: RGB = [242, 84, 45];
export const DOT_FLASH: RGB = [255, 176, 144];
export const DOT_UNLIT = "255,255,255";
export const DOT_UNLIT_LIGHT = "24,24,27";
export const DOT_GHOST = "255,255,255";
export const DOT_GHOST_LIGHT = "24,24,27";
