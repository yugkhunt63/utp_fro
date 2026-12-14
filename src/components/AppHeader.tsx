import Link from "next/link";
import { Printer, Store } from "lucide-react";
import { CmykStrip } from "./CmykStrip";
import styles from "./AppHeader.module.css";

export interface AppHeaderProps {
  shopName?: string;
  wide?: boolean;
}

export function AppHeader({ shopName, wide = false }: AppHeaderProps) {
  const trimmedShopName = shopName?.trim();
  const innerClasses = [styles.inner, wide ? styles.wide : ""]
    .filter(Boolean)
    .join(" ");

  return (
    <header className={styles.header}>
      <CmykStrip />
      <div className={innerClasses}>
        <Link href="/" className={styles.brand}>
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
