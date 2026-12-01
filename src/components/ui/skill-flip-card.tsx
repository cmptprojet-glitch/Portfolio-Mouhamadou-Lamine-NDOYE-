/*
 * From Uiverse.io by D3OXY - https://uiverse.io/D3OXY/little-quail-42
 * MIT License, Copyright (c) gharsh11032000, gharsh11032000 (Harsh Gupta), D3OXY (Ishan)
 */

import * as React from "react";
import { cn } from "../../lib/utils";

type SkillFlipCardProps = {
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
};

export function SkillFlipCard({
  title,
  subtitle,
  icon,
  children,
  className,
  contentClassName,
}: SkillFlipCardProps) {
  const [isOpen, setIsOpen] = React.useState(false);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-expanded={isOpen}
      aria-label={`${title} — afficher les compétences`}
      onClick={() => setIsOpen((prev) => !prev)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          setIsOpen((prev) => !prev);
        }
      }}
      className={cn(
        "uiverse-quail-card",
        isOpen && "uiverse-quail-card-open",
        className,
      )}
    >
      <div className="uiverse-quail-front">
        <div className="uiverse-quail-icon" aria-hidden="true">
          {icon}
        </div>
        <span className="uiverse-quail-front-title">{title}</span>
        {subtitle && (
          <span className="uiverse-quail-front-hint">{subtitle}</span>
        )}
      </div>

      <div className={cn("uiverse-quail-content", contentClassName)}>
        <p className="uiverse-quail-title">{title}</p>
        <div className="uiverse-quail-description">{children}</div>
      </div>
    </div>
  );
}
