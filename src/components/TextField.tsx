"use client";

import { forwardRef, useId } from "react";
import type { InputHTMLAttributes, ReactNode } from "react";
import { AlertCircle } from "lucide-react";
import type { TextFieldType } from "@/types";
import styles from "./TextField.module.css";

export interface TextFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: string;
  type?: TextFieldType;
  error?: string;
  hint?: string;
  startIcon?: ReactNode;
  endAdornment?: ReactNode;
  inlineEndAdornment?: boolean;
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(
  function TextField(
    {
      label,
      type = "text",
      error,
      hint,
      startIcon,
      endAdornment,
      inlineEndAdornment = false,
      id,
      required,
      className,
      "aria-describedby": ariaDescribedBy,
      ...rest
    },
    ref
  ) {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const hintId = hint ? `${inputId}-hint` : undefined;
    const errorId = error ? `${inputId}-error` : undefined;

    const describedBy =
      [ariaDescribedBy, hintId, errorId].filter(Boolean).join(" ") || undefined;

    const usesShell = Boolean(startIcon) || (Boolean(endAdornment) && inlineEndAdornment);

    const inputClasses = [
      usesShell ? styles.shellInput : styles.input,
      !usesShell && error ? styles.inputError : "",
      className ?? "",
    ]
      .filter(Boolean)
      .join(" ");

    const inputElement = (
      <input
        {...rest}
        ref={ref}
        id={inputId}
        type={type}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={inputClasses}
      />
    );

    const shellClasses = [
      styles.inputShell,
      error ? styles.inputShellError : "",
      rest.disabled ? styles.inputShellDisabled : "",
    ]
      .filter(Boolean)
      .join(" ");

    return (
      <div className={styles.field}>
        <label htmlFor={inputId} className={styles.label}>
          <span>{label}</span>
          {required && (
            <span className={styles.requiredMark} aria-hidden="true">
              *
            </span>
          )}
        </label>

        {usesShell ? (
          <div className={shellClasses}>
            {startIcon && (
              <span className={styles.startIcon} aria-hidden="true">
                {startIcon}
              </span>
            )}
            {inputElement}
            {endAdornment && inlineEndAdornment && (
              <span className={styles.inlineEnd}>{endAdornment}</span>
            )}
          </div>
        ) : endAdornment ? (
          <div className={styles.inputRow}>
            {inputElement}
            {endAdornment}
          </div>
        ) : (
          inputElement
        )}

        {hint && (
          <p id={hintId} className={styles.hint}>
            {hint}
          </p>
        )}

        {error && (
          <p id={errorId} role="alert" className={styles.error}>
            <AlertCircle size={15} aria-hidden="true" />
            <span>{error}</span>
          </p>
        )}
      </div>
    );
  }
);
