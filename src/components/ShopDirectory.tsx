"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, QrCode, RotateCcw, Search, Store } from "lucide-react";
import { fetchPublicShops } from "@/lib/customerApi";
import type { FetchPublicShopsResult, PublicShopDirectoryItem } from "@/types";
import { AppHeader } from "./AppHeader";
import { Button } from "./Button";
import { Card } from "./Card";
import { QrScannerModal } from "./QrScannerModal";
import { ShopCard } from "./ShopCard";
import { TextField } from "./TextField";
import styles from "./ShopDirectory.module.css";

export interface ShopDirectoryProps {
  loadShops?: () => Promise<FetchPublicShopsResult>;
}

export function ShopDirectory({
  loadShops = fetchPublicShops,
}: ShopDirectoryProps) {
  const mountedRef = useRef(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [shops, setShops] = useState<PublicShopDirectoryItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [scannerOpen, setScannerOpen] = useState(false);

  const loadDirectory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await loadShops();
      if (!mountedRef.current) return;
      if (result.status === "success") {
        setShops(result.shops);
      } else {
        setShops([]);
        setError(result.message);
      }
    } catch {
      if (mountedRef.current) {
        setShops([]);
        setError("Unable to load printing shops right now. Please try again.");
      }
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }, [loadShops]);

  useEffect(() => {
    mountedRef.current = true;
    void loadDirectory();
    return () => {
      mountedRef.current = false;
    };
  }, [loadDirectory]);

  const filteredShops = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return shops;
    return shops.filter((shop) => {
      const nameMatch = shop.name.toLowerCase().includes(q);
      const addressMatch = shop.address?.toLowerCase().includes(q) ?? false;
      const serviceMatch =
        shop.supportedServices?.some((s) => s.toLowerCase().includes(q)) ??
        false;
      return nameMatch || addressMatch || serviceMatch;
    });
  }, [searchQuery, shops]);

  const hasSearch = searchQuery.trim().length > 0;

  return (
    <>
      <AppHeader wide />
      <main className="utp-main utp-main--wide">
        <div className={styles.container}>
          <div className={styles.topNav}>
            <Link href="/customer" className={styles.backLink}>
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Back to customer home</span>
            </Link>

            <Button
              type="button"
              variant="secondary"
              onClick={() => setScannerOpen(true)}
            >
              <QrCode size={16} aria-hidden="true" />
              Scan QR Code
            </Button>
          </div>

          <Card as="section" aria-labelledby="shop-directory-heading">
            <div className={styles.header}>
              <div className={styles.headingBlock}>
                <span className={styles.badge}>
                  <Store size={14} aria-hidden="true" />
                  <span>No login required</span>
                </span>
                <h1 id="shop-directory-heading" className={styles.heading}>
                  Select a printing shop
                </h1>
                <p className={styles.subtitle}>
                  Choose a registered UTP printing shop to upload your document
                  and view pricing.
                </p>
              </div>
            </div>

            <div className={styles.searchRow}>
              <TextField
                label="Search printing shops"
                type="text"
                name="shopSearch"
                placeholder="Search by shop name, address, or print service"
                startIcon={<Search size={18} />}
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
              {hasSearch && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setSearchQuery("")}
                >
                  Clear search
                </Button>
              )}
            </div>
          </Card>

          {loading && (
            <Card>
              <p className={styles.mutedText}>Loading registered printing shops…</p>
            </Card>
          )}

          {!loading && error && (
            <Card>
              <div className={styles.stateBox}>
                <h2 className={styles.stateTitle}>
                  Printing shop directory unavailable
                </h2>
                <p role="alert" className={styles.errorText}>
                  {error}
                </p>
                <div className={styles.stateActions}>
                  <Button
                    type="button"
                    variant="primary"
                    onClick={() => void loadDirectory()}
                  >
                    <RotateCcw size={16} aria-hidden="true" />
                    Retry
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setScannerOpen(true)}
                  >
                    <QrCode size={16} aria-hidden="true" />
                    Scan shop QR code
                  </Button>
                </div>
              </div>
            </Card>
          )}

          {!loading && !error && shops.length === 0 && (
            <Card>
              <div className={styles.stateBox}>
                <h2 className={styles.stateTitle}>No printing shops listed yet</h2>
                <p className={styles.mutedText}>
                  Registered shops will appear here once available from the
                  backend API. If you are at a shop counter, you can scan its
                  UTP QR code directly.
                </p>
                <Button
                  type="button"
                  variant="primary"
                  onClick={() => setScannerOpen(true)}
                >
                  <QrCode size={16} aria-hidden="true" />
                  Scan shop QR code
                </Button>
              </div>
            </Card>
          )}

          {!loading && !error && shops.length > 0 && filteredShops.length === 0 && (
            <Card>
              <div className={styles.stateBox}>
                <h2 className={styles.stateTitle}>No matching printing shops</h2>
                <p className={styles.mutedText}>
                  No registered printing shops match &ldquo;{searchQuery.trim()}
                  &rdquo;.
                </p>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setSearchQuery("")}
                >
                  Clear search
                </Button>
              </div>
            </Card>
          )}

          {!loading && !error && filteredShops.length > 0 && (
            <div className={styles.grid}>
              {filteredShops.map((shop) => (
                <ShopCard key={shop.id ?? shop.slug} shop={shop} />
              ))}
            </div>
          )}
        </div>
      </main>

      <QrScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
      />
    </>
  );
}
