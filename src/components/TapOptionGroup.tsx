"use client";

import type { ComponentType } from "react";
import { Minus, Plus } from "lucide-react";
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
  min?: number;
  max?: number;
  disabled?: boolean;
  onChange: (nextValue: number) => void;
}

export function CopiesStepper({
  label = "Copies",
  value,
  min = 1,
  max = 999,
  disabled = false,
  onChange,
}: CopiesStepperProps) {
  return (
    <div className={styles.group}>
      <span className={styles.legend}>{label}</span>
      <div className={styles.stepperRow}>
        <button
          type="button"
          aria-label="Decrease copies"
          disabled={disabled || value <= min}
          onClick={() => onChange(Math.max(min, value - 1))}
          className={styles.stepperBtn}
        >
          <Minus size={18} aria-hidden="true" />
        </button>
        <span className={styles.stepperValue} aria-live="polite">
          {value}
        </span>
        <button
          type="button"
          aria-label="Increase copies"
          disabled={disabled || value >= max}
          onClick={() => onChange(Math.min(max, value + 1))}
          className={styles.stepperBtn}
        >
          <Plus size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
