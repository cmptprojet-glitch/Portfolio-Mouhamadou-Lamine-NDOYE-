import { useLanguage } from "../../lib/i18n";
import { TABS } from "../../lib/spotlight/tabs";
import { PipHands, PipRobot } from "../ui/pip-robot";
import { Icon } from "./icons";
import styles from "./TabBar.module.css";

export interface TabBarProps {
  initialIndex?: number;
  pipHopping?: boolean;
  pipHopNonce?: number;
}

export function TabBar({
  initialIndex = 0,
  pipHopping = false,
  pipHopNonce = 0,
}: TabBarProps) {
  const { lang } = useLanguage();

  return (
    <div data-part="bar" className={styles.bar}>
      <div data-part="rimlight" className={styles.rimlight} />
      <div className={`${styles.rim} ${styles.barRim}`} />
      <div data-part="hover" className={`${styles.pill} ${styles.hover}`}>
        <div className={`${styles.rim} ${styles.hoverRim}`} />
      </div>
      <div data-part="active" className={`${styles.pill} ${styles.active}`}>
        <div data-part="caustic" className={styles.caustic} />
        <div className={`${styles.rim} ${styles.activeRim}`} />
      </div>

      {/* Pip perches atop the active bubble and hops smoothly between tabs */}
      <span data-part="pip-perch" className={styles.pipPerch} aria-hidden="true">
        <PipRobot
          scale={0.21}
          mood={pipHopping ? "happy" : "idle"}
          gesture={pipHopping ? "happy" : "idle"}
          gestureTrigger={pipHopNonce}
          interactive={false}
          allowDizzy={false}
        />
        <PipHands scale={0.21} className={styles.pipPerchHands} />
      </span>

      <div
        data-part="tablist"
        role="tablist"
        aria-label={lang === "fr" ? "Catégories de projets" : "Project categories"}
      >
        {TABS.map(({ id, icon, labelFr, labelEn }, i) => {
          const text = lang === "fr" ? labelFr : labelEn;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              data-part="tab"
              className={styles.tab}
              aria-selected={i === initialIndex}
              tabIndex={i === initialIndex ? 0 : -1}
            >
              <span className={styles.tabInner}>
                <Icon name={icon} className={styles.icon} />
                <span>{text}</span>
              </span>
            </button>
          );
        })}
      </div>
      <div className={styles.probe} aria-hidden="true">
        {TABS.map(({ id, labelFr, labelEn }) => (
          <div key={id} data-part="probe" className={styles.probeTab}>
            <span className={styles.probeIcon} />
            <span>{lang === "fr" ? labelFr : labelEn}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
