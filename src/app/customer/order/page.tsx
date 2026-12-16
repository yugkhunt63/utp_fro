import type { Metadata } from "next";
import { OrderTrackingLookup } from "@/components";

export const metadata: Metadata = {
  title: "Track My Order — UTP",
  description:
    "Enter your UTP order tracking code to check print status, payment state, and pickup details without signing in.",
};

export default function CustomerOrderLookupPage() {
  return <OrderTrackingLookup />;
}
