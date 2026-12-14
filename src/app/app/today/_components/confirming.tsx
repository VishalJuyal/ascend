"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

// Back from Stripe before its webhook has landed: refresh every 2 s for up to a minute, then say plainly what's going on,
// so nobody pays twice out of worry.
export function Confirming() {
  const router = useRouter();
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    let n = 0;
    const t = setInterval(() => (++n > 30 ? (clearInterval(t), setSlow(true)) : router.refresh()), 2000);
    return () => clearInterval(t);
  }, [router]);
  return (
    <p role="status" className="mb-5 rounded-2xl bg-mist px-4 py-3 text-sm">
      {slow ? (
        <>
          Your payment is taking longer than usual to confirm. Please don&apos;t pay again: you won&apos;t be charged twice. Refresh this
          page in a minute, or email <a href="mailto:support@glimtalk.com" className="font-semibold underline">support@glimtalk.com</a>.
        </>
      ) : (
        "Confirming your payment… This usually takes a few seconds. Please don't pay again."
      )}
    </p>
  );
}
