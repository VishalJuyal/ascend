// Allergy and diet checks run in code on every AI meal, so a missed allergen never reaches the user.

export const ALLERGIES = ["peanut", "tree_nut", "dairy", "egg", "gluten", "soy", "fish", "shellfish", "sesame"] as const;
export type Allergy = (typeof ALLERGIES)[number];
export const DIETS = ["nonveg", "egg", "veg", "vegan"] as const;
export type Diet = (typeof DIETS)[number];

type Rule = { words: string[]; except?: string[] };

const MEAT: Rule = {
  words: ["chicken", "mutton", "lamb", "goat", "beef", "pork", "bacon", "ham", "sausage", "turkey", "duck", "keema", "kheema",
    "salami", "pepperoni", "prosciutto", "veal", "venison", "meat", "meatball", "lard", "gelatin", "gelatine", "bone broth", "stock cube"],
  except: ["soya keema", "soy keema", "veg keema", "vegetable stock", "veg stock", "plant based meat", "mock meat"],
};
const FISH: Rule = {
  words: ["fish", "salmon", "tuna", "cod", "tilapia", "mackerel", "sardine", "anchovy", "anchovies", "trout", "rohu", "pomfret",
    "hilsa", "basa", "surmai", "bangda", "haddock", "halibut", "worcestershire"],
};
const SHELLFISH: Rule = {
  words: ["shrimp", "prawn", "crab", "lobster", "crayfish", "scallop", "clam", "mussel", "oyster", "squid", "octopus", "calamari"],
};
const EGG: Rule = { words: ["egg", "omelette", "omelet", "mayonnaise", "mayo", "meringue", "frittata", "shakshuka", "aioli"] };

const RULES: Record<Allergy, Rule> = {
  peanut: { words: ["peanut", "groundnut", "moongphali", "mungfali", "satay", "arachis"] },
  tree_nut: {
    words: ["almond", "cashew", "walnut", "pistachio", "hazelnut", "pecan", "macadamia", "brazil nut", "pine nut", "badam",
      "kaju", "akhrot", "pista", "praline", "marzipan", "nutella", "nuts", "mixed nuts", "nut butter", "chironji"],
  },
  dairy: {
    words: ["milk", "paneer", "cheese", "curd", "yogurt", "yoghurt", "dahi", "ghee", "butter", "cream", "buttermilk", "chaas",
      "lassi", "raita", "whey", "casein", "khoya", "khoa", "mawa", "malai", "kefir", "skyr", "quark", "ricotta", "mozzarella",
      "cheddar", "parmesan", "feta", "labneh", "shrikhand", "kheer"],
    except: ["coconut milk", "almond milk", "oat milk", "soy milk", "soya milk", "rice milk", "cashew milk", "peanut butter",
      "almond butter", "nut butter", "cashew butter", "cocoa butter", "coconut cream", "coconut yogurt", "coconut yoghurt",
      "soy yogurt", "soya yogurt", "vegan cheese", "vegan butter", "butter beans", "cream of tartar", "plant based", "plant milk"],
  },
  egg: EGG,
  gluten: {
    words: ["wheat", "atta", "maida", "semolina", "suji", "sooji", "rava", "rawa", "dalia", "daliya", "barley", "rye", "bread",
      "toast", "bun", "pasta", "spaghetti", "macaroni", "noodles", "couscous", "bulgur", "seitan", "roti", "chapati",
      "chapathi", "phulka", "paratha", "naan", "puri", "poori", "kulcha", "bhatura", "pita", "tortilla", "wrap", "cracker",
      "biscuit", "cookie", "cake", "muffin", "croissant", "bagel", "soy sauce", "oats", "oat", "oatmeal", "malt", "beer",
      "breadcrumbs", "panko", "farro", "spelt", "vermicelli", "seviyan", "granola", "muesli", "flour"],
    except: ["jowar roti", "bajra roti", "ragi roti", "makki roti", "makki di roti", "rice roti", "akki roti", "millet roti",
      "rice noodles", "glass noodles", "corn tortilla", "rice flour", "besan flour", "gram flour", "chickpea flour",
      "almond flour", "coconut flour", "jowar flour", "bajra flour", "ragi flour", "corn flour", "cornflour", "rice vermicelli",
      "rice paper"],
  },
  soy: { words: ["soy", "soya", "soybean", "soybeans", "tofu", "tempeh", "edamame", "miso", "tamari", "nutrela", "tvp", "textured vegetable protein"] },
  fish: FISH,
  shellfish: SHELLFISH,
  sesame: { words: ["sesame", "til", "tahini", "gingelly", "hummus", "benne", "gomasio"] },
};

const DIET_RULES: Record<Diet, Rule[]> = {
  nonveg: [],
  egg: [MEAT, FISH, SHELLFISH],
  veg: [MEAT, FISH, SHELLFISH, EGG],
  vegan: [MEAT, FISH, SHELLFISH, EGG, RULES.dairy, { words: ["honey", "ghee"] }],
};

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function hit(text: string, rule: Rule) {
  // "gluten-free bread", "dairy free yogurt" and "eggless" are safe on purpose.
  let t = ` ${text.toLowerCase().replace(/[-_/]/g, " ")} `.replace(/\b((gluten|dairy|egg|nut|soy|lactose) free|eggless)\b[^,;]*/g, " ");
  for (const e of rule.except ?? []) t = t.replaceAll(e, " ");
  return rule.words.find((w) => new RegExp(`\\b${esc(w)}(e?s)?\\b`).test(t));
}

export type MealText = { name: string; ingredients: { item: string }[] };

// Returns why a meal is unsafe for this person; empty means safe.
export function problems(meal: MealText, allergies: readonly Allergy[], diet: Diet): string[] {
  const texts = [meal.name, ...meal.ingredients.map((i) => i.item)];
  const out: string[] = [];
  for (const a of allergies) {
    const w = texts.map((t) => hit(t, RULES[a])).find(Boolean);
    if (w) out.push(`${a}: ${w}`);
  }
  for (const rule of DIET_RULES[diet]) {
    const w = texts.map((t) => hit(t, rule)).find(Boolean);
    if (w) out.push(`${diet}: ${w}`);
  }
  return out;
}
