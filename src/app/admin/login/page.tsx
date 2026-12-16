import { redirect } from "next/navigation";

export default async function LegacyAdminLoginRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const resolved = await searchParams;
  const next = typeof resolved.next === "string" ? resolved.next : "";
  const mappedNext = next.startsWith("/admin/")
    ? next.replace(/^\/admin\//, "/shopkeeper/")
    : next;
  redirect(
    mappedNext
      ? `/shopkeeper/login?next=${encodeURIComponent(mappedNext)}`
      : "/shopkeeper/login"
  );
}
