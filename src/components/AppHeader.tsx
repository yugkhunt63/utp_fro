"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Printer, Store } from "lucide-react";
import { CmykStrip } from "./CmykStrip";
import { usePortalContext } from "./PortalContext";
import styles from "./AppHeader.module.css";

export interface AppHeaderProps {
  shopName?: string;
  wide?: boolean;
  homeHref?: string;
}

export function AppHeader({
  shopName,
  wide = false,
  homeHref = "/customer",
}: AppHeaderProps) {
  const { portal, setCustomerShopName } = usePortalContext();
  const trimmedShopName = shopName?.trim();

  useEffect(() => {
    if (portal === "customer" && setCustomerShopName) {
      setCustomerShopName(trimmedShopName || undefined);
    }
  }, [portal, setCustomerShopName, trimmedShopName]);

  // Inside dedicated Customer or Shopkeeper portal layouts, the portal shell owns the top header.
  if (portal !== null) {
    return null;
  }

  const innerClasses = [styles.inner, wide ? styles.wide : ""]
    .filter(Boolean)
    .join(" ");

  return (
    <header className={styles.header}>
      <CmykStrip />
      <div className={innerClasses}>
        <Link href={homeHref} className={styles.brand}>
          <Printer size={20} className={styles.brandIcon} aria-hidden="true" />
          <span>UTP</span>
        </Link>
        {trimmedShopName ? (
          <span className={styles.shopBadge}>
            <Store size={15} className={styles.shopIcon} aria-hidden="true" />
            <span>{trimmedShopName}</span>
          </span>
        ) : null}
      </div>
    </header>
  );
}
