import type { Metadata } from "next";
import { DesignPreview } from "@/components/DesignPreview";

export const metadata: Metadata = {
  title: "UI Theme & Components Preview — UTP",
  description: "Preview of the UTP print-shop counter theme and shared components.",
};

export default function PreviewPage() {
  return <DesignPreview />;
}
