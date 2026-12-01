export type PipMood =
  | "idle"
  | "happy"
  | "star"
  | "heart"
  | "read"
  | "blink"
  | "surprised"
  | "curious"
  | "exclaim"
  | "dizzy";

export type PipGesture =
  | "idle"
  | "happy"
  | "wave"
  | "surprised"
  | "question"
  | "exclaim"
  | "explain"
  | "dizzy";

export type PipBadgeKind =
  | "none"
  | "happy"
  | "question"
  | "exclaim"
  | "shock"
  | "spark"
  | "dizzy";

export type PipGestureDescriptor = {
  id: PipGesture;
  label: string;
  mood: Exclude<PipMood, "blink">;
  excited: boolean;
  badgeKind: PipBadgeKind;
  showWaveHand: boolean;
  defaultDurationMs: number;
};

export const PIP_GESTURES: Record<PipGesture, PipGestureDescriptor> = {
  idle: {
    id: "idle",
    label: "Veille",
    mood: "idle",
    excited: false,
    badgeKind: "none",
    showWaveHand: false,
    defaultDurationMs: 0,
  },
  happy: {
    id: "happy",
    label: "Joie",
    mood: "happy",
    excited: true,
    badgeKind: "happy",
    showWaveHand: false,
    defaultDurationMs: 2400,
  },
  wave: {
    id: "wave",
    label: "Coucou de la main",
    mood: "happy",
    excited: true,
    badgeKind: "none",
    showWaveHand: true,
    defaultDurationMs: 2600,
  },
  surprised: {
    id: "surprised",
    label: "Étonné",
    mood: "surprised",
    excited: true,
    badgeKind: "shock",
    showWaveHand: false,
    defaultDurationMs: 2100,
  },
  question: {
    id: "question",
    label: "Questionnement",
    mood: "curious",
    excited: true,
    badgeKind: "question",
    showWaveHand: false,
    defaultDurationMs: 2800,
  },
  exclaim: {
    id: "exclaim",
    label: "Point d'exclamation",
    mood: "exclaim",
    excited: true,
    badgeKind: "exclaim",
    showWaveHand: false,
    defaultDurationMs: 2500,
  },
  explain: {
    id: "explain",
    label: "Présentation",
    mood: "read",
    excited: true,
    badgeKind: "spark",
    showWaveHand: false,
    defaultDurationMs: 3000,
  },
  dizzy: {
    id: "dizzy",
    label: "Le tournis",
    mood: "dizzy",
    excited: true,
    badgeKind: "dizzy",
    showWaveHand: false,
    defaultDurationMs: 3400,
  },
};

export const PIP_GESTURE_CYCLE: readonly PipGesture[] = [
  "wave",
  "surprised",
  "question",
  "exclaim",
  "happy",
];

export function getNextPipGesture(current: PipGesture): PipGesture {
  const idx = PIP_GESTURE_CYCLE.indexOf(current);
  if (idx < 0) return PIP_GESTURE_CYCLE[0]!;
  return PIP_GESTURE_CYCLE[(idx + 1) % PIP_GESTURE_CYCLE.length]!;
}

/**
 * Picks a contextual assistant gesture for a given presentation slide or tour step.
 */
export function pickPresentationGesture(
  stepIndex: number,
  totalSteps: number,
  title?: string,
  body?: string,
  hasLink?: boolean,
): PipGesture {
  const text = `${title ?? ""} ${body ?? ""}`.toLowerCase();

  if (text.includes("?")) {
    return "question";
  }
  if (
    hasLink ||
    text.includes("!") ||
    text.includes("clé") ||
    text.includes("découvrir")
  ) {
    return "exclaim";
  }
  if (stepIndex === 0) {
    return "wave";
  }
  if (totalSteps > 1 && stepIndex === totalSteps - 1) {
    return "exclaim";
  }
  if (stepIndex % 3 === 1) {
    return "question";
  }
  if (stepIndex % 3 === 2) {
    return "surprised";
  }
  return "explain";
}
