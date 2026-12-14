"use client";

import Link from "next/link";
import { LogOut, RotateCcw, ShieldCheck, Store } from "lucide-react";
import type { ShopProfileData } from "@/types";
import { Button } from "./Button";
import { Card } from "./Card";
import styles from "./ShopProfileCard.module.css";

export interface ShopProfileCardProps {
  loading: boolean;
  error: string | null;
  profile: ShopProfileData | null;
  devPreviewActive?: boolean;
  isLoggingOut: boolean;
  logoutError: string | null;
  onRetryLoad: () => void;
  onLogout: () => void;
}

export function ShopProfileCard({
  loading,
  error,
  profile,
  devPreviewActive = false,
  isLoggingOut,
  logoutError,
  onRetryLoad,
  onLogout,
}: ShopProfileCardProps) {
  return (
    <div className={styles.stack}>
      <Card as="section" aria-labelledby="shop-profile-heading">
        <div className={styles.header}>
          <div className={styles.titleRow}>
            <Store size={20} className={styles.titleIcon} aria-hidden="true" />
            <h2 id="shop-profile-heading" className={styles.title}>
              Shop profile
            </h2>
          </div>

          <Link href="/admin/settings" className={styles.settingsLink}>
            Open full settings
          </Link>
        </div>

        {loading && <p className={styles.mutedText}>Loading shop profile…</p>}

        {!loading && error && (
          <div className={styles.stateBox}>
            <p role="alert" className={styles.errorText}>
              {error}
            </p>
            <Button type="button" variant="secondary" onClick={onRetryLoad}>
              <RotateCcw size={15} aria-hidden="true" />
              Retry
            </Button>
          </div>
        )}

        {!loading && !error && !profile && (
          <p className={styles.mutedText}>
            Shop profile details will appear here once connected to an
            authenticated shopkeeper session.
          </p>
        )}

        {!loading && !error && profile && (
          <dl className={styles.metaGrid}>
            <div className={styles.metaItem}>
              <dt className={styles.metaLabel}>Shop name</dt>
              <dd className={styles.metaValue}>{profile.shopName}</dd>
            </div>
            <div className={styles.metaItem}>
              <dt className={styles.metaLabel}>Address</dt>
              <dd className={styles.metaValue}>
                {profile.shopAddress?.trim() || "Not provided"}
              </dd>
            </div>
            <div className={styles.metaItem}>
              <dt className={styles.metaLabel}>Owner email</dt>
              <dd className={styles.metaValue}>
                {profile.email?.trim() || "Not provided"}
              </dd>
            </div>
            <div className={styles.metaItem}>
              <dt className={styles.metaLabel}>Shop slug</dt>
              <dd className={styles.metaValue}>
                {profile.shopSlug?.trim() || "Not assigned"}
              </dd>
            </div>
            {profile.currencyCode && (
              <div className={styles.metaItem}>
                <dt className={styles.metaLabel}>Currency</dt>
                <dd className={styles.metaValue}>{profile.currencyCode}</dd>
              </div>
            )}
            {profile.customerUploadUrl && (
              <div className={styles.metaItemFull}>
                <dt className={styles.metaLabel}>Customer upload URL</dt>
                <dd className={styles.metaValue}>{profile.customerUploadUrl}</dd>
              </div>
            )}
          </dl>
        )}
      </Card>

      <Card as="section" aria-labelledby="account-session-heading">
        <div className={styles.titleRow}>
          <ShieldCheck
            size={20}
            className={styles.titleIcon}
            aria-hidden="true"
          />
          <h2 id="account-session-heading" className={styles.title}>
            Account &amp; session
          </h2>
        </div>

        <p className={styles.sessionNote}>
          {devPreviewActive
            ? "Development UI preview is active without an authenticated session. Protected APIs remain restricted."
            : "Signed-in sessions use secure HttpOnly cookies. Log out when stepping away from a shared counter computer."}
        </p>

        {logoutError && (
          <p role="alert" className={styles.errorText}>
            {logoutError}
          </p>
        )}

        <div className={styles.actionsRow}>
          {devPreviewActive ? (
            <Link href="/admin/login" className={styles.loginLinkButton}>
              Go to Shopkeeper login
            </Link>
          ) : (
            <Button
              type="button"
              variant="secondary"
              loading={isLoggingOut}
              disabled={isLoggingOut}
              onClick={onLogout}
            >
              <LogOut size={16} aria-hidden="true" />
              {isLoggingOut ? "Logging out…" : "Log out"}
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
