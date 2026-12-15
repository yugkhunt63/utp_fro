import type {
  ConfirmedPrintSettings,
  DocumentPrintDraft,
  EnabledPrinterCapability,
  PageSelectionMode,
  PrintColorMode,
  PrintOption,
  PrintOrientation,
  PrintSidesMode,
} from "@/types";

export interface OptionAvailability {
  paperSizes: PrintOption[];
  colorModes: PrintColorMode[];
  sidesOptions: PrintSidesMode[];
  orientations: PrintOrientation[];
  matchingPrinters: EnabledPrinterCapability[];
  incompatibilityReason: string | null;
}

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

export function buildDefaultPrintDraft(
  printers: EnabledPrinterCapability[],
  seed?: ConfirmedPrintSettings | null
): DocumentPrintDraft {
  const firstPrinter = printers[0];
  return {
    paperSize: seed?.paperSize || firstPrinter?.paperSizes[0]?.value || "",
    colorMode: seed?.colorMode ?? firstPrinter?.colorModes[0] ?? "bw",
    sides: seed?.sides ?? firstPrinter?.sidesOptions[0] ?? "single",
    orientation:
      seed?.orientation ?? firstPrinter?.orientations[0] ?? "portrait",
    pageSelectionMode: seed?.pageSelectionMode ?? "all",
    customPageRange: seed?.customPageRange ?? "",
    copiesInput: seed ? String(seed.copies) : "1",
    specialInstructions: seed?.specialInstructions ?? "",
  };
}

export function clampDraftToPrinters(
  draft: DocumentPrintDraft,
  printers: EnabledPrinterCapability[]
): DocumentPrintDraft {
  if (printers.length === 0) return draft;

  const allPaperSizes = printers.flatMap((p) => p.paperSizes);
  const nextPaperSize = allPaperSizes.some((s) => s.value === draft.paperSize)
    ? draft.paperSize
    : (allPaperSizes[0]?.value ?? "");

  const printersForPaper = printers.filter((p) =>
    p.paperSizes.some((s) => s.value === nextPaperSize)
  );
  const validColors = Array.from(
    new Set(printersForPaper.flatMap((p) => p.colorModes))
  );
  const nextColor = validColors.includes(draft.colorMode)
    ? draft.colorMode
    : (validColors[0] ?? draft.colorMode);

  const printersForColor = printersForPaper.filter((p) =>
    p.colorModes.includes(nextColor)
  );
  const validSides = Array.from(
    new Set(printersForColor.flatMap((p) => p.sidesOptions))
  );
  const nextSides = validSides.includes(draft.sides)
    ? draft.sides
    : (validSides[0] ?? draft.sides);

  const printersForSides = printersForColor.filter((p) =>
    p.sidesOptions.includes(nextSides)
  );
  const validOrientations = Array.from(
    new Set(printersForSides.flatMap((p) => p.orientations))
  );
  const nextOrientation = validOrientations.includes(draft.orientation)
    ? draft.orientation
    : (validOrientations[0] ?? draft.orientation);

  if (
    nextPaperSize === draft.paperSize &&
    nextColor === draft.colorMode &&
    nextSides === draft.sides &&
    nextOrientation === draft.orientation
  ) {
    return draft;
  }

  return {
    ...draft,
    paperSize: nextPaperSize,
    colorMode: nextColor,
    sides: nextSides,
    orientation: nextOrientation,
  };
}

export function applyDraftToAllDocuments(
  documentIds: string[],
  sourceDraft: DocumentPrintDraft
): Record<string, DocumentPrintDraft> {
  const nextMap: Record<string, DocumentPrintDraft> = {};
  for (const id of documentIds) {
    nextMap[id] = { ...sourceDraft };
  }
  return nextMap;
}

export function validateDocumentDraft(params: {
  draft: DocumentPrintDraft;
  pageCount: number | null;
  printers: EnabledPrinterCapability[];
}): {
  availability: OptionAvailability;
  pageRangeValidation: { valid: true } | { valid: false; error: string };
  copiesValidation: { valid: true; value: number } | { valid: false; error: string };
  confirmedSettings: ConfirmedPrintSettings | null;
  isValid: boolean;
} {
  const { draft, pageCount, printers } = params;
  const availability = derivePrintOptionAvailability(printers, draft);

  const pageRangeValidation:
    | { valid: true }
    | { valid: false; error: string } =
    draft.pageSelectionMode === "all"
      ? { valid: true }
      : validateCustomPageRange(draft.customPageRange, pageCount);

  const copiesValidation = validateCopiesInput(draft.copiesInput);

  const isValid =
    Boolean(draft.paperSize) &&
    availability.matchingPrinters.length > 0 &&
    pageCount !== null &&
    pageCount >= 1 &&
    pageRangeValidation.valid &&
    copiesValidation.valid;

  const trimmedInstructions = draft.specialInstructions.trim();

  const confirmedSettings: ConfirmedPrintSettings | null =
    isValid && copiesValidation.valid
      ? {
          paperSize: draft.paperSize,
          colorMode: draft.colorMode,
          sides: draft.sides,
          orientation: draft.orientation,
          pageSelectionMode: draft.pageSelectionMode,
          customPageRange:
            draft.pageSelectionMode === "custom"
              ? draft.customPageRange.trim()
              : undefined,
          copies: copiesValidation.value,
          specialInstructions: trimmedInstructions || undefined,
        }
      : null;

  return {
    availability,
    pageRangeValidation,
    copiesValidation,
    confirmedSettings,
    isValid,
  };
}

export function formatPageRangeSummary(
  mode: PageSelectionMode,
  customRange: string,
  pageCount: number | null
): string {
  if (mode === "custom" && customRange.trim()) {
    return customRange.trim();
  }
  return pageCount !== null ? `All (${pageCount})` : "All pages";
}
