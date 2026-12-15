"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  Contrast,
  CopyCheck,
  File,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Palette,
  RectangleHorizontal,
  RectangleVertical,
  RotateCcw,
} from "lucide-react";
import { fetchMultiDocumentPrintQuotes } from "@/lib/customerApi";
import {
  applyDraftToAllDocuments,
  buildDefaultPrintDraft,
  clampDraftToPrinters,
  derivePrintOptionAvailability,
  formatPageRangeSummary,
  validateCopiesInput,
  validateCustomPageRange,
  validateDocumentDraft,
  type OptionAvailability,
} from "@/lib/printSettings";
import type {
  ConfirmedPrintCheckoutState,
  ConfirmedPrintSettings,
  ConfirmedUploadReference,
  DocumentPrintDraft,
  EnabledPrinterCapability,
  FetchPrintQuoteResult,
  LocalSelectedDocument,
  PrintColorMode,
  PrintOrientation,
  PrintQuoteData,
  PrintQuoteRequest,
  PrintSidesMode,
} from "@/types";
import { Button } from "./Button";
import { Card } from "./Card";
import { StickyCheckoutBar } from "./StickyCheckoutBar";
import { StatusBadge } from "./StatusBadge";
import { CopiesStepper, TapOptionGroup } from "./TapOptionGroup";
import { TextField } from "./TextField";
import { formatFileSize } from "./UploadDropzone";
import styles from "./PrintOptions.module.css";

export {
  derivePrintOptionAvailability,
  validateCopiesInput,
  validateCustomPageRange,
};
export type { OptionAvailability };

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

export interface PrintDocumentInput {
  documentId: string;
  upload: ConfirmedUploadReference;
  localDocument?: LocalSelectedDocument;
  pageCount: number | null;
}

export interface PrintOptionsProps {
  shopSlug: string;
  shopName?: string;
  upload: ConfirmedUploadReference;
  pageCount: number | null;
  documents?: PrintDocumentInput[];
  initialSettings?: ConfirmedPrintSettings | null;
  initialDraftsByDocId?: Record<string, DocumentPrintDraft>;
  capabilitiesLoading: boolean;
  capabilitiesError: string | null;
  allowOfflineInspection?: boolean;
  printers: EnabledPrinterCapability[];
  onRetryCapabilities: () => void;
  onRequestQuote: (
    request: PrintQuoteRequest
  ) => Promise<FetchPrintQuoteResult>;
  onDraftsChange?: (draftsByDocId: Record<string, DocumentPrintDraft>) => void;
  onBackToUpload?: (draftsByDocId: Record<string, DocumentPrintDraft>) => void;
  onContinueToPayment: (handoff: ConfirmedPrintCheckoutState) => void;
}

export function PrintOptions({
  shopSlug,
  shopName,
  upload,
  pageCount,
  documents,
  initialSettings,
  initialDraftsByDocId,
  capabilitiesLoading,
  capabilitiesError,
  allowOfflineInspection = false,
  printers,
  onRetryCapabilities,
  onRequestQuote,
  onDraftsChange,
  onBackToUpload,
  onContinueToPayment,
}: PrintOptionsProps) {
  const mountedRef = useRef(true);
  const latestQuoteReqIdRef = useRef(0);
  const instructionsId = useId();

  const resolvedDocs: PrintDocumentInput[] = useMemo(() => {
    if (documents && documents.length > 0) {
      return documents;
    }
    return [
      {
        documentId: upload.uploadId || "primary-doc",
        upload,
        pageCount,
      },
    ];
  }, [documents, pageCount, upload]);

  const [activeDocId, setActiveDocId] = useState<string>(
    resolvedDocs[0]?.documentId ?? "primary-doc"
  );

  const [draftsByDocId, setDraftsByDocId] = useState<
    Record<string, DocumentPrintDraft>
  >(() => {
    const map: Record<string, DocumentPrintDraft> = {};
    for (const doc of resolvedDocs) {
      const existing = initialDraftsByDocId?.[doc.documentId];
      map[doc.documentId] = existing
        ? { ...existing }
        : buildDefaultPrintDraft(printers, initialSettings);
    }
    return map;
  });
  const draftsRef = useRef<Record<string, DocumentPrintDraft>>(draftsByDocId);
  const initialDraftsByDocIdRef = useRef(initialDraftsByDocId);

  const [applyAllFeedback, setApplyAllFeedback] = useState<string | null>(null);
  const [quoteRetryCounter, setQuoteRetryCounter] = useState(0);
  const [isQuotePending, setIsQuotePending] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [confirmedQuoteState, setConfirmedQuoteState] = useState<{
    selectionKey: string;
    quotesByDocumentId: Record<string, PrintQuoteData>;
    combinedQuote: PrintQuoteData;
  } | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    draftsRef.current = draftsByDocId;
  }, [draftsByDocId]);

  useEffect(() => {
    initialDraftsByDocIdRef.current = initialDraftsByDocId;
  }, [initialDraftsByDocId]);

  // Ensure activeDocId stays valid when document list updates
  useEffect(() => {
    if (!resolvedDocs.some((d) => d.documentId === activeDocId)) {
      setActiveDocId(resolvedDocs[0]?.documentId ?? "");
    }
  }, [activeDocId, resolvedDocs]);

  // Ensure every document has an initialized draft & clamp incompatible options once printers load
  useEffect(() => {
    setDraftsByDocId((prev) => {
      let changed = false;
      const next: Record<string, DocumentPrintDraft> = {};
      for (const doc of resolvedDocs) {
        const base =
          prev[doc.documentId] ??
          initialDraftsByDocIdRef.current?.[doc.documentId] ??
          buildDefaultPrintDraft(printers, initialSettings);
        const clamped =
          printers.length > 0 ? clampDraftToPrinters(base, printers) : base;
        next[doc.documentId] = clamped;
        if (!prev[doc.documentId] || clamped !== prev[doc.documentId]) {
          changed = true;
        }
      }
      if (!changed && Object.keys(prev).length === resolvedDocs.length) {
        return prev;
      }
      return next;
    });
  }, [initialSettings, printers, resolvedDocs]);

  const updateActiveDraft = (patch: Partial<DocumentPrintDraft>) => {
    const currentMap = draftsRef.current;
    const current =
      currentMap[activeDocId] ?? buildDefaultPrintDraft(printers, initialSettings);
    const nextDocDraft =
      printers.length > 0
        ? clampDraftToPrinters({ ...current, ...patch }, printers)
        : { ...current, ...patch };
    const nextMap = { ...currentMap, [activeDocId]: nextDocDraft };
    draftsRef.current = nextMap;
    setApplyAllFeedback(null);
    setDraftsByDocId(nextMap);
    onDraftsChange?.(nextMap);
  };

  const handleApplyToAll = () => {
    const currentMap = draftsRef.current;
    const activeDraft =
      currentMap[activeDocId] ??
      buildDefaultPrintDraft(printers, initialSettings);
    const nextMap = applyDraftToAllDocuments(
      resolvedDocs.map((d) => d.documentId),
      activeDraft
    );
    draftsRef.current = nextMap;
    setDraftsByDocId(nextMap);
    onDraftsChange?.(nextMap);
    setApplyAllFeedback(
      `Applied settings to all ${resolvedDocs.length} document${resolvedDocs.length === 1 ? "" : "s"}.`
    );
  };

  const validationByDocId = useMemo(() => {
    const result: Record<
      string,
      ReturnType<typeof validateDocumentDraft>
    > = {};
    for (const doc of resolvedDocs) {
      const draft =
        draftsByDocId[doc.documentId] ??
        buildDefaultPrintDraft(printers, initialSettings);
      result[doc.documentId] = validateDocumentDraft({
        draft,
        pageCount: doc.pageCount,
        printers,
      });
    }
    return result;
  }, [draftsByDocId, initialSettings, printers, resolvedDocs]);

  const activeDoc =
    resolvedDocs.find((d) => d.documentId === activeDocId) ?? resolvedDocs[0];
  const activeDraft =
    (activeDoc ? draftsByDocId[activeDoc.documentId] : undefined) ??
    buildDefaultPrintDraft(printers, initialSettings);
  const activeValidation = activeDoc
    ? validationByDocId[activeDoc.documentId]
    : undefined;

  const allDocumentsValid =
    resolvedDocs.length > 0 &&
    resolvedDocs.every(
      (doc) => Boolean(validationByDocId[doc.documentId]?.confirmedSettings)
    );

  const canFetchServerQuotes =
    !capabilitiesLoading &&
    !capabilitiesError &&
    printers.length > 0 &&
    allDocumentsValid &&
    resolvedDocs.every((doc) => Boolean(doc.upload.uploadId));

  const currentSelectionKey = useMemo(() => {
    if (!canFetchServerQuotes) return null;
    return JSON.stringify(
      resolvedDocs.map((doc) => ({
        shopSlug,
        uploadId: doc.upload.uploadId,
        settings: validationByDocId[doc.documentId]?.confirmedSettings,
      }))
    );
  }, [canFetchServerQuotes, resolvedDocs, shopSlug, validationByDocId]);

  const triggerQuotesFetch = useCallback(
    async (
      requestId: number,
      selectionKey: string,
      quoteRequests: Array<{ documentId: string; request: PrintQuoteRequest }>
    ) => {
      try {
        const result = await fetchMultiDocumentPrintQuotes({
          requests: quoteRequests,
          requestSingleQuote: onRequestQuote,
        });

        if (!mountedRef.current || requestId !== latestQuoteReqIdRef.current) {
          return;
        }

        if (result.status === "success") {
          setConfirmedQuoteState({
            selectionKey,
            quotesByDocumentId: result.quotesByDocumentId,
            combinedQuote: result.combinedQuote,
          });
          setQuoteError(null);
        } else {
          setConfirmedQuoteState(null);
          setQuoteError(result.message);
        }
      } catch {
        if (!mountedRef.current || requestId !== latestQuoteReqIdRef.current) {
          return;
        }
        setConfirmedQuoteState(null);
        setQuoteError("Unable to fetch live price. Please retry.");
      } finally {
        if (mountedRef.current && requestId === latestQuoteReqIdRef.current) {
          setIsQuotePending(false);
        }
      }
    },
    [onRequestQuote]
  );

  useEffect(() => {
    if (!currentSelectionKey || !canFetchServerQuotes) {
      latestQuoteReqIdRef.current += 1;
      setIsQuotePending(false);
      setQuoteError(null);
      return;
    }

    const quoteRequests: Array<{
      documentId: string;
      request: PrintQuoteRequest;
    }> = [];
    for (const doc of resolvedDocs) {
      const settings = validationByDocId[doc.documentId]?.confirmedSettings;
      if (!settings) return;
      quoteRequests.push({
        documentId: doc.documentId,
        request: {
          shopSlug,
          uploadId: doc.upload.uploadId,
          settings,
        },
      });
    }

    const requestId = latestQuoteReqIdRef.current + 1;
    latestQuoteReqIdRef.current = requestId;
    setIsQuotePending(true);
    setQuoteError(null);

    const timerId = window.setTimeout(() => {
      void triggerQuotesFetch(requestId, currentSelectionKey, quoteRequests);
    }, QUOTE_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [
    canFetchServerQuotes,
    currentSelectionKey,
    quoteRetryCounter,
    resolvedDocs,
    shopSlug,
    triggerQuotesFetch,
    validationByDocId,
  ]);

  const activeQuotes =
    confirmedQuoteState &&
    confirmedQuoteState.selectionKey === currentSelectionKey
      ? confirmedQuoteState
      : null;

  const canContinue =
    canFetchServerQuotes &&
    Boolean(activeQuotes) &&
    !isQuotePending &&
    !quoteError;

  const handleContinue = () => {
    if (!canContinue || !activeQuotes || !activeDoc) return;
    const primarySettings =
      validationByDocId[activeDoc.documentId]?.confirmedSettings ??
      validationByDocId[resolvedDocs[0].documentId]?.confirmedSettings;
    if (!primarySettings) return;

    onContinueToPayment({
      shopSlug,
      upload: resolvedDocs[0]?.upload ?? upload,
      settings: primarySettings,
      quote: activeQuotes.combinedQuote,
      documentItems: resolvedDocs.map((doc) => ({
        documentId: doc.documentId,
        uploadId: doc.upload.uploadId,
        fileName: doc.localDocument?.name ?? doc.upload.fileName,
        fileSize: doc.localDocument?.size ?? 0,
        pageCount: doc.pageCount,
        settings:
          validationByDocId[doc.documentId]?.confirmedSettings ??
          primarySettings,
        quote: activeQuotes.quotesByDocumentId[doc.documentId] ?? null,
      })),
    });
  };

  const numericCopies = activeValidation?.copiesValidation.valid
    ? activeValidation.copiesValidation.value
    : 1;

  const showControlsOffline =
    allowOfflineInspection && (Boolean(capabilitiesError) || printers.length === 0);

  const showControls =
    (!capabilitiesLoading && !capabilitiesError && printers.length > 0) ||
    showControlsOffline;

  const paperOptions =
    activeValidation && activeValidation.availability.paperSizes.length > 0
      ? activeValidation.availability.paperSizes
      : showControlsOffline
        ? [
            { value: "A4", label: "A4" },
            { value: "A3", label: "A3" },
          ]
        : [];

  const colorOptions: PrintColorMode[] =
    activeValidation && activeValidation.availability.colorModes.length > 0
      ? activeValidation.availability.colorModes
      : showControlsOffline
        ? ["bw", "color"]
        : [];

  const sidesOptions: PrintSidesMode[] =
    activeValidation && activeValidation.availability.sidesOptions.length > 0
      ? activeValidation.availability.sidesOptions
      : showControlsOffline
        ? ["single", "double"]
        : [];

  const orientationOptions: PrintOrientation[] =
    activeValidation && activeValidation.availability.orientations.length > 0
      ? activeValidation.availability.orientations
      : showControlsOffline
        ? ["portrait", "landscape"]
        : [];

  const effectivePaperSize =
    activeDraft.paperSize || paperOptions[0]?.value || "";

  return (
    <div className={styles.wrapper}>
      {/* Document selector & Apply to All header */}
      <Card as="section" aria-labelledby="documents-config-heading">
        <div className={styles.docsTopRow}>
          <div>
            <h2 id="documents-config-heading" className={styles.sectionTitle}>
              Documents ({resolvedDocs.length})
            </h2>
            {shopName && (
              <p className={styles.shopNote}>Printing at {shopName}</p>
            )}
          </div>

          {resolvedDocs.length > 1 && showControls && (
            <Button
              type="button"
              variant="secondary"
              onClick={handleApplyToAll}
            >
              <CopyCheck size={16} aria-hidden="true" />
              <span>Apply to All Documents</span>
            </Button>
          )}
        </div>

        {applyAllFeedback && (
          <p role="status" className={styles.applyFeedback}>
            <Check size={15} aria-hidden="true" />
            <span>{applyAllFeedback}</span>
          </p>
        )}

        <ul className={styles.docSelectorList}>
          {resolvedDocs.map((doc) => {
            const isSelected = doc.documentId === activeDoc?.documentId;
            const docVal = validationByDocId[doc.documentId];
            const isDocValid = showControlsOffline
              ? (docVal?.copiesValidation.valid ?? true) &&
                (docVal?.pageRangeValidation.valid ?? true)
              : Boolean(docVal?.isValid);
            const docQuote = activeQuotes?.quotesByDocumentId[doc.documentId];
            const docName = doc.localDocument?.name ?? doc.upload.fileName;
            const docSize = doc.localDocument?.size;
            const docKind = doc.localDocument?.previewKind;

            return (
              <li key={doc.documentId}>
                <button
                  type="button"
                  aria-current={isSelected ? "true" : undefined}
                  onClick={() => {
                    setActiveDocId(doc.documentId);
                    setApplyAllFeedback(null);
                  }}
                  className={[
                    styles.docSelectorBtn,
                    isSelected ? styles.docSelectorBtnActive : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  <div className={styles.docBtnLeft}>
                    <span className={styles.docBtnIcon} aria-hidden="true">
                      {docKind === "image" ? (
                        <ImageIcon size={18} />
                      ) : (
                        <FileText size={18} />
                      )}
                    </span>
                    <div className={styles.docBtnInfo}>
                      <span className={styles.docBtnName}>{docName}</span>
                      <span className={styles.docBtnMeta}>
                        {docSize !== undefined && (
                          <span className="utp-tabular">
                            {formatFileSize(docSize)} &middot;{" "}
                          </span>
                        )}
                        <span className="utp-tabular">
                          {doc.pageCount !== null
                            ? `${doc.pageCount} ${doc.pageCount === 1 ? "page" : "pages"}`
                            : "Pages checked by server"}
                        </span>
                      </span>
                    </div>
                  </div>

                  <div className={styles.docBtnRight}>
                    {docQuote && (
                      <span className={`${styles.docBtnPrice} utp-tabular`}>
                        {docQuote.formattedTotal}
                      </span>
                    )}
                    <StatusBadge
                      variant={isDocValid ? "success" : "warning"}
                      icon={isDocValid ? CheckCircle2 : AlertCircle}
                      label={isDocValid ? "Configured" : "Needs attention"}
                    />
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </Card>

      {/* Print configuration form for the active document */}
      <Card as="section" aria-labelledby="print-options-heading">
        <div className={styles.configHeader}>
          <h2 id="print-options-heading" className={styles.title}>
            Print settings
            {activeDoc
              ? ` — ${activeDoc.localDocument?.name ?? activeDoc.upload.fileName}`
              : ""}
          </h2>
          {resolvedDocs.length === 1 && showControls && (
            <Button
              type="button"
              variant="secondary"
              onClick={handleApplyToAll}
            >
              <CopyCheck size={15} aria-hidden="true" />
              <span>Apply to All Documents</span>
            </Button>
          )}
        </div>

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

        {showControls && (
          <div className={styles.form}>
            {showControlsOffline && (
              <div role="status" className={styles.warningBanner}>
                <AlertTriangle size={18} aria-hidden="true" />
                <span>
                  Shop printer capabilities and live pricing APIs are not
                  connected. Previewing controls using local document metadata
                  only—order summary requires live backend pricing.
                </span>
              </div>
            )}

            <TapOptionGroup
              label="Print colour"
              value={activeDraft.colorMode}
              onChange={(colorMode) => updateActiveDraft({ colorMode })}
              options={colorOptions.map((mode) => ({
                value: mode,
                label: COLOR_MODE_LABELS[mode],
                icon: mode === "color" ? Palette : Contrast,
              }))}
            />

            <TapOptionGroup
              label="Paper size"
              value={effectivePaperSize}
              columns={paperOptions.length >= 3 ? 3 : 2}
              onChange={(paperSize) => updateActiveDraft({ paperSize })}
              options={paperOptions.map((opt) => ({
                value: opt.value,
                label: opt.label,
                icon: FileSpreadsheet,
              }))}
            />

            <TapOptionGroup
              label="Print sides"
              value={activeDraft.sides}
              onChange={(sides) => updateActiveDraft({ sides })}
              options={sidesOptions.map((sideOpt) => ({
                value: sideOpt,
                label: SIDES_LABELS[sideOpt],
                icon: sideOpt === "double" ? BookOpen : File,
              }))}
            />

            <TapOptionGroup
              label="Orientation"
              value={activeDraft.orientation}
              onChange={(orientation) => updateActiveDraft({ orientation })}
              options={orientationOptions.map((orient) => ({
                value: orient,
                label: ORIENTATION_LABELS[orient],
                icon:
                  orient === "landscape"
                    ? RectangleHorizontal
                    : RectangleVertical,
              }))}
            />

            {!showControlsOffline &&
              activeValidation?.availability.incompatibilityReason && (
                <div role="alert" className={styles.warningBanner}>
                  <AlertTriangle size={18} aria-hidden="true" />
                  <span>
                    {activeValidation.availability.incompatibilityReason}
                  </span>
                </div>
              )}

            <fieldset className={styles.fieldset}>
              <legend className={styles.legend}>Page range</legend>
              <div className={styles.radioRow}>
                <label
                  className={[
                    styles.radioLabel,
                    activeDraft.pageSelectionMode === "all"
                      ? styles.radioLabelActive
                      : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  <input
                    type="radio"
                    name={`pageSelectionMode-${activeDoc?.documentId ?? "doc"}`}
                    value="all"
                    checked={activeDraft.pageSelectionMode === "all"}
                    onChange={() =>
                      updateActiveDraft({ pageSelectionMode: "all" })
                    }
                    className={styles.radioInput}
                  />
                  <span>
                    All pages
                    {activeDoc?.pageCount !== null &&
                    activeDoc?.pageCount !== undefined
                      ? ` (${activeDoc.pageCount})`
                      : ""}
                  </span>
                </label>

                <label
                  className={[
                    styles.radioLabel,
                    activeDraft.pageSelectionMode === "custom"
                      ? styles.radioLabelActive
                      : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  <input
                    type="radio"
                    name={`pageSelectionMode-${activeDoc?.documentId ?? "doc"}`}
                    value="custom"
                    checked={activeDraft.pageSelectionMode === "custom"}
                    onChange={() =>
                      updateActiveDraft({ pageSelectionMode: "custom" })
                    }
                    className={styles.radioInput}
                  />
                  <span>Custom pages</span>
                </label>
              </div>
            </fieldset>

            {activeDraft.pageSelectionMode === "custom" && (
              <TextField
                label="Custom page range"
                type="text"
                name="customPageRange"
                placeholder="1-3, 5"
                hint={
                  activeDoc?.pageCount !== null &&
                  activeDoc?.pageCount !== undefined
                    ? `Enter pages or ranges between 1 and ${activeDoc.pageCount} (example: 1-3, 5).`
                    : "Example: 1-3, 5"
                }
                value={activeDraft.customPageRange}
                onChange={(event) =>
                  updateActiveDraft({ customPageRange: event.target.value })
                }
                error={
                  activeValidation &&
                  !activeValidation.pageRangeValidation.valid
                    ? activeValidation.pageRangeValidation.error
                    : undefined
                }
              />
            )}

            <CopiesStepper
              label="Number of copies"
              value={numericCopies}
              inputValue={activeDraft.copiesInput}
              error={
                activeValidation && !activeValidation.copiesValidation.valid
                  ? activeValidation.copiesValidation.error
                  : undefined
              }
              onChange={(nextCopies) =>
                updateActiveDraft({ copiesInput: String(nextCopies) })
              }
              onInputChange={(nextRaw) =>
                updateActiveDraft({ copiesInput: nextRaw })
              }
            />

            <div className={styles.instructionsGroup}>
              <label htmlFor={instructionsId} className={styles.legend}>
                Special printing instructions (optional)
              </label>
              <textarea
                id={instructionsId}
                rows={3}
                maxLength={300}
                placeholder="Example: Staple top-left, spiral bind, or print cover on thicker paper"
                value={activeDraft.specialInstructions}
                onChange={(event) =>
                  updateActiveDraft({
                    specialInstructions: event.target.value,
                  })
                }
                className={styles.textarea}
              />
            </div>

            {quoteError && !isQuotePending && (
              <div role="alert" className={styles.quoteErrorBox}>
                <p className={styles.errorText}>{quoteError}</p>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setQuoteRetryCounter((c) => c + 1)}
                >
                  <RotateCcw size={16} aria-hidden="true" />
                  <span>Retry price check</span>
                </Button>
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Dynamic Print Configuration Summary */}
      <Card as="section" aria-labelledby="config-summary-heading">
        <div className={styles.summaryHeader}>
          <h2 id="config-summary-heading" className={styles.sectionTitle}>
            Print configuration summary
          </h2>
          <span className={styles.summaryEstimate}>
            {isQuotePending
              ? "Updating price…"
              : activeQuotes
                ? `Estimated total: ${activeQuotes.combinedQuote.formattedTotal}`
                : "Price calculated by shop API"}
          </span>
        </div>

        <ul className={styles.summaryList}>
          {resolvedDocs.map((doc) => {
            const draft =
              draftsByDocId[doc.documentId] ??
              buildDefaultPrintDraft(printers, initialSettings);
            const docQuote = activeQuotes?.quotesByDocumentId[doc.documentId];
            const docName = doc.localDocument?.name ?? doc.upload.fileName;
            const paperLabel =
              paperOptions.find((p) => p.value === draft.paperSize)?.label ||
              draft.paperSize ||
              "Pending printer paper size";

            return (
              <li key={doc.documentId} className={styles.summaryItem}>
                <div className={styles.summaryItemTop}>
                  <span className={styles.summaryDocName}>{docName}</span>
                  <span className={`${styles.summaryDocPrice} utp-tabular`}>
                    {docQuote ? docQuote.formattedTotal : "—"}
                  </span>
                </div>
                <p className={styles.summarySpecs}>
                  {COLOR_MODE_LABELS[draft.colorMode]} &middot; {paperLabel}{" "}
                  &middot; {SIDES_LABELS[draft.sides]} &middot;{" "}
                  {ORIENTATION_LABELS[draft.orientation]} &middot; Pages:{" "}
                  {formatPageRangeSummary(
                    draft.pageSelectionMode,
                    draft.customPageRange,
                    doc.pageCount
                  )}{" "}
                  &middot; Copies: {draft.copiesInput || "—"}
                </p>
                {draft.specialInstructions.trim() && (
                  <p className={styles.summaryNote}>
                    Note: {draft.specialInstructions.trim()}
                  </p>
                )}
              </li>
            );
          })}
        </ul>

        {onBackToUpload && (
          <div className={styles.navActionsRow}>
            <Button
              type="button"
              variant="secondary"
              onClick={() => onBackToUpload(draftsByDocId)}
            >
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Back to Upload</span>
            </Button>
          </div>
        )}
      </Card>

      {showControls && (
        <div className={styles.stickyWrap}>
          <StickyCheckoutBar
            priceLabel={isQuotePending ? "Estimated price" : "Estimated total"}
            priceDisplay={
              isQuotePending
                ? "Updating price…"
                : activeQuotes
                  ? activeQuotes.combinedQuote.formattedTotal
                  : "—"
            }
            actionLabel="Continue to Order Summary"
            disabled={!canContinue}
            loading={isQuotePending}
            onAction={handleContinue}
          />
        </div>
      )}
    </div>
  );
}
