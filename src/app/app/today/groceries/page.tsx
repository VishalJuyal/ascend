import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { appData } from "@/lib/app-data";
import { groceries } from "@/lib/groceries";
import { addDays } from "@/lib/time";
import { GroceryList } from "../_components/grocery-list";

export const metadata: Metadata = { title: "Grocery list" };

const short = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

// What to buy for the next 7 days of the plan (fewer near its end), from today.
export default async function GroceriesPage() {
  const { plan, today, access } = await appData();
  if (access.locked || today > 29) redirect("/app/today");
  const from = Math.max(0, today);
  const days = Math.min(7, 30 - from);
  const last = addDays(plan.starts_on, from + days - 1);
  const title = `Grocery list, ${short(addDays(plan.starts_on, from))} to ${short(last)}`;
  return (
    <div className="stagger">
      <p className="text-sm text-ink-3">Today · {days === 7 ? "the next 7 days" : `the last ${days} ${days === 1 ? "day" : "days"} of this month's plan`}</p>
      <h1 className="mt-1 text-[30px] leading-tight">Grocery list</h1>
      <p className="mt-2 text-[15px] text-ink-2">
        Everything for your {days * 4} meals from {from === today ? "today" : short(addDays(plan.starts_on, from))} to {short(last)}, added up. Tick things off as you shop.
      </p>
      <GroceryList {...groceries(plan, from, days)} title={title} storageKey={`groceries-${plan.id}-${from}`} />
    </div>
  );
}
