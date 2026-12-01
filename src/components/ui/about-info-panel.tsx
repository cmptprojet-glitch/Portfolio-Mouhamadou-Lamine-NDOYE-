import * as React from "react";
import { useLanguage } from "../../lib/i18n";
import { useTextScale } from "../../lib/text-scale";
import { CursorSelectionReveal } from "./cursor-selection-reveal";

const BIRTH_YEAR = 2008;
const BIRTH_MONTH = 8; // Août
const BIRTH_DAY = 17;

const CURSOR_COLORS = {
  heading: "#2563EB", // Bleu
  identity: "#38BDF8", // Bleu clair
  status: "#EC4899", // Rose
  studies: "#EA580C", // Orange
} as const;

function calculateAge(year: number, month: number, day: number): number {
  const today = new Date();
  let age = today.getFullYear() - year;
  const hasHadBirthdayThisYear =
    today.getMonth() + 1 > month ||
    (today.getMonth() + 1 === month && today.getDate() >= day);

  if (!hasHadBirthdayThisYear) {
    age -= 1;
  }

  return age;
}

type AboutInfoPanelProps = {
  active: boolean;
};

export function AboutInfoPanel({ active }: AboutInfoPanelProps) {
  const { lang } = useLanguage();
  const { factor } = useTextScale();
  const [age, setAge] = React.useState<number>(() =>
    calculateAge(BIRTH_YEAR, BIRTH_MONTH, BIRTH_DAY),
  );

  React.useEffect(() => {
    const refreshAge = () => {
      setAge(calculateAge(BIRTH_YEAR, BIRTH_MONTH, BIRTH_DAY));
    };

    refreshAge();

    const now = new Date();
    const nextMidnight = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
      0,
      0,
      1,
    );
    const msUntilMidnight = Math.max(
      1000,
      nextMidnight.getTime() - now.getTime(),
    );
    const midnightTimer = window.setTimeout(refreshAge, msUntilMidnight);

    window.addEventListener("focus", refreshAge);
    return () => {
      window.clearTimeout(midnightTimer);
      window.removeEventListener("focus", refreshAge);
    };
  }, []);

  return (
    <div
      className="pointer-events-none flex w-full max-w-2xl flex-col gap-2 text-left sm:gap-3.5 xl:max-w-[44rem] xl:gap-4"
      style={{ fontSize: `${(16 * factor).toFixed(2)}px` }}
    >
      <CursorSelectionReveal
        active={active}
        color={CURSOR_COLORS.heading}
        direction="top-left-to-bottom-right"
        startDelayMs={700}
        className="-mx-3 px-3 py-1 sm:py-2"
      >
        <div className="flex flex-col gap-2">
          <p className="light-depth-accent text-[0.82em] font-bold uppercase tracking-[0.16em] text-[#c2410c] dark:text-[#FF8660]">
            {lang === "fr" ? "À propos" : "About"}
          </p>
          <h1 className="light-depth-title text-balance text-[1.45em] font-bold leading-[1.14] tracking-tight text-neutral-950 dark:text-white sm:text-[1.85em] lg:text-[2.05em] xl:text-[2.3em]">
            {lang === "fr"
              ? "Étudiant passionné par la technologie"
              : "Technology-driven student & creator"}
          </h1>
        </div>
      </CursorSelectionReveal>

      <CursorSelectionReveal
        active={active}
        color={CURSOR_COLORS.identity}
        direction="top-right-to-bottom-left"
        startDelayMs={1000}
        className="-mx-3 px-3 py-1 sm:py-2"
      >
        <div className="border-t border-[#c2410c]/30 pt-3 dark:border-[#FF8660]/25 sm:pt-4">
          <dl className="grid grid-cols-[minmax(6.2em,auto)_1fr] gap-x-5 gap-y-2.5 sm:gap-x-7 sm:gap-y-3.5">
            <dt className="light-depth-accent self-center text-[0.82em] font-bold uppercase tracking-[0.14em] text-[#c2410c] dark:text-[#FF8660]">
              {lang === "fr" ? "Nom" : "Last name"}
            </dt>
            <dd className="light-depth-text text-[1.02em] font-semibold tracking-wide text-neutral-950 dark:text-white sm:text-[1.12em]">
              NDOYE
            </dd>

            <dt className="light-depth-accent self-center text-[0.82em] font-bold uppercase tracking-[0.14em] text-[#c2410c] dark:text-[#FF8660]">
              {lang === "fr" ? "Prénom" : "First name"}
            </dt>
            <dd className="light-depth-text text-[1.02em] font-medium text-neutral-950 dark:text-white sm:text-[1.12em]">
              Mouhamadou Lamine
            </dd>

            <dt className="light-depth-accent self-center text-[0.82em] font-bold uppercase tracking-[0.14em] text-[#c2410c] dark:text-[#FF8660]">
              {lang === "fr" ? "Âge" : "Age"}
            </dt>
            <dd className="light-depth-text text-[1.02em] font-medium tabular-nums text-neutral-950 dark:text-white sm:text-[1.12em]">
              {age} {lang === "fr" ? "ans" : "y/o"}
            </dd>
          </dl>
        </div>
      </CursorSelectionReveal>

      <CursorSelectionReveal
        active={active}
        color={CURSOR_COLORS.status}
        direction="top-left-to-bottom-right"
        startDelayMs={1300}
        className="-mx-3 px-3 py-1 sm:py-2"
      >
        <div className="border-t border-[#c2410c]/30 pt-3 dark:border-[#FF8660]/25 sm:pt-4">
          <dl className="grid grid-cols-[minmax(6.2em,auto)_1fr] gap-x-5 gap-y-2.5 sm:gap-x-7">
            <dt className="light-depth-accent self-center text-[0.82em] font-bold uppercase tracking-[0.14em] text-[#c2410c] dark:text-[#FF8660]">
              {lang === "fr" ? "Statut" : "Status"}
            </dt>
            <dd className="light-depth-text text-[1.02em] font-medium text-neutral-950 dark:text-white sm:text-[1.12em]">
              {lang === "fr"
                ? "Étudiant · Créateur IA"
                : "Student · AI Creator"}
            </dd>
          </dl>
        </div>
      </CursorSelectionReveal>

      <CursorSelectionReveal
        active={active}
        color={CURSOR_COLORS.studies}
        direction="top-right-to-bottom-left"
        startDelayMs={1600}
        className="-mx-3 px-3 py-1 sm:py-2"
      >
        <div className="border-t border-[#c2410c]/30 pt-3 dark:border-[#FF8660]/25 sm:pt-4">
          <p className="light-depth-accent text-[0.82em] font-bold uppercase tracking-[0.14em] text-[#c2410c] dark:text-[#FF8660]">
            {lang === "fr" ? "Type d'études" : "Education"}
          </p>
          <p className="light-depth-text mt-1.5 text-[1.02em] font-medium leading-relaxed text-neutral-950 dark:text-white sm:mt-2 sm:text-[1.12em]">
            {lang === "fr"
              ? "Bachelor en Data IA à l'école ECE."
              : "Bachelor in Data & AI at ECE Paris."}
          </p>
        </div>
      </CursorSelectionReveal>
    </div>
  );
}
