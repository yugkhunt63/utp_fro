import { Check, ChevronRight } from "lucide-react";
import styles from "./StepBar.module.css";

export type CustomerStepKey = "upload" | "customize" | "pay" | "token";

const DEFAULT_STEPS: Array<{ key: CustomerStepKey; label: string }> = [
  { key: "upload", label: "Upload" },
  { key: "customize", label: "Customize" },
  { key: "pay", label: "Pay" },
  { key: "token", label: "Token" },
];

export interface StepBarProps {
  currentStep: CustomerStepKey;
  steps?: Array<{ key: CustomerStepKey; label: string }>;
}

export function StepBar({ currentStep, steps = DEFAULT_STEPS }: StepBarProps) {
  const activeIndex = steps.findIndex((step) => step.key === currentStep);

  return (
    <nav aria-label="Order progress">
      <ol className={styles.bar}>
        {steps.map((step, index) => {
          const isCurrent = step.key === currentStep;
          const isDone = activeIndex > index;

          return (
            <li
              key={step.key}
              aria-current={isCurrent ? "step" : undefined}
              className={styles.item}
            >
              <span
                className={[
                  styles.pill,
                  isCurrent ? styles.active : "",
                  isDone ? styles.done : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                {isDone && (
                  <Check size={14} className={styles.doneIcon} aria-hidden="true" />
                )}
                <span>{step.label}</span>
              </span>
              {index < steps.length - 1 && (
                <ChevronRight
                  size={14}
                  className={styles.chevron}
                  aria-hidden="true"
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
