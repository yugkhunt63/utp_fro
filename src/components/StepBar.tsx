import { Check, ChevronRight } from "lucide-react";
import styles from "./StepBar.module.css";

export type CustomerStepKey = "upload" | "customize" | "pay" | "token";

const DEFAULT_STEPS: Array<{ key: CustomerStepKey; label: string }> = [
  { key: "upload", label: "Upload" },
  { key: "customize", label: "Print Settings" },
  { key: "pay", label: "Confirmation" },
  { key: "token", label: "Token" },
];

export interface StepBarProps {
  currentStep: CustomerStepKey;
  completeCurrentStep?: boolean;
  steps?: Array<{ key: CustomerStepKey; label: string }>;
}

export function StepBar({
  currentStep,
  completeCurrentStep = false,
  steps = DEFAULT_STEPS,
}: StepBarProps) {
  const activeIndex = steps.findIndex((step) => step.key === currentStep);

  return (
    <nav aria-label="Order progress">
      <ol className={styles.bar}>
        {steps.map((step, index) => {
          const isCurrent = step.key === currentStep;
          const isDone =
            activeIndex > index || (completeCurrentStep && isCurrent);

          return (
            <li
              key={step.key}
              aria-current={isCurrent ? "step" : undefined}
              className={styles.item}
            >
              <span
                className={[
                  styles.pill,
                  isCurrent && !completeCurrentStep ? styles.active : "",
                  isDone ? styles.done : "",
                  isCurrent && completeCurrentStep ? styles.doneActive : "",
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
