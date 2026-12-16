"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  FileUp,
  Keyboard,
  Printer,
  QrCode,
  SlidersHorizontal,
  Store,
  Ticket,
} from "lucide-react";
import { AppHeader } from "./AppHeader";
import { Button } from "./Button";
import { Card } from "./Card";
import { QrScannerModal } from "./QrScannerModal";
import { ShopCodeModal } from "./ShopCodeModal";
import styles from "./CustomerHome.module.css";

export function CustomerHome() {
  const [scannerOpen, setScannerOpen] = useState(false);
  const [codeModalOpen, setCodeModalOpen] = useState(false);

  return (
    <>
      <AppHeader homeHref="/customer" />
      <main className="utp-main">
        <div className={styles.container}>
          <section
            aria-labelledby="customer-portal-hero-heading"
            className={styles.heroCard}
          >
            <div className={styles.heroBanner}>
              <span className={styles.heroEyebrow}>
                <Printer size={14} aria-hidden="true" />
                <span>UTP — Upload &amp; Take Print</span>
              </span>
              <h1 id="customer-portal-hero-heading" className={styles.heroTitle}>
                Print documents in minutes — no account required
              </h1>
              <p className={styles.heroSubtitle}>
                Scan a shop QR code, enter a shop code, or pick a printing shop
                to upload files, customize print settings, pay, and collect with
                your counter token.
              </p>
            </div>
          </section>

          <Card as="section" aria-labelledby="customer-hub-heading">
            <div className={styles.cardHeader}>
              <span className={styles.cardBadgeSuccess}>
                <QrCode size={15} aria-hidden="true" />
                <span>Guest access · No login required</span>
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

              <Button
                type="button"
                variant="secondary"
                fullWidth
                className={styles.customerSecondaryButton}
                onClick={() => setCodeModalOpen(true)}
              >
                <Keyboard size={18} aria-hidden="true" />
                <span>Enter Code</span>
              </Button>

              <Link
                href="/customer/shops"
                className={styles.customerSecondaryButton}
              >
                <Store size={18} aria-hidden="true" />
                <span>Select Printing Shop</span>
              </Link>
            </div>
          </Card>

          <Card as="section" aria-labelledby="customer-how-heading">
            <h2 id="customer-how-heading" className={styles.stepsHeading}>
              How ordering works
            </h2>
            <ol className={styles.stepsGrid}>
              <li className={styles.stepCard}>
                <FileUp size={18} className={styles.stepIcon} aria-hidden="true" />
                <div>
                  <p className={styles.stepTitle}>1. Upload</p>
                  <p className={styles.stepHint}>
                    Choose PDF, JPG, or PNG files from phone or computer.
                  </p>
                </div>
              </li>
              <li className={styles.stepCard}>
                <SlidersHorizontal
                  size={18}
                  className={styles.stepIcon}
                  aria-hidden="true"
                />
                <div>
                  <p className={styles.stepTitle}>2. Print Settings</p>
                  <p className={styles.stepHint}>
                    Set colour, paper size, sides, orientation, pages, and copies.
                  </p>
                </div>
              </li>
              <li className={styles.stepCard}>
                <CheckCircle2
                  size={18}
                  className={styles.stepIcon}
                  aria-hidden="true"
                />
                <div>
                  <p className={styles.stepTitle}>3. Confirmation</p>
                  <p className={styles.stepHint}>
                    Review shop pricing and pay online or pay at shop.
                  </p>
                </div>
              </li>
              <li className={styles.stepCard}>
                <Ticket size={18} className={styles.stepIcon} aria-hidden="true" />
                <div>
                  <p className={styles.stepTitle}>4. Token</p>
                  <p className={styles.stepHint}>
                    Collect your print at the counter using your token number.
                  </p>
                </div>
              </li>
            </ol>
          </Card>
        </div>
      </main>

      <QrScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
      />

      <ShopCodeModal
        open={codeModalOpen}
        onClose={() => setCodeModalOpen(false)}
      />
    </>
  );
}
