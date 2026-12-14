import motion from "./motion.module.css";
import { container } from "./section";

// Only diets, goals, places and allergies the app really handles (src/lib/food-rules.ts, src/lib/workouts.ts).
const ROWS = [
  ["Vegetarian", "Vegan", "Vegetarian + eggs", "Meat and fish", "Lose fat", "Get lean", "Build muscle", "At the gym", "At home"],
  ["Peanut-free", "Tree-nut-free", "Dairy-free", "Egg-free", "Gluten-free", "Soy-free", "Fish-free", "Shellfish-free", "Sesame-free"],
];

export function Ticker() {
  return (
    <section aria-labelledby="fits-title" className="overflow-clip border-y border-line py-10 sm:py-12">
      <h2 id="fits-title" className={`${container} text-center text-xl sm:text-2xl`}>
        Fits how you eat and train
      </h2>
      {/* Each row is there twice so it still fills the screen as it slides; the copy is hidden from screen readers. */}
      <div className="mt-6 space-y-3 [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]">
        {ROWS.map((row, r) => (
          <div key={r} className={`flex w-max gap-3 ${r ? motion.slideRight : motion.slideLeft}`}>
            {[0, 1].map((copy) => (
              <ul key={copy} aria-hidden={copy ? true : undefined} className="flex gap-3">
                {row.map((t) => (
                  <li key={t} className="rounded-full bg-mist px-4 py-2 text-[15px] font-semibold whitespace-nowrap">
                    {t}
                  </li>
                ))}
              </ul>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
