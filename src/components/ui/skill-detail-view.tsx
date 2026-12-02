import * as React from "react";
import {
  ArrowLeft,
  FolderKanban,
  Languages,
  Laptop,
  Megaphone,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { playNavClickSound, playNavHoverSound } from "../../lib/gallery-audio";
import { useLanguage } from "../../lib/i18n";
import { useTextScale } from "../../lib/text-scale";
import { GlyphBackground } from "./backgrounds-glyph";

export type SkillCategorySlug =
  | "technique"
  | "gestion-de-produits"
  | "marketing-digital"
  | "langues";

export const SKILL_ROUTE_PREFIX = "competences/";

export function parseSkillSlug(route: string): SkillCategorySlug | null {
  if (!route.startsWith(SKILL_ROUTE_PREFIX)) return null;
  const slug = route.slice(SKILL_ROUTE_PREFIX.length);
  if (
    slug === "technique" ||
    slug === "gestion-de-produits" ||
    slug === "marketing-digital" ||
    slug === "langues"
  ) {
    return slug;
  }
  return null;
}

type SkillPageMeta = {
  slug: SkillCategorySlug;
  titleFr: string;
  titleEn: string;
  itemsFr: readonly string[];
  itemsEn: readonly string[];
  Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
};

const SKILL_PAGES: Record<SkillCategorySlug, SkillPageMeta> = {
  technique: {
    slug: "technique",
    titleFr: "Compétences Techniques",
    titleEn: "Technical Skills",
    itemsFr: [
      "Design & Présentations : Canva, présentations",
      "Réseaux sociaux : Contenu informatif",
      "Intelligence Artificielle : Google AI Studio, Claude, ChatGPT",
      "Développement Web : Vibe codeur",
    ],
    itemsEn: [
      "Design & Presentations: Canva, presentations",
      "Social Media: Informative content",
      "Artificial Intelligence: Google AI Studio, Claude, ChatGPT",
      "Web Development: Vibe coder",
    ],
    Icon: Laptop,
  },
  "gestion-de-produits": {
    slug: "gestion-de-produits",
    titleFr: "Gestion de Produits",
    titleEn: "Product Management",
    itemsFr: [
      "Documents Produit et Techniques (PRD & TRD)",
      "Parcours utilisateur (App flow)",
      "Design d'interface et d'expérience (UI & UX)",
    ],
    itemsEn: [
      "Product & Technical Requirements (PRD & TRD)",
      "User Flow (App flow)",
      "User Interface & User Experience Design (UI & UX)",
    ],
    Icon: FolderKanban,
  },
  "marketing-digital": {
    slug: "marketing-digital",
    titleFr: "Marketing Digital",
    titleEn: "Digital Marketing",
    itemsFr: [
      "Marketing & Publicité : Gestion de campagnes et création de contenu publicitaire.",
    ],
    itemsEn: [
      "Marketing & Advertising: Campaign management and promotional content creation.",
    ],
    Icon: Megaphone,
  },
  langues: {
    slug: "langues",
    titleFr: "Langues",
    titleEn: "Languages",
    itemsFr: [
      "Anglais (niveau B2 à C1) : Aisance en contexte technique et professionnel.",
    ],
    itemsEn: [
      "English (B2 to C1 level): Fluent across technical and professional contexts.",
    ],
    Icon: Languages,
  },
};

const SKILL_ORANGE_WAVE_COLORS = [
  "#FF8660",
  "#F97316",
  "#FB923C",
  "#EA580C",
  "#FDBA74",
] as const;

export function SkillDetailView({
  slug,
  onBack,
}: {
  slug: SkillCategorySlug;
  onBack: () => void;
}) {
  const { lang } = useLanguage();
  const { factor } = useTextScale();
  const reduceMotion = Boolean(useReducedMotion());
  const meta = SKILL_PAGES[slug];
  const Icon = meta.Icon;
  const title = lang === "fr" ? meta.titleFr : meta.titleEn;
  const items = lang === "fr" ? meta.itemsFr : meta.itemsEn;

  return (
    <GlyphBackground
      className="relative h-full w-full overflow-y-auto overflow-x-hidden bg-[#dcd7cc] text-neutral-950 transition-colors dark:bg-black dark:text-[#e5e5e5]"
      waveColors={SKILL_ORANGE_WAVE_COLORS}
    >
      {/* Top-left Return Button */}
      <div className="pointer-events-none fixed left-5 top-5 z-30 flex items-center sm:left-8 sm:top-6">
        <button
          type="button"
          onMouseEnter={() => playNavHoverSound()}
          onClick={() => {
            playNavClickSound();
            onBack();
          }}
          className="pointer-events-auto inline-flex shrink-0 items-center gap-2 rounded-full border border-neutral-900/20 bg-white/90 px-4 py-2 text-xs font-semibold tracking-[0.04em] text-neutral-900 backdrop-blur-md transition-colors hover:border-neutral-900/45 hover:bg-neutral-900 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8660] dark:border-white/15 dark:bg-black/75 dark:text-neutral-200 dark:hover:border-white/45 dark:hover:bg-white/10 dark:hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {lang === "fr" ? "Retour aux compétences" : "Back to skills"}
          </span>
        </button>
      </div>

      <div
        className="relative z-10 mx-auto flex min-h-full w-full max-w-4xl flex-col items-center justify-center px-5 pb-16 pt-24 sm:px-10"
        style={{ fontSize: `${(16 * factor).toFixed(2)}px` }}
      >
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="w-full rounded-[28px] border border-[#ea580c]/30 bg-white/92 p-6 shadow-[0_24px_56px_-18px_rgba(23,20,14,0.2)] backdrop-blur-xl dark:border-[#FF8660]/35 dark:bg-[#0d0d0d]/92 dark:shadow-[0_24px_60px_-16px_rgba(0,0,0,0.88)] sm:p-10"
        >
          <div className="flex flex-wrap items-center gap-4 border-b border-neutral-900/10 pb-6 dark:border-white/10">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[#ea580c]/25 bg-[#ea580c]/10 text-[#ea580c] dark:border-[#FF8660]/30 dark:bg-[#FF8660]/12 dark:text-[#FF8660]">
              <Icon className="h-7 w-7" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[0.76em] font-bold uppercase tracking-[0.16em] text-[#c2410c] dark:text-[#FF8660]">
                {lang === "fr" ? "Compétence en détail" : "Skill in detail"}
              </p>
              <h1 className="mt-1 text-[1.45em] font-extrabold tracking-tight text-neutral-950 dark:text-white sm:text-[1.9em]">
                {title}
              </h1>
            </div>
          </div>

          <ul className="mt-6 grid grid-cols-1 gap-3">
            {items.map((item) => (
              <li
                key={item}
                className="flex items-start gap-3 rounded-2xl border border-neutral-900/10 bg-[#faf9f5] px-4 py-3 text-[0.92em] font-medium text-neutral-900 dark:border-white/10 dark:bg-white/[0.04] dark:text-neutral-100"
              >
                <span
                  aria-hidden="true"
                  className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#ea580c] dark:bg-[#FF8660]"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex min-h-[140px] items-center justify-center rounded-2xl border border-dashed border-neutral-900/20 bg-neutral-900/[0.02] px-6 py-8 text-center dark:border-white/15 dark:bg-white/[0.02]">
            <p className="text-[0.88em] font-medium text-neutral-600 dark:text-neutral-400">
              {lang === "fr"
                ? "Espace dédié prêt pour accueillir vos futurs projets et réalisations détaillées."
                : "Dedicated section ready for your upcoming detailed projects and work."}
            </p>
          </div>
        </motion.div>
      </div>
    </GlyphBackground>
  );
}
