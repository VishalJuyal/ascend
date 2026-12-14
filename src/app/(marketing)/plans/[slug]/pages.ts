import type { Goal, Sex } from "@/lib/numbers";
import type { Place } from "@/lib/workouts";

type Faq = { q: string; a: string };
type Base = { title: string; description: string; h1: string; intro: string; faqs: Faq[] };
export type PlanPage = Base & ({ kind: "diet" } | { kind: "workout"; days: number; goal: Goal; sex: Sex; place: Place });

const YOURS: Faq = {
  q: "Is this plan right for me?",
  a: "It fits one person. Ascend builds yours from your age, height, weight, activity, goal, diet and allergies: your own calories and protein, a month of dishes, and a workout week for the gym or home. The first 3 days are free, with no card.",
};

// Public plan pages for search. Every plan here is real app output: the diet day comes from a plan Ascend generated,
// the workout weeks from weekPlan() in src/lib/workouts.ts.
export const PAGES: Record<string, PlanPage> = {
  "veg-high-protein-diet-plan": {
    kind: "diet",
    title: "Vegetarian high-protein diet plan: 130 g protein a day",
    description: "A real day of vegetarian meals with over 130 g of protein, with grams, calories and recipes. No meat, fish or eggs.",
    h1: "Vegetarian high-protein diet plan",
    intro:
      "A real day from an Ascend plan for a 29-year-old woman, 162 cm and 68 kg, who wants to lose fat. No meat, fish or eggs, and still over 130 g of protein.",
    faqs: [
      {
        q: "Can vegetarians get enough protein?",
        a: "Yes. Paneer, Greek yogurt, cottage cheese, tofu, tempeh, lentils, chickpeas and edamame are all rich in protein. Spread it over 4 meals, 30 to 45 g at each main meal, and 130 g a day fits, as this day shows.",
      },
      {
        q: "How much protein do I need a day?",
        a: "Ascend sets 2 g per kilo of body weight when you want to lose fat, 1.8 g to get lean and 1.6 g to build muscle. Very heavy people get protein for a healthy weight, not their full weight.",
      },
      YOURS,
    ],
  },
  "home-workout-for-women": {
    kind: "workout", days: 4, goal: "lose", sex: "female", place: "home",
    title: "Home workout plan for women: 4 days a week",
    description: "A 4-day home workout week for women with no equipment, built for fat loss: sets, reps and a how-to video for every exercise.",
    h1: "Home workout plan for women",
    intro: "Four 35-minute sessions a week at home, no equipment, built to lose fat while keeping muscle: two lower-body days and two upper-body days.",
    faqs: [
      {
        q: "Do I need equipment?",
        a: "No. Every move uses your body weight, a sturdy chair, a table or a towel. Each exercise has a short video showing how to do it.",
      },
      {
        q: "How do I know my form is right?",
        a: "In Ascend, film a set on your phone. It measures each rep, marks faults in red on a replay, and a coach voice tells you what to fix.",
      },
      YOURS,
    ],
  },
  "gym-workout-plan-for-men": {
    kind: "workout", days: 5, goal: "gain", sex: "male", place: "gym",
    title: "5-day gym workout plan for men to build muscle",
    description: "A 5-day gym split to build muscle: push, pull, legs, upper and lower, with sets, reps, rest times and a video for every exercise.",
    h1: "5-day gym workout plan for men",
    intro: "Push, pull, legs, upper and lower: five sessions of about an hour to build muscle, with 4 heavy sets of the big lifts and 3 sets of 8 to 12 for the rest.",
    faqs: [
      {
        q: "How heavy should I lift?",
        a: "Pick a weight you can lift for the reps shown with one or two reps left in the tank. When every set feels that way, add a little weight next week.",
      },
      {
        q: "What should I eat to build muscle?",
        a: "Eat about 10% above what you burn, with 1.6 g of protein per kilo of body weight. Ascend works out both for you and plans every meal around them.",
      },
      YOURS,
    ],
  },
};
