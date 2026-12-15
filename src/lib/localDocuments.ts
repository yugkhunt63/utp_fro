import type { LocalSelectedDocument, UploadPreviewKind } from "@/types";

export const CUSTOMER_DOCUMENT_ACCEPT =
  ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png";

interface FileValidationResult {
  valid: boolean;
  fileTypeLabel: string;
  previewKind: UploadPreviewKind | null;
  error: string | null;
}

function getExtension(fileName: string): string {
  const parts = fileName.trim().toLowerCase().split(".");
  return parts.length > 1 ? parts[parts.length - 1] ?? "" : "";
}

/**
 * Validates one locally selected customer document against PDF, JPG, and PNG policy.
 */
export function validateCustomerFile(file: File): FileValidationResult {
  const ext = getExtension(file.name);
  const mime = file.type.trim().toLowerCase();

  const isPdf = mime === "application/pdf" || ext === "pdf";
  const isJpg = mime === "image/jpeg" || ext === "jpg" || ext === "jpeg";
  const isPng = mime === "image/png" || ext === "png";

  let fileTypeLabel = "Unsupported";
  let previewKind: UploadPreviewKind | null = null;

  if (isPdf) {
    fileTypeLabel = "PDF";
    previewKind = "pdf";
  } else if (isJpg) {
    fileTypeLabel = "JPG";
    previewKind = "image";
  } else if (isPng) {
    fileTypeLabel = "PNG";
    previewKind = "image";
  } else if (ext) {
    fileTypeLabel = ext.toUpperCase();
  }

  if (file.size <= 0) {
    return {
      valid: false,
      fileTypeLabel,
      previewKind,
      error: "This file is empty (0 bytes). Select a valid document.",
    };
  }

  if (!isPdf && !isJpg && !isPng) {
    return {
      valid: false,
      fileTypeLabel,
      previewKind: null,
      error: "Unsupported file type. Select a PDF, JPG, or PNG file.",
    };
  }

  return {
    valid: true,
    fileTypeLabel,
    previewKind,
    error: null,
  };
}

/**
 * Inspects actual local file bytes to determine page count when available:
 * - Images always report 1 page.
 * - PDFs inspect standard /Pages /Count or /Type /Page markers; returns null when compressed/unknown.
 */
export async function inspectLocalFilePageCount(
  file: File,
  previewKind: UploadPreviewKind | null
): Promise<number | null> {
  if (!previewKind) return null;
  if (previewKind === "image") return 1;

  try {
    const buffer = await file.arrayBuffer();
    const decoder = new TextDecoder("latin1");
    const text = decoder.decode(buffer);

    const leafMatches = text.match(/\/Type\s*\/Page\b(?!s)/g);
    if (leafMatches && leafMatches.length > 0) {
      return leafMatches.length;
    }

    const pagesCountMatch = /\/Type\s*\/Pages\b[\s\S]{0,200}?\/Count\s+(\d+)/.exec(
      text
    );
    if (pagesCountMatch?.[1]) {
      const parsed = Number.parseInt(pagesCountMatch[1], 10);
      if (Number.isFinite(parsed) && parsed > 0) {
        return parsed;
      }
    }

    return null;
  } catch {
    return null;
  }
}

function createDocumentId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `doc-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Builds a LocalSelectedDocument with validation result, object URL for local preview,
 * and inspected page count without fabricating server data.
 */
export async function createLocalSelectedDocument(
  file: File
): Promise<LocalSelectedDocument> {
  const validation = validateCustomerFile(file);
  const previewUrl =
    validation.valid &&
    validation.previewKind &&
    typeof URL !== "undefined" &&
    typeof URL.createObjectURL === "function"
      ? URL.createObjectURL(file)
      : null;

  const pageCount = validation.valid
    ? await inspectLocalFilePageCount(file, validation.previewKind)
    : null;

  return {
    id: createDocumentId(),
    file,
    name: file.name,
    size: file.size,
    mimeType: file.type,
    fileTypeLabel: validation.fileTypeLabel,
    previewUrl,
    previewKind: validation.previewKind,
    pageCount,
    validationError: validation.error,
    uploadStatus: "pending",
    uploadError: null,
  };
}

/**
 * Safely releases a browser object URL created for local preview.
 */
export function revokeLocalDocumentUrl(previewUrl: string | null): void {
  if (
    previewUrl &&
    typeof URL !== "undefined" &&
    typeof URL.revokeObjectURL === "function"
  ) {
    try {
      URL.revokeObjectURL(previewUrl);
    } catch {
      // Ignore cleanup errors.
    }
  }
}
