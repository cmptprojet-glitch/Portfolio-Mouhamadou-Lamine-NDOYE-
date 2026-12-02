/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as React from "react";
import { ArrowLeft, ChevronDown } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { StellarCardGallerySingle } from "./components/ui/3d-image-gallery";
import { AboutCtaButton } from "./components/ui/about-cta-button";
import { AboutInfoPanel } from "./components/ui/about-info-panel";
import { AboutProfileReveal } from "./components/ui/about-profile-card";
import { AboutSkillsPanel } from "./components/ui/about-skills-panel";
import { GlyphBackground } from "./components/ui/backgrounds-glyph";
import { ContactView } from "./components/ui/contact-view";
import { EdgeLines } from "./components/ui/edge-lines";
import type { FigmaSelectionConfig } from "./components/ui/figma-cursor-selection";
import { FolderCard } from "./components/ui/folder-card";
import type { PipGesture } from "./components/ui/pip-gestures";
import { PipHands, PipRobot } from "./components/ui/pip-robot";
import { SidebarNav } from "./components/ui/sidebar-nav";
import {
  parseSkillSlug,
  SKILL_ROUTE_PREFIX,
  SkillDetailView,
  type SkillCategorySlug,
} from "./components/ui/skill-detail-view";
import { StrobiIntro, type IntroStage } from "./components/ui/strobi-intro";
import { AsciiDissolveTransition } from "./components/ui/transition-ascii-dissolve";
import { TypingText, TypingTextCursor } from "./components/ui/typing-text";
import {
  playAvatarMoveWhoosh,
  playAvatarPopSound,
  playNavClickSound,
  playNavHoverSound,
} from "./lib/gallery-audio";
import { useLanguage, type Language } from "./lib/i18n";
import { cn } from "./lib/utils";

function HomePipDeliveryTrail({
  active,
  targetRef,
}: {
  active: boolean;
  targetRef: React.RefObject<HTMLDivElement | null>;
}) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);

  React.useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const TRAIL_TTL_MS = 460;
    const nodes: Array<{ x: number; y: number; t: number }> = [];
    let rafId = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.round(window.innerWidth * dpr));
      canvas.height = Math.max(1, Math.round(window.innerHeight * dpr));
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const draw = (now: number) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      const el = targetRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const cx = rect.left + rect.width * 0.62;
          const cy = rect.top + rect.height * 0.55;
          const last = nodes[nodes.length - 1];
          const moved = last ? Math.hypot(cx - last.x, cy - last.y) : 99;
          if (cx >= -120 && cx <= w + 120 && cy >= -120 && cy <= h + 120 && moved >= 2.5) {
            nodes.push({ x: cx, y: cy, t: now });
          }
        }
      }

      while (nodes.length > 0 && now - nodes[0]!.t > TRAIL_TTL_MS) {
        nodes.shift();
      }
      if (nodes.length > 34) {
        nodes.splice(0, nodes.length - 34);
      }

      // Cursor-like glowing orange comet ribbon & beads
      if (nodes.length > 1) {
        for (let i = 1; i < nodes.length; i++) {
          const prev = nodes[i - 1]!;
          const pt = nodes[i]!;
          const life = 1 - (now - pt.t) / TRAIL_TTL_MS;
          if (life <= 0) continue;
          const progress = i / nodes.length;
          ctx.save();
          ctx.strokeStyle = `rgba(255, 134, 96, ${(life * progress * 0.58).toFixed(3)})`;
          ctx.lineWidth = Math.max(2, 11 * life * progress);
          ctx.lineCap = "round";
          ctx.shadowColor = "rgba(249, 115, 22, 0.72)";
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(pt.x, pt.y);
          ctx.stroke();
          ctx.restore();
        }
      }

      for (let i = 0; i < nodes.length; i++) {
        const pt = nodes[i]!;
        const life = 1 - (now - pt.t) / TRAIL_TTL_MS;
        if (life <= 0) continue;
        const progress = (i + 1) / nodes.length;
        const r = Math.max(2, 7.5 * life * (0.45 + 0.55 * progress));
        ctx.globalAlpha = life * life * progress * 0.65;
        ctx.fillStyle = progress > 0.6 ? "#FF8660" : "#F97316";
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [active, targetRef]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[12]"
    />
  );
}

function getNameSelections(lang: Language): readonly FigmaSelectionConfig[] {
  return [
    {
      id: "ai-enthusiast",
      lineIndex: 0,
      start: 0,
      end: 3, // MOU
      label: lang === "fr" ? "Passionné d'IA" : "AI Enthusiast",
      color: "#2563EB",
      textColor: "#FFFFFF",
      placement: "top-left-inward",
      delay: 0.15,
    },
    {
      id: "content-creator",
      lineIndex: 0,
      start: 7,
      end: 10, // DOU
      label: lang === "fr" ? "Créateur de contenu" : "Content Creator",
      color: "#38BDF8",
      textColor: "#082F49",
      placement: "top-right-inward",
      delay: 1.05,
    },
    {
      id: "vibe-coder",
      lineIndex: 1,
      start: 0,
      end: 2, // LA
      label: lang === "fr" ? "VIBE CODEUR" : "VIBE CODER",
      color: "#EC4899",
      textColor: "#FFFFFF",
      placement: "bottom-left-outward",
      delay: 1.35,
    },
    {
      id: "student",
      lineIndex: 1,
      start: 3,
      end: 6, // INE
      label: lang === "fr" ? "Étudiant" : "Student",
      color: "#16A34A",
      textColor: "#FFFFFF",
      placement: "bottom-right",
      delay: 0.45,
    },
    {
      id: "organized",
      lineIndex: 2,
      start: 0,
      end: 2, // ND
      label: lang === "fr" ? "AUTODIDACTE" : "SELF-TAUGHT",
      color: "#EA580C",
      textColor: "#FFFFFF",
      placement: "bottom-left",
      delay: 0.75,
    },
  ];
}

const ORANGE_WAVE_COLORS = [
  "#FF8660",
  "#F97316",
  "#FB923C",
  "#EA580C",
  "#FDBA74",
] as const;

const TRANSITION_MS = 950;
const CROSSFADE_MS = 550;
const LABEL_LINGER_MS = 1400;
const OPEN_CLIP = "inset(0px 0px 0px 0px round 0px)";
const FALLBACK_CLOSED_CLIP = "inset(calc(50% - 25px) calc(50% - 110px) round 30px)";

type PageKey = "home" | "about" | "projects" | "contact" | "skill-detail";

type ButtonBox = {
  top: number;
  left: number;
  width: number;
  height: number;
};

function measureButtonGeometry(
  button: HTMLButtonElement | null,
  container: HTMLElement | null,
): { clip: string; box: ButtonBox | null } {
  if (!button || !container) {
    return { clip: FALLBACK_CLOSED_CLIP, box: null };
  }
  const btnRect = button.getBoundingClientRect();
  const hostRect = container.getBoundingClientRect();
  if (btnRect.width === 0 || btnRect.height === 0 || hostRect.width === 0) {
    return { clip: FALLBACK_CLOSED_CLIP, box: null };
  }
  const top = Math.max(0, Math.round(btnRect.top - hostRect.top));
  const right = Math.max(0, Math.round(hostRect.right - btnRect.right));
  const bottom = Math.max(0, Math.round(hostRect.bottom - btnRect.bottom));
  const left = Math.max(0, Math.round(btnRect.left - hostRect.left));
  return {
    clip: `inset(${top}px ${right}px ${bottom}px ${left}px round 30px)`,
    box: {
      top,
      left,
      width: Math.round(btnRect.width),
      height: Math.round(btnRect.height),
    },
  };
}

function normalizeRoute(
  id: string,
): "" | "qui-suis-je" | "projets" | "contact" | `${typeof SKILL_ROUTE_PREFIX}${SkillCategorySlug}` {
  if (id === "a-propos" || id === "qui-suis-je") return "qui-suis-je";
  if (id === "projets") return "projets";
  if (id === "contact") return "contact";
  const skillSlug = parseSkillSlug(id);
  if (skillSlug) return `${SKILL_ROUTE_PREFIX}${skillSlug}`;
  return "";
}

function getBackLabel(
  targetRoute: "qui-suis-je" | "projets" | "contact",
  lang: Language,
): string {
  if (targetRoute === "qui-suis-je") {
    return lang === "fr" ? "Retour à À propos" : "Back to About";
  }
  if (targetRoute === "projets") {
    return lang === "fr" ? "Retour aux projets" : "Back to Projects";
  }
  return lang === "fr" ? "Retour aux contacts" : "Back to Contact";
}

export default function App() {
  const { lang } = useLanguage();
  const nameSelections = React.useMemo(() => getNameSelections(lang), [lang]);
  const reduceMotion = Boolean(useReducedMotion());
  const mainRef = React.useRef<HTMLElement>(null);
  const heroNameRef = React.useRef<HTMLDivElement>(null);
  const aboutBtnRef = React.useRef<HTMLButtonElement>(null);
  const homePipTrackRef = React.useRef<HTMLDivElement>(null);
  const projectsBtnRef = React.useRef<HTMLButtonElement>(null);
  const aboutScrollRef = React.useRef<HTMLDivElement>(null);
  const aboutFromScrollRef = React.useRef<HTMLDivElement>(null);
  const aboutToScrollRef = React.useRef<HTMLDivElement>(null);

  const [route, setRoute] = React.useState<string>(() => {
    if (typeof window === "undefined") return "";
    return window.location.hash.replace("#", "");
  });
  const [previousRoute, setPreviousRoute] = React.useState<
    ReturnType<typeof normalizeRoute> | null
  >(null);

  const skillDetailSlug = parseSkillSlug(route);
  const isAboutPage = route === "qui-suis-je" || route === "a-propos";
  const isProjectsPage = route === "projets";
  const isContactPage = route === "contact";
  const isSkillDetailPage = skillDetailSlug !== null;
  const currentPage: PageKey = isSkillDetailPage
    ? "skill-detail"
    : isContactPage
      ? "contact"
      : isProjectsPage
        ? "projects"
        : isAboutPage
          ? "about"
          : "home";

  const [introStage, setIntroStage] = React.useState<IntroStage>(() => {
    if (isAboutPage || isProjectsPage || isContactPage || isSkillDetailPage || reduceMotion)
      return "done";
    return "blackout";
  });
  const [bgVisible, setBgVisible] = React.useState<boolean>(() =>
    isAboutPage || isProjectsPage || isContactPage || isSkillDetailPage || reduceMotion,
  );
  const introTimersRef = React.useRef<number[]>([]);

  const [aboutMounted, setAboutMounted] = React.useState<boolean>(isAboutPage);
  const [aboutOpen, setAboutOpen] = React.useState<boolean>(isAboutPage);
  const [aboutCrossfade, setAboutCrossfade] = React.useState<boolean>(false);
  const [projectsMounted, setProjectsMounted] = React.useState<boolean>(isProjectsPage);
  const [projectsOpen, setProjectsOpen] = React.useState<boolean>(isProjectsPage);
  const [projectsCrossfade, setProjectsCrossfade] = React.useState<boolean>(false);
  const [contactMounted, setContactMounted] = React.useState<boolean>(isContactPage);
  const [contactOpen, setContactOpen] = React.useState<boolean>(isContactPage);
  const [skillDetailMounted, setSkillDetailMounted] = React.useState<boolean>(isSkillDetailPage);
  const [skillDetailOpen, setSkillDetailOpen] = React.useState<boolean>(isSkillDetailPage);
  const [activeSkillSlug, setActiveSkillSlug] = React.useState<SkillCategorySlug>(
    skillDetailSlug ?? "technique",
  );
  const [homeMounted, setHomeMounted] = React.useState<boolean>(
    currentPage === "home",
  );
  const [homeVisible, setHomeVisible] = React.useState<boolean>(
    currentPage === "home",
  );
  const [homeCrossfade, setHomeCrossfade] = React.useState<boolean>(false);
  const [retractingPage, setRetractingPage] = React.useState<PageKey | null>(null);
  const [portalClip, setPortalClip] = React.useState<string>(
    isAboutPage ? OPEN_CLIP : FALLBACK_CLOSED_CLIP,
  );
  const [projectsPortalClip, setProjectsPortalClip] = React.useState<string>(
    isProjectsPage ? OPEN_CLIP : FALLBACK_CLOSED_CLIP,
  );
  const [lingeringBox, setLingeringBox] = React.useState<ButtonBox | null>(null);
  const [lingerFadeOut, setLingerFadeOut] = React.useState<boolean>(false);
  const [lingeringProjectsBox, setLingeringProjectsBox] =
    React.useState<ButtonBox | null>(null);
  const [lingerProjectsFadeOut, setLingerProjectsFadeOut] =
    React.useState<boolean>(false);
  const [aboutSection, setAboutSection] = React.useState<0 | 1>(0);
  const aboutSectionRef = React.useRef<0 | 1>(0);
  aboutSectionRef.current = aboutSection;
  const [aboutScrollProgress, setAboutScrollProgress] = React.useState<number>(0);
  const [aboutBtnHovered, setAboutBtnHovered] = React.useState(false);
  const [homePipGesture, setHomePipGesture] = React.useState<PipGesture>("idle");
  const [homePipDelivered, setHomePipDelivered] = React.useState<boolean>(
    () =>
      isAboutPage ||
      isProjectsPage ||
      isContactPage ||
      isSkillDetailPage ||
      reduceMotion,
  );
  const progressRef = React.useRef<number>(0);
  const lastTriggerAtRef = React.useRef<number>(0);
  const touchStartYRef = React.useRef<number | null>(null);
  const prevPageRef = React.useRef<PageKey>(currentPage);

  React.useEffect(() => {
    if (skillDetailSlug) {
      setActiveSkillSlug(skillDetailSlug);
    }
  }, [skillDetailSlug]);

  React.useEffect(() => {
    const syncRoute = () => {
      setRoute(window.location.hash.replace("#", ""));
    };
    window.addEventListener("hashchange", syncRoute);
    window.addEventListener("popstate", syncRoute);
    return () => {
      window.removeEventListener("hashchange", syncRoute);
      window.removeEventListener("popstate", syncRoute);
    };
  }, []);

  React.useEffect(() => {
    if (
      reduceMotion ||
      isAboutPage ||
      isProjectsPage ||
      isContactPage ||
      isSkillDetailPage
    ) {
      introTimersRef.current.forEach((id) => window.clearTimeout(id));
      introTimersRef.current = [];
      setIntroStage("done");
      setHomePipDelivered(true);
      setBgVisible(true);
      return;
    }

    if (introStage !== "blackout") return;

    const tRoam = window.setTimeout(() => setIntroStage("roam"), 320);
    const tAlign = window.setTimeout(() => setIntroStage("align"), 4250);
    const tTyping = window.setTimeout(() => setIntroStage("typing"), 5750);
    introTimersRef.current.push(tRoam, tAlign, tTyping);

    return () => {
      introTimersRef.current.forEach((id) => window.clearTimeout(id));
      introTimersRef.current = [];
    };
    // Only schedule initial opening sequence once on mount when starting at blackout
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduceMotion, isAboutPage, isProjectsPage, isContactPage, isSkillDetailPage]);

  const handleNameTyped = React.useCallback(() => {
    setIntroStage((current) => {
      if (current !== "typing") return current;
      const tFly = window.setTimeout(() => setIntroStage("fly"), 1280);
      const tCursors = window.setTimeout(() => setIntroStage("cursors"), 2680);
      const tDeliver = window.setTimeout(() => {
        setIntroStage("deliver");
        playAvatarMoveWhoosh(0.85, 0.7);
      }, 5480);
      const tDropWave = window.setTimeout(() => {
        setHomePipDelivered(true);
        playAvatarPopSound(0);
      }, 7200);
      const tDone = window.setTimeout(() => {
        setIntroStage("done");
        setBgVisible(true);
      }, 8450);
      introTimersRef.current.push(tFly, tCursors, tDeliver, tDropWave, tDone);
      return "morph";
    });
  }, []);

  React.useEffect(() => {
    if (!aboutOpen) return;

    const target = aboutSection;
    const start = progressRef.current;

    if (reduceMotion) {
      progressRef.current = target;
      setAboutScrollProgress(target);
      return;
    }

    if (Math.abs(target - start) < 0.001) {
      progressRef.current = target;
      setAboutScrollProgress(target);
      return;
    }

    const duration = Math.max(350, Math.abs(target - start) * 1150);
    const startedAt = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startedAt;
      const t = Math.min(1, elapsed / duration);
      // Smooth easeInOutCubic for a natural, steady sweep
      const eased =
        t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const next = start + (target - start) * eased;
      progressRef.current = next;
      setAboutScrollProgress(next);

      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [aboutOpen, aboutSection, reduceMotion]);

  React.useEffect(() => {
    if (!aboutOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      if (
        event.key === "ArrowDown" ||
        event.key === "PageDown" ||
        event.key === " "
      ) {
        event.preventDefault();
        setAboutSection(1);
      } else if (event.key === "ArrowUp" || event.key === "PageUp") {
        event.preventDefault();
        setAboutSection(0);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [aboutOpen]);

  React.useEffect(() => {
    const prevPage = prevPageRef.current;
    prevPageRef.current = currentPage;

    if (reduceMotion) {
      setRetractingPage(null);
      setAboutCrossfade(false);
      setProjectsCrossfade(false);
      setHomeCrossfade(false);
      setAboutMounted(currentPage === "about");
      setAboutOpen(currentPage === "about");
      setPortalClip(currentPage === "about" ? OPEN_CLIP : FALLBACK_CLOSED_CLIP);
      setProjectsMounted(currentPage === "projects");
      setProjectsOpen(currentPage === "projects");
      setProjectsPortalClip(
        currentPage === "projects" ? OPEN_CLIP : FALLBACK_CLOSED_CLIP,
      );
      setContactMounted(currentPage === "contact");
      setContactOpen(currentPage === "contact");
      setSkillDetailMounted(currentPage === "skill-detail");
      setSkillDetailOpen(currentPage === "skill-detail");
      setHomeMounted(currentPage === "home");
      setHomeVisible(currentPage === "home");
      setLingeringBox(null);
      setLingerFadeOut(false);
      setLingeringProjectsBox(null);
      setLingerProjectsFadeOut(false);
      if (currentPage !== "about") {
        setAboutSection(0);
        progressRef.current = 0;
        setAboutScrollProgress(0);
      }
      return;
    }

    if (prevPage === currentPage) {
      return;
    }

    setLingeringBox(null);
    setLingerFadeOut(false);
    setLingeringProjectsBox(null);
    setLingerProjectsFadeOut(false);
    setRetractingPage(null);

    if (currentPage === "skill-detail") {
      setHomeCrossfade(false);
      setAboutCrossfade(false);
      setProjectsCrossfade(false);
      setSkillDetailMounted(true);
      setSkillDetailOpen(false);

      let raf1 = 0;
      let raf2 = 0;
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          setSkillDetailOpen(true);
        });
      });

      const unmountBehindTimer = setTimeout(() => {
        setAboutOpen(false);
        setAboutMounted(false);
        setProjectsOpen(false);
        setProjectsMounted(false);
        setContactOpen(false);
        setContactMounted(false);
        setHomeVisible(false);
        setHomeMounted(false);
      }, CROSSFADE_MS);

      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
        clearTimeout(unmountBehindTimer);
      };
    }

    if (currentPage === "contact") {
      setHomeCrossfade(false);
      setAboutCrossfade(false);
      setProjectsCrossfade(false);
      setContactMounted(true);
      setContactOpen(false);

      let raf1 = 0;
      let raf2 = 0;
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          setContactOpen(true);
        });
      });

      const unmountBehindTimer = setTimeout(() => {
        setAboutOpen(false);
        setAboutMounted(false);
        setProjectsOpen(false);
        setProjectsMounted(false);
        setSkillDetailOpen(false);
        setSkillDetailMounted(false);
        setHomeVisible(false);
        setHomeMounted(false);
      }, CROSSFADE_MS);

      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
        clearTimeout(unmountBehindTimer);
      };
    }

    if (currentPage === "projects") {
      setHomeCrossfade(false);
      setAboutCrossfade(false);

      const { clip: originClip, box } =
        prevPage === "about"
          ? measureButtonGeometry(projectsBtnRef.current, mainRef.current)
          : { clip: OPEN_CLIP, box: null };

      if (box) {
        // Portal expand cleanly from "Découvrir mes projets" CTA inside Section 1
        setProjectsCrossfade(false);
        setProjectsPortalClip(originClip);
        setProjectsMounted(true);
        setLingeringProjectsBox(box);
        setLingerProjectsFadeOut(false);

        let raf1 = 0;
        let raf2 = 0;
        raf1 = requestAnimationFrame(() => {
          raf2 = requestAnimationFrame(() => {
            setProjectsOpen(true);
            setProjectsPortalClip(OPEN_CLIP);
          });
        });

        const unmountBehindTimer = setTimeout(() => {
          setAboutOpen(false);
          setAboutMounted(false);
          setContactOpen(false);
          setContactMounted(false);
          setHomeVisible(false);
          setHomeMounted(false);
        }, TRANSITION_MS);

        const fadeTimer = setTimeout(() => {
          setLingerProjectsFadeOut(true);
        }, TRANSITION_MS + 200);

        const clearLingerTimer = setTimeout(() => {
          setLingeringProjectsBox(null);
          setLingerProjectsFadeOut(false);
        }, LABEL_LINGER_MS);

        return () => {
          cancelAnimationFrame(raf1);
          cancelAnimationFrame(raf2);
          clearTimeout(unmountBehindTimer);
          clearTimeout(fadeTimer);
          clearTimeout(clearLingerTimer);
        };
      }

      // Smooth spatial crossfade when entering Projets directly via SidebarNav
      setProjectsCrossfade(true);
      setProjectsPortalClip(OPEN_CLIP);
      setProjectsMounted(true);
      setProjectsOpen(false);

      let raf1 = 0;
      let raf2 = 0;
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          setProjectsOpen(true);
        });
      });

      const unmountBehindTimer = setTimeout(() => {
        setAboutOpen(false);
        setAboutMounted(false);
        setContactOpen(false);
        setContactMounted(false);
        setSkillDetailOpen(false);
        setSkillDetailMounted(false);
        setHomeVisible(false);
        setHomeMounted(false);
        setProjectsCrossfade(false);
      }, CROSSFADE_MS);

      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
        clearTimeout(unmountBehindTimer);
      };
    }

    if (currentPage === "about") {
      setHomeCrossfade(false);

      if (prevPage === "skill-detail") {
        setAboutSection(1);
        progressRef.current = 1;
        setAboutScrollProgress(1);
        setPortalClip(OPEN_CLIP);
        setAboutCrossfade(true);
        setProjectsCrossfade(false);
        setAboutMounted(true);
        setAboutOpen(false);

        let raf1 = 0;
        let raf2 = 0;
        raf1 = requestAnimationFrame(() => {
          raf2 = requestAnimationFrame(() => {
            setAboutOpen(true);
          });
        });

        const unmountBehindTimer = setTimeout(() => {
          setSkillDetailOpen(false);
          setSkillDetailMounted(false);
          setContactOpen(false);
          setContactMounted(false);
          setProjectsOpen(false);
          setProjectsMounted(false);
          setHomeVisible(false);
          setHomeMounted(false);
          setAboutCrossfade(false);
        }, CROSSFADE_MS);

        return () => {
          cancelAnimationFrame(raf1);
          cancelAnimationFrame(raf2);
          clearTimeout(unmountBehindTimer);
        };
      }

      if (prevPage === "projects") {
        setAboutSection(1);
        progressRef.current = 1;
        setAboutScrollProgress(1);
        setPortalClip(OPEN_CLIP);
        setAboutCrossfade(false);
        setProjectsCrossfade(false);
        setRetractingPage("projects");
        setAboutMounted(true);
        setAboutOpen(true);

        let raf1 = 0;
        let raf2 = 0;
        raf1 = requestAnimationFrame(() => {
          raf2 = requestAnimationFrame(() => {
            const { clip: targetClip, box } = measureButtonGeometry(
              projectsBtnRef.current,
              mainRef.current,
            );
            if (box) {
              setProjectsOpen(false);
              setProjectsPortalClip(targetClip);
            } else {
              setProjectsCrossfade(true);
              setProjectsOpen(false);
            }
          });
        });

        const unmountProjectsTimer = setTimeout(() => {
          setProjectsMounted(false);
          setProjectsCrossfade(false);
          setRetractingPage(null);
          setContactOpen(false);
          setContactMounted(false);
          setSkillDetailOpen(false);
          setSkillDetailMounted(false);
        }, TRANSITION_MS);

        return () => {
          cancelAnimationFrame(raf1);
          cancelAnimationFrame(raf2);
          clearTimeout(unmountProjectsTimer);
        };
      }

      setAboutSection(0);
      progressRef.current = 0;
      setAboutScrollProgress(0);
      setProjectsCrossfade(false);

      const { clip: originClip, box } =
        prevPage === "home"
          ? measureButtonGeometry(aboutBtnRef.current, mainRef.current)
          : { clip: OPEN_CLIP, box: null };

      if (box) {
        // Portal expand cleanly from "Qui suis-je ?" CTA on Home
        setAboutCrossfade(false);
        setPortalClip(originClip);
        setAboutMounted(true);
        setLingeringBox(box);
        setLingerFadeOut(false);

        let raf1 = 0;
        let raf2 = 0;
        raf1 = requestAnimationFrame(() => {
          raf2 = requestAnimationFrame(() => {
            setAboutOpen(true);
            setPortalClip(OPEN_CLIP);
          });
        });

        const homeTimer = setTimeout(() => {
          setHomeVisible(false);
          setHomeMounted(false);
          setContactOpen(false);
          setContactMounted(false);
          setProjectsOpen(false);
          setProjectsMounted(false);
        }, TRANSITION_MS);

        const fadeTimer = setTimeout(() => {
          setLingerFadeOut(true);
        }, TRANSITION_MS + 200);

        const clearLingerTimer = setTimeout(() => {
          setLingeringBox(null);
          setLingerFadeOut(false);
        }, LABEL_LINGER_MS);

        return () => {
          cancelAnimationFrame(raf1);
          cancelAnimationFrame(raf2);
          clearTimeout(homeTimer);
          clearTimeout(fadeTimer);
          clearTimeout(clearLingerTimer);
        };
      }

      // Smooth spatial crossfade when entering À propos from Contact
      setAboutCrossfade(true);
      setPortalClip(OPEN_CLIP);
      setAboutMounted(true);
      setAboutOpen(false);

      let raf1 = 0;
      let raf2 = 0;
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          setAboutOpen(true);
        });
      });

      const unmountBehindTimer = setTimeout(() => {
        setHomeVisible(false);
        setHomeMounted(false);
        setContactOpen(false);
        setContactMounted(false);
        setProjectsOpen(false);
        setProjectsMounted(false);
        setSkillDetailOpen(false);
        setSkillDetailMounted(false);
        setAboutCrossfade(false);
      }, CROSSFADE_MS);

      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
        clearTimeout(unmountBehindTimer);
      };
    }

    // Returning to Home
    if (prevPage === "about" && aboutSectionRef.current === 0) {
      // Portal retract smoothly back into Home "Qui suis-je ?" button
      setHomeCrossfade(false);
      setHomeMounted(true);
      setHomeVisible(true);
      setAboutCrossfade(false);
      setRetractingPage("about");

      let raf1 = 0;
      let raf2 = 0;
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          const { clip: targetClip } = measureButtonGeometry(
            aboutBtnRef.current,
            mainRef.current,
          );
          setAboutOpen(false);
          setPortalClip(targetClip);
        });
      });

      const timer = setTimeout(() => {
        setAboutMounted(false);
        setProjectsOpen(false);
        setProjectsMounted(false);
        setContactOpen(false);
        setContactMounted(false);
        setSkillDetailOpen(false);
        setSkillDetailMounted(false);
        setRetractingPage(null);
      }, TRANSITION_MS);

      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
        clearTimeout(timer);
      };
    }

    // Smooth spatial crossfade into Home from About (Section 1), Projects, Contact, or Skill Detail
    setHomeCrossfade(true);
    setHomeMounted(true);
    setHomeVisible(false);

    let raf1 = 0;
    let raf2 = 0;
    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setHomeVisible(true);
      });
    });

    const timer = setTimeout(() => {
      setAboutOpen(false);
      setAboutMounted(false);
      setAboutCrossfade(false);
      setProjectsOpen(false);
      setProjectsMounted(false);
      setProjectsCrossfade(false);
      setContactOpen(false);
      setContactMounted(false);
      setSkillDetailOpen(false);
      setSkillDetailMounted(false);
      setHomeCrossfade(false);
      setAboutSection(0);
      progressRef.current = 0;
      setAboutScrollProgress(0);
    }, CROSSFADE_MS);

    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      clearTimeout(timer);
    };
  }, [currentPage, reduceMotion]);

  const navigateTo = React.useCallback((id: string) => {
    const nextNorm = normalizeRoute(id);
    setRoute((currRoute) => {
      const currNorm = normalizeRoute(currRoute);
      if (currNorm !== nextNorm) {
        setPreviousRoute(currNorm);
      }
      return id;
    });
    if (!id) {
      window.history.pushState(null, "", window.location.pathname);
      return;
    }
    if (window.location.hash !== `#${id}`) {
      window.history.pushState(null, "", `#${id}`);
    }
  }, []);

  const triggerAboutDirection = React.useCallback((nextSection: 0 | 1) => {
    const now = performance.now();
    if (now - lastTriggerAtRef.current < 260) return;
    lastTriggerAtRef.current = now;
    setAboutSection(nextSection);
  }, []);

  const handleAboutWheel = React.useCallback(
    (event: React.WheelEvent<HTMLDivElement>) => {
      if (!aboutOpen) return;
      if (Math.abs(event.deltaY) < 8) return;
      if (event.deltaY > 0 && aboutSection === 0) {
        const scroller = aboutFromScrollRef.current;
        if (
          !scroller ||
          scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 6
        ) {
          triggerAboutDirection(1);
        }
      } else if (event.deltaY < 0 && aboutSection === 1) {
        const scroller = aboutToScrollRef.current;
        if (!scroller || scroller.scrollTop <= 6) {
          triggerAboutDirection(0);
        }
      }
    },
    [aboutOpen, aboutSection, triggerAboutDirection],
  );

  const handleAboutTouchStart = React.useCallback(
    (event: React.TouchEvent<HTMLDivElement>) => {
      if (!aboutOpen || event.touches.length !== 1) return;
      touchStartYRef.current = event.touches[0]!.clientY;
    },
    [aboutOpen],
  );

  const handleAboutTouchEnd = React.useCallback(
    (event: React.TouchEvent<HTMLDivElement>) => {
      if (!aboutOpen || touchStartYRef.current === null) return;
      const endY = event.changedTouches[0]?.clientY;
      const startY = touchStartYRef.current;
      touchStartYRef.current = null;
      if (endY === undefined) return;
      const deltaY = startY - endY;
      if (deltaY > 28 && aboutSection === 0) {
        const scroller = aboutFromScrollRef.current;
        if (
          !scroller ||
          scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 6
        ) {
          triggerAboutDirection(1);
        }
      } else if (deltaY < -28 && aboutSection === 1) {
        const scroller = aboutToScrollRef.current;
        if (!scroller || scroller.scrollTop <= 6) {
          triggerAboutDirection(0);
        }
      }
    },
    [aboutOpen, aboutSection, triggerAboutDirection],
  );

  const nameTypingStarted =
    introStage === "typing" ||
    introStage === "morph" ||
    introStage === "fly" ||
    introStage === "cursors" ||
    introStage === "deliver" ||
    introStage === "done";
  const cursorsActive =
    introStage === "cursors" ||
    introStage === "deliver" ||
    introStage === "done";
  const ctaVisible = introStage === "deliver" || introStage === "done";
  const chromeVisible =
    introStage === "done" ||
    isAboutPage ||
    isProjectsPage ||
    isContactPage ||
    isSkillDetailPage;

  React.useEffect(() => {
    if (!homeMounted || reduceMotion) return;

    if (introStage === "deliver") {
      setHomePipGesture(homePipDelivered ? "wave" : "exclaim");
      return;
    }

    if (!chromeVisible) return;

    if (aboutBtnHovered) {
      setHomePipGesture("wave");
      const tQuestion = window.setTimeout(
        () => setHomePipGesture("question"),
        1350,
      );
      const tExclaim = window.setTimeout(
        () => setHomePipGesture("exclaim"),
        3400,
      );
      return () => {
        window.clearTimeout(tQuestion);
        window.clearTimeout(tExclaim);
      };
    }

    // Hold welcoming wave briefly after CTA landing, then settle gracefully to idle
    setHomePipGesture("wave");
    const tSettle = window.setTimeout(() => setHomePipGesture("idle"), 2000);
    return () => window.clearTimeout(tSettle);
  }, [
    introStage,
    homePipDelivered,
    chromeVisible,
    homeMounted,
    aboutBtnHovered,
    reduceMotion,
  ]);

  const aboutPrevRoute: "projets" | "contact" | null =
    previousRoute === "projets" || previousRoute === "contact"
      ? previousRoute
      : null;
  const projectsBackRoute: "qui-suis-je" | "contact" | null =
    previousRoute === "qui-suis-je" || previousRoute === "contact"
      ? previousRoute
      : null;
  const contactBackRoute: "qui-suis-je" | "projets" | null =
    previousRoute === "qui-suis-je" || previousRoute === "projets"
      ? previousRoute
      : null;

  return (
    <div className="relative min-h-screen w-full bg-[#dcd7cc] text-neutral-950 transition-colors dark:bg-black dark:text-[#e5e5e5]">
      <SidebarNav
        activeId={isAboutPage || isSkillDetailPage ? "qui-suis-je" : route}
        onNavigate={navigateTo}
        visible={chromeVisible}
      />

      <main ref={mainRef} className="relative h-screen w-full overflow-hidden">
        {homeMounted && (
          <div
            className={cn(
              "absolute inset-0 bg-[#dcd7cc] transition-[opacity,transform,background-color] duration-[550ms] ease-[cubic-bezier(0.22,1,0.36,1)] dark:bg-black",
              homeCrossfade ? "z-[14]" : "z-0",
              homeCrossfade && !homeVisible
                ? "pointer-events-none opacity-0 scale-[0.985]"
                : "opacity-100 scale-100",
              currentPage !== "home" && "pointer-events-none",
            )}
          >
            <div
              className={cn(
                "absolute inset-0 transition-opacity duration-[1500ms] ease-out",
                bgVisible ? "opacity-100" : "pointer-events-none opacity-0",
              )}
            >
              {bgVisible && (
                <GlyphBackground
                  className="absolute inset-0"
                  waveColors={ORANGE_WAVE_COLORS}
                />
              )}
            </div>

            <div
              className={cn(
                "transition-opacity duration-1000 delay-150 ease-out",
                chromeVisible ? "opacity-100" : "pointer-events-none opacity-0",
              )}
            >
              <EdgeLines />
            </div>

            <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center px-6 sm:px-10">
              <div ref={heroNameRef} className="pointer-events-auto max-w-7xl">
                <TypingText
                  className="light-depth-title text-[clamp(1.85rem,6.5vw,5.75rem)] font-extrabold uppercase leading-[1.06] tracking-[0.08em] text-neutral-900 transition-colors duration-300 hover:text-black dark:text-neutral-300/80 dark:hover:text-neutral-300"
                  text={"MOUHAMADOU\nLAMINE\nNDOYE"}
                  delay={0}
                  duration={78}
                  holdDelay={1000}
                  loop={false}
                  start={nameTypingStarted}
                  cursorsActive={cursorsActive}
                  soundEnabled={true}
                  onComplete={handleNameTyped}
                  selections={nameSelections}
                >
                  <TypingTextCursor className="ml-2 rounded-full" />
                </TypingText>
              </div>

              <div className="pointer-events-none mt-14 flex flex-col items-center sm:mt-16">
                <motion.div
                  initial={false}
                  animate={
                    reduceMotion
                      ? { opacity: ctaVisible ? 1 : 0, x: 0, y: 0, rotate: 0, scale: 1 }
                      : introStage === "deliver"
                        ? {
                            opacity: [0, 1, 1, 1],
                            x: ["38vw", "18vw", "3.5vw", "0px"],
                            y: ["-9vh", "-12vh", "-2.5vh", "0px"],
                            rotate: [-5, -3, 1.5, 0],
                            scale: [0.92, 0.98, 1.015, 1],
                          }
                        : ctaVisible
                          ? { opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 }
                          : { opacity: 0, x: "38vw", y: "-9vh", rotate: -5, scale: 0.92 }
                  }
                  transition={
                    introStage === "deliver" && !reduceMotion
                      ? {
                          duration: 1.72,
                          times: [0, 0.28, 0.72, 1],
                          ease: [0.16, 1, 0.3, 1],
                        }
                      : { duration: reduceMotion ? 0 : 0.36, ease: "easeOut" }
                  }
                  className={cn(
                    "relative",
                    ctaVisible ? "pointer-events-auto" : "pointer-events-none",
                  )}
                  onMouseEnter={() => setAboutBtnHovered(true)}
                  onMouseLeave={() => setAboutBtnHovered(false)}
                >
                  {/* Pip carries button centered in flight, then settles on the top-right edge to wave */}
                  <div
                    ref={homePipTrackRef}
                    className={cn(
                      "pointer-events-auto absolute -top-[35px] z-[5] transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] sm:-top-[37px]",
                      introStage === "deliver" && !homePipDelivered
                        ? "right-1/2 translate-x-1/2 -translate-y-1"
                        : "right-[20px] translate-x-0 translate-y-0 sm:right-[22px]",
                    )}
                  >
                    <PipRobot
                      scale={0.24}
                      gesture={homePipGesture}
                      excited={aboutBtnHovered || homePipGesture !== "idle"}
                    />
                  </div>
                  <div
                    className={cn(
                      "pointer-events-none absolute -top-[5px] z-20 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
                      introStage === "deliver" && !homePipDelivered
                        ? "right-1/2 translate-x-1/2"
                        : "right-[18px] translate-x-0 sm:right-[20px]",
                    )}
                  >
                    <PipHands scale={0.26} waving={homePipGesture === "wave"} />
                  </div>
                  <AboutCtaButton
                    ref={aboutBtnRef}
                    label={lang === "fr" ? "Qui suis-je ?" : "Who am I?"}
                    onClick={() => navigateTo("qui-suis-je")}
                    className="relative z-10"
                  />
                </motion.div>

                <motion.p
                  initial={false}
                  animate={{
                    opacity: chromeVisible ? 1 : 0,
                    y: chromeVisible ? 0 : 10,
                  }}
                  transition={{
                    duration: reduceMotion ? 0 : 0.65,
                    delay: chromeVisible && !reduceMotion ? 0.12 : 0,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="light-depth-accent mt-3.5 text-center text-[13px] font-medium tracking-normal text-[#c2410c] dark:text-[#ff8660] sm:text-sm"
                >
                  {lang === "fr"
                    ? "« Apprenez à mieux me connaître »"
                    : "« Get to know me better »"}
                </motion.p>
              </div>
            </div>

            <HomePipDeliveryTrail
              active={homeMounted && introStage === "deliver" && !reduceMotion}
              targetRef={homePipTrackRef}
            />

            {introStage !== "done" && introStage !== "deliver" && (
              <StrobiIntro
                stage={introStage}
                selections={nameSelections}
                heroRef={heroNameRef}
              />
            )}
          </div>
        )}

        {aboutMounted && (
          <section
            aria-label={lang === "fr" ? "Qui suis-je" : "About me"}
            className={cn(
              "about-portal-container absolute inset-0 transition-[opacity,transform] duration-[550ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
              retractingPage === "about"
                ? "z-[16]"
                : currentPage === "about"
                  ? "z-[14]"
                  : "z-[11]",
              aboutCrossfade && !aboutOpen
                ? "opacity-0 scale-[0.985]"
                : "opacity-100 scale-100",
              (!aboutOpen || currentPage !== "about") && "pointer-events-none",
            )}
          >
            <div
              ref={aboutScrollRef}
              onWheel={handleAboutWheel}
              onTouchStart={handleAboutTouchStart}
              onTouchEnd={handleAboutTouchEnd}
              className="about-portal-mask relative h-full w-full overflow-hidden bg-[#dcd7cc] dark:bg-black"
              style={{ clipPath: portalClip }}
            >
              {aboutOpen &&
                currentPage === "about" &&
                (aboutSection === 1 || aboutPrevRoute) && (
                  <div className="pointer-events-none fixed left-5 top-5 z-30 flex flex-wrap items-center gap-2 sm:left-8 sm:top-6">
                    {aboutSection === 1 ? (
                      <button
                        type="button"
                        onMouseEnter={() => playNavHoverSound()}
                        onClick={() => {
                          playNavClickSound();
                          setAboutSection(0);
                        }}
                        className="pointer-events-auto inline-flex shrink-0 items-center gap-2 rounded-full border border-neutral-900/20 bg-white/88 px-3.5 py-2 text-xs font-medium tracking-[0.04em] text-neutral-900 backdrop-blur-md transition-colors hover:border-neutral-900/45 hover:bg-neutral-900 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8660] dark:border-white/15 dark:bg-black/70 dark:text-neutral-200 dark:hover:border-white/45 dark:hover:bg-white/10 dark:hover:text-white sm:px-4"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        <span className="hidden sm:inline">
                          {lang === "fr" ? "Retour à À propos" : "Back to About"}
                        </span>
                        <span className="sm:hidden">
                          {lang === "fr" ? "Retour" : "Back"}
                        </span>
                      </button>
                    ) : aboutPrevRoute ? (
                      <button
                        type="button"
                        onMouseEnter={() => playNavHoverSound()}
                        onClick={() => {
                          playNavClickSound();
                          navigateTo(aboutPrevRoute);
                        }}
                        className="pointer-events-auto inline-flex shrink-0 items-center gap-2 rounded-full border border-neutral-900/20 bg-white/88 px-3.5 py-2 text-xs font-medium tracking-[0.04em] text-neutral-900 backdrop-blur-md transition-colors hover:border-neutral-900/45 hover:bg-neutral-900 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8660] dark:border-white/15 dark:bg-black/70 dark:text-neutral-200 dark:hover:border-white/45 dark:hover:bg-white/10 dark:hover:text-white sm:px-4"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        <span className="hidden sm:inline">
                          {getBackLabel(aboutPrevRoute, lang)}
                        </span>
                        <span className="sm:hidden">
                          {lang === "fr" ? "Retour" : "Back"}
                        </span>
                      </button>
                    ) : null}
                  </div>
                )}

              <GlyphBackground
                className="relative h-full w-full overflow-hidden"
                waveColors={ORANGE_WAVE_COLORS}
              >
                <AsciiDissolveTransition
                  className="pointer-events-none relative z-10 h-full w-full"
                  bordered={false}
                  interactive={false}
                  direction="vertical-up"
                  value={aboutScrollProgress}
                  label={
                    lang === "fr"
                      ? "Transition verticale du bas vers le haut vers la deuxième partie"
                      : "Vertical transition upward to the skills section"
                  }
                  from={
                    <div
                      ref={aboutFromScrollRef}
                      className="no-scrollbar pointer-events-auto relative mx-auto flex h-full w-full max-w-[min(94vw,110rem)] flex-col overflow-y-auto overflow-x-hidden px-5 pb-16 pt-20 sm:px-10 sm:pb-20 sm:pt-20 md:px-14 md:py-16 lg:px-20 xl:px-24"
                    >
                      <div className="my-auto flex w-full flex-col items-start justify-between gap-5 sm:gap-7 md:flex-row md:items-center">
                        <div className="w-full md:w-auto md:-translate-y-2">
                          <AboutInfoPanel active={aboutOpen} />
                        </div>
                        <div className="self-center md:-translate-y-2 md:self-center">
                          <AboutProfileReveal
                            active={aboutOpen}
                            startDelayMs={1150}
                          />
                        </div>
                      </div>

                      <motion.button
                        type="button"
                        aria-label={
                          lang === "fr"
                            ? "Défiler vers le bas pour passer à la deuxième partie"
                            : "Scroll down to go to the second section"
                        }
                        onMouseEnter={() => playNavHoverSound()}
                        onClick={() => {
                          playNavClickSound();
                          setAboutSection(1);
                        }}
                        initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                        animate={{
                          opacity:
                            aboutOpen && aboutScrollProgress < 0.08 ? 1 : 0,
                          y: aboutOpen && aboutScrollProgress < 0.08 ? 0 : 6,
                        }}
                        transition={{
                          duration: reduceMotion ? 0 : 0.45,
                          delay:
                            aboutOpen &&
                            aboutScrollProgress < 0.08 &&
                            !reduceMotion
                              ? 2.4
                              : 0,
                        }}
                        className={cn(
                          "pointer-events-auto mx-auto mt-6 inline-flex shrink-0 items-center gap-2 rounded-full border border-[#c2410c]/40 bg-white/90 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#9a3412] shadow-[0_6px_22px_rgba(234,88,12,0.16)] backdrop-blur-md transition-colors hover:border-[#c2410c]/80 hover:bg-[#FF8660]/12 hover:text-neutral-950 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#FF8660] dark:border-[#FF8660]/35 dark:bg-black/65 dark:text-[#ffb499] dark:hover:border-[#FF8660]/75 dark:hover:text-white md:absolute md:bottom-5 md:left-1/2 md:mt-0 md:-translate-x-1/2",
                          aboutScrollProgress >= 0.08 && "pointer-events-none",
                        )}
                      >
                        <span>{lang === "fr" ? "Défiler" : "Scroll"}</span>
                        <ChevronDown
                          className="h-3.5 w-3.5 text-[#c2410c] dark:text-[#FF8660]"
                          aria-hidden="true"
                        />
                      </motion.button>
                    </div>
                  }
                  to={
                    <div
                      ref={aboutToScrollRef}
                      className={cn(
                        "no-scrollbar mx-auto flex h-full w-full max-w-[min(96vw,116rem)] flex-col overflow-y-auto overflow-x-hidden px-5 pb-24 pt-20 sm:px-10 sm:pb-20 sm:pt-20 md:px-12 md:py-12 lg:px-16 xl:px-24",
                        aboutOpen &&
                          aboutSection === 1 &&
                          aboutScrollProgress >= 0.92 &&
                          currentPage === "about"
                          ? "pointer-events-auto"
                          : "pointer-events-none",
                      )}
                      aria-label={
                        lang === "fr"
                          ? "Compétences et certifications"
                          : "Skills and certifications"
                      }
                    >
                      <div className="flex w-full flex-col items-center justify-between gap-12 sm:gap-14 md:my-auto md:flex-row md:items-center md:gap-8">
                        <AnimatePresence>
                          {aboutOpen &&
                            aboutSection === 1 &&
                            aboutScrollProgress >= 0.92 && (
                              <div
                                key="about-skills-wrap"
                                className="flex w-full justify-center md:flex-1 md:max-w-[39rem] lg:max-w-[46rem] xl:max-w-[53rem] 2xl:max-w-[60rem] md:-translate-y-4"
                              >
                                <AboutSkillsPanel onSelectDetail={navigateTo} />
                              </div>
                            )}
                        </AnimatePresence>

                        <AnimatePresence>
                          {aboutOpen &&
                            aboutSection === 1 &&
                            aboutScrollProgress >= 0.92 && (
                              <motion.div
                                key="about-folder-card"
                                initial={
                                  reduceMotion
                                    ? false
                                    : { opacity: 0, scale: 0.92, y: 12 }
                                }
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.94, y: 8 }}
                                transition={{
                                  duration: reduceMotion ? 0 : 0.45,
                                  ease: [0.22, 1, 0.36, 1],
                                }}
                                className="pointer-events-auto mt-10 flex shrink-0 flex-col items-center gap-6 pb-4 sm:mt-8 sm:gap-5 md:mt-0 md:-translate-y-2 md:pb-0 md:pr-2 lg:pr-4"
                              >
                                <FolderCard
                                  color="white"
                                  size="sm"
                                />
                                <AboutCtaButton
                                  ref={projectsBtnRef}
                                  label={
                                    lang === "fr"
                                      ? "Découvrir mes projets"
                                      : "Discover my projects"
                                  }
                                  variant="surface"
                                  onClick={() => navigateTo("projets")}
                                />
                              </motion.div>
                            )}
                        </AnimatePresence>
                      </div>
                    </div>
                  }
                />
              </GlyphBackground>
            </div>
          </section>
        )}

        {projectsMounted && (
          <section
            aria-label={lang === "fr" ? "Mes projets" : "My projects"}
            className={cn(
              "about-portal-container absolute inset-0 transition-[opacity,transform] duration-[550ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
              retractingPage === "projects"
                ? "z-[16]"
                : currentPage === "projects"
                  ? "z-[14]"
                  : "z-[11]",
              projectsCrossfade && !projectsOpen
                ? "opacity-0 scale-[0.985]"
                : "opacity-100 scale-100",
              (!projectsOpen || currentPage !== "projects") &&
                "pointer-events-none",
            )}
          >
            <div
              className="about-portal-mask relative h-full w-full overflow-hidden bg-[#dcd7cc] dark:bg-black"
              style={{ clipPath: projectsPortalClip }}
            >
              <StellarCardGallerySingle
                active={projectsOpen && currentPage === "projects"}
                onBack={
                  projectsBackRoute
                    ? () => navigateTo(projectsBackRoute)
                    : undefined
                }
                backLabel={
                  projectsBackRoute
                    ? getBackLabel(projectsBackRoute, lang)
                    : undefined
                }
              />
            </div>
          </section>
        )}

        {skillDetailMounted && (
          <section
            aria-label={lang === "fr" ? "Compétence en détail" : "Skill detail"}
            className={cn(
              "absolute inset-0 transition-[opacity,transform] duration-[550ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
              currentPage === "skill-detail" ? "z-[14]" : "z-[11]",
              skillDetailOpen
                ? "opacity-100 scale-100"
                : "pointer-events-none opacity-0 scale-[0.985]",
              currentPage !== "skill-detail" && "pointer-events-none",
            )}
          >
            <SkillDetailView
              slug={activeSkillSlug}
              onBack={() => navigateTo("qui-suis-je")}
            />
          </section>
        )}

        {contactMounted && (
          <section
            aria-label={lang === "fr" ? "Contacts" : "Contact"}
            className={cn(
              "absolute inset-0 transition-[opacity,transform] duration-[550ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
              currentPage === "contact" ? "z-[14]" : "z-[11]",
              contactOpen
                ? "opacity-100 scale-100"
                : "pointer-events-none opacity-0 scale-[0.985]",
              currentPage !== "contact" && "pointer-events-none",
            )}
          >
            <ContactView
              active={contactOpen && currentPage === "contact"}
              onBack={
                contactBackRoute
                  ? () => navigateTo(contactBackRoute)
                  : undefined
              }
              backLabel={
                contactBackRoute
                  ? getBackLabel(contactBackRoute, lang)
                  : undefined
              }
            />
          </section>
        )}

        {lingeringBox && (
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 1 }}
            animate={{ opacity: lingerFadeOut ? 0 : 1 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="pointer-events-none absolute z-[15] flex items-center justify-center"
            style={{
              top: lingeringBox.top,
              left: lingeringBox.left,
              width: lingeringBox.width,
              height: lingeringBox.height,
            }}
          >
            <span className="uiverse-mayfly-txt text-neutral-900 dark:text-white">
              {lang === "fr" ? "Qui suis-je ?" : "Who am I?"}
            </span>
          </motion.div>
        )}

        {lingeringProjectsBox && (
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 1 }}
            animate={{ opacity: lingerProjectsFadeOut ? 0 : 1 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="pointer-events-none absolute z-[15] flex items-center justify-center"
            style={{
              top: lingeringProjectsBox.top,
              left: lingeringProjectsBox.left,
              width: lingeringProjectsBox.width,
              height: lingeringProjectsBox.height,
            }}
          >
            <span className="uiverse-mayfly-txt text-[0.75rem] tracking-[2.2px] text-neutral-900 dark:text-white">
              {lang === "fr"
                ? "Découvrir mes projets"
                : "Discover my projects"}
            </span>
          </motion.div>
        )}
      </main>
    </div>
  );
}
