import { redirect } from "next/navigation";

function toQueryString(
  resolved: Record<string, string | string[] | undefined>
): string {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(resolved)) {
    if (typeof value === "string") {
      qs.set(key, value);
    } else if (Array.isArray(value)) {
      value.forEach((v) => qs.append(key, v));
    }
  }
  const str = qs.toString();
  return str ? `?${str}` : "";
}

export default async function LegacyShopRedirectPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ slug }, resolvedSearch] = await Promise.all([params, searchParams]);
  redirect(`/customer/shop/${encodeURIComponent(decodeURIComponent(slug))}${toQueryString(resolvedSearch)}`);
}
