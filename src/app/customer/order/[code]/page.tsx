import type { Metadata } from "next";
import { CustomerOrderStatus } from "@/components";

export const metadata: Metadata = {
  title: "Order status — UTP",
  description: "Track your UTP print order status, token, and pickup details.",
};

export default async function CustomerPortalOrderStatusPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return <CustomerOrderStatus orderCode={decodeURIComponent(code)} />;
}
