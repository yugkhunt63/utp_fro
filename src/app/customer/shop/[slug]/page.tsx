import { Suspense } from "react";
import type { Metadata } from "next";
import { CustomerShopUpload } from "@/components";

export const metadata: Metadata = {
  title: "Upload document — UTP",
  description: "Upload your document or image to print at this UTP shop.",
};

export default async function CustomerPortalShopUploadPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <Suspense fallback={null}>
      <CustomerShopUpload slug={decodeURIComponent(slug)} />
    </Suspense>
  );
}
