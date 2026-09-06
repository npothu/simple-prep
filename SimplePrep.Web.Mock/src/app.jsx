// Mise — root app, routing, persistent state, tweaks panel
import React from "react";
import { LoadingScreen, Wordmark } from "./components.jsx";
import { Button } from "@/components/ui/button";
import { Sidebar } from "./sidebar.jsx";
import { ThisWeekView } from "./this-week.jsx";
import { RecipesLibrary, RecipeEditor } from "./recipes.jsx";
import { ListsLibrary, ListEditor } from "./lists.jsx";
import { HistoryView, SettingsModal } from "./history-settings.jsx";
import { TweaksPanel, TweakSection, TweakColor, TweakRadio, useTweaks } from "./tweaks-panel.jsx";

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
  const root = document.documentElement.style;
  root.setProperty("--primary", v.a);
  root.setProperty("--primary-hover", v.h);
  root.setProperty("--accent", v.s);
  root.setProperty("--accent-foreground", v.a);
  root.setProperty("--ring", v.a);
}

function applyDisplayFont(font) {
  document.documentElement.style.setProperty("--display-font", `"${font}", system-ui, sans-serif`);
}

function applyDensity(d) {
  // Tweak just adjusts main padding; pages handle the rest
  document.documentElement.style.setProperty("--main-pad",
    d === "compact" ? "24px 32px" : d === "spacious" ? "56px 64px" : "40px 48px");
}

function parseDateOnly(value) {
  return new Date(`${value}T00:00:00`);
}

function formatDateOnly(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function App({ account, onSignOut }) {
  // route is "week" | "recipes" | "recipes/r-stirfry" | "lists" | "lists/l-snacks" | "history"
  const [route, setRoute] = useState_A("week");
  const [weekOffset, setWeekOffset] = useState_A(0);
  const [plan, setPlan] = useState_A(window.INITIAL_PLAN);
  const [recipes, setRecipes] = useState_A(window.INITIAL_RECIPES);
  const [lists, setLists] = useState_A(window.INITIAL_LISTS);
  const [settings, setSettings] = useState_A({ weekStart: "monday" });
  const [settingsOpen, setSettingsOpen] = useState_A(false);
  const [tweaks, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const [storesLoaded, setStoresLoaded] = useState_A(false);
  const [recipesLoaded, setRecipesLoaded] = useState_A(false);
  const [listsLoaded, setListsLoaded] = useState_A(false);
  const [planLoaded, setPlanLoaded] = useState_A(false);
  const [creatingRecipe, setCreatingRecipe] = useState_A(false);
  const [creatingList, setCreatingList] = useState_A(false);
  const [changingWeek, setChangingWeek] = useState_A(false);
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

  // lists
  useEffect_A(() => {
    let cancelled = false;

    async function loadLists() {
      try {
        const listsFromApi = await window.api.getShoppingLists();
        if (cancelled) return;

        setLists(listsFromApi);
        setListsLoaded(true);
      } catch (err) {
        if (cancelled) return;

        console.error(err);
        setLoadError("Could not load shopping lists from the API.");
        setListsLoaded(true);
      }
    }

    loadLists();

    return () => {
      cancelled = true;
    };
  }, []);

  // current weekly plan
  useEffect_A(() => {
    if (!storesLoaded || !recipesLoaded || !listsLoaded || planLoaded) return;
    let cancelled = false;

    async function loadCurrentWeek() {
      try {
        const planFromApi = await window.api.getCurrentWeek(recipes);
        if (cancelled) return;

        setPlan(planFromApi);
        setPlanLoaded(true);
      } catch (err) {
        if (cancelled) return;

        console.error(err);
        setLoadError("Could not load the current weekly plan from the API.");
        setPlanLoaded(true);
      }
    }

    loadCurrentWeek();

    return () => {
      cancelled = true;
    };
  }, [storesLoaded, recipesLoaded, listsLoaded, planLoaded]);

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

  // Preload recipe details for meals so frontend aggregation still has ingredients.
  useEffect_A(() => {
    if (!planLoaded) return;
    const mealRecipeIds = plan.meals.map(m => m.recipeId);
    const missingRecipeIds = mealRecipeIds.filter(id => {
      const recipe = recipes.find(r => r.id === id);
      return recipe && !recipe.detailLoaded;
    });
    if (missingRecipeIds.length === 0) return;

    let cancelled = false;

    async function loadMealRecipeDetails() {
      try {
        const details = await Promise.all(missingRecipeIds.map(id => window.api.getRecipeDetail(id)));
        if (cancelled) return;

        setRecipes(currentRecipes =>
          currentRecipes.map(recipe =>
            details.find(detail => detail.id === recipe.id) || recipe
          )
        );
      } catch (err) {
        if (cancelled) return;
        console.error(err);
      }
    }

    loadMealRecipeDetails();

    return () => {
      cancelled = true;
    };
  }, [planLoaded, plan, recipes]);

  // Preload active list details so frontend aggregation still has list items.
  useEffect_A(() => {
    if (!planLoaded) return;
    const missingListIds = plan.activeLists.filter(id => {
      const list = lists.find(l => l.id === id);
      return list && !list.detailLoaded;
    });
    if (missingListIds.length === 0) return;

    let cancelled = false;

    async function loadActiveListDetails() {
      try {
        const details = await Promise.all(missingListIds.map(id => {
          const existingList = lists.find(l => l.id === id);
          return window.api.getShoppingListDetail(id, existingList);
        }));
        if (cancelled) return;

        setLists(currentLists =>
          currentLists.map(list =>
            details.find(detail => detail.id === list.id) || list
          )
        );
      } catch (err) {
        if (cancelled) return;
        console.error(err);
      }
    }

    loadActiveListDetails();

    return () => {
      cancelled = true;
    };
  }, [planLoaded, plan, lists]);

  // Load shopping list detail
  useEffect_A(() => {
    if (!route.startsWith("lists/")) return;
    const id = route.split("/")[1];
    const list = lists.find(l => l.id === id);
    if (!list) return;
    if (list.detailLoaded) return;

    let cancelled = false;

    async function loadListDetail() {
      try {
        const listDetailFromApi = await window.api.getShoppingListDetail(id, list);
        if (cancelled) return;
        setLists(currentLists =>
          currentLists.map(l =>
            l.id === listDetailFromApi.id
              ? listDetailFromApi : l
          )
        );
      } catch (err) {
        if (cancelled) return;
        console.error(err);
        setLoadError("Failed to load shopping list detail from the API");
      }
    }

    loadListDetail();

    return () => {
      cancelled = true;
    };
  }, [route, lists]);

  if (!storesLoaded || !recipesLoaded || !listsLoaded || !planLoaded) {
    return <LoadingScreen message="Getting your week ready…" />;
  }

  if (loadError) {
    return (
      <div className="app-shell">
        <main id="main-content" className="app-main" tabIndex={-1}>{loadError}</main>
      </div>
    );
  }

  // ---- Route helpers ----
  function go(r) { setRoute(r); }
  function openRecipe(id) { setRoute("recipes/" + id); }
  function openList(id) { setRoute("lists/" + id); }

  // ---- Mutators ----
  function updateRecipe(updated) {
    setRecipes(rs => rs.map(r => r.id === updated.id ? updated : r));
  }
  async function deleteRecipe(id) {
    if (!confirm("Delete this recipe?")) return;
    await window.api.deleteRecipe(id);
    setRecipes(rs => rs.filter(r => r.id !== id));
    // also remove from week
    setPlan(p => ({ ...p, meals: p.meals.filter(m => m.recipeId !== id) }));
    setRoute("recipes");
  }
  async function newRecipe() {
    if (creatingRecipe) return;
    setCreatingRecipe(true);
    try {
      const recipe = await window.api.createRecipe();
      setRecipes(rs => [...rs, recipe]);
      setRoute("recipes/" + recipe.id);
    } catch (err) {
      console.error(err);
      setLoadError("Could not create recipe.");
    } finally {
      setCreatingRecipe(false);
    }
  }
  async function addRecipeToWeek(recipe) {
    try {
      if (plan.meals.some(m => m.recipeId === recipe.id)) return;
      const defaultStoreId = window.STORES[0]?.id;
      if (!defaultStoreId) return;

      const updatedPlan = await window.api.addWeeklyPlanMeal(plan.id, recipe, defaultStoreId, recipes);
      setPlan(updatedPlan);
    } catch (err) {
      console.error(err);
    }
  }
  async function toggleRecipeInWeek(recipe) {
    const existingMeal = plan.meals.find(m => m.recipeId === recipe.id);

    if (existingMeal) {
      await removeMealFromWeek(existingMeal.id);
      return;
    }

    await addRecipeToWeek(recipe);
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
  async function deleteList(id) {
    if (!confirm("Delete this list?")) return;
    await window.api.deleteShoppingList(id);
    setLists(ls => ls.filter(l => l.id !== id));
    setPlan(p => ({ ...p, activeLists: p.activeLists.filter(lid => lid !== id) }));
    setRoute("lists");
  }
  async function newList() {
    if (creatingList) return;
    setCreatingList(true);
    try {
      const list = await window.api.createShoppingList();
      setLists(ls => [...ls, list]);
      setRoute("lists/" + list.id);
    } catch (err) {
      console.error(err);
      setLoadError("Could not create shopping list.");
    } finally {
      setCreatingList(false);
    }
  }
  async function toggleListActive(listId) {
    try {
      const has = plan.activeLists.includes(listId);

      if (has) {
        await window.api.deleteWeeklyPlanList(plan.id, listId);
        setPlan(p => ({
          ...p,
          activeLists: p.activeLists.filter(x => x !== listId),
          planLists: (p.planLists || []).filter(x => x.shoppingListId !== listId)
        }));
        return;
      }

      const updatedPlan = await window.api.addWeeklyPlanList(plan.id, listId, recipes);
      setPlan(updatedPlan);
    } catch (err) {
      console.error(err);
    }
  }

  async function saveList(list) {
    const savedList = await window.api.updateShoppingList(list);

    setLists(currentLists =>
      currentLists.map(l =>
        l.id === savedList.id ? savedList : l
      )
    );

    return savedList;
  }

  async function updateMealInWeek(mealId, changes) {
    const meal = plan.meals.find(m => m.id === mealId);
    if (!meal) return;
    const recipe = recipes.find(r => r.id === meal.recipeId);
    const updatedPlan = await window.api.updateWeeklyPlanMeal(plan.id, meal, recipe, changes, recipes);
    setPlan(updatedPlan);
  }

  async function removeMealFromWeek(mealId) {
    await window.api.deleteWeeklyPlanMeal(plan.id, mealId);
    setPlan(p => ({
      ...p,
      meals: p.meals.filter(m => m.id !== mealId)
    }));
  }

  async function addListToWeek(list) {
    if (plan.activeLists.includes(list.id)) return;
    const updatedPlan = await window.api.addWeeklyPlanList(plan.id, list.id, recipes);
    setPlan(updatedPlan);
  }

  async function removeListFromWeek(listId) {
    await window.api.deleteWeeklyPlanList(plan.id, listId);
    setPlan(p => ({
      ...p,
      activeLists: p.activeLists.filter(id => id !== listId),
      planLists: (p.planLists || []).filter(l => l.shoppingListId !== listId)
    }));
  }

  async function addQuickAddToWeek(item) {
    const updatedPlan = await window.api.addWeeklyPlanQuickAdd(plan.id, item, recipes);
    setPlan(updatedPlan);
  }

  async function removeQuickAddFromWeek(quickAddId) {
    await window.api.deleteWeeklyPlanQuickAdd(plan.id, quickAddId);
    setPlan(p => ({
      ...p,
      quickAdds: p.quickAdds.filter(q => q.id !== quickAddId)
    }));
  }

  async function changeWeek(direction) {
    if (changingWeek) return;
    setChangingWeek(true);

    try {
      const currentWeekStart = parseDateOnly(plan.weekStartDate);
      const nextWeekStart = addDays(currentWeekStart, direction * 7);
      const nextPlan = await window.api.getWeekByDate(formatDateOnly(nextWeekStart), recipes);

      setPlan(nextPlan);
      setWeekOffset(o => o + direction);
    } catch (err) {
      console.error(err);
      setLoadError("Could not load the requested weekly plan from the API.");
    } finally {
      setChangingWeek(false);
    }
  }



  // ---- Route rendering ----
  let body;
  if (route === "week") {
    body = (
      <ThisWeekView
        plan={plan} setPlan={setPlan}
        recipes={recipes} lists={lists}
        weekOffset={weekOffset}
        changingWeek={changingWeek}
        onChangeWeek={changeWeek}
        onOpenRecipe={openRecipe}
        onOpenList={openList}
        onAddMeal={addRecipeToWeek}
        onUpdateMeal={updateMealInWeek}
        onRemoveMeal={removeMealFromWeek}
        onAddList={addListToWeek}
        onRemoveList={removeListFromWeek}
        onAddQuickAdd={addQuickAddToWeek}
        onRemoveQuickAdd={removeQuickAddFromWeek}
      />
    );
  } else if (route === "recipes") {
    body = (
      <RecipesLibrary
        recipes={recipes}
        plan={plan}
        onOpen={openRecipe}
        onToggleThisWeek={toggleRecipeInWeek}
        onNew={newRecipe}
        creating={creatingRecipe}
      />
    );
  } else if (route.startsWith("recipes/")) {
    const id = route.split("/")[1];
    const recipe = recipes.find(r => r.id === id);
    if (!recipe) body = <div>Recipe not found. <Button variant="ghost" onClick={() => setRoute("recipes")}>Back</Button></div>;
    else if (!recipe.detailLoaded) {
      body = <LoadingScreen variant="inline" message="Loading recipe…" />;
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
          onToggleThisWeek={() => toggleRecipeInWeek(recipe)}
          alreadyInWeek={inWeek}
        />
      );
    }
  } else if (route === "lists") {
    body = <ListsLibrary lists={lists} onOpen={openList} onNew={newList} creating={creatingList} />;
  } else if (route.startsWith("lists/")) {
    const id = route.split("/")[1];
    const list = lists.find(l => l.id === id);
    if (!list) body = <div>List not found. <Button variant="ghost" onClick={() => setRoute("lists")}>Back</Button></div>;
    else if (!list.detailLoaded) {
      body = <LoadingScreen variant="inline" message="Loading list…" />;
    }
    else {
      body = (
        <ListEditor
          list={list}
          plan={plan}
          onUpdate={updateList}
          onSave={saveList}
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
    <div className="app-shell">
      <a href="#main-content" className="skip-link">Skip to content</a>
      <Sidebar route={route} onRoute={go} onOpenSettings={() => setSettingsOpen(true)} account={account} onSignOut={onSignOut} />
      <main id="main-content" className="app-main" tabIndex={-1}>
        <div key={route} className="page-enter">{body}</div>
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

function SignInScreen({ onSignIn, busy, error }) {
  return (
    <div className="sign-in-screen flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
      <Wordmark className="text-[40px]" />
      <p className="m-0 text-muted-foreground">Sign in to plan your week.</p>
      <Button onClick={onSignIn} disabled={busy}>
        {busy ? "Signing in…" : "Sign in"}
      </Button>
      {error && <p className="max-w-90 text-center text-destructive">{error}</p>}
    </div>
  );
}

function AuthGate() {
  // null = MSAL still initializing; afterwards holds the signed-in account or false.
  const [account, setAccount] = useState_A(null);
  const [authReady, setAuthReady] = useState_A(false);
  const [signingIn, setSigningIn] = useState_A(false);
  const [authError, setAuthError] = useState_A(null);

  useEffect_A(() => {
    window.auth.initAuth()
      .then(() => {
        setAccount(window.auth.getAccount());
        setAuthReady(true);
      })
      .catch(err => {
        console.error(err);
        setAuthError("Could not initialize sign-in. Check the console for details.");
        setAuthReady(true);
      });
  }, []);

  async function handleSignIn() {
    setSigningIn(true);
    setAuthError(null);
    try {
      setAccount(await window.auth.login());
    } catch (err) {
      // user_cancelled / popup closed is a normal outcome, not an error state
      console.error(err);
      if (err.errorCode !== "user_cancelled") {
        setAuthError(err.message || "Sign-in failed.");
      }
    } finally {
      setSigningIn(false);
    }
  }

  async function handleSignOut() {
    try {
      await window.auth.logout();
    } catch (err) {
      console.error(err);
    }
    setAccount(window.auth.getAccount());
  }

  if (!authReady) return <LoadingScreen message="Getting ready…" />;
  if (!account) return <SignInScreen onSignIn={handleSignIn} busy={signingIn} error={authError} />;
  return <App account={account} onSignOut={handleSignOut} />;
}

export { AuthGate };
