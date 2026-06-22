// Recipes library + editor
import React from "react";
import { Icon, AutoTextarea } from "./components.jsx";

const { useState: useState_R, useMemo: useMemo_R, useRef: useRef_R } = React;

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
      <div className="page-header">
        <div className="page-header__row">
          <h1 className="h-display">Recipes</h1>
          <button className="btn btn--primary" onClick={onNew} disabled={creating}>
            <Icon name="plus" /> {creating ? "Creating..." : "New recipe"}
          </button>
        </div>
      </div>

      <div className="toolbar">
        <div className="search">
          <Icon name="search" />
          <input
            className="input"
            placeholder="Search recipes or ingredients…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <span className="text-tertiary mono" style={{ fontSize: 12 }}>{filtered.length} of {recipes.length}</span>
      </div>

      <div className="tag-row">
        {allTags.map(t => (
          <button
            key={t}
            className={`tag ${activeTag === t ? "tag--active" : ""}`}
            onClick={() => setActiveTag(t)}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="recipe-grid">
        {filtered.map(r => (
          <div className="recipe-card" key={r.id} onClick={() => onOpen(r.id)}>
            <h3 className="recipe-card__title">{r.title}</h3>
            <div className="recipe-card__meta mono">{r.servings} servings</div>
            <div className="recipe-card__tags">
              {(r.tags || []).map(t => <span key={t} className="tag" style={{ cursor: "default" }}>{t}</span>)}
            </div>
            <div className="recipe-card__bot">
              <button
                className={`btn ${inWeek.has(r.id) ? "btn--primary" : "btn--secondary"} btn--sm`}
                onClick={(e) => { e.stopPropagation(); onToggleThisWeek(r); }}
              >
                {inWeek.has(r.id) ? (
                  <><Icon name="check" size={12} /> This week</>
                ) : (
                  "+ This week"
                )}
              </button>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div style={{
            gridColumn: "1 / -1", padding: 48, textAlign: "center",
            color: "var(--text-tertiary)", border: "1px dashed var(--border)", borderRadius: 14
          }}>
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
    <div className="ingredient-quickadd">
      <Icon name="plus" size={14} />
      <input
        ref={inputRef}
        className="input input--ghost"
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
    <div className="ingredient-row" ref={rowRef}>
      <span className="ingredient-row__grip"><Icon name="grip" size={14} /></span>
      <input
        className="input input--ghost ingredient-row__qty"
        value={ing.qty}
        onChange={(e) => onChange({ ...ing, qty: e.target.value })}
        placeholder="0"
      />
      <select
        className="select"
        style={{ padding: "6px 24px 6px 8px", fontSize: 13 }}
        value={ing.unit}
        onChange={(e) => onChange({ ...ing, unit: e.target.value })}
      >
        {window.UNITS.map(u => <option key={u} value={u}>{u}</option>)}
      </select>
      <div className="ingredient-row__main">
        <input
          className="input input--ghost"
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
          className="ingredient-row__brand"
          placeholder="brand / product line (optional)"
          value={ing.brand}
          onChange={(e) => onChange({ ...ing, brand: e.target.value })}
        />
      </div>
      <button className="btn btn--icon ingredient-row__del" onClick={onDelete} title="Delete row">
        <Icon name="x" size={13} />
      </button>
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
    <div style={{ maxWidth: 820 }}>
      <button className="back-link" onClick={onBack}>
        <Icon name="chevron-left" /> Back to recipes
      </button>

      <div className="editor-title-wrap">
        <input
          className="editor-title"
          value={recipe.title}
          onChange={(e) => setField("title", e.target.value)}
          placeholder="Recipe name"
        />
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button
            className={`btn ${isDirty ? "btn--primary" : "btn--secondary"}`}
            onClick={saveRecipe}
            disabled={saveState === "saving" || !isDirty}
            title={isDirty ? "Save recipe changes" : "No changes to save"}
          >
            {saveState === "saving" ? "Saving..." : isDirty ? "Save" : "Saved"}
          </button>
          {saveState === "saved" && (
            <span className="text-tertiary mono" style={{ fontSize: 12 }}>{saveMessage}</span>
          )}
          {saveState === "error" && (
            <span className="text-tertiary mono" style={{ fontSize: 12 }}>{saveMessage}</span>
          )}
          {alreadyInWeek ? (
            <button className="btn btn--primary" onClick={onToggleThisWeek}>
              <Icon name="check" size={13} /> This week
            </button>
          ) : (
            <button className="btn btn--secondary" onClick={onToggleThisWeek}>
              <Icon name="plus" /> This week
            </button>
          )}
        </div>
      </div>

      <div className="editor-meta">
        <div className="editor-meta__row">
          <label>Servings</label>
          <input
            type="number" min={1}
            value={recipe.servings}
            onChange={(e) => setField("servings", Math.max(1, +e.target.value || 1))}
          />
        </div>
        <div className="editor-meta__row" style={{ flex: 1, flexWrap: "wrap" }}>
          <label>Tags</label>
          {recipe.tags.map(t => (
            <span key={t} className="tag tag--remove">
              {t}
              <span className="x" onClick={() => removeTag(t)}>×</span>
            </span>
          ))}
          <TagInput onAdd={addTag} />
        </div>
      </div>

      <div className="editor-section">
        <div className="editor-section__header">
          <span className="eyebrow">Ingredients</span>
          <span className="text-tertiary mono" style={{ fontSize: 11 }}>{recipe.ingredients.length}</span>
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
        <button className="add-link add-link--subtle" onClick={addIng} style={{ marginTop: 8 }}>
          + Add row manually
        </button>
      </div>

      <div className="editor-section">
        <div className="editor-section__header">
          <span className="eyebrow">Instructions</span>
          <span className="text-tertiary mono" style={{ fontSize: 11 }}>{steps.length} steps</span>
        </div>
        <div>
          {steps.map((step, idx) => (
            <div className="step-row" key={idx}>
              <span className="step-row__num mono">{idx + 1}.</span>
              <AutoTextarea
                value={step.content}
                onChange={(v) => updateStep(idx, v)}
                className="step-row__text"
                placeholder="Describe this step…"
                onEnter={() => idx === steps.length - 1 && addStep()}
                onBackspaceEmpty={idx > 0 ? () => deleteStep(idx) : null}
              />
              <button className="btn btn--icon step-row__del" onClick={() => deleteStep(idx)}>
                <Icon name="x" size={13} />
              </button>
            </div>
          ))}
        </div>
        <button className="add-link" onClick={addStep} style={{ marginTop: 8 }}>
          + Add step
        </button>
      </div>

      <div className="danger-zone">
        <span className="danger-zone__label">Danger zone</span>
        <button className="btn btn--danger" onClick={onDelete}>Delete recipe</button>
      </div>
    </div>
  );
}

function TagInput({ onAdd }) {
  const [v, setV] = useState_R("");
  return (
    <input
      className="input input--ghost"
      style={{ width: 110, fontSize: 12, padding: "3px 8px" }}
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
