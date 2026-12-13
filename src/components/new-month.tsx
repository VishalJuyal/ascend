import { nextMonth } from "@/app/app/month-actions";
import { Button } from "@/components/ui";

export function NewMonth({ dishes }: { dishes: string[] }) {
  return (
    <section className="rounded-3xl bg-mist p-6">
      <p className="text-sm text-ink-2">New month</p>
      <h1 className="mt-1 text-[30px] leading-tight">Keep your dishes, or try new ones?</h1>
      <p className="mt-2 text-ink-2">Last month you had {dishes.slice(0, 3).join(", ")} and {dishes.length - 3} more.</p>
      <div className="mt-6 grid gap-3">
        <form action={nextMonth.bind(null, false)}><Button type="submit" size="lg" className="w-full">New dishes</Button></form>
        <form action={nextMonth.bind(null, true)}><Button type="submit" size="lg" variant="ghost" className="w-full">Keep the same dishes</Button></form>
      </div>
      <p className="mt-3 text-xs text-ink-3">Either way you get a fresh 30-day order, and nothing repeats within 3 days.</p>
    </section>
  );
}
