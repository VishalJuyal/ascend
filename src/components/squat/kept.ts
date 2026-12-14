import type { SavedSet } from "@/app/app/train/actions";
import type { FormDone } from "./form-result";

// Train's history keeps each check twice. On the server: the words and what was measured (savedSet), so it opens on any
// phone. On this phone only, never uploaded: the whole of it, with the video, the pose in every frame and the stills,
// so it plays back again here. The newest few, since videos are big.
const KEEP = 5;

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

export async function keepOnPhone(id: number, r: FormDone) {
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
