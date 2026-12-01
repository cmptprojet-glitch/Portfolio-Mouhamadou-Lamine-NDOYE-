import styles from "./Cursor.module.css";

export function Cursor() {
  return (
    <svg
      data-part="cursor"
      className={styles.cursor}
      viewBox="0 0 22 24"
      aria-hidden="true"
    >
      <path
        className={styles.hand}
        transform="translate(3.5 1.375) scale(0.75)"
        d="M6 3.5v21l5.6-5.2 3.6 8.2 3.6-1.6-3.6-8h7.6z"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}
