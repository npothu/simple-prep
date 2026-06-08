// Mock data for Mise meal planner
// Stores: keyed by id, with display name + functional color CSS var

window.STORES = [
  { id: "instacart-kroger",     name: "Instacart Kroger",     short: "Kroger",     colorVar: "--store-instacart-kroger" },
  { id: "instacart-publix",     name: "Instacart Publix",     short: "Publix",     colorVar: "--store-instacart-publix" },
  { id: "instacart-sprouts",    name: "Instacart Sprouts",    short: "Sprouts",    colorVar: "--store-instacart-sprouts" },
  { id: "amazon-fresh",         name: "Amazon Fresh",         short: "Fresh",      colorVar: "--store-amazon-fresh" },
  { id: "amazon-wholefoods",    name: "Amazon Whole Foods",   short: "Whole Foods", colorVar: "--store-amazon-wholefoods" },
  { id: "amazon-standard",      name: "Amazon Standard",      short: "Amazon",     colorVar: "--store-amazon-standard" },
];

window.UNITS = [
  "tsp", "tbsp", "cup", "fl oz", "pint", "quart", "gallon",
  "ml", "liter",
  "oz", "lb", "g", "kg",
  "each", "dozen", "pinch", "bunch", "clove",
  "can", "bag", "bottle", "jar", "box", "package"
];

// ----- Recipes (all vegetarian) -----
window.INITIAL_RECIPES = [
  {
    id: "r-stirfry",
    title: "Crispy Tofu Stir Fry",
    servings: 4,
    tags: ["tofu", "quick", "weeknight"],
    ingredients: [
      { id: "i1", qty: 2, unit: "package", name: "extra-firm tofu, 14 oz", brand: "Hodo Organic" },
      { id: "i2", qty: 1, unit: "each", name: "broccoli, head", brand: "" },
      { id: "i3", qty: 3, unit: "tbsp", name: "soy sauce", brand: "Kikkoman Less Sodium" },
      { id: "i4", qty: 1, unit: "tbsp", name: "sesame oil", brand: "" },
      { id: "i5", qty: 4, unit: "clove", name: "garlic", brand: "" },
      { id: "i6", qty: 2, unit: "cup", name: "jasmine rice", brand: "" },
      { id: "i7", qty: 1, unit: "tbsp", name: "ginger, fresh", brand: "" },
      { id: "i8", qty: 2, unit: "tbsp", name: "cornstarch", brand: "" },
    ],
    steps: [
      "Press tofu 15 minutes, cube, toss with cornstarch and salt.",
      "Heat sesame oil in a wok over high heat. Crisp tofu 6-8 minutes, turning.",
      "Add broccoli, garlic, and ginger; cook 3 minutes more.",
      "Add soy sauce, toss to coat, and serve over jasmine rice.",
    ],
  },
  {
    id: "r-bolognese",
    title: "Lentil Bolognese",
    servings: 6,
    tags: ["pasta", "meal prep", "italian"],
    ingredients: [
      { id: "b1", qty: 1.5, unit: "cup", name: "green lentils, dry", brand: "Bob's Red Mill" },
      { id: "b2", qty: 1, unit: "lb", name: "rigatoni", brand: "Barilla Protein+" },
      { id: "b3", qty: 1, unit: "can", name: "crushed tomatoes, 28 oz", brand: "San Marzano" },
      { id: "b4", qty: 1, unit: "each", name: "yellow onion, large", brand: "" },
      { id: "b5", qty: 2, unit: "each", name: "carrots", brand: "" },
      { id: "b6", qty: 4, unit: "clove", name: "garlic", brand: "" },
      { id: "b7", qty: 0.5, unit: "cup", name: "whole milk", brand: "" },
      { id: "b8", qty: 1, unit: "cup", name: "parmesan, grated", brand: "" },
      { id: "b9", qty: 2, unit: "tbsp", name: "tomato paste", brand: "" },
    ],
    steps: [
      "Finely dice onion, carrots, and garlic. Sauté in olive oil until soft.",
      "Stir in tomato paste; cook 2 minutes until brick-red.",
      "Add lentils, crushed tomatoes, and 2 cups water. Simmer 35 minutes.",
      "Stir in milk; simmer 5 more minutes until creamy.",
      "Cook rigatoni to al dente, then toss with sauce. Finish with parmesan.",
    ],
  },
  {
    id: "r-friedrice",
    title: "Egg Fried Rice",
    servings: 4,
    tags: ["rice", "quick", "weeknight"],
    ingredients: [
      { id: "f1", qty: 4, unit: "cup", name: "jasmine rice, cooked", brand: "" },
      { id: "f2", qty: 3, unit: "each", name: "eggs, large", brand: "" },
      { id: "f3", qty: 1, unit: "cup", name: "frozen peas and carrots", brand: "" },
      { id: "f4", qty: 3, unit: "each", name: "scallions", brand: "" },
      { id: "f5", qty: 2, unit: "tbsp", name: "soy sauce", brand: "Kikkoman Less Sodium" },
      { id: "f6", qty: 1, unit: "tbsp", name: "sesame oil", brand: "" },
    ],
    steps: [
      "Heat sesame oil in a wok. Scramble eggs lightly, set aside.",
      "Add peas and carrots; stir-fry 2 minutes.",
      "Add cold cooked rice, breaking up clumps. Toss 3 minutes.",
      "Stir in soy sauce, eggs, and scallions. Serve immediately.",
    ],
  },
  {
    id: "r-halloumi",
    title: "Sheet Pan Halloumi",
    servings: 2,
    tags: ["quick", "low carb", "mediterranean"],
    ingredients: [
      { id: "s1", qty: 1, unit: "package", name: "halloumi cheese, 8 oz", brand: "" },
      { id: "s2", qty: 1, unit: "lb", name: "asparagus", brand: "" },
      { id: "s3", qty: 1, unit: "each", name: "lemon", brand: "" },
      { id: "s4", qty: 2, unit: "tbsp", name: "olive oil", brand: "" },
      { id: "s5", qty: 1, unit: "tsp", name: "dijon mustard", brand: "" },
      { id: "s6", qty: 1, unit: "pint", name: "cherry tomatoes", brand: "" },
    ],
    steps: [
      "Heat oven to 425°F. Trim asparagus, toss with olive oil and tomatoes on a sheet pan.",
      "Slice halloumi into ½-inch planks; brush with dijon and olive oil.",
      "Roast vegetables 8 minutes, then add halloumi for 6-8 more minutes.",
      "Squeeze lemon over the top and serve.",
    ],
  },
  {
    id: "r-tacos",
    title: "Mushroom Carnitas Tacos",
    servings: 6,
    tags: ["mushroom", "mexican", "meal prep"],
    ingredients: [
      { id: "t1", qty: 2, unit: "lb", name: "king oyster mushrooms", brand: "" },
      { id: "t2", qty: 1, unit: "each", name: "orange", brand: "" },
      { id: "t3", qty: 1, unit: "each", name: "yellow onion", brand: "" },
      { id: "t4", qty: 1, unit: "tbsp", name: "cumin", brand: "" },
      { id: "t5", qty: 12, unit: "each", name: "corn tortillas, small", brand: "La Tortilleria" },
      { id: "t6", qty: 1, unit: "bunch", name: "cilantro, fresh", brand: "" },
      { id: "t7", qty: 1, unit: "tbsp", name: "smoked paprika", brand: "" },
    ],
    steps: [
      "Shred mushrooms by hand into rough pieces. Season with salt, cumin, and smoked paprika.",
      "Sear in a cast-iron skillet with a little oil until edges crisp, 10-12 minutes.",
      "Add a squeeze of orange juice and the diced onion. Toss to glaze.",
      "Serve in warm tortillas with chopped onion and cilantro.",
    ],
  },
  {
    id: "r-soup",
    title: "Tomato Soup",
    servings: 4,
    tags: ["soup", "vegetarian", "meal prep"],
    ingredients: [
      { id: "ts1", qty: 2, unit: "can", name: "whole tomatoes, 28 oz", brand: "San Marzano" },
      { id: "ts2", qty: 1, unit: "each", name: "yellow onion", brand: "" },
      { id: "ts3", qty: 4, unit: "tbsp", name: "butter, unsalted", brand: "Kerrygold" },
      { id: "ts4", qty: 0.5, unit: "cup", name: "heavy cream", brand: "" },
      { id: "ts5", qty: 1, unit: "tsp", name: "kosher salt", brand: "" },
    ],
    steps: [
      "Melt butter in a Dutch oven, sauté onion until translucent.",
      "Add tomatoes with juice and salt. Simmer 30 minutes.",
      "Blend until smooth with an immersion blender.",
      "Stir in cream, adjust salt, serve hot.",
    ],
  },
];

// ----- Lists -----
window.INITIAL_LISTS = [
  {
    id: "l-snacks",
    name: "Weekly Snacks",
    items: [
      { id: "ls1", qty: 6, unit: "each", name: "Honeycrisp apple", brand: "" },
      { id: "ls2", qty: 2, unit: "each", name: "Greek yogurt, strawberry", brand: "Chobani Flip" },
      { id: "ls3", qty: 1, unit: "box", name: "cheese crackers", brand: "Cheez-It Snap'd" },
      { id: "ls4", qty: 1, unit: "bag", name: "trail mix", brand: "Sprouts Cranberry Cashew" },
      { id: "ls5", qty: 2, unit: "each", name: "string cheese, 12-pack", brand: "" },
      { id: "ls6", qty: 1, unit: "bag", name: "roasted almonds, lightly salted", brand: "" },
    ],
    defaultStore: "instacart-publix",
  },
  {
    id: "l-staples",
    name: "Pantry Staples",
    items: [
      { id: "lp1", qty: 1, unit: "bottle", name: "olive oil, extra virgin", brand: "California Olive Ranch" },
      { id: "lp2", qty: 1, unit: "box", name: "kosher salt", brand: "Diamond Crystal" },
      { id: "lp3", qty: 1, unit: "bag", name: "all-purpose flour", brand: "King Arthur" },
      { id: "lp4", qty: 1, unit: "jar", name: "honey", brand: "" },
    ],
    defaultStore: "amazon-wholefoods",
  },
  {
    id: "l-household",
    name: "Household",
    items: [
      { id: "lh1", qty: 1, unit: "package", name: "paper towels", brand: "" },
      { id: "lh2", qty: 1, unit: "bottle", name: "dish soap", brand: "" },
      { id: "lh3", qty: 1, unit: "package", name: "trash bags, 13 gal", brand: "" },
    ],
    defaultStore: "amazon-standard",
  },
];

// ----- This week's plan -----
window.INITIAL_PLAN = {
  weekStart: "2026-05-18", // Monday
  meals: [
    { id: "m1", recipeId: "r-stirfry",   servings: 4, defaultStore: "instacart-kroger" },
    { id: "m2", recipeId: "r-bolognese", servings: 6, defaultStore: "instacart-kroger" },
    { id: "m3", recipeId: "r-halloumi",  servings: 2, defaultStore: "amazon-wholefoods" },
  ],
  activeLists: ["l-snacks"],
  quickAdds: [
    { id: "q1", qty: 1, unit: "bottle", name: "sparkling water, lime", brand: "Topo Chico", storeId: "instacart-kroger" },
    { id: "q2", qty: 1, unit: "bunch", name: "fresh basil", brand: "", storeId: null },
  ],
  // overrides per (storeId+ingredientKey) -- name overrides, check state, store moves
  itemState: {
    // [aggregatedKey]: { checked: bool, storeId: 'override-store' }
  },
  storeStatus: {
    // [storeId]: { status: 'draft'|'pending'|'confirmed', confirmedAt: ts }
  },
};

// ----- History -----
window.HISTORY = [
  {
    weekStart: "2026-05-11",
    weekLabel: "May 11 – 17, 2026",
    meals: [
      { title: "Crispy Tofu Stir Fry", servings: 4 },
      { title: "Lentil Bolognese", servings: 6 },
      { title: "Sheet Pan Halloumi", servings: 2 },
      { title: "Egg Fried Rice", servings: 4 },
    ],
    orders: [
      { store: "Instacart Kroger", colorVar: "--store-instacart-kroger", status: "confirmed", at: "May 12, 7:15 PM", items: 14, cost: 87.42 },
      { store: "Amazon Fresh",     colorVar: "--store-amazon-fresh", status: "confirmed", at: "May 12, 7:22 PM", items: 8, cost: 42.18 },
      { store: "Amazon Whole Foods", colorVar: "--store-amazon-wholefoods", status: "confirmed", at: "May 13, 10:00 AM", items: 3, cost: 26.63 },
    ],
    lists: ["Weekly Snacks"],
    quickAdds: [{ name: "Honeycrisp apple", qty: 6, unit: "each" }],
  },
  {
    weekStart: "2026-05-04",
    weekLabel: "May 4 – 10, 2026",
    meals: [
      { title: "Mushroom Carnitas Tacos", servings: 6 },
      { title: "Tomato Soup", servings: 4 },
    ],
    orders: [
      { store: "Instacart Publix", colorVar: "--store-instacart-publix", status: "confirmed", at: "May 5, 6:42 PM", items: 11, cost: 64.20 },
      { store: "Amazon Whole Foods", colorVar: "--store-amazon-wholefoods", status: "confirmed", at: "May 5, 6:50 PM", items: 5 },
    ],
    lists: ["Weekly Snacks", "Pantry Staples"],
    quickAdds: [],
  },
  {
    weekStart: "2026-04-27",
    weekLabel: "Apr 27 – May 3, 2026",
    meals: [
      { title: "Crispy Tofu Stir Fry", servings: 4 },
      { title: "Egg Fried Rice", servings: 4 },
      { title: "Sheet Pan Halloumi", servings: 2 },
    ],
    orders: [
      { store: "Instacart Kroger", colorVar: "--store-instacart-kroger", status: "confirmed", at: "Apr 28, 8:01 PM", items: 12, cost: 71.84 },
      { store: "Amazon Standard",  colorVar: "--store-amazon-standard", status: "confirmed", at: "Apr 28, 8:05 PM", items: 4, cost: 18.99 },
    ],
    lists: ["Weekly Snacks"],
    quickAdds: [],
  },
];

// ----- Helpers -----
window.findRecipe = function(id, recipes) {
  return (recipes || []).find(r => r.id === id)
    || window.INITIAL_RECIPES.find(r => r.id === id);
};
window.findList = function(id, lists) {
  return (lists || []).find(l => l.id === id)
    || window.INITIAL_LISTS.find(l => l.id === id);
};
window.findStore = function(id) {
  return window.STORES.find(s => s.id === id || s.slug === id);
};

// Format quantity nicely: integer if int, decimal otherwise
window.fmtQty = function(q) {
  if (q == null || q === "") return "";
  const n = Number(q);
  if (isNaN(n)) return String(q);
  if (Number.isInteger(n)) return String(n);
  // Common fractions
  const frac = n - Math.floor(n);
  const map = { 0.25: "¼", 0.33: "⅓", 0.5: "½", 0.67: "⅔", 0.75: "¾" };
  const k = Object.keys(map).find(k => Math.abs(frac - Number(k)) < 0.02);
  if (k) {
    const whole = Math.floor(n);
    return whole ? `${whole}${map[k]}` : map[k];
  }
  return n.toFixed(2).replace(/\.?0+$/, "");
};

// Build the aggregated shopping list from current plan + recipes + lists
window.aggregateList = function(plan, recipes, lists) {
  // groups by (name+unit) merged into the chosen storeId
  const items = []; // each: { key, name, brand, unit, qty, storeId, sources: [{kind, label, qty, unit}] }
  function push(name, brand, unit, qty, storeId, sourceLabel, sourceKind) {
    // simple merge by name+unit
    const key = `${name.toLowerCase()}__${unit}`;
    const existing = items.find(it => it.key === key && it.storeId === storeId);
    if (existing) {
      existing.qty = +(Number(existing.qty) + Number(qty)).toFixed(2);
      existing.sources.push({ kind: sourceKind, label: sourceLabel, qty, unit });
      if (!existing.brand && brand) existing.brand = brand;
    } else {
      items.push({
        key, name, brand, unit,
        qty: +Number(qty).toFixed(2),
        storeId,
        sources: [{ kind: sourceKind, label: sourceLabel, qty, unit }],
      });
    }
  }

  // recipes
  plan.meals.forEach(m => {
    const recipe = window.findRecipe(m.recipeId, recipes);
    if (!recipe) return;
    const scale = m.servings / recipe.servings;
    recipe.ingredients.forEach(ing => {
      push(ing.name, ing.brand, ing.unit, ing.qty * scale, m.defaultStore, recipe.title, "recipe");
    });
  });
  // lists
  plan.activeLists.forEach(lid => {
    const list = window.findList(lid, lists);
    if (!list) return;
    list.items.forEach(it => {
      push(it.name, it.brand, it.unit, it.qty, list.defaultStore, list.name, "list");
    });
  });
  // quick adds
  plan.quickAdds.forEach(q => {
    push(q.name, q.brand, q.unit, q.qty, q.storeId, "Quick add", "quick");
  });

  // Apply any per-item overrides (name change, move to different store, checked)
  const out = items.map(it => {
    const ovKey = `${it.key}__${it.storeId}`;
    const ov = plan.itemState && plan.itemState[ovKey];
    return {
      ...it,
      originalKey: ovKey,
      checked: ov && typeof ov.checked === "boolean" ? ov.checked : true,
      // store overrides applied through plan.itemState are handled in onDrop logic for clarity
      displayName: ov && ov.nameOverride ? ov.nameOverride : it.name,
    };
  });

  // Group by store
  const byStore = {};
  const unassigned = [];
  out.forEach(it => {
    if (!it.storeId) unassigned.push(it);
    else {
      byStore[it.storeId] = byStore[it.storeId] || [];
      byStore[it.storeId].push(it);
    }
  });

  return { byStore, unassigned };
};
