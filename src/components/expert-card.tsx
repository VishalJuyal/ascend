import { SealCheck, Star } from "@phosphor-icons/react/dist/ssr";
import Image from "next/image";
import { rating, tier, PAYOUT, type ExpertStats } from "@/lib/experts";

export type Expert = ExpertStats & {
  id: string; name: string; headline: string; bio: string; photo_url: string | null; country: string; languages: string[];
  timezone: string; availability: Record<string, string[]>;
};

const KIND = { coach: "Coach", dietitian: "Dietitian", doctor: "Doctor" };

export function ExpertSummary({ e }: { e: Expert }) {
  const t = tier(e);
  return (
    <div className="flex items-start gap-4">
      {e.photo_url ? (
        <Image src={e.photo_url} alt="" width={56} height={56} className="size-14 rounded-2xl object-cover" />
      ) : (
        <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-mist text-xl font-bold">{e.name.slice(0, 1)}</span>
      )}
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 font-semibold">
          {e.name} <SealCheck size={16} weight="fill" aria-label="Verified" />
        </p>
        <p className="text-sm text-ink-2">{KIND[e.kind]} · {e.headline}</p>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-ink-3">
          {e.rating_count ? (
            <span className="inline-flex items-center gap-1 text-ink-2"><Star size={12} weight="fill" />{rating(e).toFixed(1)} · {e.calls_done} calls</span>
          ) : (
            <span>New on Ascend</span>
          )}
          <span>{e.country} · {e.languages.join(", ")}</span>
          {PAYOUT[t].credits === 2 && <span>Uses 2 calls</span>}
        </p>
      </div>
    </div>
  );
}
