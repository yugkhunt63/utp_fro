import type { Metadata } from "next";
import { ShopSettings } from "@/components";

export const metadata: Metadata = {
  title: "Shop settings — UTP",
  description:
    "Configure print pricing, printer availability, and download your shop QR code.",
};

export default function ShopkeeperSettingsPage() {
  return <ShopSettings />;
}
