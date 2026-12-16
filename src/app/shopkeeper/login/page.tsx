import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "@/components";

export const metadata: Metadata = {
  title: "Shopkeeper login — UTP",
  description: "Sign in to your UTP shopkeeper account to manage print orders.",
};

export default function ShopkeeperLoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm redirectTo="/shopkeeper/dashboard" />
    </Suspense>
  );
}
