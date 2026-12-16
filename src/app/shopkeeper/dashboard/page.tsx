import { Suspense } from "react";
import type { Metadata } from "next";
import { ShopkeeperDashboard } from "@/components";

export const metadata: Metadata = {
  title: "Shopkeeper Dashboard — UTP",
  description:
    "Manage live print orders, document previews, shop QR code, print pricing, order history, and printer settings.",
};

export default function ShopkeeperDashboardPage() {
  return (
    <Suspense fallback={null}>
      <ShopkeeperDashboard />
    </Suspense>
  );
}
