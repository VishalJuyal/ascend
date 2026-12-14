import type { Metadata } from "next";
import { Button, ButtonLink, Logo } from "@/components/ui";
import { validStop } from "@/lib/email";

export const metadata: Metadata = { title: "Stop weekly reports", robots: { index: false } };

// The weekly report's stop link. It asks first: mail scanners open links, and opening one shouldn't unsubscribe anyone.
export default async function StopPage({ searchParams }: PageProps<"/email/stop">) {
  const q = await searchParams;
  const [u, t] = [String(q.u ?? ""), String(q.t ?? "")];
  const valid = !!process.env.EMAIL_SECRET && validStop(u, t);
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 py-6">
      <Logo />
      <div className="mt-16">
        {q.done ? (
          <>
            <h1 className="text-[30px] leading-tight">Weekly reports stopped</h1>
            <p className="mt-2 text-[15px] text-ink-2">You won&apos;t get them anymore. Turn them back on anytime in Me.</p>
            <ButtonLink href="/app/me?tab=account" size="lg" className="mt-6 w-full">Open Me</ButtonLink>
          </>
        ) : valid ? (
          <form method="post" action={`/api/email/stop?u=${encodeURIComponent(u)}&t=${encodeURIComponent(t)}&from=page`}>
            <h1 className="text-[30px] leading-tight">Stop weekly reports?</h1>
            <p className="mt-2 text-[15px] text-ink-2">No more Sunday emails with your week and grocery list. You can turn them back on in Me.</p>
            <Button size="lg" className="mt-6 w-full">Stop weekly reports</Button>
          </form>
        ) : (
          <>
            <h1 className="text-[30px] leading-tight">This link doesn&apos;t work</h1>
            <p className="mt-2 text-[15px] text-ink-2">Turn weekly reports off in Me instead.</p>
            <ButtonLink href="/app/me?tab=account" size="lg" className="mt-6 w-full">Open Me</ButtonLink>
          </>
        )}
      </div>
    </main>
  );
}
