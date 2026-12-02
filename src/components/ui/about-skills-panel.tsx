import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowUpRight,
  FolderKanban,
  Languages,
  Laptop,
  Megaphone,
} from "lucide-react";
import {
  playAvatarPopSound,
  playNavClickSound,
  playNavHoverSound,
} from "../../lib/gallery-audio";
import { useLanguage } from "../../lib/i18n";
import { useTextScale } from "../../lib/text-scale";
import { cn } from "../../lib/utils";
import { getNextPipGesture, type PipGesture } from "./pip-gestures";
import { PipHands, PipRobot } from "./pip-robot";
import {
  SKILL_ROUTE_PREFIX,
  type SkillCategorySlug,
} from "./skill-detail-view";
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
    categoryFr: "Design & Présentations",
    categoryEn: "Design & Presentations",
    descriptionFr: "Canva, présentations",
    descriptionEn: "Canva, presentations",
    gesture: "exclaim",
  },
  {
    categoryFr: "Réseaux sociaux",
    categoryEn: "Social Media",
    descriptionFr: "Contenu informatif",
    descriptionEn: "Informative content",
    gesture: "wave",
  },
  {
    categoryFr: "Intelligence Artificielle",
    categoryEn: "Artificial Intelligence",
    descriptionFr: "Google AI Studio, Claude, ChatGPT",
    descriptionEn: "Google AI Studio, Claude, ChatGPT",
    gesture: "surprised",
  },
  {
    categoryFr: "Développement Web",
    categoryEn: "Web Development",
    descriptionFr: "Vibe codeur",
    descriptionEn: "Vibe coder",
    gesture: "question",
  },
];

const PRODUCT_MANAGEMENT_ITEMS: readonly { fr: string; en: string }[] = [
  {
    fr: "Documents Produit et Techniques (PRD & TRD)",
    en: "Product & Technical Documents (PRD & TRD)",
  },
  {
    fr: "Parcours utilisateur (App flow)",
    en: "User Flow (App flow)",
  },
  {
    fr: "Design d'interface et d'expérience (UI & UX)",
    en: "Interface & Experience Design (UI & UX)",
  },
];

export function AboutSkillsPanel({
  className,
  onSelectDetail,
}: {
  className?: string;
  onSelectDetail?: (routeId: string) => void;
}) {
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

  const cardHint = lang === "fr" ? "Survoler ou appuyer" : "Hover or Tap";
  const isEnlarged = level !== "normal";
  const cardHeightClass = isEnlarged
    ? "min-h-[258px] sm:min-h-[268px]"
    : "min-h-[238px] sm:min-h-[248px]";

  const openDetailRoute = (slug: SkillCategorySlug) => {
    playNavClickSound();
    const target = `${SKILL_ROUTE_PREFIX}${slug}`;
    if (onSelectDetail) {
      onSelectDetail(target);
    } else if (typeof window !== "undefined") {
      window.location.hash = target;
    }
  };

  const renderDetailFooter = (slug: SkillCategorySlug, labelTitle: string) => (
    <div className="mt-2.5 shrink-0 border-t border-neutral-200 pt-2.5">
      <button
        type="button"
        onMouseEnter={() => playNavHoverSound()}
        onClick={(e) => {
          e.stopPropagation();
          openDetailRoute(slug);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.stopPropagation();
          }
        }}
        aria-label={
          lang === "fr"
            ? `Voir en détail : ${labelTitle}`
            : `See details: ${labelTitle}`
        }
        className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-2xl border border-[#c2410c] bg-[#ea580c] px-4 py-2 text-[11px] font-bold uppercase tracking-[0.08em] text-white shadow-[0_8px_18px_-6px_rgba(234,88,12,0.5)] transition-all hover:bg-[#c2410c] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ea580c] focus-visible:ring-offset-2"
      >
        <span>{lang === "fr" ? "Voir en détail" : "See details"}</span>
        <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      </button>
    </div>
  );

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduceMotion ? undefined : { opacity: 0, y: 6 }}
      transition={{ duration: reduceMotion ? 0 : 0.4, ease: [0.22, 1, 0.36, 1] }}
      style={{ "--readable-scale": String(factor) } as React.CSSProperties}
      className={cn(
        "pointer-events-auto relative pt-[52px] sm:pt-[58px]",
        "w-full max-w-[min(94vw,400px)] sm:max-w-[36rem] md:max-w-[40rem] lg:max-w-[44rem] xl:max-w-[48rem]",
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

      {/* Balanced 2x2 Grid for All 4 Skill Cards */}
      <div className="relative z-10 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
        {/* Card 1: Technical Skills */}
        <SkillFlipCard
          title={lang === "fr" ? "Compétences Techniques" : "Technical Skills"}
          subtitle={cardHint}
          icon={
            <Laptop
              className="h-full w-full fill-none stroke-current"
              strokeWidth={1.75}
            />
          }
          className={cardHeightClass}
        >
          <ul className="grid grid-cols-1 gap-1.5">
            {COMPUTER_SKILLS.map((skill) => (
              <li
                key={skill.categoryFr}
                onMouseEnter={() => setHoveredSkillGesture(skill.gesture)}
                onMouseLeave={() => setHoveredSkillGesture(null)}
                className="text-[11.5px] leading-snug sm:text-xs"
              >
                <span className="font-bold text-neutral-950">
                  {lang === "fr" ? skill.categoryFr : skill.categoryEn} :{" "}
                </span>
                <span className="font-medium text-neutral-800">
                  {lang === "fr" ? skill.descriptionFr : skill.descriptionEn}
                </span>
              </li>
            ))}
          </ul>
          {renderDetailFooter(
            "technique",
            lang === "fr" ? "Compétences Techniques" : "Technical Skills",
          )}
        </SkillFlipCard>

        {/* Card 2: Product Management */}
        <SkillFlipCard
          title={lang === "fr" ? "Gestion de Produits" : "Product Management"}
          subtitle={cardHint}
          icon={
            <FolderKanban
              className="h-full w-full fill-none stroke-current"
              strokeWidth={1.75}
            />
          }
          className={cardHeightClass}
        >
          <ul className="grid grid-cols-1 gap-2">
            {PRODUCT_MANAGEMENT_ITEMS.map((item, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 text-[11.5px] leading-snug sm:text-xs"
              >
                <span
                  aria-hidden="true"
                  className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ea580c]"
                />
                <span className="font-semibold text-neutral-900">
                  {lang === "fr" ? item.fr : item.en}
                </span>
              </li>
            ))}
          </ul>
          {renderDetailFooter(
            "gestion-de-produits",
            lang === "fr" ? "Gestion de Produits" : "Product Management",
          )}
        </SkillFlipCard>

        {/* Card 3: Digital Marketing */}
        <SkillFlipCard
          title={lang === "fr" ? "Marketing Digital" : "Digital Marketing"}
          subtitle={cardHint}
          icon={
            <Megaphone
              className="h-full w-full fill-none stroke-current"
              strokeWidth={1.75}
            />
          }
          className={cardHeightClass}
        >
          <p className="text-[12px] leading-relaxed text-neutral-800 sm:text-[13px]">
            <span className="font-bold text-neutral-950">
              {lang === "fr"
                ? "Marketing & Publicité : "
                : "Marketing & Advertising: "}
            </span>
            <span className="font-medium text-neutral-800">
              {lang === "fr"
                ? "Gestion de campagnes et création de contenu publicitaire."
                : "Campaign management and promotional content creation."}
            </span>
          </p>
          {renderDetailFooter(
            "marketing-digital",
            lang === "fr" ? "Marketing Digital" : "Digital Marketing",
          )}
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
          className={cardHeightClass}
        >
          <p className="text-[12px] leading-relaxed text-neutral-800 sm:text-[13px]">
            <span className="font-bold text-neutral-950">
              {lang === "fr"
                ? "Anglais (niveau B2 à C1) : "
                : "English (B2 to C1 level): "}
            </span>
            <span className="font-medium text-neutral-800">
              {lang === "fr"
                ? "Aisance en contexte technique et professionnel."
                : "Fluent across technical and professional contexts."}
            </span>
          </p>
          {renderDetailFooter(
            "langues",
            lang === "fr" ? "Langues" : "Languages",
          )}
        </SkillFlipCard>
      </div>
    </motion.div>
  );
}
