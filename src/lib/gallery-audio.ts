import * as React from "react";

const SFX_STORAGE_KEY = "mln-portfolio-sfx-volume-v2";
const DEFAULT_SFX_VOLUME = 0.2;
const MASTER_BOOST = 1.15;

let sharedAudioContext: AudioContext | null = null;
let masterGainNode: GainNode | null = null;
let masterCompressorNode: DynamicsCompressorNode | null = null;
let cachedNoiseBuffer: AudioBuffer | null = null;

function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_SFX_VOLUME;
  return Math.max(0, Math.min(1, value));
}

function readInitialVolume(): number {
  if (typeof window === "undefined") return DEFAULT_SFX_VOLUME;
  try {
    const raw = window.localStorage.getItem(SFX_STORAGE_KEY);
    if (raw === null) return DEFAULT_SFX_VOLUME;
    const parsed = Number.parseFloat(raw);
    return Number.isFinite(parsed) ? clampVolume(parsed) : DEFAULT_SFX_VOLUME;
  } catch {
    return DEFAULT_SFX_VOLUME;
  }
}

let currentSfxVolume = readInitialVolume();
const volumeListeners = new Set<(vol: number) => void>();

function applyMasterGain(ctx: AudioContext | null, vol: number) {
  if (!ctx || !masterGainNode) return;
  try {
    const linear =
      vol <= 0.001 ? 0 : Math.pow(clampVolume(vol), 1.18) * MASTER_BOOST;
    masterGainNode.gain.setTargetAtTime(linear, ctx.currentTime, 0.015);
  } catch {
    // Ignore audio param timing edge cases
  }
}

export function getSfxVolume(): number {
  return currentSfxVolume;
}

export function setSfxVolume(next: number) {
  const clamped = clampVolume(next);
  currentSfxVolume = clamped;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(SFX_STORAGE_KEY, clamped.toFixed(2));
    } catch {
      // Ignore storage failures
    }
  }
  applyMasterGain(sharedAudioContext, clamped);
  volumeListeners.forEach((cb) => cb(clamped));
}

export function useSfxVolume() {
  const [volume, setVolumeState] = React.useState<number>(currentSfxVolume);

  React.useEffect(() => {
    const listener = (vol: number) => setVolumeState(vol);
    volumeListeners.add(listener);
    return () => {
      volumeListeners.delete(listener);
    };
  }, []);

  const updateVolume = React.useCallback((next: number) => {
    setSfxVolume(next);
  }, []);

  return { volume, setVolume: updateVolume };
}

function getAudioContext(allowCreate: boolean): AudioContext | null {
  if (typeof window === "undefined") {
    return null;
  }
  if (currentSfxVolume <= 0.001 && !allowCreate) {
    return null;
  }
  try {
    if (!sharedAudioContext) {
      if (!allowCreate) return null;
      const AudioCtx =
        window.AudioContext ||
        (window as Window & { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      sharedAudioContext = new AudioCtx();
    }
    if (sharedAudioContext.state === "suspended") {
      if (!allowCreate) return null;
      void sharedAudioContext.resume();
    }
    return sharedAudioContext;
  } catch {
    return null;
  }
}

function getMasterDestination(ctx: AudioContext): AudioNode {
  if (!masterGainNode || masterGainNode.context !== ctx) {
    masterGainNode = ctx.createGain();
    masterCompressorNode = ctx.createDynamicsCompressor();
    masterCompressorNode.threshold.setValueAtTime(-16, ctx.currentTime);
    masterCompressorNode.knee.setValueAtTime(14, ctx.currentTime);
    masterCompressorNode.ratio.setValueAtTime(4.5, ctx.currentTime);
    masterCompressorNode.attack.setValueAtTime(0.003, ctx.currentTime);
    masterCompressorNode.release.setValueAtTime(0.16, ctx.currentTime);

    masterGainNode.connect(masterCompressorNode);
    masterCompressorNode.connect(ctx.destination);
    applyMasterGain(ctx, currentSfxVolume);
  }
  return masterGainNode;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (cachedNoiseBuffer && cachedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return cachedNoiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 0.25);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  cachedNoiseBuffer = buffer;
  return buffer;
}

function getRunningContext(): AudioContext | null {
  if (currentSfxVolume <= 0.001) return null;
  const ctx = getAudioContext(true);
  if (!ctx || ctx.state !== "running") return null;
  return ctx;
}

function connectWithPan(
  ctx: AudioContext,
  node: AudioNode,
  pan: number,
) {
  const dest = getMasterDestination(ctx);
  const clamped = Math.max(-0.85, Math.min(0.85, pan));
  if (typeof ctx.createStereoPanner === "function" && Math.abs(clamped) > 0.02) {
    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(clamped, ctx.currentTime);
    node.connect(panner);
    panner.connect(dest);
  } else {
    node.connect(dest);
  }
}

/**
 * Tactile feedback tick played when adjusting SFX volume
 */
export function playSfxPreviewTick() {
  if (currentSfxVolume <= 0.001) return;
  const ctx = getAudioContext(true);
  if (!ctx) return;
  try {
    const dest = getMasterDestination(ctx);
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.045);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.042, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.07);
  } catch {
    // Ignore audio errors
  }
}

/**
 * Warm paper folder fan open/close sound shared across certification folder card
 */
export function playFolderSound(action: "open" | "close") {
  if (currentSfxVolume <= 0.001) return;
  const ctx = getAudioContext(true);
  if (!ctx) return;
  try {
    const dest = getMasterDestination(ctx);
    const now = ctx.currentTime;
    const freqs =
      action === "open" ? [320, 460, 620] : [540, 380, 260];

    freqs.forEach((freq, idx) => {
      const start = now + idx * 0.028;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(
        action === "open" ? freq * 1.12 : freq * 0.88,
        start + 0.09,
      );
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.026, start + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.11);
      osc.connect(g);
      g.connect(dest);
      osc.start(start);
      osc.stop(start + 0.12);
    });
  } catch {
    // Ignore audio failures
  }
}

/**
 * Crisp miniature card hover tick inside the certification folder
 */
export function playFileTick() {
  if (currentSfxVolume <= 0.001) return;
  const ctx = getAudioContext(true);
  if (!ctx) return;
  try {
    const dest = getMasterDestination(ctx);
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(720, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.032);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.024, now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);
    osc.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + 0.042);
  } catch {
    // Ignore audio failures
  }
}

/**
 * Delicate crystalline air-brush + muted glass ping on 3D card hover
 */
export function playCardHoverSound() {
  if (currentSfxVolume <= 0.001) return;
  const ctx = getAudioContext(false);
  if (!ctx) return;
  try {
    const dest = getMasterDestination(ctx);
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(2400, now);
    filter.Q.setValueAtTime(5, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, now);
    noiseGain.gain.linearRampToValueAtTime(0.026, now + 0.005);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(dest);
    noise.start(now);
    noise.stop(now + 0.048);

    const ping = ctx.createOscillator();
    const pingGain = ctx.createGain();
    ping.type = "sine";
    ping.frequency.setValueAtTime(1046.5, now);
    pingGain.gain.setValueAtTime(0.0001, now);
    pingGain.gain.linearRampToValueAtTime(0.015, now + 0.004);
    pingGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);

    ping.connect(pingGain);
    pingGain.connect(dest);
    ping.start(now);
    ping.stop(now + 0.065);
  } catch {
    // Ignore audio synthesis failures on restricted devices
  }
}

/**
 * Warm sub-bass pulse + staggered low-passed glass chord when opening a 3D project
 */
export function playCardSelectSound() {
  if (currentSfxVolume <= 0.001) return;
  const ctx = getAudioContext(true);
  if (!ctx) return;
  try {
    const dest = getMasterDestination(ctx);
    const now = ctx.currentTime;

    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(130.81, now);
    sub.frequency.exponentialRampToValueAtTime(82.41, now + 0.14);
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.linearRampToValueAtTime(0.072, now + 0.01);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    sub.connect(subGain);
    subGain.connect(dest);
    sub.start(now);
    sub.stop(now + 0.17);

    const chordFilter = ctx.createBiquadFilter();
    chordFilter.type = "lowpass";
    chordFilter.frequency.setValueAtTime(900, now);
    chordFilter.frequency.exponentialRampToValueAtTime(2600, now + 0.14);
    chordFilter.connect(dest);

    const freqs = [392.0, 587.33, 783.99];
    freqs.forEach((freq, idx) => {
      const start = now + idx * 0.022;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.03 - idx * 0.004, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.24);
      osc.connect(gain);
      gain.connect(chordFilter);
      osc.start(start);
      osc.stop(start + 0.25);
    });
  } catch {
    // Ignore audio synthesis failures on restricted devices
  }
}

/**
 * Filtered downward air whoosh + soft fifth drop when closing the project viewer
 */
export function playModalCloseSound() {
  if (currentSfxVolume <= 0.001) return;
  const ctx = getAudioContext(true);
  if (!ctx) return;
  try {
    const dest = getMasterDestination(ctx);
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1900, now);
    filter.frequency.exponentialRampToValueAtTime(340, now + 0.13);
    filter.Q.setValueAtTime(1.5, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(0.032, now + 0.014);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(dest);
    noise.start(now);
    noise.stop(now + 0.15);

    const body = ctx.createOscillator();
    const bGain = ctx.createGain();
    body.type = "sine";
    body.frequency.setValueAtTime(349.23, now);
    body.frequency.exponentialRampToValueAtTime(220.0, now + 0.11);
    bGain.gain.setValueAtTime(0.0001, now);
    bGain.gain.linearRampToValueAtTime(0.028, now + 0.01);
    bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    body.connect(bGain);
    bGain.connect(dest);
    body.start(now);
    body.stop(now + 0.13);
  } catch {
    // Ignore audio synthesis failures on restricted devices
  }
}

/**
 * Heartbeat "lub-dub" + warm harp pluck on Like; soft damped wood tap on Unlike
 */
export function playLikeSound(liked: boolean) {
  if (currentSfxVolume <= 0.001) return;
  const ctx = getAudioContext(true);
  if (!ctx) return;
  try {
    const dest = getMasterDestination(ctx);
    const now = ctx.currentTime;
    if (liked) {
      [0, 0.075].forEach((offset, idx) => {
        const beat = ctx.createOscillator();
        const bGain = ctx.createGain();
        beat.type = "sine";
        beat.frequency.setValueAtTime(idx === 0 ? 115 : 135, now + offset);
        beat.frequency.exponentialRampToValueAtTime(62, now + offset + 0.055);
        bGain.gain.setValueAtTime(0.0001, now + offset);
        bGain.gain.linearRampToValueAtTime(
          idx === 0 ? 0.058 : 0.068,
          now + offset + 0.008,
        );
        bGain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.07);
        beat.connect(bGain);
        bGain.connect(dest);
        beat.start(now + offset);
        beat.stop(now + offset + 0.08);
      });

      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(2200, now);
      lp.connect(dest);

      [523.25, 659.25, 987.77].forEach((freq, idx) => {
        const start = now + 0.04 + idx * 0.032;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, start);
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(0.03, start + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);
        osc.connect(g);
        g.connect(lp);
        osc.start(start);
        osc.stop(start + 0.24);
      });
    } else {
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(520, now);
      lp.connect(dest);

      const tap = ctx.createOscillator();
      const gain = ctx.createGain();
      tap.type = "triangle";
      tap.frequency.setValueAtTime(240, now);
      tap.frequency.exponentialRampToValueAtTime(135, now + 0.06);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.036, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
      tap.connect(gain);
      gain.connect(lp);
      tap.start(now);
      tap.stop(now + 0.085);
    }
  } catch {
    // Ignore audio synthesis failures on restricted devices
  }
}

/**
 * Crisp mechanical camera-shutter / slide snap when switching thumbnails
 */
export function playThumbnailTick() {
  if (currentSfxVolume <= 0.001) return;
  const ctx = getAudioContext(true);
  if (!ctx) return;
  try {
    const dest = getMasterDestination(ctx);
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(2800, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(0.032, now + 0.002);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
    noise.connect(hp);
    hp.connect(nGain);
    nGain.connect(dest);
    noise.start(now);
    noise.stop(now + 0.03);

    const click = ctx.createOscillator();
    const cGain = ctx.createGain();
    click.type = "sine";
    click.frequency.setValueAtTime(190, now);
    click.frequency.exponentialRampToValueAtTime(95, now + 0.025);
    cGain.gain.setValueAtTime(0.0001, now);
    cGain.gain.linearRampToValueAtTime(0.036, now + 0.003);
    cGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
    click.connect(cGain);
    cGain.connect(dest);
    click.start(now);
    click.stop(now + 0.04);
  } catch {
    // Ignore audio synthesis failures on restricted devices
  }
}

/**
 * Unlocks shared AudioContext on user gesture so ambient/intro audio can play cleanly
 */
export function unlockGalleryAudio() {
  const ctx = getAudioContext(true);
  if (ctx && ctx.state === "suspended") {
    void ctx.resume();
  }
}

/**
 * Soft aerodynamic entry puff when an avatar enters from off-screen
 */
export function playAvatarPopSound(pan = 0) {
  const ctx = getRunningContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(520, now);
    bp.frequency.exponentialRampToValueAtTime(1450, now + 0.075);
    bp.Q.setValueAtTime(1.8, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(0.028, now + 0.014);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

    noise.connect(bp);
    bp.connect(nGain);
    connectWithPan(ctx, nGain, pan);
    noise.start(now);
    noise.stop(now + 0.12);

    const thump = ctx.createOscillator();
    const tGain = ctx.createGain();
    thump.type = "sine";
    thump.frequency.setValueAtTime(145, now);
    thump.frequency.exponentialRampToValueAtTime(68, now + 0.05);
    tGain.gain.setValueAtTime(0.0001, now);
    tGain.gain.linearRampToValueAtTime(0.032, now + 0.006);
    tGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    thump.connect(tGain);
    connectWithPan(ctx, tGain, pan);
    thump.start(now);
    thump.stop(now + 0.065);
  } catch {
    // Ignore audio failures
  }
}

/**
 * Smooth air-glide whoosh synced to live character velocity and horizontal screen position
 */
export function playAvatarMoveWhoosh(speedNorm: number, pan = 0) {
  const ctx = getRunningContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const intensity = Math.max(0.2, Math.min(1, speedNorm));
    const dur = 0.11 + intensity * 0.07;

    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(340 + intensity * 180, now);
    bp.frequency.exponentialRampToValueAtTime(860 + intensity * 920, now + dur * 0.45);
    bp.frequency.exponentialRampToValueAtTime(310, now + dur);
    bp.Q.setValueAtTime(1.5, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.015 + intensity * 0.024, now + dur * 0.35);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    noise.connect(bp);
    bp.connect(gain);
    connectWithPan(ctx, gain, pan);
    noise.start(now);
    noise.stop(now + dur + 0.015);
  } catch {
    // Ignore audio failures
  }
}

/**
 * Clean magnetic matte snap as each character locks into the upper rally row
 */
export function playAvatarAlignSound(pan = 0) {
  const ctx = getRunningContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(1750, now);
    bp.Q.setValueAtTime(2.6, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(0.02, now + 0.003);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);

    noise.connect(bp);
    bp.connect(nGain);
    connectWithPan(ctx, nGain, pan);
    noise.start(now);
    noise.stop(now + 0.03);

    const body = ctx.createOscillator();
    const bGain = ctx.createGain();
    body.type = "sine";
    body.frequency.setValueAtTime(150, now);
    body.frequency.exponentialRampToValueAtTime(82, now + 0.036);
    bGain.gain.setValueAtTime(0.0001, now);
    bGain.gain.linearRampToValueAtTime(0.03, now + 0.004);
    bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);

    body.connect(bGain);
    connectWithPan(ctx, bGain, pan);
    body.start(now);
    body.stop(now + 0.05);
  } catch {
    // Ignore audio failures
  }
}

/**
 * Sleek optical/mechanical transformation swoosh when the spheres become cursors
 */
export function playAvatarMorphSound() {
  const ctx = getRunningContext();
  if (!ctx) return;
  try {
    const dest = getMasterDestination(ctx);
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(420, now);
    bp.frequency.exponentialRampToValueAtTime(2100, now + 0.16);
    bp.frequency.exponentialRampToValueAtTime(750, now + 0.28);
    bp.Q.setValueAtTime(1.8, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(0.036, now + 0.07);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);

    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(dest);
    noise.start(now);
    noise.stop(now + 0.31);

    const click = ctx.createOscillator();
    const cGain = ctx.createGain();
    click.type = "triangle";
    click.frequency.setValueAtTime(210, now + 0.08);
    click.frequency.exponentialRampToValueAtTime(92, now + 0.14);
    cGain.gain.setValueAtTime(0.0001, now + 0.08);
    cGain.gain.linearRampToValueAtTime(0.03, now + 0.088);
    cGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);

    click.connect(cGain);
    cGain.connect(dest);
    click.start(now + 0.08);
    click.stop(now + 0.16);
  } catch {
    // Ignore audio failures
  }
}

/**
 * Authentic dual-phase desktop mouse click (press + spring release) when selecting letters
 */
export function playCursorSelectSound(pan = 0) {
  const ctx = getRunningContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;

    const pressNoise = ctx.createBufferSource();
    pressNoise.buffer = getNoiseBuffer(ctx);
    const pressBp = ctx.createBiquadFilter();
    pressBp.type = "bandpass";
    pressBp.frequency.setValueAtTime(2450, now);
    pressBp.Q.setValueAtTime(2.8, now);
    const pNGain = ctx.createGain();
    pNGain.gain.setValueAtTime(0.0001, now);
    pNGain.gain.linearRampToValueAtTime(0.04, now + 0.002);
    pNGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.015);
    pressNoise.connect(pressBp);
    pressBp.connect(pNGain);
    connectWithPan(ctx, pNGain, pan);
    pressNoise.start(now);
    pressNoise.stop(now + 0.02);

    const pressBody = ctx.createOscillator();
    const pBGain = ctx.createGain();
    pressBody.type = "triangle";
    pressBody.frequency.setValueAtTime(220, now);
    pressBody.frequency.exponentialRampToValueAtTime(85, now + 0.016);
    pBGain.gain.setValueAtTime(0.0001, now);
    pBGain.gain.linearRampToValueAtTime(0.036, now + 0.002);
    pBGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
    pressBody.connect(pBGain);
    connectWithPan(ctx, pBGain, pan);
    pressBody.start(now);
    pressBody.stop(now + 0.024);

    const relAt = now + 0.026;
    const relNoise = ctx.createBufferSource();
    relNoise.buffer = getNoiseBuffer(ctx);
    const relBp = ctx.createBiquadFilter();
    relBp.type = "bandpass";
    relBp.frequency.setValueAtTime(3200, relAt);
    relBp.Q.setValueAtTime(3.2, relAt);
    const rNGain = ctx.createGain();
    rNGain.gain.setValueAtTime(0.0001, relAt);
    rNGain.gain.linearRampToValueAtTime(0.024, relAt + 0.002);
    rNGain.gain.exponentialRampToValueAtTime(0.0001, relAt + 0.012);
    relNoise.connect(relBp);
    relBp.connect(rNGain);
    connectWithPan(ctx, rNGain, pan);
    relNoise.start(relAt);
    relNoise.stop(relAt + 0.016);
  } catch {
    // Ignore audio failures
  }
}

/**
 * Tactile damped mechanical keyboard keystroke for the typing name animation
 */
export function playKeystrokeSound(isLineBreak = false) {
  const ctx = getRunningContext();
  if (!ctx) return;
  try {
    const dest = getMasterDestination(ctx);
    const now = ctx.currentTime;
    const jitter = 0.92 + Math.random() * 0.16;

    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime((isLineBreak ? 2100 : 2850) * jitter, now);
    bp.Q.setValueAtTime(2.3, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(isLineBreak ? 0.04 : 0.03, now + 0.002);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.014);
    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(dest);
    noise.start(now);
    noise.stop(now + 0.02);

    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(isLineBreak ? 760 : 960, now);
    lp.connect(dest);

    const thock = ctx.createOscillator();
    const tGain = ctx.createGain();
    thock.type = "triangle";
    thock.frequency.setValueAtTime((isLineBreak ? 140 : 185) * jitter, now);
    thock.frequency.exponentialRampToValueAtTime(isLineBreak ? 56 : 70, now + 0.022);
    tGain.gain.setValueAtTime(0.0001, now);
    tGain.gain.linearRampToValueAtTime(isLineBreak ? 0.048 : 0.036, now + 0.002);
    tGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.026);
    thock.connect(tGain);
    tGain.connect(lp);
    thock.start(now);
    thock.stop(now + 0.03);
  } catch {
    // Ignore audio failures
  }
}

/**
 * Subtle matte air micro-tick when hovering navigation links or subtle UI buttons
 */
export function playNavHoverSound() {
  const ctx = getRunningContext();
  if (!ctx) return;
  try {
    const dest = getMasterDestination(ctx);
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(3100, now);
    bp.Q.setValueAtTime(3.6, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(0.016, now + 0.002);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);

    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(dest);
    noise.start(now);
    noise.stop(now + 0.025);

    const osc = ctx.createOscillator();
    const oGain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(740, now + 0.022);
    oGain.gain.setValueAtTime(0.0001, now);
    oGain.gain.linearRampToValueAtTime(0.011, now + 0.003);
    oGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

    osc.connect(oGain);
    oGain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.032);
  } catch {
    // Ignore audio failures
  }
}

/**
 * Clean minimalist magnetic detent click for navigation items and secondary buttons
 */
export function playNavClickSound() {
  if (currentSfxVolume <= 0.001) return;
  const ctx = getAudioContext(true);
  if (!ctx) return;
  try {
    const dest = getMasterDestination(ctx);
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(2200, now);
    bp.Q.setValueAtTime(2.6, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(0.028, now + 0.002);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);

    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(dest);
    noise.start(now);
    noise.stop(now + 0.028);

    const body = ctx.createOscillator();
    const bGain = ctx.createGain();
    body.type = "sine";
    body.frequency.setValueAtTime(175, now);
    body.frequency.exponentialRampToValueAtTime(92, now + 0.035);
    bGain.gain.setValueAtTime(0.0001, now);
    bGain.gain.linearRampToValueAtTime(0.038, now + 0.003);
    bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);

    body.connect(bGain);
    bGain.connect(dest);
    body.start(now);
    body.stop(now + 0.048);
  } catch {
    // Ignore audio failures
  }
}

/**
 * Delicate minimal scramble shimmer synchronized with CTA button text hover
 */
export function playCtaScrambleHoverSound() {
  const ctx = getRunningContext();
  if (!ctx) return;
  try {
    const dest = getMasterDestination(ctx);
    const now = ctx.currentTime;
    const offsets = [0, 0.045, 0.095];

    offsets.forEach((offset, idx) => {
      const start = now + offset;
      const noise = ctx.createBufferSource();
      noise.buffer = getNoiseBuffer(ctx);

      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(2400 + idx * 450, start);
      bp.Q.setValueAtTime(3.2, start);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.016 - idx * 0.0025, start + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.028);

      noise.connect(bp);
      bp.connect(g);
      g.connect(dest);
      noise.start(start);
      noise.stop(start + 0.032);
    });
  } catch {
    // Ignore audio failures
  }
}

/**
 * Warm low-passed obsidian click + quiet fifth harmonic on primary CTA activation
 */
export function playCtaConfirmSound() {
  if (currentSfxVolume <= 0.001) return;
  const ctx = getAudioContext(true);
  if (!ctx) return;
  try {
    const dest = getMasterDestination(ctx);
    const now = ctx.currentTime;

    const sub = ctx.createOscillator();
    const sGain = ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(140, now);
    sub.frequency.exponentialRampToValueAtTime(76, now + 0.09);
    sGain.gain.setValueAtTime(0.0001, now);
    sGain.gain.linearRampToValueAtTime(0.056, now + 0.006);
    sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    sub.connect(sGain);
    sGain.connect(dest);
    sub.start(now);
    sub.stop(now + 0.12);

    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(1400, now);
    lp.connect(dest);

    [293.66, 440.0].forEach((freq, idx) => {
      const start = now + idx * 0.018;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.026, start + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.15);
      osc.connect(g);
      g.connect(lp);
      osc.start(start);
      osc.stop(start + 0.16);
    });
  } catch {
    // Ignore audio failures
  }
}

/**
 * Playful swirling harmonic wobble when Pip gets dizzy ("le tournis")
 */
export function playDizzySound() {
  if (currentSfxVolume <= 0.001) return;
  const ctx = getAudioContext(true);
  if (!ctx) return;
  try {
    const dest = getMasterDestination(ctx);
    const now = ctx.currentTime;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(1900, now);
    lp.connect(dest);

    const freqs = [580, 460, 620, 410, 520];
    freqs.forEach((freq, idx) => {
      const start = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.84, start + 0.06);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.034, start + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.075);
      osc.connect(g);
      g.connect(lp);
      osc.start(start);
      osc.stop(start + 0.085);
    });
  } catch {
    // Ignore audio failures
  }
}
