"use client";

import { useId } from "react";
import type { ComponentType } from "react";
import { AlertCircle, Minus, Plus } from "lucide-react";
import styles from "./TapOptionGroup.module.css";

export interface TapOption<T extends string = string> {
  value: T;
  label: string;
  icon?: ComponentType<{ size?: number; className?: string }>;
  disabled?: boolean;
}

export interface TapOptionGroupProps<T extends string = string> {
  label: string;
  options: TapOption<T>[];
  value: T;
  columns?: 2 | 3;
  onChange: (value: T) => void;
}

export function TapOptionGroup<T extends string = string>({
  label,
  options,
  value,
  columns = 2,
  onChange,
}: TapOptionGroupProps<T>) {
  return (
    <fieldset className={styles.group}>
      <legend className={styles.legend}>{label}</legend>
      <div
        className={[styles.grid, columns === 3 ? styles.gridThree : ""]
          .filter(Boolean)
          .join(" ")}
      >
        {options.map((option) => {
          const isSelected = option.value === value;
          const Icon = option.icon;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={isSelected}
              disabled={option.disabled}
              onClick={() => onChange(option.value)}
              className={[
                styles.tapOption,
                isSelected ? styles.tapOptionSelected : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              {Icon && <Icon size={18} aria-hidden="true" />}
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export interface CopiesStepperProps {
  label?: string;
  value: number;
  inputValue?: string;
  min?: number;
  max?: number;
  disabled?: boolean;
  error?: string;
  onChange: (nextValue: number) => void;
  onInputChange?: (nextRaw: string) => void;
}

export function CopiesStepper({
  label = "Copies",
  value,
  inputValue,
  min = 1,
  max = 999,
  disabled = false,
  error,
  onChange,
  onInputChange,
}: CopiesStepperProps) {
  const inputId = useId();
  const errorId = error ? `${inputId}-error` : undefined;
  const displayValue = inputValue !== undefined ? inputValue : String(value);

  return (
    <div className={styles.group}>
      <label htmlFor={inputId} className={styles.legend}>
        {label}
      </label>
      <div className={styles.stepperRow}>
        <button
          type="button"
          aria-label="Decrease copies"
          disabled={disabled || value <= min}
          onClick={() => {
            const next = Math.max(min, value - 1);
            onChange(next);
            onInputChange?.(String(next));
          }}
          className={styles.stepperBtn}
        >
          <Minus size={18} aria-hidden="true" />
        </button>

        <input
          id={inputId}
          type="text"
          inputMode="numeric"
          aria-label={label}
          aria-invalid={error ? true : undefined}
          aria-describedby={errorId}
          disabled={disabled}
          value={displayValue}
          onChange={(event) => {
            const raw = event.target.value;
            if (onInputChange) {
              onInputChange(raw);
            }
            const parsed = Number(raw.trim());
            if (/^\d+$/.test(raw.trim()) && parsed >= min && parsed <= max) {
              onChange(parsed);
            }
          }}
          className={[
            styles.stepperInput,
            error ? styles.stepperInputError : "",
          ]
            .filter(Boolean)
            .join(" ")}
        />

        <button
          type="button"
          aria-label="Increase copies"
          disabled={disabled || value >= max}
          onClick={() => {
            const next = Math.min(max, value + 1);
            onChange(next);
            onInputChange?.(String(next));
          }}
          className={styles.stepperBtn}
        >
          <Plus size={18} aria-hidden="true" />
        </button>
      </div>
      {error && (
        <p id={errorId} role="alert" className={styles.stepperError}>
          <AlertCircle size={15} aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
