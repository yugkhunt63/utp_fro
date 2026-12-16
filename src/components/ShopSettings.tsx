"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  clearDevPreviewSession,
  fetchPricingConfig,
  fetchShopPrinters,
  fetchShopQrDetails,
  getDevMockDashboardDataset,
  isDevPreviewSessionActive,
  isDevUiPreviewAllowed,
  savePagePrice,
  updatePrinterEnabled,
} from "@/lib/shopkeeperApi";
import type {
  FetchPrintersResult,
  FetchPricingResult,
  FetchQrResult,
  PricingConfigData,
  PricingRule,
  SavePricePayload,
  SavePriceResult,
  ShopPrinterSettings,
  ShopQrData,
  UpdatePrinterEnabledResult,
} from "@/types";
import { AdminShell } from "./AdminShell";
import { PriceEditor } from "./PriceEditor";
import { PrinterList } from "./PrinterList";
import { QrCodeCard } from "./QrCodeCard";
import styles from "./ShopSettings.module.css";

export interface ShopSettingsProps {
  loadPricing?: () => Promise<FetchPricingResult>;
  onSavePrice?: (payload: SavePricePayload) => Promise<SavePriceResult>;
  loadPrinters?: () => Promise<FetchPrintersResult>;
  onTogglePrinter?: (
    printerId: string,
    enabled: boolean
  ) => Promise<UpdatePrinterEnabledResult>;
  loadQr?: () => Promise<FetchQrResult>;
}

function mergePricingRule(
  rules: PricingRule[],
  savedRule: PricingRule
): PricingRule[] {
  const index = rules.findIndex(
    (rule) =>
      rule.paperSize === savedRule.paperSize &&
      rule.colorMode === savedRule.colorMode &&
      rule.sides === savedRule.sides
  );
  if (index === -1) {
    return [...rules, savedRule];
  }
  return rules.map((rule, i) => (i === index ? savedRule : rule));
}

export function ShopSettings({
  loadPricing = fetchPricingConfig,
  onSavePrice = savePagePrice,
  loadPrinters = fetchShopPrinters,
  onTogglePrinter = updatePrinterEnabled,
  loadQr = fetchShopQrDetails,
}: ShopSettingsProps) {
  const router = useRouter();
  const mountedRef = useRef(true);

  const [pricingLoading, setPricingLoading] = useState(true);
  const [pricingError, setPricingError] = useState<string | null>(null);
  const [pricingConfig, setPricingConfig] = useState<PricingConfigData | null>(
    null
  );

  const [printersLoading, setPrintersLoading] = useState(true);
  const [printersError, setPrintersError] = useState<string | null>(null);
  const [printers, setPrinters] = useState<ShopPrinterSettings[]>([]);
  const [printersShopName, setPrintersShopName] = useState<string | undefined>(
    undefined
  );

  const [qrLoading, setQrLoading] = useState(true);
  const [qrError, setQrError] = useState<string | null>(null);
  const [qrData, setQrData] = useState<ShopQrData | null>(null);
  const [devPreviewActive, setDevPreviewActive] = useState(false);

  const redirectToLogin = useCallback(() => {
    router.replace("/shopkeeper/login?next=/shopkeeper/settings");
  }, [router]);

  const fetchPricing = useCallback(async () => {
    setPricingLoading(true);
    setPricingError(null);

    try {
      const result = await loadPricing();
      if (!mountedRef.current) return;

      if (result.status === "unauthorized") {
        redirectToLogin();
        return;
      }

      if (result.status === "success") {
        setPricingConfig(result.data);
      } else {
        setPricingError(result.message);
      }
    } catch {
      if (mountedRef.current) {
        setPricingError("Unable to load pricing settings. Please try again.");
      }
    } finally {
      if (mountedRef.current) {
        setPricingLoading(false);
      }
    }
  }, [loadPricing, redirectToLogin]);

  const fetchPrinters = useCallback(async () => {
    setPrintersLoading(true);
    setPrintersError(null);

    try {
      const result = await loadPrinters();
      if (!mountedRef.current) return;

      if (result.status === "unauthorized") {
        redirectToLogin();
        return;
      }

      if (result.status === "success") {
        setPrinters(result.printers);
        setPrintersShopName(result.shopName);
      } else {
        setPrintersError(result.message);
      }
    } catch {
      if (mountedRef.current) {
        setPrintersError("Unable to load printers. Please try again.");
      }
    } finally {
      if (mountedRef.current) {
        setPrintersLoading(false);
      }
    }
  }, [loadPrinters, redirectToLogin]);

  const fetchQr = useCallback(async () => {
    setQrLoading(true);
    setQrError(null);

    try {
      const result = await loadQr();
      if (!mountedRef.current) return;

      if (result.status === "unauthorized") {
        redirectToLogin();
        return;
      }

      if (result.status === "success") {
        setQrData(result.data);
      } else {
        setQrError(result.message);
      }
    } catch {
      if (mountedRef.current) {
        setQrError("Unable to load shop QR code. Please try again.");
      }
    } finally {
      if (mountedRef.current) {
        setQrLoading(false);
      }
    }
  }, [loadQr, redirectToLogin]);

  const handleDevLogout = useCallback(() => {
    clearDevPreviewSession();
    setDevPreviewActive(false);
    router.push("/shopkeeper/login");
  }, [router]);

  useEffect(() => {
    mountedRef.current = true;
    const urlPreview =
      isDevUiPreviewAllowed() &&
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("devPreview") === "1";

    if (isDevPreviewSessionActive() || urlPreview) {
      const dataset = getDevMockDashboardDataset();
      setDevPreviewActive(true);
      if (dataset) {
        setPricingConfig(dataset.pricingConfig);
        setPrinters(dataset.printers);
        setPrintersShopName(dataset.profile.shopName);
        setQrData(dataset.qrData);
      }
      setPricingLoading(false);
      setPrintersLoading(false);
      setQrLoading(false);
      return () => {
        mountedRef.current = false;
      };
    }

    void fetchPricing();
    void fetchPrinters();
    void fetchQr();

    return () => {
      mountedRef.current = false;
    };
  }, [fetchPricing, fetchPrinters, fetchQr]);

  const handleSavePrice = async (
    payload: SavePricePayload
  ): Promise<SavePriceResult> => {
    const result = await onSavePrice(payload);
    if (!mountedRef.current) return result;
    if (result.status === "unauthorized") {
      redirectToLogin();
    }
    return result;
  };

  const handleRuleSaved = (rule: PricingRule) => {
    setPricingConfig((prev) =>
      prev ? { ...prev, rules: mergePricingRule(prev.rules, rule) } : prev
    );
  };

  const handleTogglePrinter = async (
    printerId: string,
    nextEnabled: boolean
  ): Promise<UpdatePrinterEnabledResult> => {
    const result = await onTogglePrinter(printerId, nextEnabled);
    if (!mountedRef.current) return result;

    if (result.status === "unauthorized") {
      redirectToLogin();
      return result;
    }

    if (result.status === "success") {
      setPrinters((prev) =>
        prev.map((printer) =>
          printer.id === result.printer.id ? result.printer : printer
        )
      );
    }

    return result;
  };

  const shopName =
    qrData?.shopName?.trim() ||
    pricingConfig?.shopName?.trim() ||
    printersShopName?.trim() ||
    undefined;

  return (
    <AdminShell
      shopName={shopName}
      currentPath="/shopkeeper/settings"
      devPreviewActive={devPreviewActive}
      onLogout={devPreviewActive ? handleDevLogout : undefined}
    >
      <div className={styles.page}>
        <h1 className={styles.heading}>Shop settings</h1>

        <div className={styles.grid}>
          <PriceEditor
            loading={pricingLoading}
            error={pricingError}
            config={pricingConfig}
            onRetryLoad={() => void fetchPricing()}
            onSavePrice={handleSavePrice}
            onRuleSaved={handleRuleSaved}
          />

          <QrCodeCard
            loading={qrLoading}
            error={qrError}
            qrData={qrData}
            onRetryLoad={() => void fetchQr()}
          />

          <div className={styles.fullSpan}>
            <PrinterList
              loading={printersLoading}
              error={printersError}
              printers={printers}
              onRetryLoad={() => void fetchPrinters()}
              onTogglePrinter={handleTogglePrinter}
            />
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
