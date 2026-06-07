// This Week view — the hub.
// Renders meals/lists/quick-add column + aggregated store cards with drag-and-drop.

const { useState: useState_TW, useRef: useRef_TW, useEffect: useEffect_TW, useMemo: useMemo_TW } = React;

function MealPicker({ recipes, plan, onAdd, onClose }) {
  const [q, setQ] = useState_TW("");
  const ref = useRef_TW(null);
  useClickOutside(ref, onClose);
  const taken = new Set(plan.meals.map((m) => m.recipeId));
  const matches = recipes.filter((r) =>
  r.title.toLowerCase().includes(q.toLowerCase()) ||
  r.tags.some((t) => t.toLowerCase().includes(q.toLowerCase()))
  );
  return (
    <div className="picker__pop" ref={ref}>
      <div style={{ padding: "4px 4px 8px" }}>
        <div className="search">
          <Icon name="search" />
          <input
            autoFocus
            className="input"
            placeholder="Search recipes…"
            value={q}
            onChange={(e) => setQ(e.target.value)} />
          
        </div>
      </div>
      {matches.length === 0 && <div className="picker__empty">No recipes match.</div>}
      {matches.map((r) => {
        const isTaken = taken.has(r.id);
        return (
          <div
            key={r.id}
            className={`picker__option ${isTaken ? "picker__option--active" : ""}`}
            onClick={() => {if (!isTaken) {onAdd(r);onClose();}}}>
            
            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <span style={{ fontWeight: 500 }}>{r.title}</span>
              <span className="meta">{r.servings} servings · {r.tags.slice(0, 3).join(", ")}</span>
            </div>
            {isTaken ?
            <span className="meta" style={{ color: "var(--accent)" }}>Already added</span> :
            <Icon name="plus" />
            }
          </div>);

      })}
    </div>);

}

function ListPicker({ lists, plan, onAdd, onClose }) {
  const ref = useRef_TW(null);
  useClickOutside(ref, onClose);
  const taken = new Set(plan.activeLists);
  return (
    <div className="picker__pop" ref={ref}>
      {lists.map((l) => {
        const isTaken = taken.has(l.id);
        return (
          <div
            key={l.id}
            className={`picker__option ${isTaken ? "picker__option--active" : ""}`}
            onClick={() => {if (!isTaken) {onAdd(l);onClose();}}}>
            
            <span style={{ fontWeight: 500 }}>{l.name}</span>
            {isTaken ?
            <span className="meta" style={{ color: "var(--accent)" }}>Active</span> :
            <span className="meta">{l.items.length} items</span>
            }
          </div>);

      })}
    </div>);

}

function MealRow({ meal, recipe, onChangeServings, onChangeStore, onRemove, onOpen, onPreviewCart }) {
  if (!recipe) return null;
  return (
    <div className="meal-row">
      <div className="meal-row__top">
        <span className="meal-row__title" onClick={onOpen}>{recipe.title}</span>
        <span className="meal-row__servings">
          <input
            type="number"
            min={1}
            value={meal.servings}
            onChange={(e) => onChangeServings(Math.max(1, +e.target.value || 1))} />
          
          servings
        </span>
      </div>
      <div className="meal-row__bot">
        <span className="meal-row__store">
          Store:
          <select value={meal.defaultStore || ""} onChange={(e) => onChangeStore(e.target.value)}>
            {window.STORES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </span>
        <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <button className="preview-cart-btn" onClick={onPreviewCart} title="Preview cart" aria-label="Preview cart">
            <Icon name="cart" size={13} />
          </button>
          <button className="meal-row__remove" onClick={onRemove} title="Remove from week">
            <Icon name="x" size={14} />
          </button>
        </span>
      </div>
    </div>);

}

function ListRow({ list, onRemove, onOpen, onPreviewCart }) {
  if (!list) return null;
  return (
    <div className="list-row">
      <div className="list-row__top">
        <span className="list-row__title" onClick={onOpen}>{list.name}</span>
        <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span className="text-tertiary mono" style={{ fontSize: 12 }}>{list.items.length} items</span>
          <button className="preview-cart-btn" onClick={onPreviewCart} title="Preview cart" aria-label="Preview cart">
            <Icon name="cart" size={13} />
          </button>
          <button className="list-row__remove" onClick={onRemove} title="Deactivate">
            <Icon name="x" size={14} />
          </button>
        </span>
      </div>
    </div>);

}

function QuickAddRow({ onAdd }) {
  const [qty, setQty] = useState_TW(1);
  const [unit, setUnit] = useState_TW("each");
  const [name, setName] = useState_TW("");
  const [store, setStore] = useState_TW("instacart-kroger");
  const nameRef = useRef_TW(null);

  function submit() {
    if (!name.trim()) {nameRef.current?.focus();return;}
    onAdd({ qty: Number(qty) || 1, unit, name: name.trim(), brand: "", storeId: store });
    setName("");
    setQty(1);
    nameRef.current?.focus();
  }

  return (
    <div className="quick-add">
      <div className="eyebrow" style={{ marginBottom: 8 }}>Quick add</div>
      <div className="quick-add__row">
        <input
          className="input input--num"
          type="number" min={0.25} step={0.25}
          value={qty}
          onChange={(e) => setQty(e.target.value)} />
        
        <UnitSelect value={unit} onChange={setUnit} />
        <input
          ref={nameRef}
          className="input"
          placeholder="Item name…"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {if (e.key === "Enter") submit();}} />
        
        <StoreSelect value={store} onChange={setStore} />
        <button className="btn btn--primary btn--sm" onClick={submit}>
          <Icon name="plus" size={12} /> Add
        </button>
      </div>
    </div>);

}

// ---------- Editable item qty ----------
function EditableQty({ qty, originalQty, unit, onChange }) {
  const [editing, setEditing] = useState_TW(false);
  const [local, setLocal] = useState_TW(String(qty));
  const inputRef = useRef_TW(null);

  useEffect_TW(() => { setLocal(String(qty)); }, [qty]);
  useEffect_TW(() => {
    if (editing && inputRef.current) { inputRef.current.focus(); inputRef.current.select(); }
  }, [editing]);

  function commit() {
    const n = Number(local);
    if (!isNaN(n) && n > 0 && n !== qty) onChange(n);
    setEditing(false);
  }

  const edited = originalQty != null && Math.abs(originalQty - qty) > 0.001;

  if (editing) {
    return (
      <div className="item-row__qty-wrap">
        <input
          ref={inputRef}
          className="item-row__qty-input"
          value={local}
          onChange={(e) => setLocal(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit();
            if (e.key === "Escape") { setLocal(String(qty)); setEditing(false); }
          }}
        />
        {edited && (
          <span className="item-row__qty-original">
            {window.fmtQty(originalQty)} {unit}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="item-row__qty-wrap">
      <span
        className={`item-row__qty-display ${edited ? "item-row__qty-display--edited" : ""}`}
        onClick={(e) => { e.stopPropagation(); setEditing(true); }}
        title="Click to edit"
      >
        {window.fmtQty(qty)} {unit}
      </span>
      {edited && (
        <span className="item-row__qty-original">
          {window.fmtQty(originalQty)} {unit}
        </span>
      )}
    </div>
  );
}

// ---------- Item row (in store card) ----------
function ItemRow({ item, onToggle, onRename, onChangeQty, onDragStart, onDragEnd, isDragging }) {
  return (
    <div
      className={`item-row ${item.checked ? "" : "item-row--checked"} ${isDragging ? "item-row--dragging" : ""}`}
      draggable
      onDragStart={(e) => onDragStart(e, item)}
      onDragEnd={onDragEnd}>
      
      <input
        type="checkbox"
        className="checkbox item-row__check"
        checked={!!item.checked}
        onChange={(e) => {e.stopPropagation();onToggle();}} />
      
      <div className="item-row__main">
        <InlineEdit value={item.displayName} onChange={onRename} />
        {item.brand &&
        <span className="text-tertiary" style={{ fontSize: 11, marginLeft: 4 }}>
            · {item.brand}
          </span>
        }
        <div className="item-row__source">
          {item.sources.map((s, i) =>
          <span key={i} className={`src-${s.kind}`}>{s.label}</span>
          )}
        </div>
      </div>
      <EditableQty
        qty={item.qty}
        originalQty={item.originalQty}
        unit={item.unit}
        onChange={onChangeQty}
      />
    </div>);

}

// ---------- Masonry: distribute store cards into N columns by shortest-column.
// IMPORTANT: layout is only recomputed when the SET of cards changes (add/remove).
// Collapsing/expanding a card does NOT redistribute, so columns stay positionally
// stable — a freed gap from collapse is left as breathing room, not back-filled.
function MasonryGrid({ keys, children, columns = 2, gap = 16 }) {
  const refMap = useRef_TW({});
  const lastSig = useRef_TW("");
  const [cols, setCols] = useState_TW(() => {
    const out = Array.from({ length: columns }, () => []);
    keys.forEach((k, i) => out[i % columns].push(k));
    return out;
  });

  const sig = keys.join("|");
  useEffect_TW(() => {
    if (sig === lastSig.current) return; // card set unchanged — keep current layout
    lastSig.current = sig;
    // Measure currently-rendered cards (round-robin on first run, frozen layout after)
    const heights = {};
    keys.forEach((k) => {
      const el = refMap.current[k];
      heights[k] = el ? el.offsetHeight : 200;
    });
    const out = Array.from({ length: columns }, () => []);
    const totals = new Array(columns).fill(0);
    keys.forEach((k) => {
      let shortest = 0;
      for (let i = 1; i < columns; i++) if (totals[i] < totals[shortest]) shortest = i;
      out[shortest].push(k);
      totals[shortest] += (heights[k] || 200) + gap;
    });
    setCols(out);
  }, [sig]);

  // Make sure cols always reflects current keys (drop removed ones, append new ones at end)
  const known = new Set(cols.flat());
  const allCurrent = new Set(keys);
  let displayCols = cols;
  if (cols.flat().some((k) => !allCurrent.has(k)) || keys.some((k) => !known.has(k))) {
    displayCols = cols.map((c) => c.filter((k) => allCurrent.has(k)));
    keys.forEach((k) => {
      if (!known.has(k)) {
        // append to shortest column based on count as a quick guess; redistribution effect will fix it
        const idx = displayCols.reduce((min, c, i, arr) => c.length < arr[min].length ? i : min, 0);
        displayCols[idx].push(k);
      }
    });
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${columns}, 1fr)`, gap }}>
      {displayCols.map((col, ci) => (
        <div key={ci} style={{ display: "flex", flexDirection: "column", gap }}>
          {col.map((k) => (
            <div key={k} ref={(el) => { refMap.current[k] = el; }}>
              {children(k)}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

// ---------- Store card ----------
function StoreCard({ storeId, items, status, confirmedAt, cost, onToggleItem, onRenameItem, onChangeItemQty,
  onSend, onConfirm, onReset, onSetCost, onDragStartItem, onDragEndItem,
  onDropOnStore, draggingId, dropTarget, setDropTarget,
  collapsed, onToggleCollapse }) {
  const store = window.findStore(storeId);
  const totalUnchecked = items.filter((i) => i.checked).length;

  function onDragOver(e) {
    e.preventDefault();
    if (dropTarget !== storeId) setDropTarget(storeId);
  }
  function onDragLeave(e) {
    if (dropTarget === storeId) setDropTarget(null);
  }
  function onDrop(e) {
    e.preventDefault();
    onDropOnStore(storeId);
    setDropTarget(null);
  }

  return (
    <div
      className={`store-card store-card--${status} ${collapsed ? "store-card--collapsed" : ""} ${dropTarget === storeId ? "store-card--drop-target" : ""}`}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      style={{ "--store": `var(${store.colorVar})` }}>
      
      <div className="store-card__header">
        <span className="store-card__header-meta">
          <button
            className="store-card__collapse"
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Expand" : "Collapse"}
            title={collapsed ? "Expand" : "Collapse"}
          >
            <Icon name="chevron-down" size={12} />
          </button>
          <StorePill storeId={storeId} />
          {collapsed && (
            <span className="store-card__count">
              {items.length} item{items.length === 1 ? "" : "s"} · {totalUnchecked} to order
            </span>
          )}
        </span>
        <StatusBadge status={status} />
      </div>
      <div className="store-card__body scroll-soft">
        {items.length === 0 && <div className="store-card__empty">Drop items here.</div>}
        {items.map((it) =>
        <ItemRow
          key={it.originalKey}
          item={it}
          isDragging={draggingId === it.originalKey}
          onToggle={() => onToggleItem(it)}
          onRename={(v) => onRenameItem(it, v)}
          onChangeQty={(n) => onChangeItemQty(it, n)}
          onDragStart={(e, item) => onDragStartItem(e, item)}
          onDragEnd={onDragEndItem} />

        )}
      </div>
      <div className="store-card__footer">
        {status === "draft" &&
        <button className="btn btn--store" onClick={onSend}>
            Send to {store.short} <Icon name="external" size={12} />
          </button>
        }
        {status === "pending" &&
        <>
            <button className="btn btn--primary btn--block" onClick={onConfirm}>
              <Icon name="check" size={13} /> Confirm order placed
            </button>
            <div className="store-card__footer-row">
              <button className="btn btn--ghost btn--sm" onClick={onSend}>Resend</button>
              <span className="timestamp">Order opened in new tab</span>
            </div>
          </>
        }
        {status === "confirmed" &&
        <>
          <div className="store-card__footer-row">
            <span className="badge badge--confirmed" style={{ marginRight: "auto" }}>
              Ordered · {totalUnchecked} items
            </span>
            <span className="timestamp">{confirmedAt}</span>
            <button className="btn btn--ghost btn--sm" onClick={onReset}>Reopen</button>
          </div>
          <div className="store-card__footer-row" style={{ paddingTop: 2 }}>
            <span className="text-tertiary" style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.06em", fontWeight: 600, marginRight: "auto" }}>
              Order total
            </span>
            <CurrencyInput
              value={cost}
              onChange={onSetCost}
              placeholder="+ Add cost"
              compact
            />
          </div>
        </>
        }
      </div>
    </div>);

}

// ---------- Unassigned card ----------
function UnassignedCard({ items, onAssignItem }) {
  if (items.length === 0) return null;
  return (
    <div className="unassigned-card">
      <div className="unassigned-card__header">
        <span className="unassigned-card__title">Unassigned · {items.length} item{items.length === 1 ? "" : "s"}</span>
        <span className="text-tertiary" style={{ fontSize: 12 }}>Drag to a store or pick one →</span>
      </div>
      {items.map((it) =>
      <div className="item-row" key={it.originalKey} draggable
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", it.originalKey);
        window.__draggingItem = it;
      }}>
        
          <span /> {/* spacer for checkbox col */}
          <div className="item-row__main">
            <span className="item-row__name">{it.displayName}</span>
            <div className="item-row__source">
              {it.sources.map((s, i) => <span key={i} className={`src-${s.kind}`}>{s.label}</span>)}
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span className="item-row__qty">{window.fmtQty(it.qty)} {it.unit}</span>
            <StoreSelect
            value={null}
            allowNone
            onChange={(v) => v && onAssignItem(it, v)}
            className="select" />
          
          </div>
        </div>
      )}
    </div>);

}

// ============================================================
// THE VIEW
// ============================================================
function ThisWeekView({ plan, setPlan, recipes, lists, onOpenRecipe, onOpenList, onChangeWeek, weekOffset }) {
  const [showMealPicker, setShowMealPicker] = useState_TW(false);
  const [showListPicker, setShowListPicker] = useState_TW(false);
  const [draggingId, setDraggingId] = useState_TW(null);
  const [dropTarget, setDropTarget] = useState_TW(null);
  const [collapsedStores, setCollapsedStores] = useState_TW({});
  const [previewCart, setPreviewCart] = useState_TW(null); // {title, subtitle, items}

  const agg = useMemo_TW(() => window.aggregateList(plan, recipes, lists), [plan, recipes, lists]);

  function updatePlan(fn) {
    setPlan((p) => fn({ ...p }));
  }

  function changeServings(mealId, n) {
    updatePlan((p) => {
      p.meals = p.meals.map((m) => m.id === mealId ? { ...m, servings: n } : m);
      return p;
    });
  }
  function changeMealStore(mealId, storeId) {
    updatePlan((p) => {
      p.meals = p.meals.map((m) => m.id === mealId ? { ...m, defaultStore: storeId } : m);
      return p;
    });
  }
  function removeMeal(mealId) {
    updatePlan((p) => {p.meals = p.meals.filter((m) => m.id !== mealId);return p;});
  }
  function addMeal(recipe) {
    updatePlan((p) => {
      p.meals = [...p.meals, {
        id: "m" + Date.now(),
        recipeId: recipe.id,
        servings: recipe.servings,
        defaultStore: "instacart-kroger"
      }];
      return p;
    });
  }
  function removeList(listId) {
    updatePlan((p) => {p.activeLists = p.activeLists.filter((id) => id !== listId);return p;});
  }
  function addList(list) {
    updatePlan((p) => {p.activeLists = [...p.activeLists, list.id];return p;});
  }
  function addQuick(it) {
    updatePlan((p) => {p.quickAdds = [...p.quickAdds, { id: "q" + Date.now(), ...it }];return p;});
  }
  function toggleItem(item) {
    updatePlan((p) => {
      p.itemState = { ...p.itemState };
      const cur = p.itemState[item.originalKey] || {};
      p.itemState[item.originalKey] = { ...cur, checked: !item.checked };
      return p;
    });
  }
  function renameItem(item, newName) {
    if (!newName.trim() || newName === item.displayName) return;
    updatePlan((p) => {
      p.itemState = { ...p.itemState };
      const cur = p.itemState[item.originalKey] || {};
      p.itemState[item.originalKey] = { ...cur, nameOverride: newName };
      return p;
    });
  }
  function changeItemQty(item, newQty) {
    updatePlan((p) => {
      p.itemState = { ...p.itemState };
      const cur = p.itemState[item.originalKey] || {};
      p.itemState[item.originalKey] = { ...cur, qtyOverride: newQty };
      return p;
    });
  }

  // ---- Preview cart helpers ----
  function previewMealCart(meal, recipe) {
    setPreviewCart({
      title: recipe.title,
      subtitle: `${meal.servings} servings`,
      items: window.buildMealItems(meal, recipe),
    });
  }
  function previewListCart(list) {
    setPreviewCart({
      title: list.name,
      subtitle: `${list.items.length} items`,
      items: window.buildListItems(list),
    });
  }
  function previewQuickAddCart() {
    setPreviewCart({
      title: "Quick-add items",
      subtitle: `${plan.quickAdds.length} one-off item${plan.quickAdds.length === 1 ? "" : "s"}`,
      items: window.buildQuickItems(plan.quickAdds),
    });
  }

  // ---- Drag and drop between stores ----
  function onDragStartItem(e, item) {
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", item.originalKey);
    window.__draggingItem = item;
    setDraggingId(item.originalKey);
  }
  function onDragEndItem() {
    setDraggingId(null);
    setDropTarget(null);
    window.__draggingItem = null;
  }
  function onDropOnStore(storeId) {
    const item = window.__draggingItem;
    if (!item || item.storeId === storeId) return;
    // Re-route: change the underlying source meals/lists/quick-adds OR just shift via itemState
    // Simplest: walk meals/lists/quickAdds and re-target the relevant ones to the new store.
    // Since multiple sources can produce one aggregated item, we need a different approach for "single item moved":
    // We'll override store on a per-(name,unit,origin) basis using a __moves map.
    updatePlan((p) => {
      p.moves = { ...(p.moves || {}) };
      p.moves[item.key + "__from__" + item.storeId] = storeId;
      return p;
    });
  }

  // Apply moves to the aggregated list
  const moves = plan.moves || {};
  const movedAgg = useMemo_TW(() => {
    const byStore = {};
    const unassigned = [...agg.unassigned];
    Object.entries(agg.byStore).forEach(([sid, items]) => {
      items.forEach((it) => {
        const moveKey = it.key + "__from__" + sid;
        const targetStore = moves[moveKey] || sid;
        if (!targetStore) {unassigned.push(it);return;}
        byStore[targetStore] = byStore[targetStore] || [];
        // re-key the originalKey to the new store so item state follows
        const newKey = `${it.key}__${targetStore}`;
        byStore[targetStore].push({ ...it, storeId: targetStore, originalKey: newKey });
      });
    });
    return { byStore, unassigned };
  }, [agg, JSON.stringify(moves)]);

  function assignUnassigned(item, storeId) {
    // For quick-adds: change their storeId
    updatePlan((p) => {
      p.quickAdds = p.quickAdds.map((q) => {
        if (!q.storeId && q.name.toLowerCase() === item.name.toLowerCase() && q.unit === item.unit) {
          return { ...q, storeId };
        }
        return q;
      });
      return p;
    });
  }

  // Store status actions
  function sendStore(storeId) {
    updatePlan((p) => {
      p.storeStatus = { ...p.storeStatus, [storeId]: { status: "pending" } };
      return p;
    });
    window.open("about:blank", "_blank");
  }
  function confirmStore(storeId) {
    const now = new Date();
    const ts = now.toLocaleDateString("en-US", { month: "short", day: "numeric" }) +
    ", " + now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    updatePlan((p) => {
      p.storeStatus = { ...p.storeStatus, [storeId]: { status: "confirmed", confirmedAt: ts } };
      return p;
    });
  }
  function resetStore(storeId) {
    updatePlan((p) => {
      const ss = { ...p.storeStatus };
      delete ss[storeId];
      p.storeStatus = ss;
      return p;
    });
  }
  function setStoreCost(storeId, cost) {
    updatePlan((p) => {
      const prev = (p.storeStatus || {})[storeId] || { status: "confirmed" };
      p.storeStatus = { ...p.storeStatus, [storeId]: { ...prev, cost } };
      return p;
    });
  }

  // Render
  const storeSortOrder = new Map();
  window.STORES.forEach((s, index) => {
    storeSortOrder.set(s.id, index);
    if (s.slug) storeSortOrder.set(s.slug, index);
  });
  const orderedStoreIds = Object.keys(movedAgg.byStore)
    .filter((sid) => (movedAgg.byStore[sid] || []).length > 0)
    .sort((a, b) => (storeSortOrder.get(a) ?? 999) - (storeSortOrder.get(b) ?? 999));
  const totalItems = orderedStoreIds.reduce((sum, sid) => sum + movedAgg.byStore[sid].length, 0);

  // Week label
  const weekLabels = [
  { label: "May 11 – 17", subtitle: "Past week" },
  { label: "May 18 – 24", subtitle: null },
  { label: "May 25 – 31", subtitle: "Upcoming" }];

  const weekIdx = Math.max(0, Math.min(2, 1 + weekOffset));
  const currentLabel = weekLabels[weekIdx];

  // Week cost summary: sum costs across confirmed orders + count orders with cost / total confirmed
  const confirmedEntries = Object.values(plan.storeStatus || {}).filter((s) => s.status === "confirmed");
  const withCost = confirmedEntries.filter((s) => typeof s.cost === "number");
  const weekTotalCost = withCost.reduce((sum, s) => sum + s.cost, 0);
  const showWeekCost = withCost.length > 0;

  // Reused by single-card and masonry layouts
  function renderStoreCard(sid) {
    const items = movedAgg.byStore[sid].map((it) => {
      const ov = plan.itemState && plan.itemState[it.originalKey];
      const baseQty = it.qty;
      const qtyOverride = ov && typeof ov.qtyOverride === "number" ? ov.qtyOverride : null;
      return {
        ...it,
        qty: qtyOverride != null ? qtyOverride : baseQty,
        originalQty: qtyOverride != null ? baseQty : null,
        checked: ov && typeof ov.checked === "boolean" ? ov.checked : true,
        displayName: ov && ov.nameOverride ? ov.nameOverride : it.name,
      };
    });
    const ss = (plan.storeStatus || {})[sid] || { status: "draft" };
    return (
      <StoreCard
        key={sid}
        storeId={sid}
        items={items}
        status={ss.status}
        confirmedAt={ss.confirmedAt}
        cost={ss.cost}
        collapsed={!!collapsedStores[sid]}
        onToggleCollapse={() => setCollapsedStores((c) => ({ ...c, [sid]: !c[sid] }))}
        onToggleItem={toggleItem}
        onRenameItem={renameItem}
        onChangeItemQty={changeItemQty}
        onSend={() => sendStore(sid)}
        onConfirm={() => confirmStore(sid)}
        onReset={() => resetStore(sid)}
        onSetCost={(c) => setStoreCost(sid, c)}
        onDragStartItem={onDragStartItem}
        onDragEndItem={onDragEndItem}
        onDropOnStore={onDropOnStore}
        draggingId={draggingId}
        dropTarget={dropTarget}
        setDropTarget={setDropTarget}
      />
    );
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-header__row">
          <h1 className="h-display">This Week's Meal Plan</h1>
          <SaveIndicator trigger={JSON.stringify({ m: plan.meals.length, q: plan.quickAdds.length, s: Object.keys(plan.storeStatus || {}).length })} />
        </div>
        <div className="week-nav">
          <button onClick={() => onChangeWeek(-1)} aria-label="Previous week"><Icon name="chevron-left" /></button>
          <span className="week-nav__label">
            {currentLabel.label}
            {currentLabel.subtitle &&
            <span className="text-tertiary" style={{ marginLeft: 8, fontWeight: 400, fontSize: 12 }}>
                · {currentLabel.subtitle}
              </span>
            }
          </span>
          <button onClick={() => onChangeWeek(1)} aria-label="Next week"><Icon name="chevron-right" /></button>
          <span className="text-tertiary mono" style={{ marginLeft: 16, fontSize: 12 }}>
            {plan.meals.length} meals · {totalItems} items · {orderedStoreIds.length} stores
          </span>
          {showWeekCost && (
            <span className="week-cost-summary">
              <span className="week-cost-summary__total">${weekTotalCost.toFixed(2)}</span>
              <span className="week-cost-summary__count">· {withCost.length} of {confirmedEntries.length} order{confirmedEntries.length === 1 ? "" : "s"}</span>
            </span>
          )}
        </div>
      </div>

      <div className="this-week">
        {/* LEFT */}
        <div>
          {/* Meals section */}
          <div className="section">
            <div className="section__header">
              <span className="eyebrow">Meals</span>
              <span className="text-tertiary mono" style={{ fontSize: 11 }}>{plan.meals.length}</span>
            </div>
            {plan.meals.map((m) =>
            <MealRow
              key={m.id}
              meal={m}
              recipe={window.findRecipe(m.recipeId, recipes)}
              onChangeServings={(n) => changeServings(m.id, n)}
              onChangeStore={(s) => changeMealStore(m.id, s)}
              onRemove={() => removeMeal(m.id)}
              onOpen={() => onOpenRecipe(m.recipeId)}
              onPreviewCart={() => previewMealCart(m, window.findRecipe(m.recipeId, recipes))} />

            )}
            <div className="picker">
              <button className="add-link" onClick={() => {setShowMealPicker((v) => !v);setShowListPicker(false);}}>
                + Add meal
              </button>
              {showMealPicker &&
              <MealPicker
                recipes={recipes}
                plan={plan}
                onAdd={addMeal}
                onClose={() => setShowMealPicker(false)} />

              }
            </div>
          </div>

          {/* Lists section */}
          <div className="section">
            <div className="section__header">
              <span className="eyebrow">Lists</span>
              <span className="text-tertiary mono" style={{ fontSize: 11 }}>{plan.activeLists.length}</span>
            </div>
            {plan.activeLists.map((lid) =>
            <ListRow
              key={lid}
              list={window.findList(lid, lists)}
              onRemove={() => removeList(lid)}
              onOpen={() => onOpenList(lid)}
              onPreviewCart={() => previewListCart(window.findList(lid, lists))} />

            )}
            <div className="picker">
              <button className="add-link" onClick={() => {setShowListPicker((v) => !v);setShowMealPicker(false);}}>
                + Add list
              </button>
              {showListPicker &&
              <ListPicker
                lists={lists}
                plan={plan}
                onAdd={addList}
                onClose={() => setShowListPicker(false)} />

              }
            </div>
          </div>

          {/* Quick add */}
          <div className="section">
            <div className="section__header">
              <span className="eyebrow">One-off items</span>
              {plan.quickAdds.length > 0 && (
                <button className="preview-cart-btn" onClick={previewQuickAddCart} title="Preview cart" aria-label="Preview cart">
                  <Icon name="cart" size={13} />
                </button>
              )}
            </div>
            <QuickAddRow onAdd={addQuick} />
            {plan.quickAdds.length > 0 &&
            <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 6 }}>
                {plan.quickAdds.map((q) =>
              <div key={q.id} style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                fontSize: 12, color: "var(--text-secondary)", padding: "4px 8px"
              }}>
                    <span>
                      <span className="mono">{window.fmtQty(q.qty)} {q.unit}</span>{" "}
                      <span>{q.name}</span>
                      {q.brand && <span className="text-tertiary"> · {q.brand}</span>}
                    </span>
                    <button
                  className="btn--icon btn"
                  style={{ width: 22, height: 22 }}
                  onClick={() => updatePlan((p) => {p.quickAdds = p.quickAdds.filter((x) => x.id !== q.id);return p;})}>
                  
                      <Icon name="x" size={12} />
                    </button>
                  </div>
              )}
              </div>
            }
          </div>
        </div>

        {/* RIGHT — store cards */}
        <div>
          <div className="section__header">
            <span className="eyebrow">Shopping List by Store</span>
            <span className="text-tertiary mono" style={{ fontSize: 11 }}>
              {orderedStoreIds.length} active
            </span>
          </div>

          {movedAgg.unassigned.length > 0 &&
          <UnassignedCard items={movedAgg.unassigned} onAssignItem={assignUnassigned} />
          }

          <div className={orderedStoreIds.length === 1 ? "stores-grid stores-grid--single" : ""}>
            {orderedStoreIds.length === 1 ? (
              orderedStoreIds.map((sid) => renderStoreCard(sid))
            ) : (
              <MasonryGrid keys={orderedStoreIds} columns={2} gap={16}>
                {(sid) => renderStoreCard(sid)}
              </MasonryGrid>
            )}
          </div>

          {orderedStoreIds.length === 0 &&
          <div style={{
            padding: 48, textAlign: "center",
            border: "1px dashed var(--border)", borderRadius: 14,
            color: "var(--text-tertiary)"
          }}>
              No meals planned. Add a recipe from the library to build your shopping list.
            </div>
          }
        </div>
      </div>

      {previewCart && (
        <PreviewCartModal
          title={previewCart.title}
          subtitle={previewCart.subtitle}
          items={previewCart.items}
          onClose={() => setPreviewCart(null)}
        />
      )}
    </div>);

}

Object.assign(window, { ThisWeekView });
