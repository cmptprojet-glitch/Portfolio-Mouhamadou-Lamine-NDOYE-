/*
 * From Uiverse.io by vinodjangid07 - https://uiverse.io/vinodjangid07/bitter-eagle-34
 * MIT License, Copyright (c) Smit-Prajapati, Smit-Prajapati (Smit Prajapati), vinodjangid07 (Vinod Jangid)
 */

import * as React from "react";
import { playNavClickSound, playNavHoverSound } from "../../lib/gallery-audio";
import { useLanguage } from "../../lib/i18n";
import { cn } from "../../lib/utils";

export type SocialNetworkId = "instagram" | "linkedin" | "phone";

const INSTAGRAM_URL = "https://www.instagram.com/its_laminetech/";
const LINKEDIN_URL =
  "https://www.linkedin.com/in/mouhamadou-lamine-ndoye-690042316/";

type SocialsCardProps = {
  selectedNetwork?: SocialNetworkId | null;
  onSelectNetwork?: (network: SocialNetworkId) => void;
  className?: string;
};

export function SocialsCard({
  onSelectNetwork,
  className,
}: SocialsCardProps) {
  const { lang } = useLanguage();
  const [open, setOpen] = React.useState(false);

  const handleChannelClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    network: SocialNetworkId,
    allowExternalNavigation: boolean,
  ) => {
    if (!allowExternalNavigation) {
      e.preventDefault();
    }
    e.stopPropagation();
    playNavClickSound();
    onSelectNetwork?.(network);
  };

  return (
    <div
      className={cn(
        "uiverse-socials-card cursor-pointer select-none",
        open && "uiverse-socials-card-open",
        className,
      )}
      onMouseEnter={() => playNavHoverSound()}
      onClick={() => setOpen((prev) => !prev)}
    >
      <div className="uiverse-socials-bg" />
      <div
        className={cn(
          "uiverse-socials-logo",
          lang === "fr" && "uiverse-socials-logo-fr",
        )}
      >
        {lang === "fr" ? "Réseaux sociaux" : "Socials"}
      </div>

      <a
        href={INSTAGRAM_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={
          lang === "fr"
            ? "Ouvrir Instagram (@its_laminetech)"
            : "Open Instagram (@its_laminetech)"
        }
        onClick={(e) => handleChannelClick(e, "instagram", true)}
        className="uiverse-socials-link"
      >
        <div className="uiverse-socials-box uiverse-socials-box1">
          <span className="uiverse-socials-icon">
            <svg
              viewBox="0 0 30 30"
              xmlns="http://www.w3.org/2000/svg"
              className="uiverse-socials-svg"
              aria-hidden="true"
            >
              <path d="M 9.9980469 3 C 6.1390469 3 3 6.1419531 3 10.001953 L 3 20.001953 C 3 23.860953 6.1419531 27 10.001953 27 L 20.001953 27 C 23.860953 27 27 23.858047 27 19.998047 L 27 9.9980469 C 27 6.1390469 23.858047 3 19.998047 3 L 9.9980469 3 z M 22 7 C 22.552 7 23 7.448 23 8 C 23 8.552 22.552 9 22 9 C 21.448 9 21 8.552 21 8 C 21 7.448 21.448 7 22 7 z M 15 9 C 18.309 9 21 11.691 21 15 C 21 18.309 18.309 21 15 21 C 11.691 21 9 18.309 9 15 C 9 11.691 11.691 9 15 9 z M 15 11 A 4 4 0 0 0 11 15 A 4 4 0 0 0 15 19 A 4 4 0 0 0 19 15 A 4 4 0 0 0 15 11 z" />
            </svg>
          </span>
        </div>
      </a>

      <a
        href={LINKEDIN_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={
          lang === "fr"
            ? "Ouvrir mon profil LinkedIn"
            : "Open my LinkedIn profile"
        }
        onClick={(e) => handleChannelClick(e, "linkedin", true)}
        className="uiverse-socials-link"
      >
        <div className="uiverse-socials-box uiverse-socials-box2">
          <span className="uiverse-socials-icon">
            <svg
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
              className="uiverse-socials-svg"
              aria-hidden="true"
            >
              <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
            </svg>
          </span>
        </div>
      </a>

      <a
        href="tel:+33775832177"
        aria-label={
          lang === "fr"
            ? "Contacter par téléphone : 07 75 83 21 77"
            : "Contact by phone: 07 75 83 21 77"
        }
        onClick={(e) => handleChannelClick(e, "phone", false)}
        className="uiverse-socials-link"
      >
        <div className="uiverse-socials-box uiverse-socials-box3">
          <span className="uiverse-socials-icon">
            <svg
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
              className="uiverse-socials-svg"
              aria-hidden="true"
            >
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
          </span>
        </div>
      </a>

      <div className="uiverse-socials-box uiverse-socials-box4" />
    </div>
  );
}
