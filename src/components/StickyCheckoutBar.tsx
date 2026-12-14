"use client";

import { ArrowRight } from "lucide-react";
import { Button } from "./Button";
import styles from "./StickyCheckoutBar.module.css";

export interface StickyCheckoutBarProps {
  priceLabel?: string;
  priceDisplay: string;
  actionLabel?: string;
  disabled?: boolean;
  loading?: boolean;
  onAction: () => void;
}

export function StickyCheckoutBar({
  priceLabel = "Total",
  priceDisplay,
  actionLabel = "Continue",
  disabled = false,
  loading = false,
  onAction,
}: StickyCheckoutBarProps) {
  return (
    <div className={styles.bar}>
      <div className={styles.inner}>
        <div className={styles.priceBlock}>
          <p className={styles.priceLabel}>{priceLabel}</p>
          <p className={styles.priceValue}>{priceDisplay}</p>
        </div>

        <Button
          type="button"
          variant="primary"
          disabled={disabled}
          loading={loading}
          onClick={onAction}
          className={styles.cta}
        >
          <span>{actionLabel}</span>
          {!loading && <ArrowRight size={17} aria-hidden="true" />}
        </Button>
      </div>
    </div>
  );
}
