"use client";

import { WifiSlash } from "@phosphor-icons/react";
import { useOffline } from "next/offline";

export function OfflineBanner() {
  if (!useOffline()) return null;
  return (
    <p role="status" className="sticky top-0 z-30 flex items-center justify-center gap-2 bg-ink px-4 py-2 text-sm text-paper">
      <WifiSlash size={16} weight="bold" /> You&apos;re offline. This page loads when you&apos;re back.
    </p>
  );
}
