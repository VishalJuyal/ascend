import { replayUploads, type SavedSet } from "@/app/app/train/actions";
import { forReplay, type RepReport, type TrackFrame } from "@/lib/form";
import type { FormDone, Still } from "./form-result";

// Train's history keeps each check three times. In the database: the words and what was measured (savedSet). In
// private storage: the video and its marks (forReplay), so it plays back on any phone. And on this phone, the whole of
// it, so it opens at once without a download: the newest few, since videos are big.
const KEEP = 5;
const MAX_UPLOAD = 50_000_000; // the bucket's limit

// reps: whole, with their faults (the database keeps only their number and times).
export type Replay = { track: TrackFrame[]; stills: Still[]; reps: RepReport[] };

/** Keeps a new check for Train's history: on this phone and in private storage, each on its own. */
export function keep(id: number | null, r: FormDone) {
  if (id == null) return;
  keepOnPhone(id, r).catch(() => {});
  keepOnline(id, r).catch(() => {});
}

// Its video, then its marks, straight from the phone to private storage.
async function keepOnline(id: number, r: FormDone) {
  // shortcut: a video that couldn't be compressed can be over the bucket's limit, so it plays back on this phone only.
  if (!r.clip || r.clip.size > MAX_UPLOAD) return;
  const urls = await replayUploads(id);
  if (!urls) return;
  const put = (url: string, body: Blob) => fetch(url, { method: "PUT", body, headers: { "content-type": body.type || "video/mp4" } });
  if ((await put(urls[0], r.clip)).ok) await put(urls[1], new Blob([JSON.stringify({ ...forReplay(r), reps: r.report.reps } satisfies Replay)], { type: "application/json" }));
}

export const savedSet = (r: Pick<FormDone, "exercise" | "reps" | "seconds" | "report" | "shots">): SavedSet => ({
  exercise: r.exercise,
  reps: r.reps,
  seconds: r.seconds,
  report: { ...r.report, reps: r.report.reps.map(({ n, start, end }) => ({ n, start, end })) },
  shots: r.shots.map(({ t, label }) => ({ t, label })),
});

const open = () =>
  new Promise<IDBDatabase>((ok, fail) => {
    const req = indexedDB.open("ascend-checks", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("checks");
    req.onsuccess = () => ok(req.result);
    req.onerror = () => fail(req.error);
  });

async function keepOnPhone(id: number, r: FormDone) {
  const db = await open();
  const tx = db.transaction("checks", "readwrite");
  const store = tx.objectStore("checks");
  // shortcut: a video that couldn't be compressed can be huge, so it keeps its marks but not the video.
  store.put(r.clip && r.clip.size > 80_000_000 ? { ...r, clip: null } : r, id);
  const keys = store.getAllKeys();
  keys.onsuccess = () => (keys.result as number[]).sort((a, b) => b - a).slice(KEEP).forEach((k) => store.delete(k));
  await new Promise((ok, fail) => {
    tx.oncomplete = ok;
    tx.onerror = tx.onabort = () => fail(tx.error);
  });
  db.close();
}

export async function keptOnPhone(id: number): Promise<FormDone | null> {
  const db = await open();
  const req = db.transaction("checks").objectStore("checks").get(id);
  const r = await new Promise<FormDone | undefined>((ok, fail) => {
    req.onsuccess = () => ok(req.result);
    req.onerror = () => fail(req.error);
  });
  db.close();
  return r ?? null;
}
