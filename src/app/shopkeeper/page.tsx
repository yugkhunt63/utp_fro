import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "@/components";

export const metadata: Metadata = {
  title: "Shopkeeper login — UTP",
  description:
    "Sign in or register your xerox shop on the UTP Shopkeeper Portal.",
};

export default function ShopkeeperPortalHomePage() {
  return (
    <Suspense fallback={null}>
      <LoginForm redirectTo="/shopkeeper/dashboard" />
    </Suspense>
  );
}
