"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { AlertCircle, CheckCircle2, RotateCcw, Save } from "lucide-react";
import type {
  PrintColorMode,
  PrintSidesMode,
  PricingConfigData,
  PricingRule,
  SavePricePayload,
  SavePriceResult,
} from "@/types";
import { Button } from "./Button";
import { Card } from "./Card";
import { StatusBadge } from "./StatusBadge";
import { TextField } from "./TextField";
import styles from "./PriceEditor.module.css";

export interface PriceEditorProps {
  loading: boolean;
  error: string | null;
  config: PricingConfigData | null;
  onRetryLoad: () => void;
  onSavePrice: (payload: SavePricePayload) => Promise<SavePriceResult>;
  onRuleSaved: (rule: PricingRule) => void;
}

function formatPriceValue(value: number, decimalPlaces: number): string {
  return value.toFixed(Math.max(0, decimalPlaces));
}

function validatePriceAmount(
  rawAmount: string,
  config: PricingConfigData
): { valid: true; value: number } | { valid: false; error: string } {
  const trimmed = rawAmount.trim();
  const { decimalPlaces, code } = config.currency;
  const { minPrice, maxPrice } = config.validation;

  if (!trimmed) {
    return { valid: false, error: "Please enter a price per page." };
  }

  const pattern =
    decimalPlaces <= 0
      ? /^\d+$/
      : new RegExp(`^\\d+(?:\\.\\d{1,${decimalPlaces}})?$`);

  if (!pattern.test(trimmed)) {
    return {
      valid: false,
      error:
        decimalPlaces <= 0
          ? `Enter a whole-number amount in ${code}.`
          : `Enter a valid non-negative amount with up to ${decimalPlaces} decimal place${decimalPlaces === 1 ? "" : "s"}.`,
    };
  }

  const numericValue = Number(trimmed);
  if (!Number.isFinite(numericValue)) {
    return { valid: false, error: "Enter a valid numeric price." };
  }

  if (numericValue < minPrice) {
    return {
      valid: false,
      error: `Price per page must be at least ${code} ${formatPriceValue(minPrice, decimalPlaces)}.`,
    };
  }

  if (maxPrice !== undefined && numericValue > maxPrice) {
    return {
      valid: false,
      error: `Price per page must not exceed ${code} ${formatPriceValue(maxPrice, decimalPlaces)}.`,
    };
  }

  return { valid: true, value: numericValue };
}

export function PriceEditor({
  loading,
  error,
  config,
  onRetryLoad,
  onSavePrice,
  onRuleSaved,
}: PriceEditorProps) {
  const paperSelectId = useId();
  const colorSelectId = useId();
  const sidesSelectId = useId();
  const savingRef = useRef(false);

  const [paperSize, setPaperSize] = useState("");
  const [colorMode, setColorMode] = useState<PrintColorMode>("bw");
  const [sides, setSides] = useState<PrintSidesMode>("single");
  const [amountInput, setAmountInput] = useState("");
  const [validationError, setValidationError] = useState<string | undefined>(
    undefined
  );
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Sync default selections when config first loads or changes
  useEffect(() => {
    if (!config) return;

    const firstPaper = config.paperSizes[0]?.value ?? "";
    const firstColor = config.colorModes[0]?.value ?? "bw";
    const firstSides = config.sidesOptions[0]?.value ?? "single";

    setPaperSize((prev) =>
      config.paperSizes.some((opt) => opt.value === prev) ? prev : firstPaper
    );
    setColorMode((prev) =>
      config.colorModes.some((opt) => opt.value === prev) ? prev : firstColor
    );
    setSides((prev) =>
      config.sidesOptions.some((opt) => opt.value === prev) ? prev : firstSides
    );
  }, [config]);

  const currentRule = useMemo(() => {
    if (!config || !paperSize) return undefined;
    return config.rules.find(
      (rule) =>
        rule.paperSize === paperSize &&
        rule.colorMode === colorMode &&
        rule.sides === sides
    );
  }, [config, paperSize, colorMode, sides]);

  const savedPrice =
    currentRule && currentRule.pricePerPage !== null
      ? currentRule.pricePerPage
      : null;

  // Populate input when switching combination or loading rules
  useEffect(() => {
    if (!config) return;
    if (savedPrice !== null) {
      setAmountInput(
        formatPriceValue(savedPrice, config.currency.decimalPlaces)
      );
    } else {
      setAmountInput("");
    }
    setValidationError(undefined);
    setSaveError(null);
  }, [config, paperSize, colorMode, sides, savedPrice]);

  const hasSupportedOptions = Boolean(
    config &&
      config.paperSizes.length > 0 &&
      config.colorModes.length > 0 &&
      config.sidesOptions.length > 0
  );

  const currencyLabel = config
    ? config.currency.symbol
      ? `${config.currency.code} (${config.currency.symbol})`
      : config.currency.code
    : "";

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!config || !hasSupportedOptions || savingRef.current || isSaving) {
      return;
    }

    setSaveError(null);
    setSaveSuccess(null);

    const validation = validatePriceAmount(amountInput, config);
    if (!validation.valid) {
      setValidationError(validation.error);
      return;
    }

    setValidationError(undefined);
    savingRef.current = true;
    setIsSaving(true);

    try {
      const result = await onSavePrice({
        paperSize,
        colorMode,
        sides,
        pricePerPage: validation.value,
      });

      if (result.status === "success") {
        onRuleSaved(result.rule);
        setSaveSuccess(
          result.message ??
            `Saved price: ${config.currency.code} ${formatPriceValue(
              result.rule.pricePerPage ?? validation.value,
              config.currency.decimalPlaces
            )}`
        );
      } else if (result.status !== "unauthorized") {
        setSaveError(result.message);
      }
    } catch {
      setSaveError("Unable to save price. Please try again.");
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  };

  return (
    <Card as="section" aria-labelledby="price-editor-heading">
      <div className={styles.sectionHeader}>
        <h2 id="price-editor-heading" className={styles.title}>
          Pricing rules
        </h2>
        {config && (
          <span className={styles.currencyText}>Currency: {currencyLabel}</span>
        )}
      </div>

      {loading && <p className={styles.mutedText}>Loading pricing rules…</p>}

      {!loading && error && (
        <div className={styles.errorBox}>
          <p role="alert" className={styles.errorText}>
            {error}
          </p>
          <Button type="button" variant="secondary" onClick={onRetryLoad}>
            <RotateCcw size={16} aria-hidden="true" />
            Retry
          </Button>
        </div>
      )}

      {!loading && !error && config && !hasSupportedOptions && (
        <p className={styles.mutedText}>
          No paper sizes or print options are available to price yet.
        </p>
      )}

      {!loading && !error && config && hasSupportedOptions && (
        <form onSubmit={handleSubmit} noValidate className={styles.form}>
          <div className={styles.selectorsGrid}>
            <div className={styles.selectGroup}>
              <label htmlFor={paperSelectId} className={styles.label}>
                Paper size
              </label>
              <select
                id={paperSelectId}
                value={paperSize}
                disabled={isSaving}
                onChange={(event) => {
                  setPaperSize(event.target.value);
                  setSaveSuccess(null);
                }}
                className={styles.select}
              >
                {config.paperSizes.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.selectGroup}>
              <label htmlFor={colorSelectId} className={styles.label}>
                Colour mode
              </label>
              <select
                id={colorSelectId}
                value={colorMode}
                disabled={isSaving}
                onChange={(event) => {
                  setColorMode(event.target.value as PrintColorMode);
                  setSaveSuccess(null);
                }}
                className={styles.select}
              >
                {config.colorModes.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.selectGroup}>
              <label htmlFor={sidesSelectId} className={styles.label}>
                Sides
              </label>
              <select
                id={sidesSelectId}
                value={sides}
                disabled={isSaving}
                onChange={(event) => {
                  setSides(event.target.value as PrintSidesMode);
                  setSaveSuccess(null);
                }}
                className={styles.select}
              >
                {config.sidesOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className={styles.priceStatusRow}>
            {savedPrice !== null ? (
              <StatusBadge
                variant="success"
                icon={CheckCircle2}
                label={`Saved: ${config.currency.code} ${formatPriceValue(
                  savedPrice,
                  config.currency.decimalPlaces
                )}`}
              />
            ) : (
              <StatusBadge
                variant="warning"
                icon={AlertCircle}
                label="Price not set"
              />
            )}
            <span className={styles.mutedText}>
              {savedPrice === 0
                ? "Zero per page is currently saved for this combination."
                : savedPrice === null
                  ? "No price saved yet for this combination."
                  : "Current saved rate per page."}
            </span>
          </div>

          <TextField
            label="Price per page"
            type="text"
            name="pricePerPage"
            inputMode="decimal"
            required
            value={amountInput}
            disabled={isSaving}
            hint={`Enter amount in ${currencyLabel}`}
            error={validationError}
            onChange={(event) => {
              setAmountInput(event.target.value);
              if (validationError) setValidationError(undefined);
              if (saveError) setSaveError(null);
              if (saveSuccess) setSaveSuccess(null);
            }}
          />

          {saveError && (
            <p role="alert" className={styles.errorText}>
              {saveError}
            </p>
          )}

          {saveSuccess && (
            <p role="status" className={styles.successText}>
              {saveSuccess}
            </p>
          )}

          <div className={styles.actionsRow}>
            <Button
              type="submit"
              variant="primary"
              loading={isSaving}
              disabled={isSaving}
            >
              <Save size={16} aria-hidden="true" />
              {isSaving ? "Saving…" : "Save"}
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}
