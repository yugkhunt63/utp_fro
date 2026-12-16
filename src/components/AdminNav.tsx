import Link from "next/link";
import { AppHeader } from "./AppHeader";
import styles from "./AdminNav.module.css";

export interface AdminNavProps {
  shopName?: string;
  currentPath:
    | "/shopkeeper/dashboard"
    | "/shopkeeper/orders"
    | "/shopkeeper/settings";
}

const NAV_ITEMS: Array<{
  href: "/shopkeeper/dashboard" | "/shopkeeper/orders" | "/shopkeeper/settings";
  label: string;
}> = [
  { href: "/shopkeeper/dashboard", label: "Dashboard" },
  { href: "/shopkeeper/orders", label: "Orders" },
  { href: "/shopkeeper/settings", label: "Settings" },
];

export function AdminNav({ shopName, currentPath }: AdminNavProps) {
  return (
    <>
      <AppHeader shopName={shopName} wide />
      <nav aria-label="Shopkeeper navigation" className={styles.navBar}>
        <div className={styles.navInner}>
          {NAV_ITEMS.map((item) => {
            const isActive = currentPath === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={[styles.link, isActive ? styles.linkActive : ""]
                  .filter(Boolean)
                  .join(" ")}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
