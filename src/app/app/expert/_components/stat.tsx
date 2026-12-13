import { CountUp } from "@/components/count-up";

// One number tile in the expert app. Goes inside a <dl>. Plain numbers roll up from 0.
export function Stat({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="rounded-2xl bg-mist p-3">
      <dt className="text-xs text-ink-2">{label}</dt>
      <dd className="mt-0.5 text-xl font-extrabold tnum">{typeof value === "number" ? <CountUp value={value} from={0} /> : value}</dd>
      {sub && <dd className="text-xs text-ink-3">{sub}</dd>}
    </div>
  );
}
