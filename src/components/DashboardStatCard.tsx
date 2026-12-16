import type { ComponentType } from "react";
import styles from "./DashboardStatCard.module.css";

export interface DashboardStatCardProps {
  label: string;
  value: string;
  helper?: string;
  icon: ComponentType<{ size?: number; className?: string }>;
  tone?: "primary" | "success" | "warning" | "neutral";
  loading?: boolean;
}

export function DashboardStatCard({
  label,
  value,
  helper,
  icon: Icon,
  tone = "primary",
  loading = false,
}: DashboardStatCardProps) {
  const iconClasses = [
    styles.iconWrap,
    tone === "success"
      ? styles.toneSuccess
      : tone === "warning"
        ? styles.toneWarning
        : tone === "neutral"
          ? styles.toneNeutral
          : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={styles.card}>
      <div className={styles.topRow}>
        <p className={styles.label}>{label}</p>
        <span className={iconClasses} aria-hidden="true">
          <Icon size={16} />
        </span>
      </div>

      {loading ? (
        <>
          <div className={styles.skeletonValue} aria-hidden="true" />
          <div className={styles.skeletonHelper} aria-hidden="true" />
        </>
      ) : (
        <>
          <p className={styles.value}>{value}</p>
          {helper && <p className={styles.helper}>{helper}</p>}
        </>
      )}
    </div>
  );
}
