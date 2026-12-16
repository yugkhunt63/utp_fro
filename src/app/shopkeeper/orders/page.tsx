import type { Metadata } from "next";
import { OrdersDashboard } from "@/components";

export const metadata: Metadata = {
  title: "Orders dashboard — UTP",
  description:
    "Manage print orders, printers, and customer pickups for your shop.",
};

export default function ShopkeeperOrdersPage() {
  return <OrdersDashboard />;
}
