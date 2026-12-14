import { Suspense } from "react";
import type { Metadata } from "next";
import { AppHeader, LoginForm } from "@/components";

export const metadata: Metadata = {
  title: "Shopkeeper login — UTP",
  description: "Sign in to your UTP shopkeeper account to manage print orders.",
};

export default function AdminLoginPage() {
  return (
    <>
      <AppHeader />
      <main className="utp-main">
        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>
      </main>
    </>
  );
}
