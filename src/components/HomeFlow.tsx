"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ClipboardList,
  Eye,
  LayoutDashboard,
  LogIn,
  Palette,
  Printer,
  QrCode,
  Search,
  Settings,
  Store,
} from "lucide-react";
import { isDevUiPreviewAllowed } from "@/lib/shopkeeperApi";
import { AppHeader } from "./AppHeader";
import { Button } from "./Button";
import { Card } from "./Card";
import { QrScannerModal } from "./QrScannerModal";
import styles from "./HomeFlow.module.css";

export function HomeFlow() {
  const [scannerOpen, setScannerOpen] = useState(false);

  const devPreviewAllowed = isDevUiPreviewAllowed();

  return (
    <>
      <AppHeader wide />
      <main className="utp-main utp-main--wide">
        <div className={styles.container}>
          {/* Ink-navy modern hero */}
          <section aria-labelledby="utp-home-heading" className={styles.heroCard}>
            <div className={styles.heroBanner}>
              <span className={styles.heroEyebrow}>
                <Printer size={14} aria-hidden="true" />
                <span>UTP — Upload &amp; Take Print</span>
              </span>
              <h1 id="utp-home-heading" className={styles.heroTitle}>
                Fast print-shop counter &amp; QR ordering
              </h1>
              <p className={styles.heroSubtitle}>
                Shopkeepers manage live print queues, pricing, and printers.
                Customers scan a shop QR code to upload, customize, and pay—no
                account needed.
              </p>

              <div className={styles.heroActions}>
                <Link href="/admin/login" className={styles.heroPrimaryLink}>
                  <LogIn size={17} aria-hidden="true" />
                  <span>Shopkeeper login</span>
                </Link>
                <Link href="/admin/register" className={styles.heroLightLink}>
                  <Store size={17} aria-hidden="true" />
                  <span>Register your shop</span>
                </Link>
                {devPreviewAllowed && (
                  <Link
                    href="/admin/dashboard?devPreview=1"
                    className={styles.heroPreviewLink}
                  >
                    <Eye size={17} aria-hidden="true" />
                    <span>Dashboard UI Preview</span>
                  </Link>
                )}
                <Link href="/preview" className={styles.heroGhostLink}>
                  <Palette size={17} aria-hidden="true" />
                  <span>UI Components</span>
                </Link>
              </div>
            </div>
          </section>

          {/* Dual role action grid */}
          <div className={styles.roleGrid}>
            {/* Shopkeeper Console Card */}
            <Card as="section" aria-labelledby="shopkeeper-hub-heading">
              <div className={styles.cardHeader}>
                <span className={styles.cardBadge}>
                  <Store size={15} aria-hidden="true" />
                  <span>Shopkeeper counter</span>
                </span>
                <h2 id="shopkeeper-hub-heading" className={styles.cardTitle}>
                  Manage your print shop
                </h2>
                <p className={styles.cardDescription}>
                  Sign in or register a shop account to manage incoming print
                  jobs, download your QR poster, and configure per-page pricing.
                </p>
              </div>

              <nav aria-label="Shopkeeper pages" className={styles.linkList}>
                <Link href="/admin/register" className={styles.navItem}>
                  <span className={styles.navItemLeft}>
                    <Store size={18} className={styles.navIcon} aria-hidden="true" />
                    <span>
                      <strong className={styles.navLabel}>Register your shop</strong>
                      <span className={styles.navHint}>Create a new shop account</span>
                    </span>
                  </span>
                  <ArrowRight size={16} className={styles.navArrow} aria-hidden="true" />
                </Link>

                <Link href="/admin/login" className={styles.navItem}>
                  <span className={styles.navItemLeft}>
                    <LogIn size={18} className={styles.navIcon} aria-hidden="true" />
                    <span>
                      <strong className={styles.navLabel}>Shopkeeper login</strong>
                      <span className={styles.navHint}>Sign in &amp; open dashboard</span>
                    </span>
                  </span>
                  <ArrowRight size={16} className={styles.navArrow} aria-hidden="true" />
                </Link>

                <Link
                  href={
                    devPreviewAllowed
                      ? "/admin/dashboard?devPreview=1"
                      : "/admin/dashboard"
                  }
                  className={styles.navItem}
                >
                  <span className={styles.navItemLeft}>
                    <LayoutDashboard
                      size={18}
                      className={styles.navIcon}
                      aria-hidden="true"
                    />
                    <span>
                      <strong className={styles.navLabel}>
                        Shopkeeper dashboard
                      </strong>
                      <span className={styles.navHint}>
                        Overview, queue, QR, pricing &amp; history
                      </span>
                    </span>
                  </span>
                  <ArrowRight size={16} className={styles.navArrow} aria-hidden="true" />
                </Link>

                <Link href="/admin/orders" className={styles.navItem}>
                  <span className={styles.navItemLeft}>
                    <ClipboardList
                      size={18}
                      className={styles.navIcon}
                      aria-hidden="true"
                    />
                    <span>
                      <strong className={styles.navLabel}>Live orders queue</strong>
                      <span className={styles.navHint}>
                        Filter tokens, print, cancel &amp; collect
                      </span>
                    </span>
                  </span>
                  <ArrowRight size={16} className={styles.navArrow} aria-hidden="true" />
                </Link>

                <Link href="/admin/settings" className={styles.navItem}>
                  <span className={styles.navItemLeft}>
                    <Settings
                      size={18}
                      className={styles.navIcon}
                      aria-hidden="true"
                    />
                    <span>
                      <strong className={styles.navLabel}>
                        Pricing, printers &amp; QR
                      </strong>
                      <span className={styles.navHint}>
                        Configure rates and printer availability
                      </span>
                    </span>
                  </span>
                  <ArrowRight size={16} className={styles.navArrow} aria-hidden="true" />
                </Link>
              </nav>
            </Card>

            {/* Customer Action Card */}
            <Card as="section" aria-labelledby="customer-hub-heading">
              <div className={styles.cardHeader}>
                <span className={styles.cardBadgeSuccess}>
                  <QrCode size={15} aria-hidden="true" />
                  <span>Quick print · Guest access</span>
                </span>
                <h2 id="customer-hub-heading" className={styles.cardTitle}>
                  Customer — No login required
                </h2>
                <p className={styles.cardDescription}>
                  Upload your document and collect your print.
                </p>
              </div>

              <div className={styles.customerActions}>
                <Button
                  type="button"
                  variant="primary"
                  fullWidth
                  className={styles.customerPrimaryButton}
                  onClick={() => setScannerOpen(true)}
                >
                  <QrCode size={18} aria-hidden="true" />
                  <span>Scan QR Code</span>
                </Button>

                <Link href="/shops" className={styles.customerSecondaryButton}>
                  <Store size={18} aria-hidden="true" />
                  <span>Select Printing Shop</span>
                </Link>

                <Link href="/order" className={styles.customerSecondaryButton}>
                  <Search size={18} aria-hidden="true" />
                  <span>Track My Order</span>
                </Link>
              </div>
            </Card>
          </div>
        </div>
      </main>

      <QrScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
      />
    </>
  );
}
