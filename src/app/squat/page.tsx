import type { Metadata } from "next";
import { SquatCheck } from "@/components/squat/squat-check";

export const metadata: Metadata = {
  title: "30-second squat check",
  description: "Squat in front of your phone for 30 seconds and get your reps, a form score and tips. Runs on your phone; video never leaves it.",
};

export default function SquatPage() {
  return (
    <main className="flex flex-1 flex-col px-5 pb-12 pt-4">
      <SquatCheck />
    </main>
  );
}
