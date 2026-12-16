import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  MapPin,
  Printer,
  Store,
} from "lucide-react";
import type { PublicShopDirectoryItem } from "@/types";
import { Card } from "./Card";
import { StatusBadge } from "./StatusBadge";
import styles from "./ShopCard.module.css";

export interface ShopCardProps {
  shop: PublicShopDirectoryItem;
}

export function ShopCard({ shop }: ShopCardProps) {
  const hasAvailability =
    Boolean(shop.availabilityLabel?.trim()) ||
    typeof shop.isAvailable === "boolean";

  const availabilityLabel = shop.availabilityLabel?.trim()
    ? shop.availabilityLabel.trim()
    : shop.isAvailable
      ? "Available"
      : "Unavailable";

  const availabilityVariant =
    shop.isAvailable === false ? "danger" : "success";
  const AvailabilityIcon =
    shop.isAvailable === false ? AlertCircle : CheckCircle2;

  const services = Array.isArray(shop.supportedServices)
    ? shop.supportedServices.filter((s) => s.trim().length > 0)
    : [];

  return (
    <Card as="article" className={styles.card}>
      <div className={styles.topRow}>
        <div className={styles.titleWrap}>
          <span className={styles.iconBox} aria-hidden="true">
            <Store size={18} />
          </span>
          <h2 className={styles.shopName}>{shop.name}</h2>
        </div>

        {hasAvailability && (
          <StatusBadge
            label={availabilityLabel}
            variant={availabilityVariant}
            icon={AvailabilityIcon}
          />
        )}
      </div>

      {shop.address?.trim() && (
        <p className={styles.address}>
          <MapPin size={15} className={styles.addressIcon} aria-hidden="true" />
          <span>{shop.address.trim()}</span>
        </p>
      )}

      {services.length > 0 && (
        <div className={styles.servicesSection}>
          <p className={styles.servicesLabel}>
            <Printer size={14} aria-hidden="true" />
            <span>Supported services</span>
          </p>
          <ul className={styles.servicesList}>
            {services.map((service) => (
              <li key={service} className={styles.serviceChip}>
                {service}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className={styles.footer}>
        <Link
          href={`/customer/shop/${encodeURIComponent(shop.slug)}`}
          className={styles.selectLink}
        >
          <span>Select shop &amp; upload</span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </Card>
  );
}
