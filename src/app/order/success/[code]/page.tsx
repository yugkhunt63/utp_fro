import { redirect } from "next/navigation";

export default async function LegacyOrderSuccessCodeRedirectPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  redirect(
    `/customer/order/success/${encodeURIComponent(decodeURIComponent(code))}`
  );
}
