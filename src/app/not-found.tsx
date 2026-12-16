import Link from "next/link";
import { AppHeader, Card } from "@/components";

export default function NotFoundPage() {
  return (
    <>
      <AppHeader homeHref="/customer" />
      <main className="utp-main">
        <Card as="section" aria-labelledby="not-found-heading">
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            <h1
              id="not-found-heading"
              style={{ margin: 0, fontSize: "1.5rem", fontWeight: 700, color: "var(--color-ink)" }}
            >
              Page not found
            </h1>
            <p style={{ margin: 0, color: "var(--color-text-secondary)", fontSize: "0.9375rem" }}>
              The requested page could not be found. Return to the UTP customer portal to scan a shop QR code, upload documents, or track an order.
            </p>
            <div>
              <Link
                href="/customer"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  minHeight: "var(--touch-target-min)",
                  padding: "0 var(--space-4)",
                  borderRadius: "var(--radius-md)",
                  backgroundColor: "var(--color-primary)",
                  color: "#ffffff",
                  fontWeight: 600,
                  textDecoration: "none",
                }}
              >
                Back to Customer Portal
              </Link>
            </div>
          </div>
        </Card>
      </main>
    </>
  );
}
