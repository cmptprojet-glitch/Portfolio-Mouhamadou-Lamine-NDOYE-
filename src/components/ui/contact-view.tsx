import * as React from "react";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  FileText,
  Mail,
  Phone,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  playAvatarPopSound,
  playNavClickSound,
  playNavHoverSound,
} from "../../lib/gallery-audio";
import { useLanguage, type Language } from "../../lib/i18n";
import { useTextScale } from "../../lib/text-scale";
import { cn } from "../../lib/utils";
import { GlyphBackground } from "./backgrounds-glyph";
import { CursorSelectionReveal } from "./cursor-selection-reveal";
import { EdgeLines } from "./edge-lines";
import { getNextPipGesture, type PipGesture } from "./pip-gestures";
import { PipHands, PipRobot } from "./pip-robot";
import { SocialsCard, type SocialNetworkId } from "./socials-card";
import { TypingText, TypingTextCursor } from "./typing-text";

const CONTACT_ORANGE_WAVES = [
  "#FF8660",
  "#F97316",
  "#FB923C",
  "#EA580C",
  "#FDBA74",
] as const;

const DIRECT_EMAIL = "mouhamadoulaminendoye33@gmail.com";
const DIRECT_PHONE = "07 75 83 21 77";
const DIRECT_PHONE_HREF = "tel:+33775832177";

type CollabTopicId = "ui" | "ugc" | "content" | "ideas" | "other";
type TimelineId = "short" | "month" | "flexible";

const COLLAB_TOPICS: readonly {
  id: CollabTopicId;
  fr: string;
  en: string;
}[] = [
  { id: "ui", fr: "Interface Web / App", en: "Web & UI" },
  { id: "ugc", fr: "UGC · Pub marque", en: "UGC · Brand Ads" },
  { id: "content", fr: "Création IA & Visuel", en: "AI & Visuals" },
  { id: "ideas", fr: "Design & Idéation", en: "Design & Ideas" },
  { id: "other", fr: "Autre collab", en: "Other" },
];

const TIMELINE_OPTIONS: readonly {
  id: TimelineId;
  fr: string;
  en: string;
}[] = [
  { id: "short", fr: "Court terme", en: "Short-term" },
  { id: "month", fr: "Ce mois-ci", en: "This month" },
  { id: "flexible", fr: "Flexible", en: "Flexible" },
];

const PROFESSION_OPTIONS: readonly {
  id: string;
  fr: string;
  en: string;
}[] = [
  {
    id: "marketing-brand",
    fr: "Marketing / Brand Manager",
    en: "Marketing / Brand Manager",
  },
  {
    id: "ugc-creator",
    fr: "Créateur de contenu / Influence",
    en: "Content Creator / Influencer",
  },
  {
    id: "founder",
    fr: "Fondateur / Dirigeant / CEO",
    en: "Founder / Executive / CEO",
  },
  {
    id: "ecommerce",
    fr: "E-commerce / Retail",
    en: "E-commerce / Retail",
  },
  {
    id: "agency",
    fr: "Agence créative / Studio",
    en: "Creative Agency / Studio",
  },
  {
    id: "tech-ai",
    fr: "Tech / Développement / IA",
    en: "Tech / Engineering / AI",
  },
  {
    id: "product-design",
    fr: "Produit / Design UI-UX",
    en: "Product / UI-UX Design",
  },
  {
    id: "media-video",
    fr: "Médias / Audiovisuel / Production",
    en: "Media / Video / Production",
  },
  {
    id: "comms-pr",
    fr: "Communication / Relations publiques",
    en: "Communications / PR",
  },
  {
    id: "hr-talent",
    fr: "Recrutement / Ressources Humaines",
    en: "Recruiting / Human Resources",
  },
  {
    id: "student-academic",
    fr: "Étudiant / Enseignement / Recherche",
    en: "Student / Academic / Research",
  },
  {
    id: "freelance",
    fr: "Indépendant / Freelance / Conseil",
    en: "Freelance / Independent / Consulting",
  },
  {
    id: "other-field",
    fr: "Autre métier ou domaine",
    en: "Other profession or field",
  },
];

const TOPIC_FORMATS: Record<
  CollabTopicId,
  readonly { id: string; fr: string; en: string }[]
> = {
  ui: [
    { id: "showcase", fr: "Site vitrine", en: "Showcase site" },
    { id: "react-ui", fr: "Interface React", en: "React interface" },
    { id: "landing", fr: "Landing page", en: "Landing page" },
  ],
  ugc: [
    { id: "ugc-video", fr: "Vidéo UGC", en: "UGC Video" },
    { id: "brand-ad", fr: "Publicité marque", en: "Brand Ad" },
    { id: "creative-pack", fr: "Pack créatif", en: "Creative Pack" },
  ],
  content: [
    { id: "ai-visuals", fr: "Visuels IA", en: "AI visuals" },
    { id: "video-series", fr: "Série vidéo", en: "Video series" },
    { id: "art-dir", fr: "Direction créative", en: "Creative direction" },
  ],
  ideas: [
    { id: "graphic", fr: "Design graphique", en: "Graphic design" },
    { id: "workshop", fr: "Atelier idéation", en: "Ideation session" },
    { id: "co-design", fr: "Co-conception", en: "Co-design" },
  ],
  other: [
    { id: "custom", fr: "Mission sur mesure", en: "Custom mission" },
    { id: "partnership", fr: "Partenariat", en: "Partnership" },
    { id: "advisory", fr: "Conseil", en: "Advisory" },
  ],
};

function buildBriefTemplate(
  lang: Language,
  topicLabel: string,
  formatLabel: string,
  timelineLabel: string,
): string {
  if (lang === "fr") {
    return `Objectif (${topicLabel} — ${formatLabel}) : \nContexte & public visé : \nÉchéance souhaitée : ${timelineLabel}\nInstagram / LinkedIn (optionnel) : \nTéléphone (optionnel) : \nPrécisions utiles : `;
  }
  return `Goal (${topicLabel} — ${formatLabel}): \nContext & audience: \nDesired timeline: ${timelineLabel}\nInstagram / LinkedIn (optional): \nPhone number (optional): \nKey details: `;
}

function getWrittenMessageContent(value: string): string {
  return value
    .replace(
      /^(?:Objectif\s*\([^)\n]*\)|Goal\s*\([^)\n]*\)|Contexte\s*&\s*public\s*visé|Context\s*&\s*audience|Instagram\s*\/\s*LinkedIn\s*\((?:optionnel|optional)\)|Téléphone\s*\((?:optionnel|optional)\)|Phone\s*number\s*\((?:optionnel|optional)\)|Précisions\s*utiles|Key\s*details)\s*:\s*/gim,
      "",
    )
    .replace(
      /^(?:Échéance\s*souhaitée|Desired\s*timeline)\s*:\s*(?:Court terme|Ce mois-ci|Flexible|Short-term|This month)?\s*/gim,
      "",
    )
    .replace(/\s+/g, " ")
    .trim();
}

const SOCIAL_CHANNEL_INFO: Record<
  Language,
  Record<SocialNetworkId, { label: string; note: string }>
> = {
  fr: {
    instagram: {
      label: "Instagram (@its_laminetech)",
      note: "Profil Instagram ouvert dans un nouvel onglet pour découvrir mes contenus ou me contacter en DM.",
    },
    linkedin: {
      label: "LinkedIn",
      note: "Profil LinkedIn ouvert dans un nouvel onglet pour échanger sur un projet, une opportunité ou une collaboration.",
    },
    phone: {
      label: `Téléphone (${DIRECT_PHONE})`,
      note: `Joignable directement au ${DIRECT_PHONE} pour échanger de vive voix sur votre projet ou idée.`,
    },
  },
  en: {
    instagram: {
      label: "Instagram (@its_laminetech)",
      note: "Instagram profile opened in a new tab to explore my content or reach out via DM.",
    },
    linkedin: {
      label: "LinkedIn",
      note: "LinkedIn profile opened in a new tab to connect about a project, role, or collaboration.",
    },
    phone: {
      label: `Phone (${DIRECT_PHONE})`,
      note: `Available directly at ${DIRECT_PHONE} to talk about your project or idea.`,
    },
  },
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MIN_NAME_LEN = 2;
const MIN_MESSAGE_LEN = 50;
const MAX_MESSAGE_LEN = 1500;

type FieldValidation = {
  valid: boolean;
  message: string | null;
};

function validateName(value: string, lang: Language): FieldValidation {
  const trimmed = value.trim();
  if (!trimmed) {
    return {
      valid: false,
      message:
        lang === "fr"
          ? "Veuillez indiquer votre nom et prénom complet."
          : "Please enter your full name.",
    };
  }
  if (trimmed.length < MIN_NAME_LEN) {
    return {
      valid: false,
      message:
        lang === "fr"
          ? `Minimum ${MIN_NAME_LEN} caractères requis.`
          : `Minimum ${MIN_NAME_LEN} characters required.`,
    };
  }
  return {
    valid: true,
    message: lang === "fr" ? "Parfait, enchanté !" : "Great, nice to meet you!",
  };
}

function validateProfessionSelect(
  selectedId: string,
  lang: Language,
): FieldValidation {
  if (!selectedId.trim()) {
    return {
      valid: false,
      message:
        lang === "fr"
          ? "Veuillez sélectionner un métier ou domaine."
          : "Please select a profession or field.",
    };
  }
  return { valid: true, message: null };
}

function validateProfessionCustom(
  value: string,
  lang: Language,
): FieldValidation {
  const trimmed = value.trim();
  if (!trimmed) {
    return {
      valid: false,
      message:
        lang === "fr"
          ? "Veuillez préciser votre métier ou poste."
          : "Please specify your role or field.",
    };
  }
  if (trimmed.length < MIN_NAME_LEN) {
    return {
      valid: false,
      message:
        lang === "fr"
          ? `Minimum ${MIN_NAME_LEN} caractères requis.`
          : `Minimum ${MIN_NAME_LEN} characters required.`,
    };
  }
  return { valid: true, message: null };
}

function validateEmail(value: string, lang: Language): FieldValidation {
  const trimmed = value.trim();
  if (!trimmed) {
    return {
      valid: false,
      message:
        lang === "fr"
          ? "L'adresse e-mail est requise."
          : "E-mail address is required.",
    };
  }
  if (!trimmed.includes("@")) {
    return {
      valid: false,
      message:
        lang === "fr"
          ? "Il manque le symbole « @ » dans l'adresse."
          : 'Missing "@" symbol in address.',
    };
  }
  if (!EMAIL_PATTERN.test(trimmed)) {
    return {
      valid: false,
      message:
        lang === "fr"
          ? "Format attendu : exemple@domaine.com"
          : "Expected format: example@domain.com",
    };
  }
  return {
    valid: true,
    message: lang === "fr" ? "Adresse e-mail valide." : "Valid e-mail address.",
  };
}

function validateMessage(value: string, lang: Language): FieldValidation {
  const trimmed = value.trim();
  if (!trimmed) {
    return {
      valid: false,
      message:
        lang === "fr"
          ? `Veuillez écrire au moins ${MIN_MESSAGE_LEN} caractères pour décrire votre projet.`
          : `Please write at least ${MIN_MESSAGE_LEN} characters to describe your project.`,
    };
  }
  const writtenLen = getWrittenMessageContent(trimmed).length;
  if (writtenLen === 0) {
    return {
      valid: false,
      message:
        lang === "fr"
          ? `Trame insérée — veuillez écrire au moins ${MIN_MESSAGE_LEN} caractères pour détailler votre projet.`
          : `Brief inserted — please write at least ${MIN_MESSAGE_LEN} characters to detail your project.`,
    };
  }
  if (writtenLen < MIN_MESSAGE_LEN) {
    return {
      valid: false,
      message:
        lang === "fr"
          ? `Veuillez écrire au moins ${MIN_MESSAGE_LEN} caractères pour détailler votre projet.`
          : `Please write at least ${MIN_MESSAGE_LEN} characters to detail your project.`,
    };
  }
  return {
    valid: true,
    message:
      lang === "fr" ? "Message prêt pour l'envoi." : "Message ready to send.",
  };
}

type ContactViewProps = {
  active: boolean;
  onBack?: () => void;
  backLabel?: string;
};

const ORANGE_PILL_ACTIVE =
  "bg-[#ea580c] text-white shadow-[0_4px_14px_rgba(234,88,12,0.28)] dark:bg-[#FF8660] dark:text-black dark:shadow-[0_4px_14px_rgba(255,134,96,0.3)]";
const ORANGE_PILL_INACTIVE =
  "text-neutral-700 hover:bg-[#ea580c]/12 hover:text-[#9a3412] dark:text-neutral-300 dark:hover:bg-[#FF8660]/14 dark:hover:text-[#ffb499]";

export function ContactView({
  active,
  onBack,
  backLabel,
}: ContactViewProps) {
  const { lang } = useLanguage();
  const { factor } = useTextScale();
  const reduceMotion = Boolean(useReducedMotion());

  const scrollContainerRef = React.useRef<HTMLDivElement>(null);
  const discussionSectionRef = React.useRef<HTMLElement>(null);
  const nameInputRef = React.useRef<HTMLInputElement>(null);
  const professionDropdownRef = React.useRef<HTMLDivElement>(null);
  const [scrolledToDiscussion, setScrolledToDiscussion] = React.useState(false);

  const [isFormOpen, setIsFormOpen] = React.useState(true);
  const [briefOverflowVisible, setBriefOverflowVisible] = React.useState(true);
  const [name, setName] = React.useState("");
  const [organization, setOrganization] = React.useState("");
  const [selectedProfessionId, setSelectedProfessionId] = React.useState("");
  const [customProfession, setCustomProfession] = React.useState("");
  const [isProfessionOpen, setIsProfessionOpen] = React.useState(false);
  const [email, setEmail] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [selectedTopicId, setSelectedTopicId] =
    React.useState<CollabTopicId>("ui");
  const [hoveredTopicId, setHoveredTopicId] =
    React.useState<CollabTopicId | null>(null);
  const [timelineId, setTimelineId] = React.useState<TimelineId>("month");
  const [selectedFormatId, setSelectedFormatId] = React.useState<string>(
    TOPIC_FORMATS.ui[0]!.id,
  );
  const [activeSocial, setActiveSocial] =
    React.useState<SocialNetworkId | null>(null);

  const [touched, setTouched] = React.useState({
    name: false,
    professionSelect: false,
    professionCustom: false,
    email: false,
    message: false,
  });
  const [focusedField, setFocusedField] = React.useState<
    "name" | "professionCustom" | "email" | "message" | null
  >(null);
  const [submitAttempted, setSubmitAttempted] = React.useState(false);

  const [copiedField, setCopiedField] = React.useState<"email" | "phone" | null>(
    null,
  );
  const [honeypot, setHoneypot] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [cardHovered, setCardHovered] = React.useState(false);
  const [manualGesture, setManualGesture] = React.useState<PipGesture | null>(
    null,
  );
  const [gestureNonce, setGestureNonce] = React.useState(0);

  // Reset scroll back to top cleanly when navigating away from Contact
  React.useEffect(() => {
    if (!active && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
      setScrolledToDiscussion(false);
    }
  }, [active]);

  React.useEffect(() => {
    const available = TOPIC_FORMATS[selectedTopicId];
    if (!available.some((item) => item.id === selectedFormatId)) {
      setSelectedFormatId(available[0]!.id);
    }
  }, [selectedTopicId, selectedFormatId]);

  React.useEffect(() => {
    if (!copiedField) return;
    const t = window.setTimeout(() => setCopiedField(null), 2200);
    return () => window.clearTimeout(t);
  }, [copiedField]);

  React.useEffect(() => {
    if (!manualGesture) return;
    const t = window.setTimeout(() => setManualGesture(null), 2800);
    return () => window.clearTimeout(t);
  }, [manualGesture, gestureNonce]);

  React.useEffect(() => {
    if (!isProfessionOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (
        professionDropdownRef.current &&
        !professionDropdownRef.current.contains(event.target as Node)
      ) {
        setIsProfessionOpen(false);
        setTouched((prev) => ({ ...prev, professionSelect: true }));
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsProfessionOpen(false);
        setTouched((prev) => ({ ...prev, professionSelect: true }));
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isProfessionOpen]);

  const handleContainerScroll = React.useCallback(() => {
    const scroller = scrollContainerRef.current;
    if (!scroller) return;
    setScrolledToDiscussion(scroller.scrollTop > 240);
  }, []);

  const scrollToDiscussion = React.useCallback(
    (focusName = false) => {
      discussionSectionRef.current?.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "start",
      });
      if (focusName) {
        window.setTimeout(() => nameInputRef.current?.focus(), 480);
      }
    },
    [reduceMotion],
  );

  const scrollToTop = React.useCallback(() => {
    scrollContainerRef.current?.scrollTo({
      top: 0,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }, [reduceMotion]);

  const selectedTopicLabel = React.useMemo(() => {
    const found = COLLAB_TOPICS.find((t) => t.id === selectedTopicId);
    return found ? found[lang] : COLLAB_TOPICS[0]![lang];
  }, [selectedTopicId, lang]);

  const selectedTimelineLabel = React.useMemo(() => {
    const found = TIMELINE_OPTIONS.find((t) => t.id === timelineId);
    return found ? found[lang] : TIMELINE_OPTIONS[0]![lang];
  }, [timelineId, lang]);

  const currentFormats = TOPIC_FORMATS[selectedTopicId];
  const selectedFormatLabel = React.useMemo(() => {
    const found = currentFormats.find((f) => f.id === selectedFormatId);
    return found ? found[lang] : currentFormats[0]![lang];
  }, [currentFormats, selectedFormatId, lang]);

  const selectedProfessionLabel = React.useMemo(() => {
    if (!selectedProfessionId) return "";
    const found = PROFESSION_OPTIONS.find(
      (opt) => opt.id === selectedProfessionId,
    );
    return found ? found[lang] : "";
  }, [selectedProfessionId, lang]);

  const resolvedProfessionText = React.useMemo(() => {
    const typed = customProfession.trim();
    if (selectedProfessionLabel && typed) {
      return `${selectedProfessionLabel} (${typed})`;
    }
    return typed || selectedProfessionLabel;
  }, [selectedProfessionLabel, customProfession]);

  const nameState = React.useMemo(() => validateName(name, lang), [name, lang]);
  const professionSelectState = React.useMemo(
    () => validateProfessionSelect(selectedProfessionId, lang),
    [selectedProfessionId, lang],
  );
  const professionCustomState = React.useMemo(
    () => validateProfessionCustom(customProfession, lang),
    [customProfession, lang],
  );
  const emailState = React.useMemo(
    () => validateEmail(email, lang),
    [email, lang],
  );
  const messageState = React.useMemo(
    () => validateMessage(message, lang),
    [message, lang],
  );

  const showNameError =
    (touched.name || submitAttempted) &&
    focusedField !== "name" &&
    !nameState.valid;
  const showNameValid =
    nameState.valid && (touched.name || submitAttempted || name.trim().length > 0);

  const showProfessionSelectError =
    (touched.professionSelect || submitAttempted) &&
    !isProfessionOpen &&
    !professionSelectState.valid;
  const showProfessionSelectValid = professionSelectState.valid;

  const showProfessionCustomError =
    (touched.professionCustom || submitAttempted) &&
    focusedField !== "professionCustom" &&
    !professionCustomState.valid;
  const showProfessionCustomValid =
    professionCustomState.valid &&
    (touched.professionCustom ||
      submitAttempted ||
      customProfession.trim().length > 0);

  const showEmailError =
    (touched.email || submitAttempted) &&
    focusedField !== "email" &&
    !emailState.valid;
  const showEmailValid = emailState.valid;

  const showMessageError =
    (touched.message || submitAttempted) &&
    focusedField !== "message" &&
    !messageState.valid;
  const showMessageHint =
    message.length > 0 && !messageState.valid && !showMessageError;
  const showMessageValid = messageState.valid;

  const isFormValid =
    nameState.valid &&
    professionSelectState.valid &&
    professionCustomState.valid &&
    emailState.valid &&
    messageState.valid;

  const hasVisibleError =
    showNameError ||
    showProfessionSelectError ||
    showProfessionCustomError ||
    showEmailError ||
    showMessageError;

  const pipGesture: PipGesture = manualGesture
    ? manualGesture
    : submitted || isFormValid
      ? "happy"
      : hasVisibleError
        ? "question"
        : cardHovered
          ? "wave"
          : "idle";

  const handleCopyText = async (
    value: string,
    field: "email" | "phone",
  ) => {
    playNavClickSound();
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleInsertTemplate = () => {
    playNavClickSound();
    const tpl = buildBriefTemplate(
      lang,
      selectedTopicLabel,
      selectedFormatLabel,
      selectedTimelineLabel,
    );
    setMessage((prev) => {
      const trimmed = prev.trim();
      return trimmed ? `${trimmed}\n\n${tpl}` : tpl;
    });
    if (submitted) setSubmitted(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormOpen) {
      setIsFormOpen(true);
      return;
    }
    setFocusedField(null);
    setIsProfessionOpen(false);
    setSubmitAttempted(true);
    setTouched({
      name: true,
      professionSelect: true,
      professionCustom: true,
      email: true,
      message: true,
    });
    setSubmitError(null);

    if (!isFormValid || submitting) {
      return;
    }

    playNavClickSound();
    setSubmitting(true);

    const channelLabel = activeSocial
      ? SOCIAL_CHANNEL_INFO[lang][activeSocial].label
      : "";

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          message: message.trim(),
          organization: organization.trim(),
          profession: resolvedProfessionText,
          professionSelected: selectedProfessionLabel,
          professionCustom: customProfession.trim(),
          topic: selectedTopicLabel,
          format: selectedFormatLabel,
          timeline: selectedTimelineLabel,
          channel: channelLabel,
          lang,
          website: honeypot,
        }),
      });

      if (response.status === 404) {
        const subject = encodeURIComponent(`[Projet · ${selectedTopicLabel} · ${selectedFormatLabel}] — ${name.trim()}`);
        const body = encodeURIComponent(
          `Nom: ${name.trim()}\nE-mail: ${email.trim()}\nMétier: ${resolvedProfessionText}\nOrganisation: ${organization.trim() || "N/A"}\nSujet: ${selectedTopicLabel}\nFormat: ${selectedFormatLabel}\nHorizon: ${selectedTimelineLabel}\n\nMessage:\n${message.trim()}`
        );
        window.open(`mailto:${DIRECT_EMAIL}?subject=${subject}&body=${body}`, "_blank");
        setName("");
        setOrganization("");
        setSelectedProfessionId("");
        setCustomProfession("");
        setIsProfessionOpen(false);
        setEmail("");
        setMessage("");
        setHoneypot("");
        setFocusedField(null);
        setTouched({
          name: false,
          professionSelect: false,
          professionCustom: false,
          email: false,
          message: false,
        });
        setSubmitAttempted(false);
        setSubmitted(true);
        setSubmitting(false);
        return;
      }

      if (!response.ok) {
        const errPayload = (await response.json().catch(() => ({}))) as {
          code?: string;
        };
        if (response.status === 429 || errPayload.code === "RATE_LIMITED") {
          setSubmitError(
            lang === "fr"
              ? "Trop de tentatives rapprochées. Veuillez patienter quelques minutes avant de réessayer."
              : "Too many recent attempts. Please wait a few minutes before trying again.",
          );
        } else {
          setSubmitError(
            lang === "fr"
              ? "L'envoi automatique est momentanément indisponible. Vous pouvez réessayer ou utiliser l'adresse e-mail indiquée ci-dessus."
              : "Automatic delivery is temporarily unavailable. Please try again or use the direct e-mail address above.",
          );
        }
        return;
      }

      // Clear sensitive user inputs from client memory after confirmed delivery
      setName("");
      setOrganization("");
      setSelectedProfessionId("");
      setCustomProfession("");
      setIsProfessionOpen(false);
      setEmail("");
      setMessage("");
      setHoneypot("");
      setFocusedField(null);
      setTouched({
        name: false,
        professionSelect: false,
        professionCustom: false,
        email: false,
        message: false,
      });
      setSubmitAttempted(false);
      setSubmitted(true);
    } catch {
      setSubmitError(
        lang === "fr"
          ? "Connexion impossible pour le moment. Vérifiez votre réseau et réessayez."
          : "Unable to connect right now. Please check your network and try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    playNavClickSound();
    setName("");
    setOrganization("");
    setSelectedProfessionId("");
    setCustomProfession("");
    setIsProfessionOpen(false);
    setEmail("");
    setMessage("");
    setHoneypot("");
    setFocusedField(null);
    setTouched({
      name: false,
      professionSelect: false,
      professionCustom: false,
      email: false,
      message: false,
    });
    setSubmitAttempted(false);
    setSubmitted(false);
    setSubmitError(null);
  };

  const resolvedBackLabel =
    backLabel ?? (lang === "fr" ? "Retour" : "Back");

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#dcd7cc] text-neutral-950 transition-colors dark:bg-black dark:text-white">
      <GlyphBackground
        className="relative h-full w-full overflow-hidden"
        waveColors={CONTACT_ORANGE_WAVES}
      >
        <EdgeLines />

        {/* Fixed top-left HUD: contextual Back (when coming from About/Projects) + quick scroll-up chip when inside Discussion */}
        {active && (onBack || scrolledToDiscussion) && (
          <div className="pointer-events-none fixed left-5 top-5 z-30 flex flex-wrap items-center gap-2 sm:left-8 sm:top-6">
            {scrolledToDiscussion ? (
              <button
                type="button"
                onMouseEnter={() => playNavHoverSound()}
                onClick={() => {
                  playNavClickSound();
                  scrollToTop();
                }}
                className="pointer-events-auto inline-flex shrink-0 items-center gap-2 rounded-full border border-[#c2410c]/40 bg-white/90 px-3.5 py-2 text-xs font-semibold tracking-[0.04em] text-[#9a3412] backdrop-blur-md transition-colors hover:border-[#ea580c] hover:bg-[#ea580c] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8660] dark:border-[#FF8660]/40 dark:bg-black/75 dark:text-[#ffb499] dark:hover:border-[#FF8660] dark:hover:bg-[#FF8660] dark:hover:text-black sm:px-4"
              >
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">
                  {lang === "fr"
                    ? "Retour aux coordonnées"
                    : "Back to contact info"}
                </span>
                <span className="sm:hidden">
                  {lang === "fr" ? "Haut" : "Top"}
                </span>
              </button>
            ) : null}

            {onBack && !scrolledToDiscussion ? (
              <button
                type="button"
                onMouseEnter={() => playNavHoverSound()}
                onClick={() => {
                  playNavClickSound();
                  onBack();
                }}
                className="pointer-events-auto inline-flex shrink-0 items-center gap-2 rounded-full border border-neutral-900/20 bg-white/88 px-3.5 py-2 text-xs font-medium tracking-[0.04em] text-neutral-900 backdrop-blur-md transition-colors hover:border-neutral-900/45 hover:bg-neutral-900 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8660] dark:border-white/15 dark:bg-black/70 dark:text-neutral-200 dark:hover:border-white/45 dark:hover:bg-white/10 dark:hover:text-white sm:px-4"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{resolvedBackLabel}</span>
                <span className="sm:hidden">
                  {lang === "fr" ? "Retour" : "Back"}
                </span>
              </button>
            ) : null}
          </div>
        )}

        {/* Native Smooth Vertical Scroll Document (scrollbar visually hidden, edge-flush layout) */}
        <div
          ref={scrollContainerRef}
          onScroll={handleContainerScroll}
          className={cn(
            "no-scrollbar relative z-10 h-full w-full overflow-y-auto overflow-x-hidden scroll-smooth",
            active ? "pointer-events-auto" : "pointer-events-none",
          )}
        >
          {/* SECTION 1 — Contact Editorial Intro & Socials / Direct Coordinates */}
          <section
            aria-label={lang === "fr" ? "Coordonnées et réseaux" : "Contact details and socials"}
            className="mx-auto flex min-h-[calc(100vh-11rem)] w-full max-w-[min(94vw,98rem)] flex-col justify-center px-5 pb-6 pt-20 sm:min-h-[calc(100vh-12rem)] sm:px-10 sm:pb-8 sm:pt-24 md:px-14 lg:px-20 xl:px-24"
          >
            <div className="my-auto flex w-full flex-col items-start justify-between gap-8 lg:flex-row lg:items-center lg:gap-14 xl:gap-20">
              {/* Left Column — Editorial Intro + Esprit & Disponibilité */}
              <div
                className="flex w-full max-w-2xl flex-col gap-4 text-left sm:gap-6"
                style={{ fontSize: `${(16 * factor).toFixed(2)}px` }}
              >
                <CursorSelectionReveal
                  active={active}
                  color="#2563EB"
                  direction="top-left-to-bottom-right"
                  startDelayMs={180}
                  className="-mx-3 px-3 py-1 sm:py-2"
                >
                  <div className="flex flex-col gap-2.5">
                    <p className="light-depth-accent text-[0.82em] font-bold uppercase tracking-[0.16em] text-[#c2410c] dark:text-[#FF8660]">
                      Contact
                    </p>
                    <div className="min-h-[2.6em] sm:min-h-[3em]">
                      <TypingText
                        key={`contact-heading-${lang}-${active ? "on" : "off"}`}
                        align="left"
                        className="light-depth-title text-balance text-[1.65em] font-bold leading-tight tracking-tight text-neutral-950 dark:text-white sm:text-[2.25em] lg:text-[2.5em]"
                        text={
                          lang === "fr"
                            ? "Travaillons ensemble"
                            : "Let's work together"
                        }
                        delay={160}
                        duration={52}
                        loop={false}
                        start={active}
                        soundEnabled={false}
                      >
                        <TypingTextCursor className="ml-1.5 rounded-full" />
                      </TypingText>
                    </div>
                    <p className="light-depth-text max-w-[44ch] text-[1em] leading-relaxed text-neutral-800 dark:text-neutral-200 sm:text-[1.06em]">
                      {lang === "fr"
                        ? "Les projets les plus marquants naissent de l'écoute, du partage d'idées et d'une vraie synergie d'équipe. Discutons de ce que nous pouvons concevoir ensemble."
                        : "The most impactful projects are born from attentive listening, shared ideas, and genuine team synergy. Let's talk about what we can create together."}
                    </p>
                  </div>
                </CursorSelectionReveal>

                <CursorSelectionReveal
                  active={active}
                  color="#38BDF8"
                  direction="top-right-to-bottom-left"
                  startDelayMs={480}
                  className="-mx-3 px-3 py-1 sm:py-2"
                >
                  <div className="border-t border-[#c2410c]/30 pt-4 dark:border-[#FF8660]/25 sm:pt-5">
                    <dl className="grid grid-cols-[minmax(6.6em,auto)_1fr] gap-x-5 gap-y-3 sm:gap-x-7 sm:gap-y-4">
                      <dt className="light-depth-accent self-center text-[0.82em] font-bold uppercase tracking-[0.14em] text-[#c2410c] dark:text-[#FF8660]">
                        {lang === "fr" ? "Esprit" : "Mindset"}
                      </dt>
                      <dd className="light-depth-text text-[0.98em] font-medium leading-snug text-neutral-950 dark:text-white sm:text-[1.05em]">
                        {lang === "fr"
                          ? "Échange d'idées · Création de contenu · Interface web et UI · et bien plus"
                          : "Brainstorming · Content creation · Web & UI design · and much more"}
                      </dd>

                      <dt className="light-depth-accent self-center text-[0.82em] font-bold uppercase tracking-[0.14em] text-[#c2410c] dark:text-[#FF8660]">
                        {lang === "fr" ? "Disponibilité" : "Availability"}
                      </dt>
                      <dd className="light-depth-text text-[0.98em] font-medium leading-snug text-neutral-950 dark:text-white sm:text-[1.05em]">
                        {lang === "fr"
                          ? "Paris · Ouvert aux projets · Réponse sous 24h"
                          : "Paris · Open to projects · Reply within 24h"}
                      </dd>
                    </dl>
                  </div>
                </CursorSelectionReveal>
              </div>

              {/* Right Column — Dedicated Socials Card & Direct Contact */}
              <div
                className="w-full max-w-xl"
                style={{ fontSize: `${(16 * factor).toFixed(2)}px` }}
              >
                <CursorSelectionReveal
                  active={active}
                  color="#EA580C"
                  direction="top-right-to-bottom-left"
                  startDelayMs={650}
                  className="-mx-3 px-3 py-2"
                >
                  <div className="rounded-3xl border border-[#ea580c]/25 bg-white/82 p-5 shadow-[0_20px_50px_-16px_rgba(23,20,14,0.16)] backdrop-blur-xl dark:border-[#FF8660]/25 dark:bg-[#0d0d0d]/88 dark:shadow-[0_22px_54px_-16px_rgba(0,0,0,0.88)] sm:p-7">
                    <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:gap-7">
                      <div className="pointer-events-auto self-center p-1 sm:self-auto">
                        <SocialsCard
                          selectedNetwork={activeSocial}
                          onSelectNetwork={(network) => {
                            setActiveSocial(network);
                            setGestureNonce((n) => n + 1);
                            setManualGesture("happy");
                            if (network === "phone") {
                              setIsFormOpen(true);
                              void handleCopyText(DIRECT_PHONE, "phone");
                              scrollToDiscussion(true);
                            }
                          }}
                        />
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col gap-3.5">
                        <div>
                          <p className="light-depth-accent text-[0.82em] font-bold uppercase tracking-[0.14em] text-[#c2410c] dark:text-[#FF8660]">
                            {lang === "fr"
                              ? "Réseaux & Contact direct"
                              : "Socials & Direct Contact"}
                          </p>
                          <p className="mt-2 text-[0.92em] leading-relaxed text-neutral-800 dark:text-neutral-200">
                            {lang === "fr"
                              ? "Retrouvez mes réseaux ou contactez-moi directement pour donner vie à vos prochains projets."
                              : "Explore my socials or reach out directly to bring your next project to life."}
                          </p>
                        </div>

                        <div className="pointer-events-auto flex flex-col gap-2.5 pt-1">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <a
                              href={`mailto:${DIRECT_EMAIL}`}
                              className="inline-flex min-w-0 items-center gap-2 text-[0.88em] font-semibold text-neutral-950 transition-colors hover:text-[#c2410c] dark:text-white dark:hover:text-[#FF8660]"
                            >
                              <Mail
                                className="h-4 w-4 shrink-0 text-[#c2410c] dark:text-[#FF8660]"
                                aria-hidden="true"
                              />
                              <span className="break-all sm:truncate">
                                {DIRECT_EMAIL}
                              </span>
                            </a>

                            <button
                              type="button"
                              onMouseEnter={() => playNavHoverSound()}
                              onClick={() => handleCopyText(DIRECT_EMAIL, "email")}
                              aria-label={
                                lang === "fr"
                                  ? "Copier l'adresse e-mail"
                                  : "Copy e-mail address"
                              }
                              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#ea580c]/30 bg-white px-3 py-1.5 text-[0.78em] font-semibold text-neutral-900 transition-colors hover:border-[#ea580c] hover:bg-[#ea580c] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8660] dark:border-[#FF8660]/30 dark:bg-white/[0.06] dark:text-white dark:hover:border-[#FF8660] dark:hover:bg-[#FF8660] dark:hover:text-black"
                            >
                              {copiedField === "email" ? (
                                <>
                                  <Check
                                    className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                                    aria-hidden="true"
                                  />
                                  <span>{lang === "fr" ? "Copié" : "Copied"}</span>
                                </>
                              ) : (
                                <>
                                  <Copy
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                  <span>{lang === "fr" ? "Copier" : "Copy"}</span>
                                </>
                              )}
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-2.5">
                            <a
                              href={DIRECT_PHONE_HREF}
                              className="inline-flex min-w-0 items-center gap-2 text-[0.88em] font-semibold text-neutral-950 transition-colors hover:text-[#c2410c] dark:text-white dark:hover:text-[#FF8660]"
                            >
                              <Phone
                                className="h-4 w-4 shrink-0 text-[#c2410c] dark:text-[#FF8660]"
                                aria-hidden="true"
                              />
                              <span className="tabular-nums">
                                {DIRECT_PHONE}
                              </span>
                            </a>

                            <button
                              type="button"
                              onMouseEnter={() => playNavHoverSound()}
                              onClick={() => handleCopyText(DIRECT_PHONE, "phone")}
                              aria-label={
                                lang === "fr"
                                  ? "Copier le numéro de téléphone"
                                  : "Copy phone number"
                              }
                              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#ea580c]/30 bg-white px-3 py-1.5 text-[0.78em] font-semibold text-neutral-900 transition-colors hover:border-[#ea580c] hover:bg-[#ea580c] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8660] dark:border-[#FF8660]/30 dark:bg-white/[0.06] dark:text-white dark:hover:border-[#FF8660] dark:hover:bg-[#FF8660] dark:hover:text-black"
                            >
                              {copiedField === "phone" ? (
                                <>
                                  <Check
                                    className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                                    aria-hidden="true"
                                  />
                                  <span>{lang === "fr" ? "Copié" : "Copied"}</span>
                                </>
                              ) : (
                                <>
                                  <Copy
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                  <span>{lang === "fr" ? "Copier" : "Copy"}</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </CursorSelectionReveal>
              </div>
            </div>
          </section>

          {/* SECTION 2 — Dedicated Collaboration Discussion Space placed cleanly below Section 1 */}
          <section
            ref={discussionSectionRef}
            id="contact-discussion"
            aria-label={
              lang === "fr"
                ? "Espace de discussion et collaboration"
                : "Collaboration discussion builder"
            }
            className="mx-auto flex w-full flex-col items-center px-5 pb-20 pt-2 sm:px-10 sm:pb-24 sm:pt-4"
          >
            <div
              className="relative w-full max-w-[min(94vw,52rem)] pt-[46px]"
              style={{ fontSize: `${(16 * factor).toFixed(2)}px` }}
              onMouseEnter={() => setCardHovered(true)}
              onMouseLeave={() => setCardHovered(false)}
            >
              {/* Pip perched cleanly behind top edge of the Discussion card with hands gripping border */}
              <div className="pointer-events-auto absolute right-8 top-[4px] z-0">
                <PipRobot
                  scale={0.36}
                  gesture={pipGesture}
                  gestureTrigger={gestureNonce}
                  excited={cardHovered || isFormValid || Boolean(manualGesture)}
                  onClick={() => {
                    playAvatarPopSound(0);
                    setGestureNonce((n) => n + 1);
                    setManualGesture((prev) =>
                      getNextPipGesture(prev ?? pipGesture),
                    );
                  }}
                  ariaLabel={
                    lang === "fr"
                      ? "Animer Pip sur l'espace discussion"
                      : "Animate Pip on the discussion card"
                  }
                />
              </div>
              <div className="pointer-events-none absolute right-8 top-[42px] z-20">
                <PipHands scale={0.36} waving={pipGesture === "wave"} />
              </div>

              <form
                id="contact-form"
                onSubmit={handleSubmit}
                noValidate
                className={cn(
                  "relative z-10 flex flex-col rounded-[28px] border-[2px] bg-white/95 p-6 backdrop-blur-xl transition-all duration-500 hover:border-[#ea580c] dark:bg-[#0d0d0d]/95 dark:hover:border-[#FF8660] sm:p-8",
                  !isFormOpen
                    ? "contact-retracted-glow border-[#ea580c] dark:border-[#FF8660]"
                    : "border-[#ea580c]/30 shadow-[0_22px_52px_-16px_rgba(23,20,14,0.16)] dark:border-[#FF8660]/30 dark:shadow-[0_22px_52px_-16px_rgba(0,0,0,0.85)]",
                )}
              >
                {/* Collapsible Accordion Header */}
                <button
                  type="button"
                  onMouseEnter={() => playNavHoverSound()}
                  onClick={() => {
                    playNavClickSound();
                    setIsFormOpen((prev) => {
                      const next = !prev;
                      if (!next) {
                        setBriefOverflowVisible(false);
                        setIsProfessionOpen(false);
                      }
                      return next;
                    });
                  }}
                  aria-expanded={isFormOpen}
                  aria-controls="contact-brief-body"
                  className={cn(
                    "group flex w-full items-center justify-between gap-4 rounded-lg text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8660]",
                    isFormOpen &&
                      "border-b border-neutral-900/12 pb-4 dark:border-white/10",
                  )}
                >
                  <div className="min-w-0">
                    <h2 className="text-[1.22em] font-bold tracking-tight text-neutral-950 dark:text-white sm:text-[1.35em]">
                      {lang === "fr"
                        ? "Discutons de votre projet"
                        : "Let's discuss your project"}
                    </h2>
                    <p className="mt-1 text-[0.88em] text-neutral-700 dark:text-neutral-300">
                      {isFormOpen
                        ? lang === "fr"
                          ? "Cadrez votre besoin en quelques clics."
                          : "Frame your project brief in a few clicks."
                        : `${selectedTopicLabel} · ${selectedFormatLabel} · ${selectedTimelineLabel}`}
                    </p>
                  </div>

                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#ea580c]/35 bg-[#ea580c]/10 text-[#c2410c] transition-colors group-hover:border-[#ea580c] group-hover:bg-[#ea580c] group-hover:text-white dark:border-[#FF8660]/35 dark:bg-[#FF8660]/12 dark:text-[#FF8660] dark:group-hover:border-[#FF8660] dark:group-hover:bg-[#FF8660] dark:group-hover:text-black"
                  >
                    {isFormOpen ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {isFormOpen && (
                    <motion.div
                      id="contact-brief-body"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      onAnimationStart={() => {
                        if (!isFormOpen) setBriefOverflowVisible(false);
                      }}
                      onAnimationComplete={() => {
                        if (isFormOpen) setBriefOverflowVisible(true);
                      }}
                      className={
                        briefOverflowVisible ? "overflow-visible" : "overflow-hidden"
                      }
                    >
                      <div className="flex flex-col gap-4 pt-5 sm:gap-5">
                        <p className="text-[0.8em] font-medium text-neutral-600 dark:text-neutral-400">
                          <span
                            className="mr-1 font-bold text-[#c2410c] dark:text-[#FF8660]"
                            aria-hidden="true"
                          >
                            *
                          </span>
                          {lang === "fr"
                            ? "Champs obligatoires · Seul le champ Studio / Équipe est optionnel."
                            : "Required fields · Only the Team / Studio field is optional."}
                        </p>

                        {/* Expand-on-hover Segmented Topic Control — Unified Orange */}
                        <div className="flex flex-col gap-2">
                          <span className="text-[0.8em] font-bold uppercase tracking-[0.14em] text-neutral-700 dark:text-neutral-300">
                            {lang === "fr" ? "Sujet" : "Topic"}
                            <span
                              className="ml-0.5 text-[#c2410c] dark:text-[#FF8660]"
                              aria-hidden="true"
                            >
                              *
                            </span>
                            <span className="sr-only">
                              {lang === "fr" ? " (obligatoire)" : " (required)"}
                            </span>
                          </span>
                          <div
                            role="group"
                            aria-label={
                              lang === "fr"
                                ? "Sujet de collaboration"
                                : "Collaboration topic"
                            }
                            onMouseLeave={() => setHoveredTopicId(null)}
                            className="grid grid-cols-2 gap-1 rounded-xl border border-neutral-900/12 bg-[#ece8df] p-1 dark:border-white/10 dark:bg-black sm:grid-cols-3 md:flex md:flex-row md:items-stretch"
                          >
                            {COLLAB_TOPICS.map((topic) => {
                              const activeTopic =
                                selectedTopicId === topic.id;
                              const isHovered = hoveredTopicId === topic.id;
                              const flexWeight = hoveredTopicId
                                ? isHovered
                                  ? "md:flex-[2.2]"
                                  : "md:flex-[0.72]"
                                : "md:flex-1";
                              return (
                                <button
                                  key={topic.id}
                                  type="button"
                                  onMouseEnter={() => {
                                    playNavHoverSound();
                                    setHoveredTopicId(topic.id);
                                  }}
                                  onFocus={() => setHoveredTopicId(topic.id)}
                                  onBlur={() => setHoveredTopicId(null)}
                                  onClick={() => {
                                    playNavClickSound();
                                    setSelectedTopicId(topic.id);
                                  }}
                                  aria-pressed={activeTopic}
                                  title={topic[lang]}
                                  className={cn(
                                    "min-w-0 overflow-hidden text-ellipsis whitespace-nowrap rounded-lg px-2.5 py-2 text-[0.82em] font-semibold transition-[flex-grow,background-color,color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8660]",
                                    flexWeight,
                                    activeTopic
                                      ? ORANGE_PILL_ACTIVE
                                      : ORANGE_PILL_INACTIVE,
                                  )}
                                >
                                  {topic[lang]}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Format + Timeline Controls — Unified Orange */}
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div className="flex flex-col gap-2">
                            <span className="text-[0.8em] font-bold uppercase tracking-[0.14em] text-neutral-700 dark:text-neutral-300">
                              {lang === "fr" ? "Format" : "Format"}
                              <span
                                className="ml-0.5 text-[#c2410c] dark:text-[#FF8660]"
                                aria-hidden="true"
                              >
                                *
                              </span>
                              <span className="sr-only">
                                {lang === "fr" ? " (obligatoire)" : " (required)"}
                              </span>
                            </span>
                            <div
                              role="group"
                              aria-label={
                                lang === "fr" ? "Format souhaité" : "Format"
                              }
                              className="flex flex-wrap gap-1 rounded-xl border border-neutral-900/12 bg-[#ece8df] p-1 dark:border-white/10 dark:bg-black"
                            >
                              {currentFormats.map((fmt) => {
                                const isSelected = selectedFormatId === fmt.id;
                                return (
                                  <button
                                    key={fmt.id}
                                    type="button"
                                    onMouseEnter={() => playNavHoverSound()}
                                    onClick={() => {
                                      playNavClickSound();
                                      setSelectedFormatId(fmt.id);
                                    }}
                                    aria-pressed={isSelected}
                                    className={cn(
                                      "flex-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[0.82em] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8660]",
                                      isSelected
                                        ? ORANGE_PILL_ACTIVE
                                        : ORANGE_PILL_INACTIVE,
                                    )}
                                  >
                                    {fmt[lang]}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div className="flex flex-col gap-2">
                            <span className="text-[0.8em] font-bold uppercase tracking-[0.14em] text-neutral-700 dark:text-neutral-300">
                              {lang === "fr" ? "Horizon" : "Timeline"}
                              <span
                                className="ml-0.5 text-[#c2410c] dark:text-[#FF8660]"
                                aria-hidden="true"
                              >
                                *
                              </span>
                              <span className="sr-only">
                                {lang === "fr" ? " (obligatoire)" : " (required)"}
                              </span>
                            </span>
                            <div
                              role="group"
                              aria-label={
                                lang === "fr"
                                  ? "Horizon temporel"
                                  : "Timeline"
                              }
                              className="flex gap-1 rounded-xl border border-neutral-900/12 bg-[#ece8df] p-1 dark:border-white/10 dark:bg-black"
                            >
                              {TIMELINE_OPTIONS.map((item) => {
                                const isSelected = timelineId === item.id;
                                return (
                                  <button
                                    key={item.id}
                                    type="button"
                                    onMouseEnter={() => playNavHoverSound()}
                                    onClick={() => {
                                      playNavClickSound();
                                      setTimelineId(item.id);
                                    }}
                                    aria-pressed={isSelected}
                                    className={cn(
                                      "flex-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[0.82em] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8660]",
                                      isSelected
                                        ? ORANGE_PILL_ACTIVE
                                        : ORANGE_PILL_INACTIVE,
                                    )}
                                  >
                                    {item[lang]}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>

                        {/* 2-Column Identity Row */}
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div className="flex flex-col gap-1.5">
                            <label
                              htmlFor="contact-name"
                              className="text-[0.8em] font-bold uppercase tracking-[0.14em] text-neutral-700 dark:text-neutral-300"
                            >
                              {lang === "fr"
                                ? "Nom et prénom complet"
                                : "Full name"}
                              <span
                                className="ml-0.5 text-[#c2410c] dark:text-[#FF8660]"
                                aria-hidden="true"
                              >
                                *
                              </span>
                              <span className="sr-only">
                                {lang === "fr" ? " (obligatoire)" : " (required)"}
                              </span>
                            </label>
                            <div className="relative">
                              <input
                                ref={nameInputRef}
                                id="contact-name"
                                type="text"
                                required
                                value={name}
                                onFocus={() => setFocusedField("name")}
                                onChange={(e) => {
                                  setName(e.target.value);
                                  if (submitted) setSubmitted(false);
                                }}
                                onBlur={() => {
                                  setFocusedField((prev) =>
                                    prev === "name" ? null : prev,
                                  );
                                  setTouched((prev) => ({
                                    ...prev,
                                    name: true,
                                  }));
                                }}
                                placeholder={
                                  lang === "fr"
                                    ? "Votre nom et prénom complet"
                                    : "Your full name"
                                }
                                aria-invalid={showNameError}
                                className={cn(
                                  "w-full rounded-xl border bg-[#f3f0e8] px-3.5 py-2.5 pr-10 text-[0.95em] text-neutral-950 placeholder:text-neutral-500 transition-colors focus:outline-none focus:ring-1 dark:bg-black dark:text-white dark:placeholder:text-neutral-500",
                                  showNameError
                                    ? "border-rose-600/70 focus:border-rose-600 focus:ring-rose-600/40"
                                    : showNameValid
                                      ? "border-emerald-600/70 focus:border-emerald-600 focus:ring-emerald-600/40"
                                      : "border-neutral-900/20 focus:border-[#ea580c] focus:ring-[#ea580c]/30 dark:border-white/18 dark:focus:border-[#FF8660] dark:focus:ring-[#FF8660]/30",
                                )}
                              />
                              {(showNameValid || showNameError) && (
                                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
                                  {showNameValid ? (
                                    <CheckCircle2
                                      className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <AlertCircle
                                      className="h-4 w-4 text-rose-600 dark:text-rose-400"
                                      aria-hidden="true"
                                    />
                                  )}
                                </span>
                              )}
                            </div>
                            {showNameError && nameState.message && (
                              <p className="text-[0.82em] font-medium text-rose-700 dark:text-rose-300">
                                {nameState.message}
                              </p>
                            )}
                          </div>

                          <div className="flex flex-col gap-1.5">
                            <label
                              htmlFor="contact-org"
                              className="text-[0.8em] font-bold uppercase tracking-[0.14em] text-neutral-700 dark:text-neutral-300"
                            >
                              {lang === "fr"
                                ? "Studio / Équipe"
                                : "Team / Studio"}
                              <span className="ml-1.5 text-[0.88em] font-medium normal-case tracking-normal text-neutral-500 dark:text-neutral-400">
                                ({lang === "fr" ? "optionnel" : "optional"})
                              </span>
                            </label>
                            <input
                              id="contact-org"
                              type="text"
                              value={organization}
                              onChange={(e) => {
                                setOrganization(e.target.value);
                                if (submitted) setSubmitted(false);
                              }}
                              placeholder={
                                lang === "fr"
                                  ? "Collectif, marque..."
                                  : "Studio, brand..."
                              }
                              className="w-full rounded-xl border border-neutral-900/20 bg-[#f3f0e8] px-3.5 py-2.5 text-[0.95em] text-neutral-950 placeholder:text-neutral-500 transition-colors focus:border-[#ea580c] focus:outline-none focus:ring-1 focus:ring-[#ea580c]/30 dark:border-white/18 dark:bg-black dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-[#FF8660] dark:focus:ring-[#FF8660]/30"
                            />
                          </div>
                        </div>

                        {/* Profession / Field Branch — Scrollable Dropdown + Free Text Input (No Layout Shift) */}
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div
                            ref={professionDropdownRef}
                            className="relative flex flex-col gap-1.5"
                          >
                            <label
                              htmlFor="contact-profession-select"
                              className="text-[0.8em] font-bold uppercase tracking-[0.14em] text-neutral-700 dark:text-neutral-300"
                            >
                              {lang === "fr"
                                ? "Métier / Domaine"
                                : "Profession / Field"}
                              <span
                                className="ml-0.5 text-[#c2410c] dark:text-[#FF8660]"
                                aria-hidden="true"
                              >
                                *
                              </span>
                              <span className="sr-only">
                                {lang === "fr" ? " (obligatoire)" : " (required)"}
                              </span>
                            </label>
                            <button
                              id="contact-profession-select"
                              type="button"
                              aria-haspopup="listbox"
                              aria-expanded={isProfessionOpen}
                              aria-invalid={showProfessionSelectError}
                              onMouseEnter={() => playNavHoverSound()}
                              onClick={() => {
                                playNavClickSound();
                                setIsProfessionOpen((prev) => {
                                  const next = !prev;
                                  if (!next) {
                                    setTouched((t) => ({
                                      ...t,
                                      professionSelect: true,
                                    }));
                                  }
                                  return next;
                                });
                              }}
                              className={cn(
                                "flex w-full items-center justify-between gap-2 rounded-xl border bg-[#f3f0e8] px-3.5 py-2.5 text-left text-[0.95em] transition-colors focus:outline-none focus:ring-1 dark:bg-black",
                                isProfessionOpen
                                  ? "border-[#ea580c] ring-1 ring-[#ea580c]/30 dark:border-[#FF8660] dark:ring-[#FF8660]/30"
                                  : showProfessionSelectError
                                    ? "border-rose-600/70 focus:border-rose-600 focus:ring-rose-600/40"
                                    : showProfessionSelectValid
                                      ? "border-emerald-600/70 focus:border-emerald-600 focus:ring-emerald-600/40"
                                      : "border-neutral-900/20 hover:border-[#ea580c]/60 dark:border-white/18 dark:hover:border-[#FF8660]/60",
                              )}
                            >
                              <span
                                className={cn(
                                  "truncate",
                                  selectedProfessionLabel
                                    ? "font-medium text-neutral-950 dark:text-white"
                                    : "text-neutral-500 dark:text-neutral-500",
                                )}
                              >
                                {selectedProfessionLabel ||
                                  (lang === "fr"
                                    ? "Choisir dans la liste..."
                                    : "Pick from list...")}
                              </span>
                              <ChevronDown
                                className={cn(
                                  "h-4 w-4 shrink-0 text-neutral-600 transition-transform duration-200 dark:text-neutral-400",
                                  isProfessionOpen && "rotate-180 text-[#ea580c] dark:text-[#FF8660]",
                                )}
                                aria-hidden="true"
                              />
                            </button>

                            {showProfessionSelectError &&
                              professionSelectState.message && (
                                <p className="text-[0.82em] font-medium text-rose-700 dark:text-rose-300">
                                  {professionSelectState.message}
                                </p>
                              )}

                            {isProfessionOpen && (
                              <ul
                                role="listbox"
                                aria-label={
                                  lang === "fr"
                                    ? "Liste des métiers et domaines"
                                    : "List of professions and fields"
                                }
                                className="stage-scrollbar absolute left-0 right-0 top-[calc(100%+6px)] z-40 max-h-44 overflow-y-auto rounded-xl border border-[#ea580c]/35 bg-white p-1.5 shadow-[0_18px_40px_-10px_rgba(23,20,14,0.28)] dark:border-[#FF8660]/40 dark:bg-[#111113] dark:shadow-[0_20px_48px_-10px_rgba(0,0,0,0.95)]"
                              >
                                {PROFESSION_OPTIONS.map((option) => {
                                  const isSelected =
                                    selectedProfessionId === option.id;
                                  return (
                                    <li key={option.id} role="option" aria-selected={isSelected}>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          playNavClickSound();
                                          setSelectedProfessionId(option.id);
                                          setTouched((t) => ({
                                            ...t,
                                            professionSelect: true,
                                          }));
                                          setIsProfessionOpen(false);
                                          if (submitted) setSubmitted(false);
                                        }}
                                        className={cn(
                                          "flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-[0.88em] transition-colors",
                                          isSelected
                                            ? "bg-[#ea580c] font-semibold text-white dark:bg-[#FF8660] dark:text-black"
                                            : "font-medium text-neutral-800 hover:bg-[#ea580c]/12 hover:text-[#9a3412] dark:text-neutral-200 dark:hover:bg-[#FF8660]/14 dark:hover:text-[#ffb499]",
                                        )}
                                      >
                                        <span className="truncate">
                                          {option[lang]}
                                        </span>
                                        {isSelected && (
                                          <Check
                                            className="h-3.5 w-3.5 shrink-0"
                                            aria-hidden="true"
                                          />
                                        )}
                                      </button>
                                    </li>
                                  );
                                })}
                              </ul>
                            )}
                          </div>

                          <div className="flex flex-col gap-1.5">
                            <label
                              htmlFor="contact-profession-custom"
                              className="text-[0.8em] font-bold uppercase tracking-[0.14em] text-neutral-700 dark:text-neutral-300"
                            >
                              {lang === "fr"
                                ? "Précisez directement"
                                : "Specify directly"}
                              <span
                                className="ml-0.5 text-[#c2410c] dark:text-[#FF8660]"
                                aria-hidden="true"
                              >
                                *
                              </span>
                              <span className="sr-only">
                                {lang === "fr" ? " (obligatoire)" : " (required)"}
                              </span>
                            </label>
                            <div className="relative">
                              <input
                                id="contact-profession-custom"
                                type="text"
                                required
                                value={customProfession}
                                onFocus={() =>
                                  setFocusedField("professionCustom")
                                }
                                onChange={(e) => {
                                  setCustomProfession(e.target.value);
                                  if (submitted) setSubmitted(false);
                                }}
                                onBlur={() => {
                                  setFocusedField((prev) =>
                                    prev === "professionCustom" ? null : prev,
                                  );
                                  setTouched((prev) => ({
                                    ...prev,
                                    professionCustom: true,
                                  }));
                                }}
                                placeholder={
                                  lang === "fr"
                                    ? "Ex : Responsable UGC, Architecte..."
                                    : "e.g. Brand Strategist, Architect..."
                                }
                                aria-invalid={showProfessionCustomError}
                                className={cn(
                                  "w-full rounded-xl border bg-[#f3f0e8] px-3.5 py-2.5 pr-10 text-[0.95em] text-neutral-950 placeholder:text-neutral-500 transition-colors focus:outline-none focus:ring-1 dark:bg-black dark:text-white dark:placeholder:text-neutral-500",
                                  showProfessionCustomError
                                    ? "border-rose-600/70 focus:border-rose-600 focus:ring-rose-600/40"
                                    : showProfessionCustomValid
                                      ? "border-emerald-600/70 focus:border-emerald-600 focus:ring-emerald-600/40"
                                      : "border-neutral-900/20 focus:border-[#ea580c] focus:ring-[#ea580c]/30 dark:border-white/18 dark:focus:border-[#FF8660] dark:focus:ring-[#FF8660]/30",
                                )}
                              />
                              {(showProfessionCustomValid ||
                                showProfessionCustomError) && (
                                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
                                  {showProfessionCustomValid ? (
                                    <CheckCircle2
                                      className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <AlertCircle
                                      className="h-4 w-4 text-rose-600 dark:text-rose-400"
                                      aria-hidden="true"
                                    />
                                  )}
                                </span>
                              )}
                            </div>
                            {showProfessionCustomError &&
                              professionCustomState.message && (
                                <p className="text-[0.82em] font-medium text-rose-700 dark:text-rose-300">
                                  {professionCustomState.message}
                                </p>
                              )}
                          </div>
                        </div>

                        {/* Email Field */}
                        <div className="flex flex-col gap-1.5">
                          <label
                            htmlFor="contact-email"
                            className="text-[0.8em] font-bold uppercase tracking-[0.14em] text-neutral-700 dark:text-neutral-300"
                          >
                            E-mail
                            <span
                              className="ml-0.5 text-[#c2410c] dark:text-[#FF8660]"
                              aria-hidden="true"
                            >
                              *
                            </span>
                            <span className="sr-only">
                              {lang === "fr" ? " (obligatoire)" : " (required)"}
                            </span>
                          </label>
                          <div className="relative">
                            <input
                              id="contact-email"
                              type="email"
                              required
                              value={email}
                              onFocus={() => setFocusedField("email")}
                              onChange={(e) => {
                                setEmail(e.target.value);
                                if (submitted) setSubmitted(false);
                              }}
                              onBlur={() => {
                                setFocusedField((prev) =>
                                  prev === "email" ? null : prev,
                                );
                                setTouched((prev) => ({
                                  ...prev,
                                  email: true,
                                }));
                              }}
                              placeholder={
                                lang === "fr"
                                  ? "vous@exemple.com"
                                  : "you@example.com"
                              }
                              aria-invalid={showEmailError}
                              aria-describedby="contact-email-feedback"
                              className={cn(
                                "w-full rounded-xl border bg-[#f3f0e8] px-3.5 py-2.5 pr-10 text-[0.95em] text-neutral-950 placeholder:text-neutral-500 transition-colors focus:outline-none focus:ring-1 dark:bg-black dark:text-white dark:placeholder:text-neutral-500",
                                showEmailError
                                  ? "border-rose-600/70 focus:border-rose-600 focus:ring-rose-600/40"
                                  : showEmailValid
                                    ? "border-emerald-600/70 focus:border-emerald-600 focus:ring-emerald-600/40"
                                    : "border-neutral-900/20 focus:border-[#ea580c] focus:ring-[#ea580c]/30 dark:border-white/18 dark:focus:border-[#FF8660] dark:focus:ring-[#FF8660]/30",
                              )}
                            />
                            {(showEmailValid || showEmailError) && (
                              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
                                {showEmailValid ? (
                                  <CheckCircle2
                                    className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <AlertCircle
                                    className="h-4 w-4 text-rose-600 dark:text-rose-400"
                                    aria-hidden="true"
                                  />
                                )}
                              </span>
                            )}
                          </div>
                          {(showEmailError || showEmailValid) &&
                            emailState.message && (
                              <p
                                id="contact-email-feedback"
                                aria-live="polite"
                                className={cn(
                                  "text-[0.82em] font-medium",
                                  showEmailValid
                                    ? "text-emerald-700 dark:text-emerald-300"
                                    : "text-rose-700 dark:text-rose-300",
                                )}
                              >
                                {emailState.message}
                              </p>
                            )}
                        </div>

                        {/* Message Field + Template Insert */}
                        <div className="flex flex-col gap-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label
                              htmlFor="contact-message"
                              className="text-[0.8em] font-bold uppercase tracking-[0.14em] text-neutral-700 dark:text-neutral-300"
                            >
                              {lang === "fr"
                                ? "Votre message"
                                : "Your message"}
                              <span
                                className="ml-0.5 text-[#c2410c] dark:text-[#FF8660]"
                                aria-hidden="true"
                              >
                                *
                              </span>
                              <span className="sr-only">
                                {lang === "fr" ? " (obligatoire)" : " (required)"}
                              </span>
                            </label>
                            <button
                              type="button"
                              onMouseEnter={() => playNavHoverSound()}
                              onClick={handleInsertTemplate}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[#ea580c]/35 bg-[#ea580c]/8 px-2.5 py-1 text-[0.78em] font-semibold text-[#9a3412] transition-colors hover:border-[#ea580c] hover:bg-[#ea580c] hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#FF8660] dark:border-[#FF8660]/35 dark:bg-[#FF8660]/10 dark:text-[#ffb499] dark:hover:border-[#FF8660] dark:hover:bg-[#FF8660] dark:hover:text-black"
                            >
                              <FileText
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>
                                {lang === "fr"
                                  ? "Insérer une trame"
                                  : "Insert brief"}
                              </span>
                            </button>
                          </div>
                          <div className="relative">
                            <textarea
                              id="contact-message"
                              rows={6}
                              required
                              maxLength={MAX_MESSAGE_LEN}
                              value={message}
                              onFocus={() => setFocusedField("message")}
                              onChange={(e) => {
                                setMessage(e.target.value);
                                if (submitted) setSubmitted(false);
                              }}
                              onBlur={() => {
                                setFocusedField((prev) =>
                                  prev === "message" ? null : prev,
                                );
                                setTouched((prev) => ({
                                  ...prev,
                                  message: true,
                                }));
                              }}
                              placeholder={
                                lang === "fr"
                                  ? "Parlez-moi de votre projet, de l'équipe ou de la collaboration envisagée..."
                                  : "Tell me about your project, team, or collaboration idea..."
                              }
                              aria-invalid={showMessageError}
                              aria-describedby="contact-message-feedback"
                              className={cn(
                                "w-full resize-none rounded-xl border bg-[#f3f0e8] px-3.5 py-2.5 pr-10 text-[0.95em] text-neutral-950 placeholder:text-neutral-500 transition-colors focus:outline-none focus:ring-1 dark:bg-black dark:text-white dark:placeholder:text-neutral-500",
                                showMessageError
                                  ? "border-rose-600/70 focus:border-rose-600 focus:ring-rose-600/40"
                                  : showMessageValid
                                    ? "border-emerald-600/70 focus:border-emerald-600 focus:ring-emerald-600/40"
                                    : "border-neutral-900/20 focus:border-[#ea580c] focus:ring-[#ea580c]/30 dark:border-white/18 dark:focus:border-[#FF8660] dark:focus:ring-[#FF8660]/30",
                              )}
                            />
                            {(showMessageValid || showMessageError) && (
                              <span className="pointer-events-none absolute right-3 top-3">
                                {showMessageValid ? (
                                  <CheckCircle2
                                    className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <AlertCircle
                                    className="h-4 w-4 text-rose-600 dark:text-rose-400"
                                    aria-hidden="true"
                                  />
                                )}
                              </span>
                            )}
                          </div>
                          {(showMessageError || showMessageHint || showMessageValid) &&
                            messageState.message && (
                              <p
                                id="contact-message-feedback"
                                aria-live="polite"
                                className={cn(
                                  "text-[0.82em] font-medium",
                                  showMessageValid
                                    ? "text-emerald-700 dark:text-emerald-300"
                                    : showMessageError
                                      ? "text-rose-700 dark:text-rose-300"
                                      : "text-amber-700 dark:text-amber-300",
                                )}
                              >
                                {messageState.message}
                              </p>
                            )}
                        </div>

                        {/* Minimalist live brief summary line */}
                        <p className="border-t border-neutral-900/12 pt-3 text-center text-[0.84em] font-medium text-neutral-700 dark:border-white/10 dark:text-neutral-300">
                          {selectedTopicLabel} · {selectedFormatLabel} ·{" "}
                          {selectedTimelineLabel}
                          {resolvedProfessionText
                            ? ` · ${resolvedProfessionText}`
                            : ""}
                        </p>

                        {/* Hidden honeypot input for automated bot filtering */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0"
                        >
                          <label htmlFor="contact-website">Website</label>
                          <input
                            id="contact-website"
                            name="website"
                            type="text"
                            tabIndex={-1}
                            autoComplete="off"
                            value={honeypot}
                            onChange={(e) => setHoneypot(e.target.value)}
                          />
                        </div>

                        {submitError && (
                          <div
                            role="alert"
                            className="flex items-center gap-2.5 rounded-xl border border-rose-600/45 bg-rose-500/10 px-4 py-3 text-[0.86em] font-medium text-rose-800 dark:border-rose-400/40 dark:bg-rose-500/12 dark:text-rose-200"
                          >
                            <AlertCircle
                              className="h-4 w-4 shrink-0"
                              aria-hidden="true"
                            />
                            <span>{submitError}</span>
                          </div>
                        )}

                        {submitted && (
                          <div
                            role="status"
                            className="flex items-center justify-between gap-3 rounded-xl border border-emerald-600/40 bg-emerald-500/12 px-4 py-3 text-[0.86em] font-medium text-emerald-900 dark:border-emerald-400/35 dark:text-emerald-200"
                          >
                            <div className="flex items-center gap-2.5">
                              <CheckCircle2
                                className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                                aria-hidden="true"
                              />
                              <span>
                                {lang === "fr"
                                  ? "Message transmis de manière sécurisée. Réponse sous 24h."
                                  : "Message securely delivered. Reply within 24h."}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={handleReset}
                              className="shrink-0 font-bold text-neutral-950 underline underline-offset-2 hover:text-neutral-700 dark:text-white dark:hover:text-neutral-200"
                            >
                              {lang === "fr" ? "Nouveau" : "New"}
                            </button>
                          </div>
                        )}

                        <div className="flex justify-center pt-1">
                          <button
                            type="submit"
                            disabled={submitting}
                            onMouseEnter={() => playNavHoverSound()}
                            className="uiverse-mayfly-btn uiverse-mayfly-btn-light w-full disabled:cursor-wait disabled:opacity-70 sm:w-auto"
                          >
                            <span className="uiverse-mayfly-txt">
                              {submitting
                                ? lang === "fr"
                                  ? "Envoi en cours..."
                                  : "Sending..."
                                : lang === "fr"
                                  ? "Proposer une collaboration"
                                  : "Propose a collaboration"}
                            </span>
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </form>
            </div>
          </section>
        </div>
      </GlyphBackground>
    </div>
  );
}
