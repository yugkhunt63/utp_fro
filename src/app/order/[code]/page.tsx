import { redirect } from "next/navigation";

export default async function LegacyOrderStatusRedirectPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  redirect(`/customer/order/${encodeURIComponent(decodeURIComponent(code))}`);
}
