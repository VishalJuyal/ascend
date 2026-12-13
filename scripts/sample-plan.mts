// Writes a real AI-generated plan for a sample person to src/lib/sample-plan.json (used by /sample and tests).
import { writeFileSync } from "node:fs";
import { targets } from "../src/lib/numbers";
import { generateLibrary } from "../src/lib/plan";
import { buildSchedule } from "../src/lib/schedule";

const body = { sex: "male", age: 28, heightCm: 175, weightKg: 80, activity: "moderate" } as const;
const t = targets(body, "lose");
const started = Date.now();
const library = await generateLibrary({ goal: "lose", diet: "egg", allergies: ["peanut"], cuisine: "indian", kcal: t.kcal, protein: t.protein });
const schedule = buildSchedule({ breakfast: library.breakfast.length, lunch: library.lunch.length, snack: library.snack.length, dinner: library.dinner.length }, 30, 7);
writeFileSync("src/lib/sample-plan.json", JSON.stringify({ body, goal: "lose", targets: t, library, schedule }, null, 1));
console.log(`done in ${((Date.now() - started) / 1000).toFixed(1)} s:`, Object.entries(library).map(([s, l]) => `${s} ${l.length}`).join(", "));
