"use client";

import { createContext, useContext } from "react";

export type ActivePortal = "customer" | "shopkeeper" | null;

export interface PortalContextValue {
  portal: ActivePortal;
  setCustomerShopName?: (shopName?: string) => void;
}

export const PortalContext = createContext<PortalContextValue>({
  portal: null,
});

export function usePortalContext(): PortalContextValue {
  return useContext(PortalContext);
}
