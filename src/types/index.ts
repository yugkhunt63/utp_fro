export type ButtonType = "button" | "submit" | "reset";

export type ButtonVariant = "primary" | "secondary";

export type TextFieldType = "text" | "email" | "password";

export type StatusBadgeVariant =
  | "neutral"
  | "info"
  | "success"
  | "warning"
  | "danger";

export interface LoginCredentials {
  email: string;
  password: string;
}

export type LoginResult =
  | { status: "success" }
  | { status: "invalid_credentials"; message: string }
  | { status: "unavailable"; message: string };

export interface RegisterShopPayload {
  shopName: string;
  shopAddress: string;
  email: string;
  password: string;
}

export type RegisterShopResult =
  | { status: "success"; requiresLogin?: boolean }
  | { status: "email_exists"; message: string }
  | { status: "unavailable"; message: string };

export type ForgotPasswordResult =
  | { status: "success"; message: string }
  | { status: "unavailable"; message: string };

export type PrintColorMode = "color" | "bw";

export type OrderLifecycleStatus =
  | "queued"
  | "accepted"
  | "printing"
  | "printed"
  | "failed"
  | "cancelled"
  | "collected";

export type OrderPaymentStatus =
  | "paid"
  | "cash_pending"
  | "pending"
  | "failed"
  | "refunded";

export interface ShopPrinter {
  id: string;
  name: string;
  enabled: boolean;
  supportsColor: boolean;
  supportsBw: boolean;
}

export interface ShopOrder {
  id: string;
  token: string;
  customerName?: string | null;
  fileType: string;
  fileName?: string | null;
  printType: PrintColorMode;
  printTypeLabel?: string;
  paperSize?: string | null;
  sides?: PrintSidesMode | null;
  orientation?: PrintOrientation | null;
  copies?: number | null;
  selectedPages: string;
  formattedTotal?: string | null;
  totalAmount?: number | null;
  paymentMethod?: "online" | "cash" | "upi" | null;
  paymentMethodLabel?: string | null;
  orderStatus: OrderLifecycleStatus;
  orderStatusLabel: string;
  paymentStatus: OrderPaymentStatus;
  paymentStatusLabel: string;
  cashDue: boolean;
  cashDueAmount?: string | null;
  canPrint: boolean;
  canRetryPrint: boolean;
  canCancel: boolean;
  canCollect: boolean;
  printerName?: string | null;
  createdAt?: string | null;
  completedAt?: string | null;
  previewUrl?: string | null;
  previewKind?: UploadPreviewKind | null;
  previewStatus?: UploadPreviewStatus | null;
}

export interface OrdersSummary {
  queued: number;
  printing: number;
  printed: number;
  cashDue: number;
}

export interface OrdersDashboardData {
  shopName?: string;
  orders: ShopOrder[];
  printers: ShopPrinter[];
  summary?: OrdersSummary;
}

export type FetchOrdersResult =
  | { status: "success"; data: OrdersDashboardData }
  | { status: "unauthorized" }
  | { status: "unavailable"; message: string };

export interface CollectOrderPayload {
  pickupCode: string;
  cashConfirmed: boolean;
}

export type OrderActionResult =
  | { status: "success"; order?: ShopOrder; message?: string }
  | { status: "already_printing"; message: string }
  | { status: "invalid_code"; message: string }
  | { status: "rejected"; message: string }
  | { status: "unauthorized" }
  | { status: "unavailable"; message: string };

export type PrintSidesMode = "single" | "double";

export interface CurrencyConfig {
  code: string;
  symbol?: string;
  decimalPlaces: number;
}

export interface PrintOption<T extends string = string> {
  value: T;
  label: string;
}

export interface PricingRule {
  paperSize: string;
  colorMode: PrintColorMode;
  sides: PrintSidesMode;
  pricePerPage: number | null;
}

export interface PricingValidationRules {
  minPrice: number;
  maxPrice?: number;
}

export interface PricingConfigData {
  shopName?: string;
  currency: CurrencyConfig;
  paperSizes: PrintOption[];
  colorModes: PrintOption<PrintColorMode>[];
  sidesOptions: PrintOption<PrintSidesMode>[];
  rules: PricingRule[];
  validation: PricingValidationRules;
}

export type FetchPricingResult =
  | { status: "success"; data: PricingConfigData }
  | { status: "unauthorized" }
  | { status: "unavailable"; message: string };

export interface SavePricePayload {
  paperSize: string;
  colorMode: PrintColorMode;
  sides: PrintSidesMode;
  pricePerPage: number;
}

export type SavePriceResult =
  | { status: "success"; rule: PricingRule; message?: string }
  | { status: "rejected"; message: string }
  | { status: "unauthorized" }
  | { status: "unavailable"; message: string };

export interface ShopPrinterSettings {
  id: string;
  name: string;
  connectionType: string;
  supportsColor: boolean;
  supportsBw: boolean;
  supportsDuplex: boolean;
  supportedPaperSizes: string[];
  connectionStatus: string;
  connectionStatusVariant?: StatusBadgeVariant;
  enabled: boolean;
}

export type FetchPrintersResult =
  | { status: "success"; shopName?: string; printers: ShopPrinterSettings[] }
  | { status: "unauthorized" }
  | { status: "unavailable"; message: string };

export type UpdatePrinterEnabledResult =
  | { status: "success"; printer: ShopPrinterSettings; message?: string }
  | { status: "rejected"; message: string }
  | { status: "unauthorized" }
  | { status: "unavailable"; message: string };

export interface ShopQrData {
  shopName?: string;
  shopSlug?: string;
  customerUploadUrl?: string;
  qrImageUrl?: string;
}

export type FetchQrResult =
  | { status: "success"; data: ShopQrData }
  | { status: "unauthorized" }
  | { status: "unavailable"; message: string };

export interface PublicShopInfo {
  slug: string;
  name: string;
  address?: string;
}

export interface PublicShopDirectoryItem {
  id?: string;
  slug: string;
  name: string;
  address?: string | null;
  availabilityLabel?: string | null;
  isAvailable?: boolean | null;
  supportedServices?: string[];
}

export type FetchPublicShopsResult =
  | { status: "success"; shops: PublicShopDirectoryItem[] }
  | { status: "unavailable"; message: string };

export type FetchPublicShopResult =
  | { status: "success"; shop: PublicShopInfo }
  | { status: "not_found"; message: string }
  | { status: "unavailable"; message: string };

export type ValidateShopCodeResult =
  | { status: "valid"; shop: PublicShopInfo }
  | { status: "invalid"; message: string }
  | { status: "unavailable"; message: string };

export type UploadProgressPhase =
  | "idle"
  | "uploading"
  | "waiting_confirmation"
  | "confirmed"
  | "error";

export interface UploadProgressState {
  phase: UploadProgressPhase;
  loadedBytes: number;
  totalBytes: number | null;
  percent: number | null;
}

export interface ConfirmedUploadReference {
  uploadId: string;
  shopSlug: string;
  fileName: string;
  fileType?: string;
  pageCount?: number;
  previewAccessToken?: string;
}

export interface UploadDocumentPayload {
  shopSlug: string;
  file: File;
  customerName?: string;
  onProgress?: (progress: UploadProgressState) => void;
}

export type UploadDocumentResult =
  | { status: "confirmed"; upload: ConfirmedUploadReference }
  | { status: "rejected"; message: string }
  | { status: "unavailable"; message: string };

export interface StoredActiveOrder {
  shopSlug: string;
  orderCode: string;
}

export type PrintOrientation = "portrait" | "landscape";

export type PageSelectionMode = "all" | "custom";

export type UploadPreviewStatus = "processing" | "ready" | "failed";

export type UploadPreviewKind = "image" | "pdf";

export interface UploadPreviewData {
  uploadId: string;
  fileName: string;
  status: UploadPreviewStatus;
  pageCount: number | null;
  previewUrl?: string;
  previewKind?: UploadPreviewKind;
  statusMessage?: string;
}

export type FetchUploadPreviewResult =
  | { status: "success"; preview: UploadPreviewData }
  | { status: "unavailable"; message: string };

export interface EnabledPrinterCapability {
  id: string;
  name: string;
  paperSizes: PrintOption[];
  colorModes: PrintColorMode[];
  sidesOptions: PrintSidesMode[];
  orientations: PrintOrientation[];
}

export type FetchShopCapabilitiesResult =
  | { status: "success"; printers: EnabledPrinterCapability[] }
  | { status: "unavailable"; message: string };

export interface ConfirmedPrintSettings {
  paperSize: string;
  colorMode: PrintColorMode;
  sides: PrintSidesMode;
  orientation: PrintOrientation;
  pageSelectionMode: PageSelectionMode;
  customPageRange?: string;
  copies: number;
  specialInstructions?: string;
}

export interface DocumentPrintDraft {
  paperSize: string;
  colorMode: PrintColorMode;
  sides: PrintSidesMode;
  orientation: PrintOrientation;
  pageSelectionMode: PageSelectionMode;
  customPageRange: string;
  copiesInput: string;
  specialInstructions: string;
}

export interface PrintQuoteRequest {
  shopSlug: string;
  uploadId: string;
  settings: ConfirmedPrintSettings;
}

export interface PrintQuoteData {
  quoteReference?: string;
  totalAmount: number;
  currencyCode: string;
  currencySymbol?: string;
  formattedTotal: string;
  pageCountToPrint?: number;
}

export type FetchPrintQuoteResult =
  | { status: "success"; quote: PrintQuoteData }
  | { status: "rejected"; message: string }
  | { status: "unavailable"; message: string };

export interface OrderDocumentSummaryItem {
  documentId: string;
  uploadId: string;
  fileName: string;
  fileSize: number;
  pageCount: number | null;
  settings: ConfirmedPrintSettings;
  quote: PrintQuoteData | null;
}

export interface ConfirmedPrintCheckoutState {
  shopSlug: string;
  shopName?: string;
  shopAddress?: string;
  upload: ConfirmedUploadReference;
  settings: ConfirmedPrintSettings;
  quote: PrintQuoteData | null;
  customerName?: string;
  documentItems?: OrderDocumentSummaryItem[];
}

export type PaymentMethod = "online" | "cash";

export type CustomerOrderPaymentState =
  | "paid"
  | "cash_pending"
  | "pending"
  | "failed"
  | "cancelled";

export interface CreatedOrderInfo {
  orderCode: string;
  shopSlug: string;
  paymentMethod: PaymentMethod;
  paymentStatus: CustomerOrderPaymentState;
  paymentStatusLabel: string;
  checkoutUrl?: string;
  pickupCode?: string;
  token?: string;
  shopName?: string;
  shopAddress?: string | null;
  customerName?: string | null;
  totalAmount?: number;
  currencyCode?: string;
  formattedTotal?: string;
  transactionReference?: string | null;
  orderStatus?: OrderLifecycleStatus;
  orderStatusLabel?: string;
  createdAt?: string;
}

export interface OrderConfirmationDocumentItem {
  documentId?: string;
  fileName: string;
  fileSize?: number;
  pageCount?: number | null;
  selectedPagesSummary?: string;
  paperSize: string;
  colorMode: PrintColorMode;
  sides: PrintSidesMode;
  orientation: PrintOrientation;
  copies: number;
  specialInstructions?: string;
  formattedItemTotal?: string;
}

export interface CustomerOrderConfirmation {
  orderCode: string;
  token: string;
  pickupCode?: string | null;
  shopSlug?: string;
  shopName: string;
  shopAddress?: string | null;
  customerName?: string | null;
  documents: OrderConfirmationDocumentItem[];
  formattedTotal: string;
  totalAmount?: number;
  currencyCode?: string;
  paymentMethod: PaymentMethod;
  paymentMethodLabel: string;
  paymentStatus: OrderPaymentStatus;
  paymentStatusLabel: string;
  transactionReference?: string | null;
  orderStatus: OrderLifecycleStatus;
  orderStatusLabel: string;
  statusMessage?: string | null;
  createdAt?: string;
}

export type FetchCustomerOrderConfirmationResult =
  | { status: "success"; confirmation: CustomerOrderConfirmation }
  | { status: "not_found"; message: string }
  | { status: "invalid"; message: string }
  | { status: "unavailable"; message: string };

export interface OrderSubmissionItemPayload {
  uploadId: string;
  fileName: string;
  settings: ConfirmedPrintSettings;
  quoteReference?: string;
  expectedTotalAmount?: number;
}

export interface CreateOrderPayload {
  shopSlug: string;
  uploadId: string;
  customerName?: string;
  settings: ConfirmedPrintSettings;
  items?: OrderSubmissionItemPayload[];
  quoteReference?: string;
  expectedTotalAmount: number;
  currencyCode: string;
  paymentMethod: PaymentMethod;
  idempotencyKey: string;
}

export type CreateOrderResult =
  | { status: "created"; order: CreatedOrderInfo }
  | { status: "checkout_required"; order: CreatedOrderInfo; checkoutUrl: string }
  | { status: "quote_changed"; updatedQuote: PrintQuoteData; message: string }
  | { status: "timed_out"; message: string }
  | { status: "rejected"; message: string }
  | { status: "unavailable"; message: string };

export type ReconcileOrderResult =
  | { status: "found"; order: CreatedOrderInfo }
  | { status: "pending"; message: string }
  | { status: "not_found" }
  | { status: "unavailable"; message: string };

export type OrderPaymentStatusResult =
  | {
      status: "success";
      order: CreatedOrderInfo;
    }
  | { status: "unavailable"; message: string };

export type RetryPaymentResult =
  | {
      status: "checkout_required";
      order: CreatedOrderInfo;
      checkoutUrl: string;
    }
  | { status: "already_paid"; order: CreatedOrderInfo }
  | { status: "rejected"; message: string }
  | { status: "unavailable"; message: string };

export interface PendingOnlineCheckout {
  shopSlug: string;
  orderCode: string;
  paymentStatusLabel?: string;
}

export interface CustomerOrderDetails {
  orderCode: string;
  shopSlug?: string;
  shopName: string;
  token: string;
  selectedPages: string;
  copies: number;
  orderStatus: OrderLifecycleStatus;
  orderStatusLabel: string;
  statusMessage?: string | null;
  paymentStatus: OrderPaymentStatus;
  paymentStatusLabel: string;
  balanceDue?: boolean;
  balanceDueFormatted?: string | null;
}

export type FetchCustomerOrderResult =
  | { status: "success"; order: CustomerOrderDetails }
  | { status: "not_found"; message: string }
  | { status: "unavailable"; message: string };

export type DashboardSectionId =
  | "overview"
  | "queue"
  | "payments"
  | "history"
  | "qr"
  | "pricing"
  | "printers"
  | "profile";

export interface DashboardOverviewMetrics {
  todaysOrders: number;
  pendingOrders: number;
  printingOrders: number;
  readyForCollection: number;
  completedOrders: number;
  todaysRevenueFormatted: string;
  unpaidAmountFormatted: string;
}

export interface WeeklyOrderPoint {
  day: string;
  orders: number;
  completed: number;
}

export interface RevenueOverviewPoint {
  day: string;
  paid: number;
  unpaid: number;
}

export interface DashboardNotificationItem {
  id: string;
  title: string;
  message: string;
  timeLabel: string;
  tone: StatusBadgeVariant;
  unread?: boolean;
}

export interface ShopAvailabilityState {
  isAvailable: boolean;
  label: string;
  detail?: string;
}

export interface DashboardOverviewData {
  metrics: DashboardOverviewMetrics;
  weeklyOrders: WeeklyOrderPoint[];
  revenueSeries: RevenueOverviewPoint[];
  notifications: DashboardNotificationItem[];
  availability: ShopAvailabilityState;
  currencyCode?: string;
  currencySymbol?: string;
}

export type FetchDashboardOverviewResult =
  | { status: "success"; data: DashboardOverviewData }
  | { status: "unauthorized" }
  | { status: "unavailable"; message: string };

export interface ShopProfileData {
  shopName: string;
  shopAddress?: string | null;
  email?: string | null;
  shopSlug?: string | null;
  customerUploadUrl?: string | null;
  currencyCode?: string | null;
}

export type FetchShopProfileResult =
  | { status: "success"; profile: ShopProfileData }
  | { status: "unauthorized" }
  | { status: "unavailable"; message: string };

export type FetchOrderPreviewResult =
  | {
      status: "success";
      previewUrl: string | null;
      previewKind: UploadPreviewKind | null;
      previewStatus: UploadPreviewStatus;
    }
  | { status: "unauthorized" }
  | { status: "unavailable"; message: string };

export type LogoutResult =
  | { status: "success" }
  | { status: "unavailable"; message: string };

export type LocalDocumentUploadStatus =
  | "pending"
  | "uploading"
  | "confirmed"
  | "error";

export interface LocalSelectedDocument {
  id: string;
  file: File;
  name: string;
  size: number;
  mimeType: string;
  fileTypeLabel: string;
  previewUrl: string | null;
  previewKind: UploadPreviewKind | null;
  pageCount: number | null;
  validationError: string | null;
  uploadStatus: LocalDocumentUploadStatus;
  uploadError?: string | null;
  uploadedReference?: ConfirmedUploadReference;
}

export interface BatchUploadProgress {
  activeIndex: number;
  totalFiles: number;
  activeFileName: string;
  activeProgress: UploadProgressState;
}

export type BatchUploadResult =
  | { status: "confirmed"; uploads: ConfirmedUploadReference[] }
  | {
      status: "rejected";
      message: string;
      failedDocumentId: string;
      confirmedUploads: ConfirmedUploadReference[];
    }
  | {
      status: "unavailable";
      message: string;
      failedDocumentId: string;
      confirmedUploads: ConfirmedUploadReference[];
    };
