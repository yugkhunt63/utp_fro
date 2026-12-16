import { Suspense } from "react";
import type { Metadata } from "next";
import { CustomerOrderSuccess } from "@/components";

export const metadata: Metadata = {
  title: "Order Confirmed — UTP",
  description:
    "View your UTP counter token number, order tracking code, and print receipt details.",
};

export default async function CustomerOrderSuccessCodePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;

  return (
    <Suspense fallback={null}>
      <CustomerOrderSuccess orderCode={decodeURIComponent(code)} />
    </Suspense>
  );
}
