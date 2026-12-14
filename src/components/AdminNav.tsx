import Link from "next/link";
import { AppHeader } from "./AppHeader";
import styles from "./AdminNav.module.css";

export interface AdminNavProps {
  shopName?: string;
  currentPath: "/admin/dashboard" | "/admin/orders" | "/admin/settings";
}

const NAV_ITEMS: Array<{
  href: "/admin/dashboard" | "/admin/orders" | "/admin/settings";
  label: string;
}> = [
  { href: "/admin/dashboard", label: "Dashboard" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/settings", label: "Settings" },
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
