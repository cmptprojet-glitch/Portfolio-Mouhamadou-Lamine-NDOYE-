import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import { ImagePlus } from "lucide-react";
import {
  playAvatarMoveWhoosh,
  playAvatarPopSound,
} from "../../lib/gallery-audio";
import { useLanguage } from "../../lib/i18n";
import { useTextScale } from "../../lib/text-scale";
import { CursorSelectionReveal } from "./cursor-selection-reveal";
import { getNextPipGesture, type PipGesture } from "./pip-gestures";
import { PipHands, PipRobot } from "./pip-robot";

const GREEN_CURSOR_COLOR = "#16A34A";

type AboutProfileRevealProps = {
  active: boolean;
  startDelayMs?: number;
};

export function AboutProfileReveal({
  active,
  startDelayMs = 1150,
}: AboutProfileRevealProps) {
  const { lang } = useLanguage();
  const { factor } = useTextScale();
  const reduceMotion = Boolean(useReducedMotion());

  const [hovered, setHovered] = React.useState(false);
  const [manualGesture, setManualGesture] = React.useState<PipGesture | null>(
    null,
  );
  const [gestureNonce, setGestureNonce] = React.useState(0);
  const [pipFlightPhase, setPipFlightPhase] = React.useState<
    "waiting" | "flying" | "landed"
  >(() => (reduceMotion && active ? "landed" : "waiting"));
  const [welcomeWave, setWelcomeWave] = React.useState(false);

  React.useEffect(() => {
    if (!active) {
      setPipFlightPhase("waiting");
      setWelcomeWave(false);
      return;
    }

    if (reduceMotion) {
      setPipFlightPhase("landed");
      setWelcomeWave(false);
      return;
    }

    setPipFlightPhase("waiting");
    setWelcomeWave(false);

    // Launch aerial flight cleanly right as the profile card finishes its cursor reveal
    const launchAt = startDelayMs + 1650;
    const landAt = launchAt + 1120;
    const settleAt = landAt + 1650;

    const tFly = window.setTimeout(() => {
      setPipFlightPhase("flying");
      playAvatarMoveWhoosh(0.85, 0.35);
    }, launchAt);

    const tLand = window.setTimeout(() => {
      setPipFlightPhase("landed");
      setWelcomeWave(true);
      playAvatarPopSound(0.25);
    }, landAt);

    const tSettle = window.setTimeout(() => {
      setWelcomeWave(false);
    }, settleAt);

    return () => {
      window.clearTimeout(tFly);
      window.clearTimeout(tLand);
      window.clearTimeout(tSettle);
    };
  }, [active, reduceMotion, startDelayMs]);

  React.useEffect(() => {
    if (!manualGesture) return;
    const timer = window.setTimeout(() => {
      setManualGesture(null);
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [manualGesture, gestureNonce]);

  const activeGesture: PipGesture =
    manualGesture ??
    (pipFlightPhase === "flying"
      ? "exclaim"
      : welcomeWave || hovered
        ? "wave"
        : "idle");

  const pipVisible = pipFlightPhase !== "waiting";
  const handsVisible = pipFlightPhase === "landed";

  return (
    <div
      className="pointer-events-auto relative pt-[46px]"
      style={{ "--readable-scale": String(factor) } as React.CSSProperties}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Pip arrives flying smoothly from above-right and lands onto the card edge */}
      <motion.div
        aria-hidden={!pipVisible}
        initial={
          reduceMotion
            ? false
            : { opacity: 0, x: 150, y: -175, rotate: 15, scale: 0.72 }
        }
        animate={
          reduceMotion
            ? { opacity: active ? 1 : 0, x: 0, y: 0, rotate: 0, scale: 1 }
            : pipFlightPhase === "waiting"
              ? { opacity: 0, x: 150, y: -175, rotate: 15, scale: 0.72 }
              : pipFlightPhase === "flying"
                ? {
                    opacity: [0, 1, 1],
                    x: [150, 48, 0],
                    y: [-175, -96, 0],
                    rotate: [15, -7, 0],
                    scale: [0.72, 1.06, 1],
                  }
                : { opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 }
        }
        transition={
          pipFlightPhase === "flying" && !reduceMotion
            ? {
                duration: 1.12,
                times: [0, 0.56, 1],
                ease: [0.16, 1, 0.3, 1],
              }
            : { duration: reduceMotion ? 0 : 0.25, ease: "easeOut" }
        }
        className="pointer-events-auto absolute left-6 top-[4px] z-0 sm:left-8 sm:top-[5px]"
      >
        <PipRobot
          scale={0.34}
          gesture={activeGesture}
          gestureTrigger={gestureNonce}
          excited={hovered || welcomeWave || Boolean(manualGesture)}
          interactive
          onClick={() => {
            playAvatarPopSound(0);
            setGestureNonce((n) => n + 1);
            setManualGesture((prev) =>
              getNextPipGesture(prev ?? activeGesture),
            );
          }}
          ariaLabel={
            lang === "fr"
              ? "Animer l'assistant Pip sur la carte profil"
              : "Animate Pip assistant on profile card"
          }
        />
      </motion.div>

      {/* Pip gripping hands appear in front of the top-left border once Pip lands */}
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: -8, scale: 0.85 }}
        animate={{
          opacity: handsVisible ? 1 : 0,
          y: handsVisible ? 0 : -8,
          scale: handsVisible ? 1 : 0.85,
        }}
        transition={{ duration: reduceMotion ? 0 : 0.26, ease: "easeOut" }}
        className="pointer-events-none absolute left-[22px] top-[40px] z-20 sm:left-[30px] sm:top-[41px]"
      >
        <PipHands scale={0.34} waving={activeGesture === "wave"} />
      </motion.div>

      {/* Cursor Selection Reveal wraps ONLY the profile card so Pip flies in independently */}
      <CursorSelectionReveal
        active={active}
        color={GREEN_CURSOR_COLOR}
        direction="top-left-to-bottom-right"
        startDelayMs={startDelayMs}
        className="relative z-10 w-fit"
      >
        <article
          tabIndex={0}
          aria-label={
            lang === "fr"
              ? "Profil de Mouhamadou Lamine NDOYE"
              : "Mouhamadou Lamine NDOYE profile"
          }
          className="about-profile-card relative z-10"
        >
          <div
            className="about-profile-media"
            role="img"
            aria-label={
              lang === "fr"
                ? "Emplacement réservé pour la photo de portrait"
                : "Portrait photo placeholder"
            }
          >
            <ImagePlus
              className="about-profile-media-icon"
              strokeWidth={1.35}
              aria-hidden="true"
            />
          </div>
          <section className="about-profile-content">
            <h2>Mouhamadou Lamine NDOYE</h2>
            <p>
              {lang === "fr"
                ? "Passionné d'IA · Étudiant · Autodidacte · Créateur de contenu · Vibe Codeur"
                : "AI Enthusiast · Student · Self-Taught · Content Creator · Vibe Coder"}
            </p>
          </section>
        </article>
      </CursorSelectionReveal>
    </div>
  );
}
