"use client";

import { Barbell, ChatsCircle, ForkKnife, UserCircle } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/app", label: "Today", Icon: ForkKnife },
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
          const on = href === "/app" ? path === href : path.startsWith(href);
          return (
            <li key={href}>
              <Link href={href} aria-current={on ? "page" : undefined}
                className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition active:scale-95 ${on ? "text-ink" : "text-ink-3 hover:text-ink-2"}`}>
                <Icon size={24} weight={on ? "fill" : "regular"} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
