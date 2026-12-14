import type { ComponentType } from "react";
import {
  AlertCircle,
  CheckCircle2,
  CircleDot,
  Clock,
  Printer,
} from "lucide-react";
import type { StatusBadgeVariant } from "@/types";
import styles from "./StatusBadge.module.css";

export interface StatusBadgeProps {
  label: string;
  variant?: StatusBadgeVariant;
  icon?: ComponentType<{ size?: number; className?: string }>;
  className?: string;
}

const DEFAULT_VARIANT_ICONS: Record<
  StatusBadgeVariant,
  ComponentType<{ size?: number; className?: string }>
> = {
  neutral: CircleDot,
  info: Printer,
  success: CheckCircle2,
  warning: Clock,
  danger: AlertCircle,
};

export function StatusBadge({
  label,
  variant = "neutral",
  icon,
  className,
}: StatusBadgeProps) {
  const Icon = icon ?? DEFAULT_VARIANT_ICONS[variant];
  const classes = [styles.badge, styles[variant], className ?? ""]
    .filter(Boolean)
    .join(" ");

  return (
    <span className={classes}>
      <Icon size={14} className={styles.icon} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
