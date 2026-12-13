import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";

// Experts who also follow a meal plan get back to it from any expert tab (Me links the other way).
export function PlanSwitch() {
  return (
    <Link href="/app/today" className="inline-flex items-center gap-1.5 rounded-full bg-mist px-3 py-1.5 text-sm font-semibold transition hover:bg-line active:scale-95">
      <ArrowLeft size={16} weight="bold" /> My meal plan
    </Link>
  );
}
