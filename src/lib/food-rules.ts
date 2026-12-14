// Allergy and diet checks run in code on every AI meal, so a missed allergen never reaches the user.

export const ALLERGIES = ["peanut", "tree_nut", "dairy", "egg", "gluten", "soy", "fish", "shellfish", "sesame"] as const;
// Foods people avoid for faith or custom (halal: pork and alcohol; Jain: onion, garlic and roots). Stored with the
// allergies and checked by the same code, so they never reach a plan or an AI reply either.
export const AVOIDS = ["beef", "pork", "alcohol", "root_veg"] as const;
export type Allergy = (typeof ALLERGIES)[number] | (typeof AVOIDS)[number];
export const RESTRICTIONS = [...ALLERGIES, ...AVOIDS];
export const DIETS = ["nonveg", "egg", "veg", "vegan"] as const;
export type Diet = (typeof DIETS)[number];

// free: the "X-free" phrases that clear this rule, and only this one ("gluten-free soy sauce" is still soy).
type Rule = { words: string[]; except?: string[]; free?: string };

const MEAT: Rule = {
  words: ["chicken", "mutton", "lamb", "goat", "beef", "pork", "bacon", "ham", "sausage", "turkey", "duck", "keema", "kheema",
    "salami", "pepperoni", "prosciutto", "veal", "venison", "meat", "meatball", "lard", "gelatin", "gelatine", "bone broth", "stock cube",
    "chorizo", "pancetta", "pastrami", "brisket", "steak", "mince", "jerky", "liver"],
  except: ["soya keema", "soy keema", "veg keema", "vegetable stock", "veg stock", "plant based meat", "mock meat", "cauliflower steak",
    "tofu steak", "mushroom steak", "cabbage steak", "celeriac steak", "veg mince", "soy mince", "soya mince", "plant mince", "vegan mince"],
  free: "meat free",
};
const FISH: Rule = {
  words: ["fish", "salmon", "tuna", "cod", "tilapia", "mackerel", "sardine", "anchovy", "anchovies", "trout", "rohu", "pomfret",
    "hilsa", "basa", "surmai", "bangda", "haddock", "halibut", "worcestershire", "herring", "pollock", "snapper", "sea bass", "swordfish",
    "catfish", "eel", "roe", "caviar", "bonito", "dashi", "kipper"],
  free: "fish free",
};
const SHELLFISH: Rule = {
  words: ["shrimp", "prawn", "crab", "lobster", "crayfish", "scallop", "clam", "mussel", "oyster", "squid", "octopus", "calamari", "scampi", "langoustine"],
  free: "shellfish free",
};
const EGG: Rule = {
  words: ["egg", "omelette", "omelet", "mayonnaise", "mayo", "meringue", "frittata", "shakshuka", "aioli", "custard", "brioche", "hollandaise",
    "carbonara", "quiche", "pavlova"],
  free: "egg free|eggless",
};

const RULES: Record<Allergy, Rule> = {
  peanut: { words: ["peanut", "groundnut", "moongphali", "mungfali", "satay", "arachis"], free: "peanut free" },
  tree_nut: {
    words: ["almond", "cashew", "walnut", "pistachio", "hazelnut", "pecan", "macadamia", "brazil nut", "pine nut", "badam",
      "kaju", "akhrot", "pista", "praline", "marzipan", "nutella", "nuts", "mixed nuts", "nut butter", "chironji", "pesto", "frangipane",
      "baklava", "nougat"],
    free: "nut free",
  },
  dairy: {
    words: ["milk", "paneer", "cheese", "curd", "yogurt", "yoghurt", "dahi", "ghee", "butter", "cream", "buttermilk", "chaas",
      "lassi", "raita", "whey", "casein", "khoya", "khoa", "mawa", "malai", "kefir", "skyr", "quark", "ricotta", "mozzarella",
      "cheddar", "parmesan", "feta", "labneh", "shrikhand", "kheer", "halloumi", "brie", "camembert", "gouda", "mascarpone", "gruyere",
      "emmental", "provolone", "burrata", "gorgonzola", "pecorino", "manchego", "edam", "queso", "tzatziki", "custard", "bechamel", "alfredo",
      "pesto", "creme fraiche", "fromage frais"],
    except: ["coconut milk", "almond milk", "oat milk", "soy milk", "soya milk", "rice milk", "cashew milk", "peanut butter",
      "almond butter", "nut butter", "cashew butter", "cocoa butter", "coconut cream", "coconut yogurt", "coconut yoghurt",
      "soy yogurt", "soya yogurt", "vegan cheese", "vegan butter", "butter beans", "cream of tartar", "plant based", "plant milk",
      "vegan pesto"],
    free: "dairy free|lactose free|milk free",
  },
  egg: EGG,
  gluten: {
    words: ["wheat", "atta", "maida", "semolina", "suji", "sooji", "rava", "rawa", "dalia", "daliya", "barley", "rye", "bread",
      "toast", "bun", "pasta", "spaghetti", "macaroni", "noodles", "couscous", "bulgur", "seitan", "roti", "chapati",
      "chapathi", "phulka", "paratha", "naan", "puri", "poori", "kulcha", "bhatura", "pita", "tortilla", "wrap", "cracker",
      "biscuit", "cookie", "cake", "muffin", "croissant", "bagel", "soy sauce", "oats", "oat", "oatmeal", "malt", "beer",
      "breadcrumbs", "panko", "farro", "spelt", "vermicelli", "seviyan", "granola", "muesli", "flour", "wholewheat", "penne", "fusilli",
      "farfalle", "rigatoni", "linguine", "fettuccine", "tagliatelle", "orzo", "lasagne", "lasagna", "ravioli", "tortellini", "gnocchi", "udon",
      "ramen", "soba", "pizza", "pancake", "waffle", "crepe", "dumpling", "wonton", "pastry", "scone", "pretzel", "crouton", "brioche"],
    except: ["jowar roti", "bajra roti", "ragi roti", "makki roti", "makki di roti", "rice roti", "akki roti", "millet roti",
      "rice noodles", "glass noodles", "corn tortilla", "rice flour", "besan flour", "gram flour", "chickpea flour",
      "almond flour", "coconut flour", "jowar flour", "bajra flour", "ragi flour", "corn flour", "cornflour", "rice vermicelli",
      "rice paper"],
    free: "gluten free",
  },
  soy: { words: ["soy", "soya", "soybean", "soybeans", "tofu", "tempeh", "edamame", "miso", "tamari", "nutrela", "tvp", "textured vegetable protein", "shoyu", "natto"], free: "soy free|soya free" },
  fish: FISH,
  shellfish: SHELLFISH,
  sesame: { words: ["sesame", "til", "tahini", "gingelly", "hummus", "benne", "gomasio", "za'atar", "zaatar", "baba ganoush", "baba ghanoush"], free: "sesame free" },
  beef: { words: ["beef", "veal", "steak", "brisket", "pastrami", "oxtail", "bresaola"], except: MEAT.except },
  pork: {
    words: ["pork", "bacon", "ham", "gammon", "prosciutto", "pancetta", "chorizo", "salami", "pepperoni", "lard", "gelatin", "gelatine",
      "sausage", "hot dog", "pulled pork", "spare ribs"],
    except: ["chicken sausage", "turkey sausage", "veg sausage", "vegan sausage", "vegetarian sausage", "plant based"],
  },
  alcohol: {
    words: ["wine", "beer", "rum", "vodka", "gin", "brandy", "whisky", "whiskey", "sherry", "mirin", "sake", "liqueur", "bourbon",
      "tequila", "cognac", "marsala", "vermouth", "prosecco", "champagne", "cider"],
    except: ["wine vinegar", "rice vinegar", "cider vinegar", "rice wine vinegar", "ginger beer", "root beer"],
  },
  root_veg: {
    words: ["onion", "garlic", "potato", "carrot", "beetroot", "beet", "radish", "mooli", "ginger", "turnip", "yam", "shallot", "leek",
      "scallion", "spring onion", "arbi", "taro", "cassava", "parsnip", "celeriac", "jicama", "sweet potato"],
  },
};

const DIET_RULES: Record<Diet, Rule[]> = {
  nonveg: [],
  egg: [MEAT, FISH, SHELLFISH],
  veg: [MEAT, FISH, SHELLFISH, EGG],
  vegan: [MEAT, FISH, SHELLFISH, EGG, RULES.dairy, { words: ["honey", "ghee"] }],
};

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function hit(text: string, rule: Rule) {
  // accents off first, so "gruyère" and "crème fraîche" match too
  let t = ` ${text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[-_/\u2010-\u2015\u2212]/g, " ")} `; // every dash: models write "peanut‑free" with U+2011 too
  // "gluten-free bread" and "eggless mayo" are safe on purpose, but a "free" phrase clears only the next two words, never
  // past "with", "and" or punctuation: "dairy-free yogurt with feta" and "a dairy-free idea. Or paneer" are still dairy.
  if (rule.free) t = t.replace(new RegExp(`\\b(${rule.free})\\b(\\s+(?!(with|and|or|plus)\\b)[a-z']+){0,2}`, "g"), " ");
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
