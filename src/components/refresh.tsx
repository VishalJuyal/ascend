"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Stripe's webhook can land a moment after the redirect back; re-check a few times.
export function Refresh({ every = 1500, times = 8 }: { every?: number; times?: number }) {
  const router = useRouter();
  useEffect(() => {
    let n = 0;
    const t = setInterval(() => (++n > times ? clearInterval(t) : router.refresh()), every);
    return () => clearInterval(t);
  }, [router, every, times]);
  return null;
}
