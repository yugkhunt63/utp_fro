"use client";

import { TicketToken } from "./TicketToken";

export interface TokenCardProps {
  shopName: string;
  token: string;
  pickupCode: string | null;
}

export function TokenCard({ shopName, token, pickupCode }: TokenCardProps) {
  return (
    <TicketToken shopName={shopName} token={token} pickupCode={pickupCode} />
  );
}
