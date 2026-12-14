import styles from "./CmykStrip.module.css";

export function CmykStrip() {
  return (
    <div className={styles.strip} aria-hidden="true">
      <span className={styles.c} />
      <span className={styles.m} />
      <span className={styles.y} />
      <span className={styles.k} />
    </div>
  );
}
