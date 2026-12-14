"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Contrast,
  FileSpreadsheet,
  Palette,
  RotateCcw,
} from "lucide-react";
import type {
  ConfirmedPrintCheckoutState,
  ConfirmedPrintSettings,
  ConfirmedUploadReference,
  EnabledPrinterCapability,
  FetchPrintQuoteResult,
  PageSelectionMode,
  PrintColorMode,
  PrintOption,
  PrintOrientation,
  PrintQuoteData,
  PrintQuoteRequest,
  PrintSidesMode,
} from "@/types";
import { Button } from "./Button";
import { Card } from "./Card";
import { StickyCheckoutBar } from "./StickyCheckoutBar";
import { CopiesStepper, TapOptionGroup } from "./TapOptionGroup";
import { TextField } from "./TextField";
import styles from "./PrintOptions.module.css";

const QUOTE_DEBOUNCE_MS = 300;

const COLOR_MODE_LABELS: Record<PrintColorMode, string> = {
  bw: "Black & white",
  color: "Colour",
};

const SIDES_LABELS: Record<PrintSidesMode, string> = {
  single: "Single-sided",
  double: "Double-sided",
};

const ORIENTATION_LABELS: Record<PrintOrientation, string> = {
  portrait: "Portrait",
  landscape: "Landscape",
};

export function validateCustomPageRange(
  input: string,
  pageCount: number | null
): { valid: true } | { valid: false; error: string } {
  if (pageCount === null || pageCount < 1) {
    return {
      valid: false,
      error: "Waiting for document page count before validating custom pages.",
    };
  }

  const trimmed = input.trim();
  if (!trimmed) {
    return {
      valid: false,
      error: "Enter at least one page or range (for example: 1-3, 5).",
    };
  }

  const segments = trimmed.split(",");
  for (const rawSegment of segments) {
    const segment = rawSegment.trim();
    if (!segment) {
      return {
        valid: false,
        error: "Remove empty commas in your page selection.",
      };
    }

    if (segment.includes("-")) {
      const rangeMatch = /^(\d+)\s*-\s*(\d+)$/.exec(segment);
      if (!rangeMatch) {
        return {
          valid: false,
          error: `Invalid page range "${segment}". Use numbers like 1-3.`,
        };
      }

      const start = Number(rangeMatch[1]);
      const end = Number(rangeMatch[2]);

      if (start === 0 || end === 0) {
        return {
          valid: false,
          error: "Page numbers start at 1 (page 0 is not valid).",
        };
      }

      if (start > end) {
        return {
          valid: false,
          error: `Reversed range "${start}-${end}" is not valid. Use ${end}-${start}.`,
        };
      }

      if (end > pageCount) {
        return {
          valid: false,
          error: `Page ${end} exceeds the document length (${pageCount} page${pageCount === 1 ? "" : "s"}).`,
        };
      }
    } else {
      if (!/^\d+$/.test(segment)) {
        return {
          valid: false,
          error: `Invalid page "${segment}". Use whole numbers like 1-3, 5.`,
        };
      }

      const page = Number(segment);
      if (page === 0) {
        return {
          valid: false,
          error: "Page numbers start at 1 (page 0 is not valid).",
        };
      }

      if (page > pageCount) {
        return {
          valid: false,
          error: `Page ${page} exceeds the document length (${pageCount} page${pageCount === 1 ? "" : "s"}).`,
        };
      }
    }
  }

  return { valid: true };
}

export function validateCopiesInput(
  input: string
): { valid: true; value: number } | { valid: false; error: string } {
  const trimmed = input.trim();
  if (!/^\d+$/.test(trimmed)) {
    return {
      valid: false,
      error: "Copies must be a positive whole number.",
    };
  }

  const value = Number(trimmed);
  if (!Number.isSafeInteger(value) || value < 1) {
    return {
      valid: false,
      error: "Copies must be at least 1.",
    };
  }

  return { valid: true, value };
}

export interface OptionAvailability {
  paperSizes: PrintOption[];
  colorModes: PrintColorMode[];
  sidesOptions: PrintSidesMode[];
  orientations: PrintOrientation[];
  matchingPrinters: EnabledPrinterCapability[];
  incompatibilityReason: string | null;
}

export function derivePrintOptionAvailability(
  printers: EnabledPrinterCapability[],
  selection: {
    paperSize: string;
    colorMode: PrintColorMode;
    sides: PrintSidesMode;
    orientation: PrintOrientation;
  }
): OptionAvailability {
  const paperMap = new Map<string, PrintOption>();
  for (const printer of printers) {
    for (const size of printer.paperSizes) {
      if (!paperMap.has(size.value)) {
        paperMap.set(size.value, size);
      }
    }
  }
  const paperSizes = Array.from(paperMap.values());

  if (printers.length === 0) {
    return {
      paperSizes,
      colorModes: [],
      sidesOptions: [],
      orientations: [],
      matchingPrinters: [],
      incompatibilityReason:
        "No enabled printers are currently available at this shop.",
    };
  }

  const printersForPaper = printers.filter((p) =>
    p.paperSizes.some((s) => s.value === selection.paperSize)
  );

  const colorModes = Array.from(
    new Set(printersForPaper.flatMap((p) => p.colorModes))
  );

  const printersForColor = printersForPaper.filter((p) =>
    p.colorModes.includes(selection.colorMode)
  );

  const sidesOptions = Array.from(
    new Set(printersForColor.flatMap((p) => p.sidesOptions))
  );

  const printersForSides = printersForColor.filter((p) =>
    p.sidesOptions.includes(selection.sides)
  );

  const orientations = Array.from(
    new Set(printersForSides.flatMap((p) => p.orientations))
  );

  const matchingPrinters = printersForSides.filter((p) =>
    p.orientations.includes(selection.orientation)
  );

  let incompatibilityReason: string | null = null;
  if (printersForPaper.length === 0) {
    incompatibilityReason =
      "No enabled printer supports the selected paper size. Choose another paper size.";
  } else if (printersForColor.length === 0) {
    incompatibilityReason =
      "No enabled printer supports this colour mode on the selected paper size. Change Colour mode or Paper size.";
  } else if (printersForSides.length === 0) {
    incompatibilityReason =
      "No enabled printer supports this sides setting with the chosen paper size and colour mode. Change Sides, Colour mode, or Paper size.";
  } else if (matchingPrinters.length === 0) {
    incompatibilityReason =
      "No enabled printer supports this orientation with the other selected options. Change Orientation or another print setting.";
  }

  return {
    paperSizes,
    colorModes,
    sidesOptions,
    orientations,
    matchingPrinters,
    incompatibilityReason,
  };
}

export interface PrintOptionsProps {
  shopSlug: string;
  upload: ConfirmedUploadReference;
  pageCount: number | null;
  initialSettings?: ConfirmedPrintSettings | null;
  capabilitiesLoading: boolean;
  capabilitiesError: string | null;
  printers: EnabledPrinterCapability[];
  onRetryCapabilities: () => void;
  onRequestQuote: (
    request: PrintQuoteRequest
  ) => Promise<FetchPrintQuoteResult>;
  onContinueToPayment: (handoff: ConfirmedPrintCheckoutState) => void;
}

export function PrintOptions({
  shopSlug,
  upload,
  pageCount,
  initialSettings,
  capabilitiesLoading,
  capabilitiesError,
  printers,
  onRetryCapabilities,
  onRequestQuote,
  onContinueToPayment,
}: PrintOptionsProps) {
  const mountedRef = useRef(true);
  const latestQuoteReqIdRef = useRef(0);

  const [paperSize, setPaperSize] = useState(
    initialSettings?.paperSize ?? ""
  );
  const [colorMode, setColorMode] = useState<PrintColorMode>(
    initialSettings?.colorMode ?? "bw"
  );
  const [sides, setSides] = useState<PrintSidesMode>(
    initialSettings?.sides ?? "single"
  );
  const [orientation, setOrientation] = useState<PrintOrientation>(
    initialSettings?.orientation ?? "portrait"
  );
  const [pageSelectionMode, setPageSelectionMode] =
    useState<PageSelectionMode>(initialSettings?.pageSelectionMode ?? "all");
  const [customPageRange, setCustomPageRange] = useState(
    initialSettings?.customPageRange ?? ""
  );
  const [copiesInput, setCopiesInput] = useState(
    initialSettings ? String(initialSettings.copies) : "1"
  );

  const [quoteRetryCounter, setQuoteRetryCounter] = useState(0);
  const [isQuotePending, setIsQuotePending] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [confirmedQuote, setConfirmedQuote] = useState<{
    selectionKey: string;
    quote: PrintQuoteData;
  } | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (printers.length === 0) return;

    const allPaperSizes = printers.flatMap((p) => p.paperSizes);
    const nextPaperSize = allPaperSizes.some((s) => s.value === paperSize)
      ? paperSize
      : (allPaperSizes[0]?.value ?? "");

    const printersForPaper = printers.filter((p) =>
      p.paperSizes.some((s) => s.value === nextPaperSize)
    );
    const validColors = Array.from(
      new Set(printersForPaper.flatMap((p) => p.colorModes))
    );
    const nextColor = validColors.includes(colorMode)
      ? colorMode
      : (validColors[0] ?? colorMode);

    const printersForColor = printersForPaper.filter((p) =>
      p.colorModes.includes(nextColor)
    );
    const validSides = Array.from(
      new Set(printersForColor.flatMap((p) => p.sidesOptions))
    );
    const nextSides = validSides.includes(sides)
      ? sides
      : (validSides[0] ?? sides);

    const printersForSides = printersForColor.filter((p) =>
      p.sidesOptions.includes(nextSides)
    );
    const validOrientations = Array.from(
      new Set(printersForSides.flatMap((p) => p.orientations))
    );
    const nextOrientation = validOrientations.includes(orientation)
      ? orientation
      : (validOrientations[0] ?? orientation);

    if (nextPaperSize !== paperSize) setPaperSize(nextPaperSize);
    if (nextColor !== colorMode) setColorMode(nextColor);
    if (nextSides !== sides) setSides(nextSides);
    if (nextOrientation !== orientation) setOrientation(nextOrientation);
  }, [printers, paperSize, colorMode, sides, orientation]);

  const availability = useMemo(
    () =>
      derivePrintOptionAvailability(printers, {
        paperSize,
        colorMode,
        sides,
        orientation,
      }),
    [printers, paperSize, colorMode, sides, orientation]
  );

  const pageRangeValidation = useMemo(() => {
    if (pageSelectionMode === "all") {
      return { valid: true as const };
    }
    return validateCustomPageRange(customPageRange, pageCount);
  }, [pageSelectionMode, customPageRange, pageCount]);

  const copiesValidation = useMemo(
    () => validateCopiesInput(copiesInput),
    [copiesInput]
  );

  const isFormValid =
    Boolean(paperSize) &&
    availability.matchingPrinters.length > 0 &&
    pageCount !== null &&
    pageCount >= 1 &&
    pageRangeValidation.valid &&
    copiesValidation.valid;

  const validatedSettings: ConfirmedPrintSettings | null = useMemo(() => {
    if (!isFormValid || !copiesValidation.valid) {
      return null;
    }
    return {
      paperSize,
      colorMode,
      sides,
      orientation,
      pageSelectionMode,
      customPageRange:
        pageSelectionMode === "custom" ? customPageRange.trim() : undefined,
      copies: copiesValidation.value,
    };
  }, [
    isFormValid,
    copiesValidation,
    paperSize,
    colorMode,
    sides,
    orientation,
    pageSelectionMode,
    customPageRange,
  ]);

  const currentSelectionKey = useMemo(() => {
    if (!validatedSettings) return null;
    return JSON.stringify({
      shopSlug,
      uploadId: upload.uploadId,
      settings: validatedSettings,
    });
  }, [shopSlug, upload.uploadId, validatedSettings]);

  const triggerQuoteFetch = useCallback(
    async (
      requestId: number,
      selectionKey: string,
      settings: ConfirmedPrintSettings
    ) => {
      try {
        const result = await onRequestQuote({
          shopSlug,
          uploadId: upload.uploadId,
          settings,
        });

        if (!mountedRef.current || requestId !== latestQuoteReqIdRef.current) {
          return;
        }

        if (result.status === "success") {
          setConfirmedQuote({ selectionKey, quote: result.quote });
          setQuoteError(null);
        } else {
          setConfirmedQuote(null);
          setQuoteError(result.message);
        }
      } catch {
        if (!mountedRef.current || requestId !== latestQuoteReqIdRef.current) {
          return;
        }
        setConfirmedQuote(null);
        setQuoteError("Unable to fetch live price. Please retry.");
      } finally {
        if (mountedRef.current && requestId === latestQuoteReqIdRef.current) {
          setIsQuotePending(false);
        }
      }
    },
    [onRequestQuote, shopSlug, upload.uploadId]
  );

  useEffect(() => {
    if (!currentSelectionKey || !validatedSettings) {
      latestQuoteReqIdRef.current += 1;
      setIsQuotePending(false);
      setQuoteError(null);
      return;
    }

    const requestId = latestQuoteReqIdRef.current + 1;
    latestQuoteReqIdRef.current = requestId;
    setIsQuotePending(true);
    setQuoteError(null);

    const timerId = window.setTimeout(() => {
      void triggerQuoteFetch(requestId, currentSelectionKey, validatedSettings);
    }, QUOTE_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [
    currentSelectionKey,
    validatedSettings,
    quoteRetryCounter,
    triggerQuoteFetch,
  ]);

  const activeQuote =
    confirmedQuote && confirmedQuote.selectionKey === currentSelectionKey
      ? confirmedQuote.quote
      : null;

  const canContinue =
    Boolean(validatedSettings) &&
    Boolean(activeQuote) &&
    !isQuotePending &&
    !quoteError &&
    availability.matchingPrinters.length > 0;

  const handleContinue = () => {
    if (!canContinue || !validatedSettings || !activeQuote) {
      return;
    }
    onContinueToPayment({
      shopSlug,
      upload,
      settings: validatedSettings,
      quote: activeQuote,
    });
  };

  const numericCopies = copiesValidation.valid ? copiesValidation.value : 1;

  return (
    <div className={styles.wrapper}>
      <Card as="section" aria-labelledby="print-options-heading">
        <h2 id="print-options-heading" className={styles.title}>
          Customize print settings
        </h2>

        {capabilitiesLoading && (
          <p className={styles.mutedText}>Loading available print options…</p>
        )}

        {!capabilitiesLoading && capabilitiesError && (
          <div className={styles.stateBox}>
            <p role="alert" className={styles.errorText}>
              {capabilitiesError}
            </p>
            <Button
              type="button"
              variant="secondary"
              onClick={onRetryCapabilities}
            >
              <RotateCcw size={16} aria-hidden="true" />
              <span>Retry</span>
            </Button>
          </div>
        )}

        {!capabilitiesLoading && !capabilitiesError && printers.length === 0 && (
          <p role="alert" className={styles.errorText}>
            No enabled printers are currently available at this shop.
          </p>
        )}

        {!capabilitiesLoading && !capabilitiesError && printers.length > 0 && (
          <div className={styles.form}>
            <TapOptionGroup
              label="Colour"
              value={colorMode}
              onChange={setColorMode}
              options={availability.colorModes.map((mode) => ({
                value: mode,
                label: COLOR_MODE_LABELS[mode],
                icon: mode === "color" ? Palette : Contrast,
              }))}
            />

            <TapOptionGroup
              label="Paper size"
              value={paperSize}
              columns={availability.paperSizes.length >= 3 ? 3 : 2}
              onChange={setPaperSize}
              options={availability.paperSizes.map((opt) => ({
                value: opt.value,
                label: opt.label,
                icon: FileSpreadsheet,
              }))}
            />

            <TapOptionGroup
              label="Sides"
              value={sides}
              onChange={setSides}
              options={availability.sidesOptions.map((sideOpt) => ({
                value: sideOpt,
                label: SIDES_LABELS[sideOpt],
              }))}
            />

            <TapOptionGroup
              label="Orientation"
              value={orientation}
              onChange={setOrientation}
              options={availability.orientations.map((orient) => ({
                value: orient,
                label: ORIENTATION_LABELS[orient],
              }))}
            />

            {availability.incompatibilityReason && (
              <div role="alert" className={styles.warningBanner}>
                <AlertTriangle size={18} aria-hidden="true" />
                <span>{availability.incompatibilityReason}</span>
              </div>
            )}

            <fieldset className={styles.fieldset}>
              <legend className={styles.legend}>Pages to print</legend>
              <div className={styles.radioRow}>
                <label
                  className={[
                    styles.radioLabel,
                    pageSelectionMode === "all" ? styles.radioLabelActive : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  <input
                    type="radio"
                    name="pageSelectionMode"
                    value="all"
                    checked={pageSelectionMode === "all"}
                    onChange={() => setPageSelectionMode("all")}
                    className={styles.radioInput}
                  />
                  <span>
                    All pages{pageCount !== null ? ` (${pageCount})` : ""}
                  </span>
                </label>

                <label
                  className={[
                    styles.radioLabel,
                    pageSelectionMode === "custom"
                      ? styles.radioLabelActive
                      : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  <input
                    type="radio"
                    name="pageSelectionMode"
                    value="custom"
                    checked={pageSelectionMode === "custom"}
                    onChange={() => setPageSelectionMode("custom")}
                    className={styles.radioInput}
                  />
                  <span>Custom pages</span>
                </label>
              </div>
            </fieldset>

            {pageSelectionMode === "custom" && (
              <TextField
                label="Page range"
                type="text"
                name="customPageRange"
                placeholder="1-3, 5"
                hint={
                  pageCount !== null
                    ? `Enter pages or ranges between 1 and ${pageCount} (example: 1-3, 5).`
                    : "Example: 1-3, 5"
                }
                value={customPageRange}
                onChange={(event) => setCustomPageRange(event.target.value)}
                error={
                  !pageRangeValidation.valid
                    ? pageRangeValidation.error
                    : undefined
                }
              />
            )}

            <CopiesStepper
              label="Copies"
              value={numericCopies}
              onChange={(nextCopies) => setCopiesInput(String(nextCopies))}
            />

            {quoteError && !isQuotePending && (
              <div role="alert" className={styles.quoteErrorBox}>
                <p className={styles.errorText}>{quoteError}</p>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setQuoteRetryCounter((c) => c + 1)}
                >
                  <RotateCcw size={16} aria-hidden="true" />
                  <span>Retry</span>
                </Button>
              </div>
            )}
          </div>
        )}
      </Card>

      {!capabilitiesLoading && !capabilitiesError && printers.length > 0 && (
        <div className={styles.stickyWrap}>
          <StickyCheckoutBar
            priceLabel={isQuotePending ? "Price" : "Total"}
            priceDisplay={
              isQuotePending
                ? "Updating price…"
                : activeQuote
                  ? activeQuote.formattedTotal
                  : "—"
            }
            actionLabel="Continue to payment"
            disabled={!canContinue}
            loading={isQuotePending}
            onAction={handleContinue}
          />
        </div>
      )}
    </div>
  );
}
