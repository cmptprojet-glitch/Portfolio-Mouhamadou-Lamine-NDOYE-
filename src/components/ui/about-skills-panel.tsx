import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import { FolderKanban, Languages, Laptop, Megaphone } from "lucide-react";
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
    categoryFr: "Design & Decks",
    categoryEn: "Design & Decks",
    descriptionFr: "Canva, présentations",
    descriptionEn: "Canva, presentations",
    gesture: "exclaim",
  },
  {
    categoryFr: "Réseaux",
    categoryEn: "Social Media",
    descriptionFr: "Contenu informatif",
    descriptionEn: "Informative content",
    gesture: "wave",
  },
  {
    categoryFr: "IA",
    categoryEn: "AI",
    descriptionFr: "AI Studio, Claude, GPT",
    descriptionEn: "AI Studio, Claude, GPT",
    gesture: "surprised",
  },
  {
    categoryFr: "Web",
    categoryEn: "Web Dev",
    descriptionFr: "Vibe codeur",
    descriptionEn: "Vibe coder",
    gesture: "question",
  },
];

const PRODUCT_MANAGEMENT_ITEMS: readonly { fr: string; en: string }[] = [
  { fr: "Fichiers PRD & TRD", en: "PRD & TRD Files" },
  { fr: "App flow", en: "App Flow" },
  { fr: "UI & UX design", en: "UI & UX Design" },
];

export function AboutSkillsPanel({ className }: { className?: string }) {
  const { lang } = useLanguage();
  const { factor, level } = useTextScale();
  const reduceMotion = Boolean(useReducedMotion());
  const [skillsHovered, setSkillsHovered] = React.useState(false);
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
    (skillsHovered ? "wave" : "idle");

  const cardHint = lang === "fr" ? "Survoler" : "Hover";
  const isEnlarged = level !== "normal";

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduceMotion ? undefined : { opacity: 0, y: 6 }}
      transition={{ duration: reduceMotion ? 0 : 0.4, ease: [0.22, 1, 0.36, 1] }}
      style={{ "--readable-scale": String(factor) } as React.CSSProperties}
      className={cn(
        "pointer-events-auto relative pt-[52px] sm:pt-[58px]",
        "w-full max-w-[min(94vw,380px)] sm:max-w-[34rem] md:max-w-[38rem] lg:max-w-[42rem] xl:max-w-[46rem]",
        className,
      )}
      onMouseEnter={() => setSkillsHovered(true)}
      onMouseLeave={() => {
        setSkillsHovered(false);
        setHoveredSkillGesture(null);
      }}
    >
      {/* Pip Robot perched compactly above the skills grid */}
      <div className="pointer-events-auto absolute left-1/2 top-[4px] z-0 -translate-x-1/2 sm:top-[6px]">
        <PipRobot
          scale={0.38}
          gesture={activeGesture}
          gestureTrigger={gestureNonce}
          excited={skillsHovered || Boolean(manualGesture)}
          onClick={() => {
            playAvatarPopSound(0);
            setGestureNonce((n) => n + 1);
            setManualGesture((prev) =>
              getNextPipGesture(prev ?? activeGesture),
            );
          }}
          ariaLabel={
            lang === "fr" ? "Animer l'assistant Pip" : "Animate Pip assistant"
          }
        />
      </div>

      <div className="pointer-events-none absolute left-1/2 top-[44px] z-20 -translate-x-1/2 sm:top-[50px]">
        <PipHands scale={0.38} waving={activeGesture === "wave"} />
      </div>

      {/* Compact 2x2 Grid for All 4 Skill Cards */}
      <div className="relative z-10 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-3.5">
        {/* Card 1: Tech & Computer Skills */}
        <SkillFlipCard
          title={lang === "fr" ? "Compétences Tech" : "Tech Skills"}
          subtitle={cardHint}
          icon={
            <Laptop
              className="h-full w-full fill-none stroke-current"
              strokeWidth={1.75}
            />
          }
          className={cn(
            isEnlarged
              ? "min-h-[160px] sm:min-h-[175px]"
              : "min-h-[145px] sm:min-h-[155px]",
          )}
        >
          <ul className="grid grid-cols-1 gap-1 sm:gap-1.5">
            {COMPUTER_SKILLS.map((skill) => (
              <li
                key={skill.categoryFr}
                onMouseEnter={() => setHoveredSkillGesture(skill.gesture)}
                onMouseLeave={() => setHoveredSkillGesture(null)}
                className="text-[11px] sm:text-xs leading-snug"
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

        {/* Card 2: Product Management */}
        <SkillFlipCard
          title={lang === "fr" ? "Gestion de produits" : "Product Mgmt"}
          subtitle={cardHint}
          icon={
            <FolderKanban
              className="h-full w-full fill-none stroke-current"
              strokeWidth={1.75}
            />
          }
          className={cn(
            isEnlarged
              ? "min-h-[160px] sm:min-h-[175px]"
              : "min-h-[145px] sm:min-h-[155px]",
          )}
        >
          <ul className="grid grid-cols-1 gap-1.5 sm:gap-2">
            {PRODUCT_MANAGEMENT_ITEMS.map((item, idx) => (
              <li key={idx} className="flex items-start gap-1.5 text-[11px] sm:text-xs leading-snug">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ea580c] dark:bg-[#FF8660]" />
                <span className="text-neutral-700 font-medium">
                  {lang === "fr" ? item.fr : item.en}
                </span>
              </li>
            ))}
          </ul>
        </SkillFlipCard>

        {/* Card 3: Digital Marketing */}
        <SkillFlipCard
          title={lang === "fr" ? "Marketing Digital" : "Digital Mkg"}
          subtitle={cardHint}
          icon={
            <Megaphone
              className="h-full w-full fill-none stroke-current"
              strokeWidth={1.75}
            />
          }
          className={cn(
            isEnlarged
              ? "min-h-[150px] sm:min-h-[165px]"
              : "min-h-[135px] sm:min-h-[145px]",
          )}
        >
          <p className="text-[11px] sm:text-xs leading-relaxed text-neutral-700">
            <span className="font-semibold text-neutral-950">
              {lang === "fr" ? "Marketing & Pub : " : "Marketing & Ads: "}
            </span>
            {lang === "fr"
              ? "Gestion de campagnes et création de contenu publicitaire."
              : "Campaign management and promotional content creation."}
          </p>
        </SkillFlipCard>

        {/* Card 4: Languages */}
        <SkillFlipCard
          title={lang === "fr" ? "Langues" : "Languages"}
          subtitle={cardHint}
          icon={
            <Languages
              className="h-full w-full fill-none stroke-current"
              strokeWidth={1.75}
            />
          }
          className={cn(
            isEnlarged
              ? "min-h-[150px] sm:min-h-[165px]"
              : "min-h-[135px] sm:min-h-[145px]",
          )}
        >
          <p className="text-[11px] sm:text-xs leading-relaxed text-neutral-700">
            <span className="font-semibold text-neutral-950">
              {lang === "fr" ? "Anglais B2–C1 : " : "English B2–C1: "}
            </span>
            {lang === "fr"
              ? "Aisance en contexte technique et professionnel."
              : "Fluent across technical and professional contexts."}
          </p>
        </SkillFlipCard>
      </div>
    </motion.div>
  );
}
