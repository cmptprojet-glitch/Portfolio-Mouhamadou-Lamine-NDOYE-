import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import { Languages, Laptop, Megaphone } from "lucide-react";
import { playAvatarPopSound } from "../../lib/gallery-audio";
import { useLanguage } from "../../lib/i18n";
import { useTextScale } from "../../lib/text-scale";
import { cn } from "../../lib/utils";
import { getNextPipGesture, type PipGesture } from "./pip-gestures";
import { PipHands, PipRobot } from "./pip-robot";
import { SkillFlipCard } from "./skill-flip-card";

type SkillEntry = {
  categoryFr: string;
  categoryEn: string;
  descriptionFr: string;
  descriptionEn: string;
  gesture: PipGesture;
};

const COMPUTER_SKILLS: readonly SkillEntry[] = [
  {
    categoryFr: "Design & Présentation",
    categoryEn: "Design & Decks",
    descriptionFr: "Canva, création de présentations",
    descriptionEn: "Canva, visual presentation design",
    gesture: "exclaim",
  },
  {
    categoryFr: "Réseaux sociaux",
    categoryEn: "Social Media",
    descriptionFr: "Maîtrise des réseaux sociaux, création de contenu informatif",
    descriptionEn: "Social platform strategy, informative content creation",
    gesture: "wave",
  },
  {
    categoryFr: "Intelligence Artificielle",
    categoryEn: "Artificial Intelligence",
    descriptionFr: "Maîtrise de l’IA (Google AI Studio, Claude, ChatGPT…)",
    descriptionEn: "AI fluency (Google AI Studio, Claude, ChatGPT…)",
    gesture: "surprised",
  },
  {
    categoryFr: "Développement Web",
    categoryEn: "Web Development",
    descriptionFr: "Vibe codeur (création de sites internet fluides)",
    descriptionEn: "Vibe coder (building fluid, interactive websites)",
    gesture: "question",
  },
];

export function AboutSkillsPanel({ className }: { className?: string }) {
  const { lang } = useLanguage();
  const { factor, level } = useTextScale();
  const reduceMotion = Boolean(useReducedMotion());
  const [computerHovered, setComputerHovered] = React.useState(false);
  const [hoveredSkillGesture, setHoveredSkillGesture] =
    React.useState<PipGesture | null>(null);
  const [manualGesture, setManualGesture] = React.useState<PipGesture | null>(
    null,
  );
  const [gestureNonce, setGestureNonce] = React.useState(0);

  React.useEffect(() => {
    if (!manualGesture) return;
    const timer = window.setTimeout(() => {
      setManualGesture(null);
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [manualGesture, gestureNonce]);

  const activeGesture: PipGesture =
    manualGesture ??
    hoveredSkillGesture ??
    (computerHovered ? "wave" : "idle");

  const cardHint =
    lang === "fr" ? "Appuyer ou survoler" : "Tap or hover";

  const isEnlarged = level !== "normal";

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduceMotion ? undefined : { opacity: 0, y: 8 }}
      transition={{ duration: reduceMotion ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
      style={{ "--readable-scale": String(factor) } as React.CSSProperties}
      className={cn(
        "pointer-events-auto grid w-full max-w-[min(94vw,420px)] grid-cols-1 gap-3.5 text-left sm:max-w-2xl sm:grid-cols-2 sm:gap-5 md:max-w-[40rem] lg:max-w-[47rem] lg:gap-5 xl:max-w-[54rem] xl:gap-6 2xl:max-w-[60rem]",
        className,
      )}
    >
      <div
        className="relative pt-[66px] sm:col-span-2 sm:pt-[74px]"
        onMouseEnter={() => setComputerHovered(true)}
        onMouseLeave={() => {
          setComputerHovered(false);
          setHoveredSkillGesture(null);
        }}
      >
        <div className="pointer-events-auto absolute left-1/2 top-[12px] z-0 -translate-x-1/2 sm:top-[16px]">
          <PipRobot
            scale={0.44}
            gesture={activeGesture}
            gestureTrigger={gestureNonce}
            excited={computerHovered || Boolean(manualGesture)}
            onClick={() => {
              playAvatarPopSound(0);
              setGestureNonce((n) => n + 1);
              setManualGesture((prev) =>
                getNextPipGesture(prev ?? activeGesture),
              );
            }}
            ariaLabel={
              lang === "fr"
                ? "Animer l'assistant Pip"
                : "Animate Pip assistant"
            }
          />
        </div>

        <div className="pointer-events-none absolute left-1/2 top-[59px] z-20 -translate-x-1/2 sm:top-[67px]">
          <PipHands scale={0.44} waving={activeGesture === "wave"} />
        </div>

        <SkillFlipCard
          title={lang === "fr" ? "Compétences informatiques" : "Tech & Computer Skills"}
          subtitle={cardHint}
          icon={
            <Laptop
              className="h-full w-full fill-none stroke-current"
              strokeWidth={1.75}
            />
          }
          className={cn(
            "relative z-10",
            isEnlarged
              ? "min-h-[250px] sm:min-h-[260px] lg:min-h-[275px] xl:min-h-[290px]"
              : "min-h-[214px] sm:min-h-[222px] lg:min-h-[240px] xl:min-h-[256px] 2xl:min-h-[274px]",
          )}
        >
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-x-6 sm:gap-y-3">
            {COMPUTER_SKILLS.map((skill) => (
              <li
                key={skill.categoryFr}
                onMouseEnter={() => setHoveredSkillGesture(skill.gesture)}
                onMouseLeave={() => setHoveredSkillGesture(null)}
                className="leading-snug transition-colors"
              >
                <span className="font-semibold text-neutral-950">
                  {lang === "fr" ? skill.categoryFr : skill.categoryEn} :{" "}
                </span>
                <span className="text-neutral-700">
                  {lang === "fr" ? skill.descriptionFr : skill.descriptionEn}
                </span>
              </li>
            ))}
          </ul>
        </SkillFlipCard>
      </div>

      <SkillFlipCard
        title={lang === "fr" ? "Compétences en digital" : "Digital Marketing"}
        subtitle={cardHint}
        icon={
          <Megaphone
            className="h-full w-full fill-none stroke-current"
            strokeWidth={1.75}
          />
        }
        className={cn(
          isEnlarged
            ? "min-h-[205px] sm:min-h-[225px] lg:min-h-[245px] xl:min-h-[260px]"
            : "min-h-[174px] sm:min-h-[198px] lg:min-h-[220px] xl:min-h-[240px] 2xl:min-h-[256px]",
        )}
      >
        <p className="leading-relaxed text-neutral-700">
          <span className="font-semibold text-neutral-950">
            {lang === "fr"
              ? "Marketing & Publicité : "
              : "Marketing & Advertising: "}
          </span>
          {lang === "fr"
            ? "Bonne gestion de campagnes marketing et création de contenu publicitaire."
            : "Campaign management and creation of engaging promotional content."}
        </p>
      </SkillFlipCard>

      <SkillFlipCard
        title={lang === "fr" ? "Compétences en langues" : "Language Skills"}
        subtitle={cardHint}
        icon={
          <Languages
            className="h-full w-full fill-none stroke-current"
            strokeWidth={1.75}
          />
        }
        className={cn(
          isEnlarged
            ? "min-h-[205px] sm:min-h-[225px] lg:min-h-[245px] xl:min-h-[260px]"
            : "min-h-[174px] sm:min-h-[198px] lg:min-h-[220px] xl:min-h-[240px] 2xl:min-h-[256px]",
        )}
      >
        <p className="leading-relaxed text-neutral-700">
          <span className="font-semibold text-neutral-950">
            {lang === "fr"
              ? "Anglais · Niveau B2–C1 : "
              : "English · B2–C1 Level: "}
          </span>
          {lang === "fr"
            ? "Bonne communication orale et écrite, aisance en contexte technique et professionnel."
            : "Strong spoken and written fluency across technical and professional environments."}
        </p>
      </SkillFlipCard>
    </motion.div>
  );
}
