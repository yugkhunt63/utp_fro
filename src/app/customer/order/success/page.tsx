import { Suspense } from "react";
import type { Metadata } from "next";
import { CustomerOrderSuccess } from "@/components";

export const metadata: Metadata = {
  title: "Order Confirmed — UTP",
  description:
    "View your UTP counter token number, order tracking code, and print receipt details.",
};

export default async function CustomerOrderSuccessMissingCodePage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const resolved = await searchParams;
  const code = typeof resolved.code === "string" ? resolved.code : "";

  return (
    <Suspense fallback={null}>
      <CustomerOrderSuccess orderCode={code} />
    </Suspense>
  );
}
