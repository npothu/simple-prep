// Mise — root app, routing, persistent state, tweaks panel

const { useState: useState_A, useEffect: useEffect_A } = React;

function decorateStore(store) {
  const key = store.name.toLowerCase();

  if (key.includes("kroger")) {
    return { ...store, slug: "instacart-kroger", short: "Kroger", colorVar: "--store-instacart-kroger" };
  }

  if (key.includes("publix")) {
    return { ...store, slug: "instacart-publix", short: "Publix", colorVar: "--store-instacart-publix" };
  }

  if (key.includes("sprouts")) {
    return { ...store, slug: "instacart-sprouts", short: "Sprouts", colorVar: "--store-instacart-sprouts" };
  }

  if (key.includes("fresh")) {
    return { ...store, slug: "amazon-fresh", short: "Fresh", colorVar: "--store-amazon-fresh" };
  }

  if (key.includes("whole")) {
    return { ...store, slug: "amazon-wholefoods", short: "Whole Foods", colorVar: "--store-amazon-wholefoods" };
  }

  return { ...store, slug: "amazon-standard", short: "Amazon", colorVar: "--store-amazon-standard" };
}


const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "accent": "#B7644A",
  "displayFont": "Bricolage Grotesque",
  "density": "comfortable"
}/*EDITMODE-END*/;

// Map a swatch hex to derived accent/hover/soft using oklch
const ACCENT_MAP = {
  "#B7644A": { a: "oklch(58% 0.105 38)", h: "oklch(52% 0.115 38)", s: "oklch(95% 0.022 38)" }, // terracotta
  "#566B86": { a: "oklch(50% 0.075 245)", h: "oklch(44% 0.085 245)", s: "oklch(95% 0.018 245)" }, // slate
  "#6C7843": { a: "oklch(52% 0.08 115)", h: "oklch(46% 0.09 115)", s: "oklch(95% 0.02 115)" }, // olive
  "#3B7884": { a: "oklch(53% 0.085 195)", h: "oklch(47% 0.095 195)", s: "oklch(95% 0.02 195)" }, // muted teal
};

function applyAccent(hex) {
  const v = ACCENT_MAP[hex] || ACCENT_MAP["#B7644A"];
  document.documentElement.style.setProperty("--accent", v.a);
  document.documentElement.style.setProperty("--accent-hover", v.h);
  document.documentElement.style.setProperty("--accent-soft", v.s);
}

function applyDisplayFont(font) {
  document.documentElement.style.setProperty("--font-display", `"${font}", system-ui, sans-serif`);
}

function applyDensity(d) {
  // Tweak just adjusts main padding; pages handle the rest
  document.documentElement.style.setProperty("--main-pad",
    d === "compact" ? "24px 32px" : d === "spacious" ? "56px 64px" : "40px 48px");
}

function App() {
  // route is "week" | "recipes" | "recipes/r-stirfry" | "lists" | "lists/l-snacks" | "history"
  const [route, setRoute] = useState_A("week");
  const [weekOffset, setWeekOffset] = useState_A(0);
  const [plan, setPlan] = useState_A(window.INITIAL_PLAN);
  const [recipes, setRecipes] = useState_A(window.INITIAL_RECIPES);
  const [lists, setLists] = useState_A(window.INITIAL_LISTS);
  const [settings, setSettings] = useState_A({ weekStart: "monday" });
  const [settingsOpen, setSettingsOpen] = useState_A(false);
  const [tweaks, setTweak] = window.useTweaks(TWEAK_DEFAULTS);
  const [storesLoaded, setStoresLoaded] = useState_A(false);
  const [recipesLoaded, setRecipesLoaded] = useState_A(false);
  const [loadError, setLoadError] = useState_A(null);

  // Apply tweaks
  useEffect_A(() => { applyAccent(tweaks.accent); }, [tweaks.accent]);
  useEffect_A(() => { applyDisplayFont(tweaks.displayFont); }, [tweaks.displayFont]);
  useEffect_A(() => { applyDensity(tweaks.density); }, [tweaks.density]);

  // stores
  useEffect_A(() => {
    let cancelled = false;
    async function loadStores() {
      try {
        const stores = await window.api.get("/api/stores");
        if (cancelled) return;
        window.STORES = stores.map(decorateStore);
        setStoresLoaded(true);
      } catch (err) {
        if (cancelled) return;
        console.error(err);
        setLoadError("Could not load stores from the API.")
        setStoresLoaded(true);
      }
    }
    loadStores();
    return () => {
      cancelled = true;
    };
  }, []);

  // recipes
  useEffect_A(() => {
    let cancelled = false;

    async function loadRecipes() {
      try {
        const recipesFromApi = await window.api.getRecipes();
        if (cancelled) return;

        setRecipes(recipesFromApi);
        setRecipesLoaded(true);
      } catch (err) {
        if (cancelled) return;

        console.error(err);
        setLoadError("Could not load recipes from the API.");
        setRecipesLoaded(true);
      }
    }

    loadRecipes();

    return () => {
      cancelled = true;
    };
  }, []);

  // Load recipe detail
  useEffect_A(() => {
    if (!route.startsWith("recipes/")) return;
    const id = route.split("/")[1];
    const recipe = recipes.find(r => r.id === id);
    if (!recipe) return;
    if (recipe.detailLoaded) return;

    let cancelled = false;

    async function loadRecipeDetail() {
      try {
        const recipeDetailFromApi = await window.api.getRecipeDetail(id);
        if (cancelled) return;
        setRecipes(currentRecipes =>
          currentRecipes.map(r =>
            r.id === recipeDetailFromApi.id
              ? recipeDetailFromApi : r
          )
        );
        setRecipesLoaded(true);
      } catch (err) {
        if (cancelled) return;
        console.error(err);
        setLoadError("Failed to load recipe detail from the API");
      }
    }
    loadRecipeDetail();
    return () => {
      cancelled = true;
    };
  }, [route, recipes]);

  if (!storesLoaded || !recipesLoaded) {
    return <div className="app"><main className="main">Loading…</main></div>;
  }

  if (loadError) {
    return <div className="app"><main className="main">{loadError}</main></div>;
  }

  // ---- Route helpers ----
  function go(r) { setRoute(r); }
  function openRecipe(id) { setRoute("recipes/" + id); }
  function openList(id) { setRoute("lists/" + id); }

  // ---- Mutators ----
  function updateRecipe(updated) {
    setRecipes(rs => rs.map(r => r.id === updated.id ? updated : r));
  }
  function deleteRecipe(id) {
    if (!confirm("Delete this recipe?")) return;
    setRecipes(rs => rs.filter(r => r.id !== id));
    // also remove from week
    setPlan(p => ({ ...p, meals: p.meals.filter(m => m.recipeId !== id) }));
    setRoute("recipes");
  }
  function newRecipe() {
    const now = Date.now();
    const r = {
      id: "r" + now,
      title: "Untitled recipe",
      servings: 4,
      tags: [],
      ingredients: [{ id: "i" + now, qty: "", unit: "each", name: "", brand: "" }],
      steps: [{ id: "s" + now, content: "", sortOrder: 0 }],
      detailLoaded: true,
    };
    setRecipes(rs => [...rs, r]);
    setRoute("recipes/" + r.id);
  }
  function addRecipeToWeek(recipe) {
    setPlan(p => {
      if (p.meals.some(m => m.recipeId === recipe.id)) return p;
      return {
        ...p,
        meals: [...p.meals, {
          id: "m" + Date.now(), recipeId: recipe.id,
          servings: recipe.servings, defaultStore: "instacart-kroger",
        }],
      };
    });
  }
  async function saveRecipe(recipe) {
    const savedRecipe = await window.api.updateRecipe(recipe);

    setRecipes(currentRecipes =>
      currentRecipes.map(r =>
        r.id === savedRecipe.id ? savedRecipe : r
      )
    );

    return savedRecipe;
  }

  function updateList(updated) {
    setLists(ls => ls.map(l => l.id === updated.id ? updated : l));
  }
  function deleteList(id) {
    if (!confirm("Delete this list?")) return;
    setLists(ls => ls.filter(l => l.id !== id));
    setPlan(p => ({ ...p, activeLists: p.activeLists.filter(lid => lid !== id) }));
    setRoute("lists");
  }
  function newList() {
    const l = {
      id: "l" + Date.now(),
      name: "Untitled list",
      items: [{ id: "li" + Date.now(), qty: "", unit: "each", name: "", brand: "" }],
      defaultStore: "instacart-kroger",
    };
    setLists(ls => [...ls, l]);
    setRoute("lists/" + l.id);
  }
  function toggleListActive(listId) {
    setPlan(p => {
      const has = p.activeLists.includes(listId);
      return {
        ...p,
        activeLists: has ? p.activeLists.filter(x => x !== listId) : [...p.activeLists, listId],
      };
    });
  }



  // ---- Route rendering ----
  let body;
  if (route === "week") {
    body = (
      <ThisWeekView
        plan={plan} setPlan={setPlan}
        recipes={recipes} lists={lists}
        weekOffset={weekOffset}
        onChangeWeek={(d) => setWeekOffset(o => Math.max(-1, Math.min(1, o + d)))}
        onOpenRecipe={openRecipe}
        onOpenList={openList}
      />
    );
  } else if (route === "recipes") {
    body = (
      <RecipesLibrary
        recipes={recipes}
        plan={plan}
        onOpen={openRecipe}
        onAddToWeek={addRecipeToWeek}
        onNew={newRecipe}
      />
    );
  } else if (route.startsWith("recipes/")) {
    const id = route.split("/")[1];
    const recipe = recipes.find(r => r.id === id);
    if (!recipe) body = <div>Recipe not found. <button className="btn btn--ghost" onClick={() => setRoute("recipes")}>Back</button></div>;
    else if (!recipe.detailLoaded) {
      body = <div>Loading recipe…</div>;
    }
    else {
      const inWeek = plan.meals.some(m => m.recipeId === id);
      body = (
        <RecipeEditor
          recipe={recipe}
          onUpdate={updateRecipe}
          onSave={saveRecipe}
          onDelete={() => deleteRecipe(id)}
          onBack={() => setRoute("recipes")}
          onAddToWeek={() => addRecipeToWeek(recipe)}
          alreadyInWeek={inWeek}
        />
      );
    }
  } else if (route === "lists") {
    body = <ListsLibrary lists={lists} onOpen={openList} onNew={newList} />;
  } else if (route.startsWith("lists/")) {
    const id = route.split("/")[1];
    const list = lists.find(l => l.id === id);
    if (!list) body = <div>List not found. <button className="btn btn--ghost" onClick={() => setRoute("lists")}>Back</button></div>;
    else {
      body = (
        <ListEditor
          list={list}
          plan={plan}
          onUpdate={updateList}
          onDelete={() => deleteList(id)}
          onBack={() => setRoute("lists")}
          onToggleActive={() => toggleListActive(id)}
        />
      );
    }
  } else if (route === "history") {
    body = <HistoryView />;
  }

  return (
    <div className="app">
      <Sidebar route={route} onRoute={go} onOpenSettings={() => setSettingsOpen(true)} />
      <main className="main" style={{ padding: "var(--main-pad, 40px 48px)" }}>
        {body}
      </main>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        setSettings={setSettings}
      />

      <TweaksPanel title="Tweaks">
        <TweakSection label="Theme">
          <TweakColor
            label="Accent"
            value={tweaks.accent}
            onChange={(v) => setTweak("accent", v)}
            options={["#B7644A", "#566B86", "#6C7843", "#3B7884"]}
          />
        </TweakSection>
        <TweakSection label="Typography">
          <TweakRadio
            label="Display font"
            value={tweaks.displayFont}
            onChange={(v) => setTweak("displayFont", v)}
            options={["Bricolage Grotesque", "Fraunces", "Schibsted Grotesk"]}
          />
        </TweakSection>
        <TweakSection label="Layout">
          <TweakRadio
            label="Density"
            value={tweaks.density}
            onChange={(v) => setTweak("density", v)}
            options={["compact", "comfortable", "spacious"]}
          />
        </TweakSection>
      </TweaksPanel>
    </div>
  );
}

// Bootstrap
const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);
