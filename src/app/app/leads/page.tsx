import { GoogleLogo } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { continueWithGoogle } from "@/app/auth/actions";
import { KIND, type ExpertKind } from "@/lib/experts";
import { isSalesEmail } from "@/lib/plans";
import { googleEmail } from "@/lib/profile";
import { admin, currentUser } from "@/lib/supabase/server";
import { LeadActions } from "./_components/lead-actions";

export const metadata: Metadata = { title: "Expert leads", robots: { index: false } };

const STATUS = { new: "New", approved: "Approved", rejected: "Rejected" } as const;
type Status = keyof typeof STATUS;
type Lead = {
  id: string; name: string; email: string; phone: string | null; kind: ExpertKind; country: string; timezone: string; credentials: string;
  links: string | null; certificate_paths: string[]; id_card_paths: string[]; resume_path: string | null; status: Status;
  created_at: string; reviewed_at: string | null;
};

const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { day: "numeric", month: "short" });
const files = (l: Lead) => [
  ...l.certificate_paths.map((path, i) => ({ path, label: `Certificate ${i + 1}` })),
  ...l.id_card_paths.map((path, i) => ({ path, label: l.id_card_paths.length > 1 ? `ID card ${i + 1}` : "ID card" })),
  ...(l.resume_path ? [{ path: l.resume_path, label: "Resume" }] : []),
];

// The sales team's queue (SALES_EMAILS): expert applications with their documents, to call, check and approve.
export default async function LeadsPage({ searchParams }: PageProps<"/app/leads">) {
  const { user } = await currentUser();
  if (!user || user.is_anonymous) return <StaffSignIn />;
  if (!isSalesEmail(googleEmail(user))) notFound();
  const q = (await searchParams).status;
  const status: Status = q === "approved" || q === "rejected" ? q : "new";

  const db = admin();
  // shortcut: newest 100 per tab; add paging once a tab holds more
  const { data, error } = await db.from("expert_applications").select("*").eq("status", status).order("created_at", { ascending: false }).limit(100);
  if (error) throw new Error(error.message);
  const leads = data as Lead[];
  const paths = leads.flatMap((l) => files(l).map((f) => f.path));
  // One-hour links: long enough to review, short enough that a forwarded link soon stops working.
  const { data: signed } = paths.length ? await db.storage.from("expert-docs").createSignedUrls(paths, 3600) : { data: [] };
  const url = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));

  return (
    <div className="stagger space-y-5">
      <header>
        <h1 className="text-[30px] leading-tight">Expert leads</h1>
        <p className="mt-1 text-ink-2">Call each applicant, check their ID and certificates, then approve or reject.</p>
      </header>

      <nav aria-label="Lead status" className="flex gap-2">
        {(Object.keys(STATUS) as Status[]).map((s) => (
          <Link key={s} href={`/app/leads?status=${s}`} prefetch={false} aria-current={s === status ? "page" : undefined}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition active:scale-95 ${s === status ? "bg-ink text-paper" : "bg-mist hover:bg-line"}`}>
            {STATUS[s]}
          </Link>
        ))}
      </nav>

      {leads.length ? (
        <ul className="space-y-3">
          {leads.map((l) => (
            <li key={l.id} className="rounded-3xl border border-line p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold">{l.name}</p>
                  <p className="text-sm text-ink-2">{KIND[l.kind]} · {l.country}</p>
                </div>
                <p className="shrink-0 text-xs text-ink-3">Applied {day(l.created_at)}</p>
              </div>
              <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                <dt className="text-ink-3">Email</dt>
                <dd className="min-w-0 truncate"><a href={`mailto:${l.email}`} className="underline">{l.email}</a></dd>
                <dt className="text-ink-3">Phone</dt>
                <dd>{l.phone ? <a href={`tel:${l.phone.replace(/[^\d+]/g, "")}`} className="font-semibold underline tnum">{l.phone}</a> : <span className="text-ink-3">Not given</span>}</dd>
                <dt className="text-ink-3">Their time</dt>
                <dd className="tnum">{new Date().toLocaleTimeString("en-US", { timeZone: l.timezone, hour: "numeric", minute: "2-digit" })} · {l.timezone.replaceAll("_", " ")}</dd>
              </dl>
              <p className="mt-3 whitespace-pre-line rounded-2xl bg-mist p-3 text-sm">{l.credentials}</p>
              {l.links && <p className="mt-2 break-words text-sm text-ink-2">{l.links}</p>}
              <ul className="mt-3 flex flex-wrap gap-2" aria-label="Documents">
                {files(l).map((f) => (
                  <li key={f.path}>
                    {url.get(f.path) ? (
                      <a href={url.get(f.path)!} target="_blank" rel="noreferrer" className="inline-block rounded-full border border-line px-3 py-1.5 text-sm transition hover:border-ink">
                        {f.label} <span className="text-ink-3">{f.path.split(".").pop()?.toUpperCase()}</span>
                      </a>
                    ) : (
                      <span className="inline-block rounded-full bg-mist px-3 py-1.5 text-sm text-ink-3">{f.label} missing</span>
                    )}
                  </li>
                ))}
              </ul>
              {l.status === "new" ? (
                <LeadActions id={l.id} name={l.name} />
              ) : (
                <p className="mt-3 text-xs text-ink-3">{STATUS[l.status]}{l.reviewed_at ? ` ${day(l.reviewed_at)}` : ""}</p>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-3xl border border-dashed border-line p-8 text-center text-sm text-ink-2">No {STATUS[status].toLowerCase()} leads.</p>
      )}
    </div>
  );
}

function StaffSignIn() {
  return (
    <div className="stagger space-y-4 pt-6">
      <h1 className="text-[30px] leading-tight">Expert leads</h1>
      <p className="text-ink-2">For the Ascend sales team. Sign in with the Google account we added for you.</p>
      <form action={continueWithGoogle.bind(null, "/app/leads", true)}>
        <button className="inline-flex h-11 items-center gap-2 rounded-full border border-line px-5 font-semibold transition hover:border-ink active:scale-[0.97]">
          <GoogleLogo size={18} weight="bold" /> Continue with Google
        </button>
      </form>
    </div>
  );
}
