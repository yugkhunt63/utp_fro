"use client";

import type { ButtonHTMLAttributes, MouseEvent, ReactNode } from "react";
import { Loader2 } from "lucide-react";
import type { ButtonType, ButtonVariant } from "@/types";
import styles from "./Button.module.css";

export interface ButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type" | "children"> {
  label?: string;
  children?: ReactNode;
  type?: ButtonType;
  variant?: ButtonVariant;
  loading?: boolean;
  fullWidth?: boolean;
}

export function Button({
  label,
  children,
  type = "button",
  variant = "primary",
  loading = false,
  disabled = false,
  fullWidth = false,
  className,
  onClick,
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading;

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (isDisabled) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };

  const classes = [
    styles.button,
    styles[variant],
    fullWidth ? styles.fullWidth : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      {...rest}
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={classes}
      onClick={handleClick}
    >
      {loading && (
        <Loader2 size={18} className={styles.spinner} aria-hidden="true" />
      )}
      {children ?? <span>{label}</span>}
    </button>
  );
}
