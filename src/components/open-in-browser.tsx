// Shown instead of "Continue with Google" inside Instagram, Facebook or TikTok's own browser, where Google refuses sign-in.
export function OpenInBrowser({ then = "sign in there", className = "" }: { then?: string; className?: string }) {
  return (
    <p role="note" className={`rounded-2xl bg-mist px-4 py-3 text-sm text-ink-2 ${className}`}>
      <strong className="text-ink">Google sign-in doesn&apos;t work inside this app.</strong> Tap ⋯ at the top, pick &quot;Open in
      browser&quot;, then {then}.
    </p>
  );
}
