// Shown at once when a tab is tapped (it's prefetched), while the page loads; also while offline.
export default function Loading() {
  const bar = "rounded-3xl bg-mist motion-safe:animate-pulse";
  return (
    <div role="status" aria-label="Loading" className="space-y-5">
      <div className={`h-9 w-2/3 ${bar}`} />
      <div className={`h-4 w-1/2 ${bar}`} />
      <div className={`h-32 ${bar}`} />
      <div className={`h-24 ${bar}`} />
      <div className={`h-24 ${bar}`} />
    </div>
  );
}
