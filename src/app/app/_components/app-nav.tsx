"use client";

import { Barbell, ChatsCircle, ForkKnife, UserCircle, type Icon as IconType } from "@phosphor-icons/react";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/app/today", label: "Today", Icon: ForkKnife },
  { href: "/app/train", label: "Train", Icon: Barbell },
  { href: "/app/experts", label: "Experts", Icon: ChatsCircle },
  { href: "/app/me", label: "Me", Icon: UserCircle },
] as const;

export function AppNav() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {TABS.map(({ href, label, Icon }) => {
          const on = path.startsWith(href);
          return (
            <li key={href}>
              <Link href={href} aria-current={on ? "page" : undefined}
                className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition active:scale-95 ${on ? "text-ink" : "text-ink-3 hover:text-ink-2"}`}>
                <TabIcon Icon={Icon} on={on} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

// On a slow network the tapped tab lights up and pulses until its page starts showing.
function TabIcon({ Icon, on }: { Icon: IconType; on: boolean }) {
  const { pending } = useLinkStatus();
  return <Icon size={24} weight={on || pending ? "fill" : "regular"} className={pending ? "text-ink motion-safe:animate-pulse" : undefined} />;
}
