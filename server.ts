import "dotenv/config";
import path from "path";
import express from "express";
import type { NextFunction, Request, Response } from "express";
import { Resend } from "resend";
import rateLimit from "express-rate-limit";

type ContactRequestBody = {
  name?: unknown;
  email?: unknown;
  message?: unknown;
  organization?: unknown;
  profession?: unknown;
  professionSelected?: unknown;
  professionCustom?: unknown;
  topic?: unknown;
  format?: unknown;
  timeline?: unknown;
  channel?: unknown;
  lang?: unknown;
  website?: unknown;
};

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === "production";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 5;
const rateBuckets = new Map<string, number[]>();

function sanitizeSingleLine(value: unknown, maxLen = 160): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

function sanitizeMessageBody(value: unknown, maxLen = 1500): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLen);
}

function getWrittenMessageLength(value: string): number {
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
    .trim().length;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getAllowedHosts(req: Request): Set<string> {
  const hosts = new Set<string>();

  const addHost = (rawHost: string | undefined) => {
    const cleaned = rawHost?.trim().toLowerCase();
    if (!cleaned) return;
    hosts.add(cleaned);
    if (cleaned.startsWith("ais-dev-")) {
      hosts.add(`ais-pre-${cleaned.slice("ais-dev-".length)}`);
    } else if (cleaned.startsWith("ais-pre-")) {
      hosts.add(`ais-dev-${cleaned.slice("ais-pre-".length)}`);
    }
  };

  const rawForwardedHost = req.headers["x-forwarded-host"];
  const forwardedHost = Array.isArray(rawForwardedHost)
    ? rawForwardedHost[0]
    : rawForwardedHost?.split(",")[0];
  addHost(forwardedHost);
  addHost(req.headers.host);

  const appUrl = process.env.APP_URL?.trim();
  if (appUrl) {
    try {
      addHost(new URL(appUrl).host);
    } catch {
      // Ignore malformed APP_URL
    }
  }

  const ngAllowed = process.env.NG_ALLOWED_HOSTS;
  if (ngAllowed) {
    for (const entry of ngAllowed.split(",")) {
      addHost(entry);
    }
  }

  return hosts;
}

function isSameOriginRequest(req: Request): boolean {
  const allowedHosts = getAllowedHosts(req);
  if (allowedHosts.size === 0) {
    return false;
  }

  const originHeader = req.headers.origin;
  if (typeof originHeader === "string" && originHeader.length > 0) {
    try {
      const parsed = new URL(originHeader);
      return allowedHosts.has(parsed.host.toLowerCase());
    } catch {
      return false;
    }
  }

  const refererHeader = req.headers.referer;
  if (typeof refererHeader === "string" && refererHeader.length > 0) {
    try {
      const parsed = new URL(refererHeader);
      return allowedHosts.has(parsed.host.toLowerCase());
    } catch {
      return false;
    }
  }

  return true;
}

function isRateLimited(clientKey: string): boolean {
  const now = Date.now();
  const cutoff = now - RATE_WINDOW_MS;

  if (rateBuckets.size > 2000) {
    for (const [key, timestamps] of rateBuckets.entries()) {
      const active = timestamps.filter((ts) => ts > cutoff);
      if (active.length === 0) {
        rateBuckets.delete(key);
      } else {
        rateBuckets.set(key, active);
      }
    }
  }

  const recent = (rateBuckets.get(clientKey) ?? []).filter((ts) => ts > cutoff);
  if (recent.length >= RATE_MAX_REQUESTS) {
    rateBuckets.set(clientKey, recent);
    return true;
  }

  recent.push(now);
  rateBuckets.set(clientKey, recent);
  return false;
}

function getResendApiKey(): string {
  return (
    process.env.RESEND_API_KEY?.trim() ||
    process.env.Resend_API_KEY?.trim() ||
    process.env["resend-api-key"]?.trim() ||
    process.env["RESEND-API-KEY"]?.trim() ||
    ""
  );
}

const PUBLIC_WEBMAIL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "msn.com",
  "yahoo.com",
  "yahoo.fr",
  "icloud.com",
  "me.com",
  "proton.me",
  "protonmail.com",
  "gmx.com",
  "gmx.fr",
  "laposte.net",
  "orange.fr",
  "wanadoo.fr",
  "free.fr",
  "sfr.fr",
]);

function resolveFromEmail(): string {
  const configured = process.env.RESEND_FROM_EMAIL?.trim();
  if (!configured) {
    return "Portfolio Contact <onboarding@resend.dev>";
  }
  const emailMatch = configured.match(/<([^>]+)>/);
  const rawAddress = (emailMatch ? emailMatch[1] : configured).trim();
  const domain = rawAddress.split("@")[1]?.toLowerCase() ?? "";
  if (!domain || PUBLIC_WEBMAIL_DOMAINS.has(domain)) {
    return "Portfolio Contact <onboarding@resend.dev>";
  }
  return configured;
}

async function sendEmailViaResend(params: {
  toEmail: string;
  replyTo: string;
  subject: string;
  textBody: string;
  htmlBody: string;
}): Promise<
  | { ok: true }
  | {
      ok: false;
      reason:
        | "missing_key"
        | "invalid_key"
        | "sandbox_recipient_restricted"
        | "invalid_from"
        | "provider_error";
      statusCode?: number;
    }
> {
  const apiKey = getResendApiKey();
  if (!apiKey) {
    console.warn(
      "[contact] Mail not sent: RESEND_API_KEY is not configured in server environment.",
    );
    return { ok: false, reason: "missing_key" };
  }

  const fromEmail = resolveFromEmail();

  try {
    const resend = new Resend(apiKey);
    let { data, error } = await resend.emails.send({
      from: fromEmail,
      to: [params.toEmail],
      replyTo: params.replyTo,
      subject: params.subject,
      text: params.textBody,
      html: params.htmlBody,
    });

    if (
      error &&
      fromEmail !== "Portfolio Contact <onboarding@resend.dev>" &&
      (error.message || "").toLowerCase().includes("domain is not verified")
    ) {
      ({ data, error } = await resend.emails.send({
        from: "Portfolio Contact <onboarding@resend.dev>",
        to: [params.toEmail],
        replyTo: params.replyTo,
        subject: params.subject,
        text: params.textBody,
        html: params.htmlBody,
      }));
    }

    if (error) {
      const statusCode =
        typeof (error as { statusCode?: unknown }).statusCode === "number"
          ? (error as { statusCode: number }).statusCode
          : undefined;
      const msg = (error.message || "").toLowerCase();
      const reason =
        statusCode === 401 || msg.includes("api key")
          ? "invalid_key"
          : msg.includes("testing emails") || msg.includes("verify a domain")
            ? "sandbox_recipient_restricted"
            : msg.includes("from")
              ? "invalid_from"
              : "provider_error";
      console.error(
        `[contact] Resend API rejected delivery (reason=${reason}, name=${error.name}, status=${statusCode ?? "unknown"}).`,
      );
      return { ok: false, reason, statusCode };
    }

    return data?.id ? { ok: true } : { ok: false, reason: "provider_error" };
  } catch {
    console.error("[contact] Unexpected transport failure while contacting Resend.");
    return { ok: false, reason: "provider_error" };
  }
}

async function startServer() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader(
      "Permissions-Policy",
      "camera=(), microphone=(), geolocation=()",
    );
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self' https://api.resend.com;",
    );
    next();
  });

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: { ok: false, code: "RATE_LIMITED" },
  });

  app.use("/api", apiLimiter);

  app.use("/api", (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
    next();
  });

  app.use(express.json({ limit: "16kb" }));

  app.post("/api/contact", async (req: Request, res: Response) => {
    if (!isSameOriginRequest(req)) {
      res.status(403).json({ ok: false, code: "FORBIDDEN" });
      return;
    }

    if (!req.is("application/json")) {
      res.status(415).json({ ok: false, code: "UNSUPPORTED_MEDIA_TYPE" });
      return;
    }

    const clientIp = req.ip || "unknown";
    if (isRateLimited(clientIp)) {
      res.status(429).json({ ok: false, code: "RATE_LIMITED" });
      return;
    }

    const raw = (req.body ?? {}) as ContactRequestBody;

    // Silent honeypot rejection for automated spam bots
    if (typeof raw.website === "string" && raw.website.trim().length > 0) {
      res.status(200).json({ ok: true });
      return;
    }

    const name = sanitizeSingleLine(raw.name, 120);
    const email = sanitizeSingleLine(raw.email, 180);
    const message = sanitizeMessageBody(raw.message, 1500);
    const organization = sanitizeSingleLine(raw.organization, 140);
    const professionSelected = sanitizeSingleLine(raw.professionSelected, 120);
    const professionCustom = sanitizeSingleLine(raw.professionCustom, 120);
    const profession =
      sanitizeSingleLine(raw.profession, 160) ||
      [professionSelected, professionCustom].filter(Boolean).join(" — ");
    const topic = sanitizeSingleLine(raw.topic, 100);
    const format = sanitizeSingleLine(raw.format, 100);
    const timeline = sanitizeSingleLine(raw.timeline, 100);
    const channel = sanitizeSingleLine(raw.channel, 100);
    const lang = raw.lang === "en" ? "en" : "fr";

    if (
      name.length < 2 ||
      !EMAIL_PATTERN.test(email) ||
      !topic ||
      !format ||
      !timeline ||
      professionSelected.length < 1 ||
      professionCustom.length < 2 ||
      getWrittenMessageLength(message) < 50
    ) {
      res.status(400).json({ ok: false, code: "INVALID_INPUT" });
      return;
    }

    const toEmail =
      process.env.CONTACT_TO_EMAIL?.trim() || "mouhamadoulaminendoye33@gmail.com";

    const subjectContextParts = [
      topic,
      format,
      timeline,
      profession || organization,
    ].filter(Boolean);
    const subject = sanitizeSingleLine(
      `[Projet · ${subjectContextParts.join(" · ")}] — ${name}`,
      220,
    );

    const studioDisplay = organization || "Non renseigné (optionnel)";
    const langDisplay = lang === "en" ? "Anglais (EN)" : "Français (FR)";
    const channelDisplay = channel || "Formulaire direct";
    const summarySentence = `${name} (${profession}) souhaite collaborer sur « ${topic} » au format « ${format} », avec un horizon « ${timeline} »${organization ? ` au sein de « ${organization} »` : ""}.`;
    const channelSentence = channel
      ? ` Le visiteur a également consulté « ${channel} » avant d'envoyer sa demande.`
      : "";

    const lines = [
      "=== NOUVELLE DEMANDE DE PROJET ===",
      "",
      `${summarySentence}${channelSentence}`,
      "",
      "--- SYNTHÈSE DU BRIEF ---",
      `Nom et prénom complet : ${name}`,
      `E-mail : ${email}`,
      `Métier / Domaine : ${professionSelected}`,
      `Précision métier / poste : ${professionCustom}`,
      `Studio / Équipe (optionnel) : ${studioDisplay}`,
      `Sujet du projet : ${topic}`,
      `Format souhaité : ${format}`,
      `Horizon : ${timeline}`,
      `Canal consulté : ${channelDisplay}`,
      `Langue du formulaire : ${langDisplay}`,
      "",
      "--- MESSAGE & PRÉCISIONS ---",
      message,
    ];

    const textBody = lines.join("\n");
    const htmlRow = (
      label: string,
      value: string,
      options?: { muted?: boolean; isEmail?: boolean; optionalNote?: boolean },
    ) => {
      const valueColor = options?.muted ? "#78716c" : "#171717";
      const renderedValue = options?.isEmail
        ? `<a href="mailto:${escapeHtml(value)}" style="color:#c2410c;text-decoration:none;font-weight:600;">${escapeHtml(value)}</a>`
        : escapeHtml(value);
      const labelNote = options?.optionalNote
        ? ` <span style="font-weight:400;color:#78716c;font-size:12px;">(optionnel)</span>`
        : "";
      return `<tr>
        <td style="padding:11px 16px;border-bottom:1px solid #f2ede4;font-size:13px;font-weight:600;color:#57534e;vertical-align:top;width:215px;">
          ${escapeHtml(label)}${labelNote}
        </td>
        <td style="padding:11px 16px;border-bottom:1px solid #f2ede4;font-size:14px;color:${valueColor};vertical-align:top;">
          ${renderedValue}
        </td>
      </tr>`;
    };

    const replySubject = encodeURIComponent(`Re: ${subject}`);
    const htmlBody = `<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;line-height:1.6;color:#171717;max-width:680px;margin:0 auto;padding:24px 16px;background:#f5f2eb;">
      <div style="background:#ffffff;border:1px solid #e7dfd3;border-radius:18px;overflow:hidden;box-shadow:0 10px 30px rgba(23,20,14,0.06);">
        <div style="background:#141416;padding:24px 24px 20px;border-top:4px solid #ea580c;">
          <p style="margin:0 0 6px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.14em;color:#fb923c;">Discutons de votre projet · Portfolio</p>
          <h1 style="margin:0 0 10px;font-size:20px;line-height:1.3;font-weight:700;color:#ffffff;">${escapeHtml(topic)} — ${escapeHtml(format)}</h1>
          <p style="margin:0;font-size:13px;color:#d6d3d1;">Par <strong style="color:#ffffff;">${escapeHtml(name)}</strong> · Horizon : <strong style="color:#fdba74;">${escapeHtml(timeline)}</strong> · Formulaire ${escapeHtml(langDisplay)}</p>
        </div>

        <div style="padding:20px 24px 8px;">
          <div style="padding:14px 16px;background:#fffaf5;border:1px solid #fed7aa;border-radius:12px;">
            <p style="margin:0;font-size:14px;line-height:1.6;color:#292524;">
              ${escapeHtml(summarySentence)}${channel ? ` <span style="color:#57534e;">${escapeHtml(channelSentence.trim())}</span>` : ""}
            </p>
          </div>
        </div>

        <div style="padding:14px 24px 8px;">
          <p style="margin:0 0 10px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.12em;color:#c2410c;">Détails de la demande</p>
          <table style="width:100%;border-collapse:collapse;background:#fcfbf8;border:1px solid #f0ebe1;border-radius:12px;overflow:hidden;">
            <tbody>
              ${htmlRow("Nom et prénom complet", name)}
              ${htmlRow("E-mail", email, { isEmail: true })}
              ${htmlRow("Métier / Domaine", professionSelected)}
              ${htmlRow("Précision métier", professionCustom)}
              ${htmlRow("Studio / Équipe", studioDisplay, { muted: !organization, optionalNote: true })}
              ${htmlRow("Sujet", topic)}
              ${htmlRow("Format souhaité", format)}
              ${htmlRow("Horizon", timeline)}
              ${htmlRow("Canal consulté", channelDisplay, { muted: !channel })}
            </tbody>
          </table>
        </div>

        <div style="padding:16px 24px 24px;">
          <p style="margin:0 0 10px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.12em;color:#c2410c;">Message du projet</p>
          <div style="padding:16px 18px;background:#fcfbf8;border:1px solid #f0ebe1;border-left:3px solid #ea580c;border-radius:10px;">
            <p style="white-space:pre-wrap;margin:0;font-size:14px;line-height:1.65;color:#1c1917;">${escapeHtml(message)}</p>
          </div>

          <div style="margin-top:20px;text-align:center;">
            <a href="mailto:${escapeHtml(email)}?subject=${replySubject}" style="display:inline-block;padding:11px 22px;background:#ea580c;color:#ffffff;font-size:13px;font-weight:700;text-decoration:none;border-radius:999px;">Répondre à ${escapeHtml(name)}</a>
          </div>
        </div>
      </div>
      <p style="margin:14px 0 0;text-align:center;font-size:11px;color:#78716c;">Message transmis depuis votre portfolio · Réponse directe configurée sur ${escapeHtml(email)}</p>
    </div>`;

    const deliveryResult = await sendEmailViaResend({
      toEmail,
      replyTo: email,
      subject,
      textBody,
      htmlBody,
    });

    if (!deliveryResult.ok) {
      res.status(503).json({ ok: false, code: "DELIVERY_UNAVAILABLE" });
      return;
    }

    res.status(200).json({ ok: true });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir, { dotfiles: "deny" }));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
