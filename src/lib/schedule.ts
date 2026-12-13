import { SLOTS, type Slot } from "./numbers";

export type Schedule = Record<Slot, number>[];
const GAP = 3; // a dish never comes back within 3 days

// Seeded so a schedule can be rebuilt; a new seed gives a fresh order of the same meals.
function rng(seed: number) {
  return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

// Picks, for each day and slot, the least-used dish that was not eaten in the last GAP days.
export function buildSchedule(counts: Record<Slot, number>, days = 30, seed = 1): Schedule {
  const rand = rng(seed);
  const out: Schedule = Array.from({ length: days }, () => ({}) as Record<Slot, number>);
  for (const slot of SLOTS) {
    const n = counts[slot];
    if (n <= GAP) throw new Error(`need more than ${GAP} ${slot} dishes, got ${n}`);
    const used = new Array(n).fill(0);
    const order = Array.from({ length: n }, () => rand());
    for (let d = 0; d < days; d++) {
      const recent = out.slice(Math.max(0, d - GAP), d).map((day) => day[slot]);
      const pick = [...Array(n).keys()]
        .filter((i) => !recent.includes(i))
        .sort((a, b) => used[a] - used[b] || order[a] - order[b])[0];
      used[pick]++;
      out[d][slot] = pick;
      // reshuffle ties after each full round so weeks don't repeat the same order
      if (d % n === n - 1) for (let i = 0; i < n; i++) order[i] = rand();
    }
  }
  return out;
}

// "Not feeling it": the next dish for that slot that isn't on the day before or after. Repeated taps cycle through all.
export function swapOption(s: Schedule, day: number, slot: Slot, n: number) {
  const cur = s[day][slot];
  const near = [s[day - 1]?.[slot], s[day + 1]?.[slot]];
  for (let k = 1; k < n; k++) {
    const i = (cur + k) % n;
    if (!near.includes(i)) return i;
  }
  return cur;
}
