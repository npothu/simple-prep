// Recipes library + editor
import React from "react";
import { Search } from "lucide-react";
import { Icon, AutoTextarea } from "./components.jsx";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card } from "@/components/ui/card";

const { useState: useState_R, useMemo: useMemo_R, useRef: useRef_R } = React;

// Ghost input base (old .input--ghost)
const GHOST_INPUT =
  "w-full rounded-md border border-transparent bg-transparent text-sm text-foreground outline-none transition-colors duration-100 placeholder:text-quaternary hover:bg-muted focus:border-primary focus:bg-card";

function RecipesLibrary({ recipes, plan, onOpen, onToggleThisWeek, onNew, creating }) {
  const [q, setQ] = useState_R("");
  const [activeTag, setActiveTag] = useState_R("all");

  const allTags = useMemo_R(() => {
    const t = new Set();
    recipes.forEach(r => (r.tags || []).forEach(tag => t.add(tag)));
    return ["all", ...Array.from(t)];
  }, [recipes]);

  const filtered = recipes.filter(r => {
    const matchQ = !q || r.title.toLowerCase().includes(q.toLowerCase()) ||
      (r.ingredients || []).some(i => i.name.toLowerCase().includes(q.toLowerCase()));
    const matchTag = activeTag === "all" || (r.tags || []).includes(activeTag);
    return matchQ && matchTag;
  });

  const inWeek = new Set(plan.meals.map(m => m.recipeId));

  return (
    <div>
      <div className="mb-10 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-4">
          <h1 className="m-0 font-display text-[34px] font-semibold leading-[1.1] tracking-[-0.02em] text-foreground">Recipes</h1>
          <Button onClick={onNew} disabled={creating}>
            <Icon name="plus" /> {creating ? "Creating..." : "New recipe"}
          </Button>
        </div>
      </div>

      <div className="mb-5 flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-[11px] size-3.5 -translate-y-1/2 text-tertiary" />
          <Input
            className="pl-[34px]"
            aria-label="Search recipes or ingredients"
            placeholder="Search recipes or ingredients…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <span className="font-mono text-xs text-tertiary">{filtered.length} of {recipes.length}</span>
      </div>

      <div className="mb-8 flex flex-wrap gap-2">
        {allTags.map(t => (
          <button
            key={t}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1 rounded-full border border-transparent bg-muted px-3 py-1.5 text-sm text-muted-foreground transition-colors duration-100 hover:border-border hover:bg-background",
              activeTag === t && "border-transparent bg-accent text-primary hover:border-transparent hover:bg-accent"
            )}
            aria-pressed={activeTag === t}
            onClick={() => setActiveTag(t)}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 min-[1500px]:grid-cols-4">
        {filtered.map(r => (
          <Card
            key={r.id}
            className="flex min-h-[180px] cursor-pointer flex-col gap-3 p-5 transition-all hover:-translate-y-px hover:border-border-strong"
            onClick={() => onOpen(r.id)}
          >
            <h3 className="m-0 font-display text-lg font-medium leading-[1.2] tracking-[-0.01em] text-foreground"><button className="cursor-pointer text-left hover:text-primary" onClick={(e) => { e.stopPropagation(); onOpen(r.id); }}>{r.title}</button></h3>
            <div className="font-mono text-xs text-tertiary">{r.servings} servings</div>
            <div className="flex flex-wrap gap-1">
              {(r.tags || []).map(t => (
                <span key={t} className="inline-flex cursor-default items-center gap-1 rounded-full border border-transparent bg-muted px-[7px] py-0.5 text-[11px] text-muted-foreground">
                  {t}
                </span>
              ))}
            </div>
            <div className="mt-auto flex items-center justify-between">
              <Button
                variant={inWeek.has(r.id) ? "default" : "secondary"}
                size="sm"
                onClick={(e) => { e.stopPropagation(); onToggleThisWeek(r); }}
              >
                {inWeek.has(r.id) ? (
                  <><Icon name="check" size={12} /> This week</>
                ) : (
                  "+ This week"
                )}
              </Button>
            </div>
          </Card>
        ))}
        {filtered.length === 0 && (
          <div className="col-span-full rounded-xl border border-dashed border-border p-12 text-center text-tertiary">
            No recipes match. Try a different search or tag.
          </div>
        )}
      </div>
    </div>
  );
}

// ---------- Editor ----------

// Parse a free-typed line like "2 cups flour", "1 egg", or just "bread" into
// { qty, unit, name }. Common case defaults: missing qty -> "1", missing unit -> "each".
const UNIT_SYNONYMS = {
  tablespoon: "tbsp", tablespoons: "tbsp", tbsps: "tbsp",
  teaspoon: "tsp", teaspoons: "tsp", tsps: "tsp",
  ounce: "oz", ounces: "oz", ozs: "oz",
  pound: "lb", pounds: "lb", lbs: "lb",
  gram: "g", grams: "g", gr: "g",
  kilogram: "kg", kilograms: "kg", kilo: "kg", kilos: "kg",
  milliliter: "ml", milliliters: "ml", millilitre: "ml",
  litre: "liter", litres: "liter", liters: "liter", l: "liter",
  cups: "cup", pints: "pint", quarts: "quart", gallons: "gallon",
  cans: "can", bags: "bag", bottles: "bottle", jars: "jar",
  boxes: "box", packages: "package", pkg: "package", pkgs: "package",
  cloves: "clove", bunches: "bunch", pinches: "pinch", dozens: "dozen",
};

function parseIngredientLine(line) {
  const raw = (line || "").trim();
  if (!raw) return null;

  const unitLookup = {};
  (window.UNITS || []).forEach(u => { unitLookup[u.toLowerCase()] = u; });

  const tokens = raw.split(/\s+/);
  let qty = "";

  // Leading quantity: integer, decimal, simple fraction, or mixed "1 1/2".
  const numRe = /^\d+(\.\d+)?$|^\d+\/\d+$/;
  if (numRe.test(tokens[0])) {
    qty = tokens.shift();
    if (tokens.length && /^\d+$/.test(qty) && /^\d+\/\d+$/.test(tokens[0])) {
      qty += " " + tokens.shift();
    }
  }

  // Only treat the next token as a unit if something is left to be the name.
  let unit = "each";
  if (tokens.length >= 2) {
    const cand = tokens[0].toLowerCase().replace(/\.$/, "");
    const resolved = unitLookup[cand] || unitLookup[UNIT_SYNONYMS[cand]];
    if (resolved) {
      unit = resolved;
      tokens.shift();
    }
  }

  const name = tokens.join(" ").trim();
  if (!name) return null;
  return { qty: qty || "1", unit, name };
}

function QuickAddIngredient({ onAdd }) {
  const [val, setVal] = useState_R("");
  const inputRef = useRef_R(null);

  function commit() {
    const lines = val.split(/\n/).map(l => l.trim()).filter(Boolean);
    const parsed = lines.map(parseIngredientLine).filter(Boolean);
    if (!parsed.length) return;
    onAdd(parsed);
    setVal("");
    if (inputRef.current) inputRef.current.focus();
  }

  return (
    <div className="mt-2 flex items-center gap-2 rounded-lg border border-dashed border-border px-2.5 py-1 text-tertiary transition-colors duration-100 focus-within:border-solid focus-within:border-primary focus-within:text-primary">
      <Icon name="plus" size={14} />
      <input
        ref={inputRef}
        className={cn(GHOST_INPUT, "flex-1 px-1 py-1.5")}
        placeholder="Type an ingredient and press Enter — e.g. “2 cups flour”, “1 egg”, “bread”"
        value={val}
        onChange={(e) => setVal(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") { e.preventDefault(); commit(); }
        }}
      />
    </div>
  );
}

function IngredientRowEditor({ ing, isLast, onChange, onDelete, onEnter, onBackspaceEmpty, rowRef }) {
  return (
    <div
      className="group relative grid grid-cols-[16px_56px_86px_1fr_auto] items-start gap-2 border-t border-transparent py-1.5 hover:bg-card"
      ref={rowRef}
    >
      <span className="flex h-9 cursor-grab items-center justify-center text-quaternary opacity-0 transition-opacity duration-100 group-hover:opacity-100">
        <Icon name="grip" size={14} />
      </span>
      <input
        className={cn(GHOST_INPUT, "px-2 py-1.5 text-right font-mono text-[13px]")}
        value={ing.qty}
        onChange={(e) => onChange({ ...ing, qty: e.target.value })}
        placeholder="0"
      />
      <Select
        className="py-1.5 pr-6 pl-2 text-[13px]"
        value={ing.unit}
        onChange={(e) => onChange({ ...ing, unit: e.target.value })}
      >
        {window.UNITS.map(u => <option key={u} value={u}>{u}</option>)}
      </Select>
      <div className="flex min-w-0 flex-col gap-0.5">
        <input
          className={cn(GHOST_INPUT, "px-2 py-1.5 font-medium")}
          placeholder="ingredient name"
          value={ing.name}
          onChange={(e) => onChange({ ...ing, name: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === "Enter" && isLast) {
              e.preventDefault();
              onEnter();
            } else if (e.key === "Backspace" && !ing.name && !ing.brand) {
              if (onBackspaceEmpty) { e.preventDefault(); onBackspaceEmpty(); }
            }
          }}
        />
        <input
          className="w-full rounded-[4px] border border-transparent bg-transparent px-2 py-1 text-xs text-tertiary outline-none transition-colors duration-100 placeholder:text-quaternary hover:border-border hover:bg-card focus:border-primary focus:bg-card focus:ring-2 focus:ring-accent"
          placeholder="brand / product line (optional)"
          value={ing.brand}
          onChange={(e) => onChange({ ...ing, brand: e.target.value })}
        />
      </div>
      <Button
        variant="ghost"
        size="icon"
        className="mt-1 opacity-0 transition-opacity duration-100 group-hover:opacity-100"
        onClick={onDelete}
        title="Delete row"
      >
        <Icon name="x" size={13} />
      </Button>
    </div>
  );
}

function RecipeEditor({ recipe, onUpdate, onDelete, onSave, onBack, onToggleThisWeek, alreadyInWeek }) {
  const [saveState, setSaveState] = useState_R("idle");
  const [saveMessage, setSaveMessage] = useState_R("");
  const [isDirty, setIsDirty] = useState_R(false);
  const markEdited = () => {
    setIsDirty(true);
    if (saveState === "saved" || saveState === "error") {
      setSaveState("idle");
      setSaveMessage("");
    }
  };
  const steps = (recipe.steps || []).map((step, idx) =>
    typeof step === "string"
      ? { id: "legacy-step-" + idx, content: step, sortOrder: idx }
      : step
  );

  function setField(key, val) {
    onUpdate({ ...recipe, [key]: val });
    markEdited();
  }
  function updateIng(idx, ing) {
    const ings = [...recipe.ingredients];
    ings[idx] = ing;
    onUpdate({ ...recipe, ingredients: ings });
    markEdited();
  }
  function deleteIng(idx) {
    const ings = recipe.ingredients.filter((_, i) => i !== idx);
    onUpdate({ ...recipe, ingredients: ings });
    markEdited();
  }
  function addIng() {
    onUpdate({
      ...recipe,
      ingredients: [...recipe.ingredients, { id: "i" + Date.now(), qty: "1", unit: "each", name: "", brand: "" }],
    });
    markEdited();
  }
  function addParsedIngredients(parsed) {
    if (!parsed || !parsed.length) return;
    const base = Date.now();
    const newOnes = parsed.map((p, i) => ({
      id: "i" + base + "-" + i, qty: p.qty, unit: p.unit, name: p.name, brand: "",
    }));
    onUpdate({ ...recipe, ingredients: [...recipe.ingredients, ...newOnes] });
    markEdited();
  }
  function updateStep(idx, val) {
    const nextSteps = steps.map((step, i) =>
      i === idx ? { ...step, content: val } : step
    );
    onUpdate({ ...recipe, steps: nextSteps });
    markEdited();
  }
  function deleteStep(idx) {
    onUpdate({ ...recipe, steps: steps.filter((_, i) => i !== idx) });
    markEdited();
  }
  function addStep() {
    onUpdate({
      ...recipe,
      steps: [
        ...steps,
        { id: "s" + Date.now(), content: "", sortOrder: steps.length },
      ],
    });
    markEdited();
  }
  function addTag(tag) {
    if (!tag.trim() || recipe.tags.includes(tag)) return;
    onUpdate({ ...recipe, tags: [...recipe.tags, tag.trim()] });
    markEdited();
  }
  function removeTag(tag) {
    onUpdate({ ...recipe, tags: recipe.tags.filter(t => t !== tag) });
    markEdited();
  }
  async function saveRecipe() {
    if (!isDirty) return;
    if (!recipe.title.trim()) {
      setSaveState("error");
      setSaveMessage("Recipe title is required");
      return;
    }
    if (!(recipe.ingredients || []).some(i => i.name?.trim())) {
      setSaveState("error");
      setSaveMessage("Add at least one ingredient");
      return;
    }
    if (!steps.some(s => s.content?.trim())) {
      setSaveState("error");
      setSaveMessage("Add at least one instruction");
      return;
    }

    try {
      setSaveState("saving");
      setSaveMessage("");
      await onSave({ ...recipe, steps });
      setSaveState("saved");
      setSaveMessage("Saved");
      setIsDirty(false);
      setTimeout(() => setSaveState("idle"), 1800);
    } catch (err) {
      console.error(err);
      setSaveState("error");
      setSaveMessage("Save failed");
    }
  }

  return (
    <div className="max-w-[820px]">
      <button
        className="-ml-2 mb-5 inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 text-[13px] text-tertiary transition-colors duration-100 hover:bg-muted hover:text-foreground"
        onClick={onBack}
      >
        <Icon name="chevron-left" /> Back to recipes
      </button>

      <div className="mb-6 flex items-center justify-between gap-4">
        <input
          className="-ml-2 w-full rounded-md border border-transparent bg-transparent px-2 py-1 font-display text-[34px] font-semibold leading-[1.1] tracking-[-0.02em] text-foreground outline-none placeholder:text-quaternary hover:bg-muted focus:border-primary focus:bg-card focus:ring-[3px] focus:ring-accent"
          value={recipe.title}
          onChange={(e) => setField("title", e.target.value)}
          placeholder="Recipe name"
        />
        <div className="flex items-center gap-3">
          <Button
            variant={isDirty ? "default" : "secondary"}
            onClick={saveRecipe}
            disabled={saveState === "saving" || !isDirty}
            title={isDirty ? "Save recipe changes" : "No changes to save"}
          >
            {saveState === "saving" ? "Saving..." : isDirty ? "Save" : "Saved"}
          </Button>
          {saveState === "saved" && (
            <span className="font-mono text-xs text-tertiary">{saveMessage}</span>
          )}
          {saveState === "error" && (
            <span className="font-mono text-xs text-tertiary">{saveMessage}</span>
          )}
          {alreadyInWeek ? (
            <Button onClick={onToggleThisWeek}>
              <Icon name="check" size={13} /> This week
            </Button>
          ) : (
            <Button variant="secondary" onClick={onToggleThisWeek}>
              <Icon name="plus" /> This week
            </Button>
          )}
        </div>
      </div>

      <div className="mb-8 flex flex-wrap items-center gap-6 border-b border-border pb-5">
        <div className="inline-flex items-center gap-2 text-[13px] text-muted-foreground">
          <label className="text-[11px] font-semibold tracking-[0.08em] uppercase text-tertiary">Servings</label>
          <Input
            type="number" min={1}
            className="w-14 px-2 py-1 text-center font-mono"
            value={recipe.servings}
            onChange={(e) => setField("servings", Math.max(1, +e.target.value || 1))}
          />
        </div>
        <div className="inline-flex flex-1 flex-wrap items-center gap-2 text-[13px] text-muted-foreground">
          <label className="text-[11px] font-semibold tracking-[0.08em] uppercase text-tertiary">Tags</label>
          {recipe.tags.map(t => (
            <span key={t} className="inline-flex items-center gap-1 rounded-full border border-transparent bg-muted py-[3px] pr-1 pl-[9px] text-xs text-muted-foreground">
              {t}
              <span
                className="ml-0.5 inline-flex size-3.5 cursor-pointer items-center justify-center rounded-full text-[13px] leading-none text-tertiary hover:bg-border hover:text-foreground"
                onClick={() => removeTag(t)}
              >
                ×
              </span>
            </span>
          ))}
          <TagInput onAdd={addTag} />
        </div>
      </div>

      <div className="mb-10">
        <div className="mb-4 flex items-baseline gap-3">
          <span className="text-[11px] font-semibold tracking-[0.08em] uppercase text-tertiary">Ingredients</span>
          <span className="font-mono text-[11px] text-tertiary">{recipe.ingredients.length}</span>
        </div>
        <div>
          {recipe.ingredients.map((ing, idx) => (
            <IngredientRowEditor
              key={ing.id}
              ing={ing}
              isLast={idx === recipe.ingredients.length - 1}
              onChange={(v) => updateIng(idx, v)}
              onDelete={() => deleteIng(idx)}
              onEnter={addIng}
              onBackspaceEmpty={idx > 0 ? () => deleteIng(idx) : null}
            />
          ))}
        </div>
        <QuickAddIngredient onAdd={addParsedIngredients} />
        <button
          className="mt-2 w-full cursor-pointer rounded-lg border border-solid border-transparent bg-transparent px-3.5 py-1.5 text-left text-xs font-medium text-tertiary transition-colors duration-100 hover:border-primary hover:bg-accent hover:text-primary"
          onClick={addIng}
        >
          + Add row manually
        </button>
      </div>

      <div className="mb-10">
        <div className="mb-4 flex items-baseline gap-3">
          <span className="text-[11px] font-semibold tracking-[0.08em] uppercase text-tertiary">Instructions</span>
          <span className="font-mono text-[11px] text-tertiary">{steps.length} steps</span>
        </div>
        <div>
          {steps.map((step, idx) => (
            <div className="group relative grid grid-cols-[32px_1fr_auto] items-start gap-3 py-2" key={idx}>
              <span className="pt-2.5 text-right font-mono text-[13px] text-tertiary">{idx + 1}.</span>
              <AutoTextarea
                value={step.content}
                onChange={(v) => updateStep(idx, v)}
                className="min-h-9 w-full resize-none overflow-hidden rounded-md border border-transparent bg-transparent px-2.5 py-2 font-body text-sm leading-normal text-foreground outline-none transition-colors duration-100 placeholder:text-quaternary hover:border-border hover:bg-card focus:border-primary focus:bg-card focus:ring-2 focus:ring-accent"
                placeholder="Describe this step…"
                onEnter={() => idx === steps.length - 1 && addStep()}
                onBackspaceEmpty={idx > 0 ? () => deleteStep(idx) : null}
              />
              <Button
                variant="ghost"
                size="icon"
                className="opacity-0 transition-opacity duration-100 group-hover:opacity-100"
                onClick={() => deleteStep(idx)}
              >
                <Icon name="x" size={13} />
              </Button>
            </div>
          ))}
        </div>
        <button
          className="mt-2 w-full cursor-pointer rounded-lg border border-dashed border-border bg-transparent px-3.5 py-2.5 text-left text-[13px] font-medium text-tertiary transition-colors duration-100 hover:border-primary hover:bg-accent hover:text-primary"
          onClick={addStep}
        >
          + Add step
        </button>
      </div>

      <div className="mt-12 flex items-center justify-between border-t border-border pt-5">
        <span className="text-xs font-semibold tracking-[0.08em] uppercase text-quaternary">Danger zone</span>
        <Button variant="destructive" onClick={onDelete}>Delete recipe</Button>
      </div>
    </div>
  );
}

function TagInput({ onAdd }) {
  const [v, setV] = useState_R("");
  return (
    <input
      className={cn(GHOST_INPUT, "w-[110px] px-2 py-[3px] text-xs")}
      placeholder="+ add tag"
      value={v}
      onChange={(e) => setV(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter" && v.trim()) {
          onAdd(v.trim());
          setV("");
        }
      }}
    />
  );
}

export { RecipesLibrary, RecipeEditor, IngredientRowEditor, TagInput };
