// This Week view — the hub.
// Renders meals/lists/quick-add column + aggregated store cards with drag-and-drop.
import React from "react";
import {
  Icon, StorePill, StatusBadge, StoreSelect, UnitSelect,
  InlineEdit, CurrencyInput, SaveIndicator, LoadingScreen, useClickOutside,
} from "./components.jsx";
import { PreviewCartModal } from "./preview-cart.jsx";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";

const { useState: useState_TW, useRef: useRef_TW, useEffect: useEffect_TW, useMemo: useMemo_TW } = React;

const pickerPopClass =
  "absolute top-[calc(100%+4px)] right-0 left-0 z-50 max-h-80 overflow-y-auto rounded-lg border border-border bg-popover p-2 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.12),0_2px_6px_-2px_rgba(0,0,0,0.04)]";
const pickerOptionClass =
  "flex cursor-pointer items-center justify-between gap-3 rounded-md px-2.5 py-2 text-[13px] transition-colors duration-100";
const previewCartBtnClass =
  "inline-flex size-[26px] cursor-pointer items-center justify-center rounded-md border border-border bg-transparent p-0 text-muted-foreground transition-colors duration-100 hover:border-primary hover:bg-accent hover:text-primary";
const addLinkClass =
  "w-full cursor-pointer rounded-lg border border-dashed border-border bg-transparent px-3.5 py-2.5 text-left text-[13px] font-medium text-tertiary transition-colors duration-100 hover:border-primary hover:bg-accent hover:text-primary";
const eyebrowClass = "text-xs font-semibold tracking-[0.1em] uppercase text-muted-foreground";
const checkedTextClass = "text-tertiary line-through decoration-quaternary decoration-1";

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
    <div className={pickerPopClass} ref={ref}>
      <div className="px-1 pt-1 pb-2">
        <div className="relative flex-1">
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-[11px] size-3.5 -translate-y-1/2 text-tertiary" />
          <Input
            autoFocus
            className="pl-[34px]"
            placeholder="Search recipes…"
            value={q}
            onChange={(e) => setQ(e.target.value)} />

        </div>
      </div>
      {matches.length === 0 && <div className="p-3 text-center text-[13px] text-tertiary">No recipes match.</div>}
      {matches.map((r) => {
        const isTaken = taken.has(r.id);
        return (
          <div
            key={r.id}
            className={cn(pickerOptionClass, isTaken ? "bg-accent" : "hover:bg-muted")}
            onClick={() => {if (!isTaken) {onAdd(r);onClose();}}}>

            <div className="flex flex-col gap-0.5">
              <span className="font-medium">{r.title}</span>
              <span className="text-[11px] text-tertiary">{r.servings} servings · {r.tags.slice(0, 3).join(", ")}</span>
            </div>
            {isTaken ?
            <span className="text-[11px] text-primary">Already added</span> :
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
    <div className={pickerPopClass} ref={ref}>
      {lists.map((l) => {
        const isTaken = taken.has(l.id);
        return (
          <div
            key={l.id}
            className={cn(pickerOptionClass, isTaken ? "bg-accent" : "hover:bg-muted")}
            onClick={() => {if (!isTaken) {onAdd(l);onClose();}}}>

            <span className="font-medium">{l.name}</span>
            {isTaken ?
            <span className="text-[11px] text-primary">Active</span> :
            <span className="text-[11px] text-tertiary">{l.itemCount ?? l.items.length} items</span>
            }
          </div>);

      })}
    </div>);

}

function MealRow({ meal, recipe, onChangeServings, onChangeStore, onRemove, onOpen, onPreviewCart }) {
  if (!recipe) return null;
  return (
    <div className="group mb-2 flex flex-col gap-1 rounded-lg border border-border bg-card px-4 py-3.5 shadow-[0_2px_6px_-3px_rgba(50,35,25,0.12)] transition-[border-color,box-shadow] duration-200 hover:border-border-strong hover:shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <button
          className="cursor-pointer text-left font-display text-base font-medium tracking-[-0.005em] text-foreground hover:text-primary"
          onClick={onOpen}>
          {recipe.title}
        </button>
        <span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground">
          <input
            type="number"
            min={1}
            className="w-[38px] rounded-[4px] border border-transparent bg-transparent px-1 py-0.5 text-right font-mono text-xs outline-none transition-colors duration-100 hover:bg-muted focus:border-primary focus:bg-card"
            value={meal.servings}
            onChange={(e) => onChangeServings(Math.max(1, +e.target.value || 1))} />

          servings
        </span>
      </div>
      <div className="flex items-center justify-between gap-3 text-xs text-tertiary">
        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          Store:
          <StoreSelect inline value={meal.defaultStore || ""} onChange={(v) => onChangeStore(v)} />
        </span>
        <span className="flex items-center gap-1.5">
          <button className={previewCartBtnClass} onClick={onPreviewCart} title="Preview cart" aria-label="Preview cart">
            <Icon name="cart" size={13} />
          </button>
          <button
            className="flex size-[22px] cursor-pointer items-center justify-center rounded-[4px] border-none bg-transparent text-quaternary opacity-100 transition-opacity duration-200 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 hover:bg-muted hover:text-destructive"
            onClick={onRemove}
            title="Remove from week">
            <Icon name="x" size={14} />
          </button>
        </span>
      </div>
    </div>);

}

function ListRow({ list, onRemove, onOpen, onPreviewCart }) {
  if (!list) return null;
  return (
    <div className="group mb-2 flex flex-col gap-1 rounded-lg border border-border bg-card px-4 py-3.5 shadow-[0_2px_6px_-3px_rgba(50,35,25,0.12)] transition-[border-color,box-shadow] duration-200 hover:border-border-strong hover:shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <span
          className="cursor-pointer font-display text-sm font-medium tracking-[-0.005em] text-foreground hover:text-primary"
          onClick={onOpen}>
          {list.name}
        </span>
        <span className="flex items-center gap-2">
          <span className="font-mono text-xs text-tertiary">{list.itemCount ?? list.items.length} items</span>
          <button className={previewCartBtnClass} onClick={onPreviewCart} title="Preview cart" aria-label="Preview cart">
            <Icon name="cart" size={13} />
          </button>
          <button
            className="flex size-[22px] cursor-pointer items-center justify-center rounded-[4px] border-none bg-transparent text-quaternary opacity-100 transition-opacity duration-200 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 hover:bg-muted hover:text-destructive"
            onClick={onRemove}
            title="Deactivate">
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
  const [store, setStore] = useState_TW(window.STORES?.[0]?.id || "");
  const nameRef = useRef_TW(null);

  function submit() {
    if (!name.trim()) {nameRef.current?.focus();return;}
    onAdd({ qty: Number(qty) || 1, unit, name: name.trim(), brand: "", storeId: store });
    setName("");
    setQty(1);
    nameRef.current?.focus();
  }

  return (
    <div className="mt-2 rounded-lg border border-border bg-card p-2.5">
      <div className={cn(eyebrowClass, "mb-2")}>Quick add</div>
      <div className="flex flex-col gap-1.5">
        <div className="grid grid-cols-[48px_84px_1fr] items-center gap-1.5">
          <Input
            className="px-2 py-1.5 text-right font-mono text-[13px]"
            type="number" min={0.25} step={0.25}
            value={qty}
            onChange={(e) => setQty(e.target.value)} />

          <UnitSelect value={unit} onChange={setUnit} className="py-1.5 pl-2 text-[13px]" />
          <Input
            ref={nameRef}
            className="px-2 py-1.5 text-[13px]"
            placeholder="Item name…"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {if (e.key === "Enter") submit();}} />
        </div>
        <div className="grid grid-cols-[1fr_auto] items-center gap-1.5">
          <StoreSelect value={store} onChange={setStore} className="py-1.5 pl-2 text-[13px]" />
          <Button size="sm" onClick={submit}>
            <Icon name="plus" size={12} /> Add
          </Button>
        </div>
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
      <div className="flex flex-col items-end gap-px">
        <input
          ref={inputRef}
          className="w-[70px] rounded-[3px] border border-primary bg-card px-1 py-px text-right font-mono text-xs outline-none ring-2 ring-accent"
          value={local}
          onChange={(e) => setLocal(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit();
            if (e.key === "Escape") { setLocal(String(qty)); setEditing(false); }
          }}
        />
        {edited && (
          <span className="whitespace-nowrap pr-1 font-mono text-[10.5px] text-quaternary line-through decoration-quaternary">
            {window.fmtQty(originalQty)} {unit}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-end gap-px">
      <span
        className={cn(
          "-mr-1 cursor-text whitespace-nowrap rounded-[3px] border border-transparent px-1 py-px font-mono text-xs text-muted-foreground transition-colors duration-100 hover:border-border hover:bg-background",
          edited && "font-medium text-primary"
        )}
        onClick={(e) => { e.stopPropagation(); setEditing(true); }}
        title="Click to edit"
      >
        {window.fmtQty(qty)} {unit}
      </span>
      {edited && (
        <span className="whitespace-nowrap pr-1 font-mono text-[10.5px] text-quaternary line-through decoration-quaternary">
          {window.fmtQty(originalQty)} {unit}
        </span>
      )}
    </div>
  );
}

// ---------- Item row (in store card) ----------
function ItemRow({ item, onToggle, onRename, onChangeQty, onChangeUnit, onDragStart, onPointerDragStart, onDragEnd, isDragging, readOnly = false }) {
  const canDrag = !readOnly;
  const struck = !item.checked;

  return (
    <div
      className={cn(
        "group relative grid cursor-grab grid-cols-[14px_22px_1fr_auto] items-start gap-2 px-4 py-[9px] transition-colors duration-100 hover:bg-muted",
        isDragging && "opacity-35"
      )}
      draggable={canDrag}
      onDragStart={(e) => canDrag && onDragStart(e, item)}
      onDragEnd={onDragEnd}>
      <span
        className={cn(
          "mt-px inline-flex h-[18px] items-center justify-center text-quaternary transition-opacity duration-100",
          canDrag
            ? "cursor-grab opacity-65 group-hover:text-tertiary group-hover:opacity-100"
            : "cursor-default opacity-25"
        )}
        draggable={canDrag}
        onDragStart={(e) => canDrag && onDragStart(e, item)}
        onPointerDown={(e) => canDrag && onPointerDragStart(e, item)}
        title={canDrag ? "Drag to another store" : undefined}
        aria-hidden="true"
      >
        <Icon name="grip" size={13} />
      </span>

      <Checkbox
        className="mt-0.5"
        checked={!!item.checked}
        disabled={readOnly}
        onClick={(e) => e.stopPropagation()}
        onCheckedChange={() => onToggle()} />

      <div className="min-w-0">
        <InlineEdit
          value={item.displayName}
          onChange={onRename}
          readOnly={readOnly}
          className={cn(struck && checkedTextClass)} />
        {item.brand &&
        <span className="ml-1 text-[11px] text-tertiary">
            · {item.brand}
          </span>
        }
        <div className="mt-0.5 flex flex-wrap gap-x-2 gap-y-1 text-[11px] text-tertiary">
          {item.sources.map((s, i) =>
          <span
            key={i}
            className={cn(
              s.kind === "quick" && "text-primary",
              s.kind === "list" && "italic text-tertiary",
              s.kind === "recipe" && "text-tertiary"
            )}>{s.label}</span>
          )}
        </div>
      </div>
      {readOnly ? (
        <span className={cn("whitespace-nowrap pt-0.5 font-mono text-xs text-muted-foreground", struck && checkedTextClass)}>
          {window.fmtQty(item.qty)} {item.unit}
        </span>
      ) : (
        <>
          <EditableQty
            qty={item.qty}
            originalQty={item.originalQty}
            unit={item.unit}
            onChange={onChangeQty}
          />
          <UnitSelect
            value={item.unit}
            onChange={onChangeUnit}
            className="w-[72px] min-w-[72px] py-[3px] pr-5 pl-[7px] text-[11px] text-muted-foreground" />
        </>
      )}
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
    <div className="store-columns" style={{ "--store-columns": columns, gap }}>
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
function StoreCard({ storeId, items, status, confirmedAt, cost, onToggleItem, onRenameItem, onChangeItemQty, onChangeItemUnit,
  onSend, onCompleteWithoutHandoff, onConfirm, onReset, onSetCost, onDragStartItem, onDragEndItem,
  onDropOnStore, draggingId, dropTarget, setDropTarget,
  collapsed, onToggleCollapse, isBusy, readOnlyItems = false }) {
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
      className={cn(
        "relative flex flex-col overflow-hidden rounded-lg border border-border bg-card transition-colors duration-100",
        status === "pending" && "bg-[oklch(99%_0.014_85)]",
        dropTarget === storeId && "border-primary ring-[3px] ring-accent"
      )}
      data-store-id={storeId || ""}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      style={{ "--store": `var(${store.colorVar})` }}>

      <div className={cn("flex items-center justify-between gap-3 px-4 pt-3.5", collapsed ? "pb-3.5" : "pb-2.5")}>
        <span className="inline-flex items-center gap-2.5">
          <button
            className="inline-flex size-[22px] cursor-pointer items-center justify-center rounded-md border-none bg-transparent text-tertiary transition-colors duration-100 hover:bg-muted hover:text-foreground"
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Expand" : "Collapse"}
            title={collapsed ? "Expand" : "Collapse"}
          >
            <Icon name="chevron-down" size={12} className={cn("transition-transform duration-100", collapsed && "-rotate-90")} />
          </button>
          <StorePill storeId={storeId} />
          {collapsed && (
            <span className="font-mono text-[11px] text-tertiary">
              {items.length} item{items.length === 1 ? "" : "s"} · {totalUnchecked} to order
            </span>
          )}
        </span>
        <StatusBadge status={status} />
      </div>
      <div className={cn("scroll-soft flex flex-col divide-y divide-border border-y border-border py-1", collapsed && "hidden")}>
        {items.length === 0 && <div className="p-6 text-center text-xs text-tertiary">Drop items here.</div>}
        {items.map((it) =>
        <ItemRow
          key={it.originalKey}
          item={it}
          isDragging={draggingId === it.originalKey}
          onToggle={() => onToggleItem(it)}
          onRename={(v) => onRenameItem(it, v)}
          onChangeQty={(n) => onChangeItemQty(it, n)}
          onChangeUnit={(unit) => onChangeItemUnit(it, unit)}
          onDragStart={(e, item) => onDragStartItem(e, item)}
          onPointerDragStart={(e, item) => onPointerStartItem(e, item)}
          onDragEnd={onDragEndItem}
          readOnly={readOnlyItems} />

        )}
      </div>
      <div className={cn("flex flex-col gap-2 px-3.5 py-3", collapsed && "hidden")}>
        {status === "draft" &&
        <div className="grid grid-cols-[minmax(0,1fr)_34px] gap-2">
          <Button
            className="w-full border-(--store) bg-(--store) font-semibold hover:border-(--store) hover:bg-(--store) hover:brightness-[0.92]"
            onClick={onSend}
            disabled={isBusy || items.length === 0}>
              {isBusy ? "Opening…" : <>Send to {store.short} <Icon name="external" size={12} /></>}
            </Button>
          <Button
            variant="secondary"
            className="size-[34px] flex-none p-0"
            onClick={onCompleteWithoutHandoff}
            disabled={isBusy || items.length === 0}
            title="Mark as already ordered"
            aria-label={`Mark ${store.name} order as already placed`}
          >
            <Icon name="check" size={13} />
          </Button>
        </div>
        }
        {status === "pending" &&
        <>
            <Button className="w-full" onClick={onConfirm} disabled={isBusy}>
              <Icon name="check" size={13} /> Confirm order placed
            </Button>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={onSend} disabled={isBusy}>Resend</Button>
              <span className="font-mono text-xs text-tertiary">Order opened in new tab</span>
              <Button
                variant="ghost"
                size="sm"
                className="ml-auto flex-none"
                onClick={onReset}
                disabled={isBusy}
                title="Undo pending order"
                aria-label={`Undo pending ${store.name} order`}
              >
                <Icon name="undo" size={13} /> Undo
              </Button>
            </div>
          </>
        }
        {status === "confirmed" &&
        <>
          <div className="flex items-center gap-2">
            <Badge variant="confirmed" className="mr-auto">
              Ordered · {totalUnchecked} items
            </Badge>
            <span className="font-mono text-xs text-tertiary">{confirmedAt}</span>
            <Button variant="ghost" size="sm" onClick={onReset}>Reopen</Button>
          </div>
          <div className="flex items-center gap-2 pt-0.5">
            <span className="mr-auto text-[11px] font-semibold tracking-[0.06em] uppercase text-tertiary">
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
    <div className="mb-4 rounded-lg border border-dashed border-border-strong bg-background py-3">
      <div className="flex items-center justify-between gap-3 px-4 pb-2">
        <span className="text-xs font-semibold tracking-[0.08em] uppercase text-muted-foreground">
          Unassigned · {items.length} item{items.length === 1 ? "" : "s"}
        </span>
        <span className="text-xs text-tertiary">Drag to a store or pick one →</span>
      </div>
      <div className="divide-y divide-border">
        {items.map((it) =>
        <div
          className="grid cursor-grab grid-cols-[14px_1fr_auto] items-center gap-2 px-4 py-[9px] transition-colors duration-100 hover:bg-muted"
          key={it.originalKey}
          draggable
          onDragStart={(e) => {
            e.dataTransfer.effectAllowed = "move";
            e.dataTransfer.setData("text/plain", it.originalKey);
            window.__draggingItem = it;
          }}>

            <span className="inline-flex h-[18px] items-center justify-center text-quaternary opacity-65" aria-hidden="true">
              <Icon name="grip" size={13} />
            </span>
            <div className="min-w-0">
              <span className="-ml-[3px] inline-block cursor-text rounded-[3px] px-[3px] py-px text-[13.5px] font-medium text-foreground hover:bg-background">{it.displayName}</span>
              <div className="mt-0.5 flex flex-wrap gap-x-2 gap-y-1 text-[11px] text-tertiary">
                {it.sources.map((s, i) =>
                <span
                  key={i}
                  className={cn(
                    s.kind === "quick" && "text-primary",
                    s.kind === "list" && "italic text-tertiary",
                    s.kind === "recipe" && "text-tertiary"
                  )}>{s.label}</span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="whitespace-nowrap font-mono text-xs text-muted-foreground">{window.fmtQty(it.qty)} {it.unit}</span>
              <StoreSelect
              value={null}
              allowNone
              onChange={(v) => v && onAssignItem(it, v)}
              wrapperClassName="w-40"
              className="py-[5px] text-xs" />

            </div>
          </div>
        )}
      </div>
    </div>);

}

// ============================================================
// THE VIEW
// ============================================================
function ThisWeekView({ plan, setPlan, recipes, lists, onOpenRecipe, onOpenList, onChangeWeek, weekOffset,
  changingWeek, onAddMeal, onUpdateMeal, onRemoveMeal, onAddList, onRemoveList, onAddQuickAdd, onRemoveQuickAdd }) {
  const [showMealPicker, setShowMealPicker] = useState_TW(false);
  const [showListPicker, setShowListPicker] = useState_TW(false);
  const [draggingId, setDraggingId] = useState_TW(null);
  const [dropTarget, setDropTarget] = useState_TW(null);
  const [collapsedStores, setCollapsedStores] = useState_TW({});
  const [previewCart, setPreviewCart] = useState_TW(null); // {title, subtitle, items}
  const [aggregation, setAggregation] = useState_TW({ byStore: {}, unassigned: [] });
  const [orders, setOrders] = useState_TW([]);
  const [aggregationLoading, setAggregationLoading] = useState_TW(false);
  const [aggregationError, setAggregationError] = useState_TW(null);
  const [busyStoreId, setBusyStoreId] = useState_TW(null);

  function updatePlan(fn) {
    setPlan((p) => fn({ ...p }));
  }

  const planSignature = JSON.stringify({
    id: plan.id,
    meals: plan.meals.map(m => [m.id, m.servings, m.defaultStore]),
    lists: plan.activeLists,
    quickAdds: plan.quickAdds.map(q => [q.id, q.qty, q.unit, q.name, q.storeId])
  });

  async function loadWeekOrders() {
    const allOrders = await window.api.getOrders();
    const weekOrders = allOrders.filter(o => o.weeklyPlanId === plan.id);
    const detailedOrders = await Promise.all(
      weekOrders.map(async (order) => {
        try {
          const detail = await window.api.getOrder(order.id);
          return { ...order, items: detail.items };
        } catch (err) {
          console.error(err);
          return order;
        }
      })
    );

    return detailedOrders;
  }

  async function reloadOrders() {
    setOrders(await loadWeekOrders());
  }

  function isOpenOrder(order) {
    return !["Completed", "Cancelled"].includes(order.status);
  }

  async function ensureStoreCartsAfterAggregation(nextAggregation, weekOrders) {
    const checkedStoreIds = Object.keys(nextAggregation.byStore)
      .filter(storeId => (nextAggregation.byStore[storeId] || []).some(item => item.checked));

    // Also reconcile stores that already have a draft order, so a draft stays in
    // sync with aggregation — and gets deleted by the backend if it goes empty.
    const draftStoreIds = weekOrders
      .filter(o => o.status === "Draft")
      .map(o => o.storeId || null);

    const storeIds = [...new Set([...checkedStoreIds, ...draftStoreIds])];

    let changedAny = false;

    for (const storeId of storeIds) {
      const storeOrders = weekOrders.filter(o => (o.storeId || null) === (storeId || null));
      const hasCompleted = storeOrders.some(o => o.status === "Completed");
      const hasDraft = storeOrders.some(o => o.status === "Draft");
      const hasChecked = (nextAggregation.byStore[storeId] || []).some(item => item.checked);

      // Spin up / refresh a draft when a completed order has new checked items,
      // or keep an existing draft in sync (rebuilt, or deleted if now empty).
      // Leave submitted/pending carts alone — they are already in flight.
      if (!hasDraft && !(hasCompleted && hasChecked)) continue;

      try {
        await window.api.createOrder(plan.id, storeId);
        changedAny = true;
      } catch (err) {
        if (err.status !== 409) throw err;
        // 409 = nothing remaining; the backend deleted any empty draft.
        if (hasDraft) changedAny = true;
      }
    }

    if (changedAny) {
      return await loadWeekOrders();
    }

    return weekOrders;
  }

  async function reloadAggregation(sync = false) {
    const nextAggregation = sync
      ? await window.api.syncAggregated(plan.id)
      : await window.api.getAggregated(plan.id);

    setAggregation(nextAggregation);
    return nextAggregation;
  }

  useEffect_TW(() => {
    let cancelled = false;

    async function loadAggregation() {
      setAggregationLoading(true);
      setAggregationError(null);
      try {
        const nextAggregation = await window.api.syncAggregated(plan.id);
        const weekOrders = await loadWeekOrders();
        if (cancelled) return;

        const nextOrders = await ensureStoreCartsAfterAggregation(nextAggregation, weekOrders);
        if (cancelled) return;

        setAggregation(nextAggregation);
        setOrders(nextOrders);
      } catch (err) {
        if (cancelled) return;
        console.error(err);
        setAggregationError("Could not load the persisted grocery list.");
      } finally {
        if (!cancelled) setAggregationLoading(false);
      }
    }

    if (plan.id) loadAggregation();

    return () => {
      cancelled = true;
    };
  }, [planSignature]);

  async function changeServings(mealId, n) {
    try {
      await onUpdateMeal(mealId, { servings: n });
    } catch (err) {
      console.error(err);
    }
  }
  async function changeMealStore(mealId, storeId) {
    try {
      await onUpdateMeal(mealId, { defaultStore: storeId });
    } catch (err) {
      console.error(err);
    }
  }
  async function removeMeal(mealId) {
    try {
      await onRemoveMeal(mealId);
    } catch (err) {
      console.error(err);
      alert(err.body || err.message || "Reopen the confirmed order before deleting this meal.");
    }
  }
  async function addMeal(recipe) {
    try {
      await onAddMeal(recipe);
    } catch (err) {
      console.error(err);
    }
  }
  async function removeList(listId) {
    try {
      await onRemoveList(listId);
    } catch (err) {
      console.error(err);
      alert(err.body || err.message || "Reopen the confirmed order before deleting this list.");
    }
  }
  async function addList(list) {
    try {
      await onAddList(list);
    } catch (err) {
      console.error(err);
    }
  }
  async function addQuick(it) {
    try {
      await onAddQuickAdd(it);
    } catch (err) {
      console.error(err);
    }
  }
  async function patchAggregatedItem(item, changes) {
    try {
      await window.api.updateAggregatedItem(plan.id, item, changes);
      const nextAggregation = await reloadAggregation(false);
      const weekOrders = await loadWeekOrders();
      const nextOrders = await ensureStoreCartsAfterAggregation(nextAggregation, weekOrders);
      setOrders(nextOrders);
    } catch (err) {
      console.error(err);
      setAggregationError("Could not save the grocery row edit.");
    }
  }

  function toggleItem(item) {
    patchAggregatedItem(item, { checked: !item.checked });
  }
  function renameItem(item, newName) {
    if (!newName.trim() || newName === item.displayName) return;
    patchAggregatedItem(item, { displayName: newName.trim() });
  }
  function changeItemQty(item, newQty) {
    patchAggregatedItem(item, { qty: newQty });
  }
  function changeItemUnit(item, unit) {
    patchAggregatedItem(item, { unit });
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

  function storeIdFromPoint(x, y) {
    const card = document.elementFromPoint(x, y)?.closest("[data-store-id]");
    if (!card) return undefined;
    return card.dataset.storeId || null;
  }

  function onPointerStartItem(e, item) {
    if (e.button !== 0) return;
    e.preventDefault();
    window.__draggingItem = item;
    setDraggingId(item.originalKey);

    function move(pointerEvent) {
      const nextStoreId = storeIdFromPoint(pointerEvent.clientX, pointerEvent.clientY);
      setDropTarget(nextStoreId === undefined ? null : nextStoreId);
    }

    function up(pointerEvent) {
      const nextStoreId = storeIdFromPoint(pointerEvent.clientX, pointerEvent.clientY);
      if (nextStoreId !== undefined) {
        onDropOnStore(nextStoreId);
      }
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", up);
      document.removeEventListener("pointercancel", cancel);
      setDraggingId(null);
      setDropTarget(null);
      window.__draggingItem = null;
    }

    function cancel() {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", up);
      document.removeEventListener("pointercancel", cancel);
      setDraggingId(null);
      setDropTarget(null);
      window.__draggingItem = null;
    }

    document.addEventListener("pointermove", move);
    document.addEventListener("pointerup", up);
    document.addEventListener("pointercancel", cancel);
  }

  function onDropOnStore(storeId) {
    const item = window.__draggingItem;
    if (!item || item.storeId === storeId) return;
    patchAggregatedItem(item, { storeId });
  }

  function assignUnassigned(item, storeId) {
    patchAggregatedItem(item, { storeId });
  }

  // Store status actions
  function openHandoff(handoff, targetName) {
    if (handoff.handoffType === "RedirectUrl" && handoff.url) {
      window.open(handoff.url, targetName);
      return;
    }

    if (handoff.handoffType === "FormPost" && handoff.actionUrl) {
      const form = document.createElement("form");
      form.method = handoff.method || "POST";
      form.action = handoff.actionUrl;
      form.target = targetName;
      Object.entries(handoff.fields || {}).forEach(([name, value]) => {
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = name;
        input.value = value;
        form.appendChild(input);
      });
      document.body.appendChild(form);
      form.submit();
      form.remove();
      return;
    }

    throw new Error("Unsupported cart handoff response.");
  }

  async function sendStore(storeId) {
    if (busyStoreId) return;
    setBusyStoreId(storeId);
    setAggregationError(null);
    const targetName = `simpleprep_cart_${storeId}`;
    const opened = window.open("about:blank", targetName);

    try {
      await reloadAggregation(true);
      const order = await window.api.createOrder(plan.id, storeId);
      const handoff = await window.api.createCartHandoff(order.id);
      openHandoff(handoff, targetName);
      if (opened) opened.focus();
      await window.api.updateOrderStatus(order.id, "Submitted");
      await reloadOrders();
    } catch (err) {
      if (opened) opened.close();
      console.error(err);
      setAggregationError(
        err.status === 409
          ? "There's nothing checked to send for this store."
          : err.body || "Could not create the cart handoff."
      );
    } finally {
      setBusyStoreId(null);
    }
  }

  async function completeStoreWithoutHandoff(storeId) {
    if (busyStoreId) return;
    setBusyStoreId(storeId);
    setAggregationError(null);

    try {
      await reloadAggregation(true);
      const order = await window.api.createOrder(plan.id, storeId);
      await window.api.updateOrderStatus(order.id, "Completed");
      await reloadOrders();
    } catch (err) {
      console.error(err);
      setAggregationError(
        err.status === 409
          ? "There's nothing checked to mark as ordered for this store."
          : err.body || "Could not mark the order as completed."
      );
    } finally {
      setBusyStoreId(null);
    }
  }

  async function confirmStore(orderId) {
    if (!orderId) return;
    await window.api.updateOrderStatus(orderId, "Completed");
    await reloadOrders();
  }
  async function resetStore(orderId, storeId) {
    if (!orderId) return;
    await window.api.updateOrderStatus(orderId, "Draft");
    // Reopening can leave two open drafts for a store (the reopened one plus an
    // existing draft). Re-create consolidates them into a single draft.
    if (storeId !== undefined) {
      try {
        await window.api.createOrder(plan.id, storeId);
      } catch (err) {
        if (err.status !== 409) throw err;
      }
    }
    await reloadOrders();
  }
  async function setStoreCost(orderId, cost) {
    if (!orderId) return;
    await window.api.updateOrderCost(orderId, cost);
    await reloadOrders();
  }

  function formatTimestamp(value) {
    if (!value) return "";
    const dt = new Date(value);
    if (Number.isNaN(dt.getTime())) return "";
    return dt.toLocaleDateString("en-US", { month: "short", day: "numeric" }) +
      ", " + dt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  }

  function formatWeekRange(weekStartDate) {
    const start = new Date(`${weekStartDate}T00:00:00`);
    if (Number.isNaN(start.getTime())) return weekStartDate;

    const end = new Date(start);
    end.setDate(start.getDate() + 6);

    const sameMonth = start.getMonth() === end.getMonth();
    const startText = start.toLocaleDateString("en-US", sameMonth ? { month: "short", day: "numeric" } : { month: "short", day: "numeric" });
    const endText = sameMonth
      ? String(end.getDate())
      : end.toLocaleDateString("en-US", { month: "short", day: "numeric" });

    return `${startText} - ${endText}`;
  }

  // Render
  const storeSortOrder = new Map();
  window.STORES.forEach((s, index) => {
    storeSortOrder.set(s.id, index);
    if (s.slug) storeSortOrder.set(s.slug, index);
  });
  const orderedStoreIds = Object.keys(aggregation.byStore)
    .filter((sid) => (aggregation.byStore[sid] || []).length > 0)
    .sort((a, b) => (storeSortOrder.get(a) ?? 999) - (storeSortOrder.get(b) ?? 999));
  const totalItems = orderedStoreIds.reduce((sum, sid) => sum + aggregation.byStore[sid].length, 0);
  const aggregationItemsById = new Map([
    ...Object.values(aggregation.byStore).flat(),
    ...aggregation.unassigned
  ].map(item => [item.id, item]));

  const currentLabel = formatWeekRange(plan.weekStartDate);
  const relativeWeekLabel =
    weekOffset === -1 ? "Previous week" :
    weekOffset === 0 ? "This week" :
    weekOffset === 1 ? "Next week" :
    "";

  // Week cost summary: sum costs across confirmed orders + count orders with cost / total confirmed
  const completedOrders = orders.filter((o) => o.uiStatus === "confirmed");
  const withCost = completedOrders.filter((o) => typeof o.totalCost === "number");
  const weekTotalCost = withCost.reduce((sum, o) => sum + o.totalCost, 0);
  const showWeekCost = withCost.length > 0;

  // Reused by single-card and masonry layouts
  function mapOrderItemForStoreCard(order, orderItem, storeId) {
    const sourceItem = aggregationItemsById.get(orderItem.sourceAggregatedItemId);
    const sourceTags = orderItem.sourceTags || [];

    return {
      ...(sourceItem || {}),
      id: orderItem.sourceAggregatedItemId,
      key: orderItem.sourceAggregatedItemId,
      originalKey: `${order.id}:${orderItem.id}`,
      name: orderItem.name,
      displayName: orderItem.displayName || orderItem.name,
      brand: orderItem.brand || "",
      unit: orderItem.unit,
      qty: orderItem.qty,
      originalQty: null,
      storeId,
      storeName: order.storeName,
      productNameOverride: orderItem.displayName && orderItem.displayName !== orderItem.name ? orderItem.displayName : "",
      checked: true,
      sources: orderItem.sources || sourceTags.map(tag => ({
        kind: tag.toLowerCase().includes("quick") ? "quick" : tag.toLowerCase().includes("list") ? "list" : "recipe",
        label: tag
      }))
    };
  }

  function buildStoreCard({ cardKey, sid, items, status, confirmedAt, cost, readOnlyItems, onConfirm, onReset, onSetCost }) {
    return (
      <StoreCard
        key={cardKey}
        storeId={sid}
        items={items}
        status={status}
        confirmedAt={confirmedAt}
        cost={cost}
        collapsed={!!collapsedStores[cardKey]}
        onToggleCollapse={() => setCollapsedStores((c) => ({ ...c, [cardKey]: !c[cardKey] }))}
        onToggleItem={toggleItem}
        onRenameItem={renameItem}
        onChangeItemQty={changeItemQty}
        onChangeItemUnit={changeItemUnit}
        onSend={() => sendStore(sid)}
        onCompleteWithoutHandoff={() => completeStoreWithoutHandoff(sid)}
        onConfirm={onConfirm}
        onReset={onReset}
        onSetCost={onSetCost}
        isBusy={busyStoreId === sid}
        readOnlyItems={readOnlyItems}
        onDragStartItem={onDragStartItem}
        onDragEndItem={onDragEndItem}
        onDropOnStore={onDropOnStore}
        draggingId={draggingId}
        dropTarget={dropTarget}
        setDropTarget={setDropTarget}
      />
    );
  }

  function renderStoreCard(sid) {
    const storeOrders = orders
      .filter(o => (o.storeId || null) === (sid || null))
      .slice()
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

    // Confirmed (completed) orders render as their own frozen cards on top;
    // open (draft/pending) orders render below. We do not merge multiple open
    // orders — each gets its own card.
    const confirmedOrders = storeOrders.filter(o => o.uiStatus === "confirmed");
    const openOrders = storeOrders.filter(isOpenOrder);

    const cards = [...confirmedOrders, ...openOrders].map((order) =>
      buildStoreCard({
        cardKey: order.id,
        sid,
        items: order.items?.map(item => mapOrderItemForStoreCard(order, item, sid)) || [],
        status: order.uiStatus,
        confirmedAt: formatTimestamp(order.updatedAt),
        cost: order.totalCost,
        readOnlyItems: order.uiStatus === "confirmed",
        onConfirm: () => confirmStore(order.id),
        onReset: () => resetStore(order.id, sid),
        onSetCost: (c) => setStoreCost(order.id, c)
      })
    );

    // No orders yet for this store — show the checked aggregation as a fresh draft.
    if (cards.length === 0) {
      cards.push(buildStoreCard({
        cardKey: sid,
        sid,
        items: aggregation.byStore[sid] || [],
        status: "draft",
        confirmedAt: undefined,
        cost: undefined,
        readOnlyItems: false,
        onConfirm: () => {},
        onReset: () => {},
        onSetCost: () => {}
      }));
    }

    return (
      <div key={sid} className="flex flex-col gap-4">
        {cards}
      </div>
    );
  }

  return (
    <div>
      <div className="mb-10 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-4">
          <h1 className="m-0 font-display text-[34px] font-semibold leading-[1.1] tracking-[-0.02em] text-foreground">Your week</h1>
          <SaveIndicator trigger={JSON.stringify({ m: plan.meals.length, q: plan.quickAdds.length, orders: orders.length, items: totalItems })} />
        </div>
        <div className="week-navigation flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Button variant="ghost" size="icon" className="size-[26px]" onClick={() => onChangeWeek(-1)} aria-label="Previous week" disabled={changingWeek}><Icon name="chevron-left" /></Button>
          <span className="inline-flex min-w-[140px] items-center justify-center gap-2 text-center font-medium text-foreground">
            <span className="leading-[1.2]">{currentLabel}</span>
            {relativeWeekLabel && (
              <span className="whitespace-nowrap text-sm font-normal leading-[1.2] text-tertiary before:mr-2 before:content-['·']">
                {relativeWeekLabel}
              </span>
            )}
          </span>
          <Button variant="ghost" size="icon" className="size-[26px]" onClick={() => onChangeWeek(1)} aria-label="Next week" disabled={changingWeek}><Icon name="chevron-right" /></Button>
          <span className="week-summary font-mono text-xs text-muted-foreground">
            {plan.meals.length} meals · {totalItems} items · {orderedStoreIds.length} stores
          </span>
          {showWeekCost && (
            <span className="ml-auto inline-flex items-center gap-2 border-l border-border px-3 py-1 font-mono text-[13px] text-muted-foreground">
              <span className="font-medium text-foreground">${weekTotalCost.toFixed(2)}</span>
              <span className="text-xs text-tertiary">· {withCost.length} of {completedOrders.length} order{completedOrders.length === 1 ? "" : "s"}</span>
            </span>
          )}
        </div>
      </div>

      <div className="planner-grid">
        {/* LEFT */}
        <div>
          {/* Meals section */}
          <div className="mb-8">
            <div className="mb-3 flex items-center justify-between">
              <span className={eyebrowClass}>Meals</span>
              <span className="font-mono text-[11px] text-tertiary">{plan.meals.length}</span>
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
            <div className="relative">
              <button className={addLinkClass} onClick={() => {setShowMealPicker((v) => !v);setShowListPicker(false);}}>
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
          <div className="mb-8">
            <div className="mb-3 flex items-center justify-between">
              <span className={eyebrowClass}>Lists</span>
              <span className="font-mono text-[11px] text-tertiary">{plan.activeLists.length}</span>
            </div>
            {plan.activeLists.map((lid) =>
            <ListRow
              key={lid}
              list={window.findList(lid, lists)}
              onRemove={() => removeList(lid)}
              onOpen={() => onOpenList(lid)}
              onPreviewCart={() => previewListCart(window.findList(lid, lists))} />

            )}
            <div className="relative">
              <button className={addLinkClass} onClick={() => {setShowListPicker((v) => !v);setShowMealPicker(false);}}>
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
          <div className="mb-8">
            <div className="mb-3 flex items-center justify-between">
              <span className={eyebrowClass}>One-off items</span>
              {plan.quickAdds.length > 0 && (
                <button className={previewCartBtnClass} onClick={previewQuickAddCart} title="Preview cart" aria-label="Preview cart">
                  <Icon name="cart" size={13} />
                </button>
              )}
            </div>
            <QuickAddRow onAdd={addQuick} />
            {plan.quickAdds.length > 0 &&
            <div className="mt-3 flex flex-col gap-1.5">
                {plan.quickAdds.map((q) =>
              <div key={q.id} className="flex items-center justify-between px-2 py-1 text-xs text-muted-foreground">
                    <span>
                      <span className="font-mono">{window.fmtQty(q.qty)} {q.unit}</span>{" "}
                      <span>{q.name}</span>
                      {q.brand && <span className="text-tertiary"> · {q.brand}</span>}
                    </span>
                    <Button
                  variant="ghost"
                  size="icon"
                  className="size-[22px]"
                  onClick={() => onRemoveQuickAdd(q.id).catch(err => {
                    console.error(err);
                    alert(err.body || err.message || "Reopen the confirmed order before deleting this quick add.");
                  })}>

                      <Icon name="x" size={12} />
                    </Button>
                  </div>
              )}
              </div>
            }
          </div>
        </div>

        {/* RIGHT — store cards */}
        <div>
          <div className="mb-3 flex items-center justify-between">
            <span className={eyebrowClass}>Shopping List by Store</span>
            <span className="font-mono text-[11px] text-tertiary">
              {orderedStoreIds.length} active
            </span>
          </div>

          {aggregationError && (
            <div className="mb-3 rounded-md border border-border p-3 text-muted-foreground">
              {aggregationError}
            </div>
          )}

          {aggregationLoading && orderedStoreIds.length === 0 && (
            <LoadingScreen variant="inline" message="Loading grocery rows…" />
          )}

          {aggregation.unassigned.length > 0 &&
          <UnassignedCard items={aggregation.unassigned} onAssignItem={assignUnassigned} />
          }

          <div className={orderedStoreIds.length === 1 ? "grid grid-cols-1 items-start gap-4" : ""}>
            {orderedStoreIds.length === 1 ? (
              orderedStoreIds.map((sid) => renderStoreCard(sid))
            ) : (
              <MasonryGrid keys={orderedStoreIds} columns={2} gap={16}>
                {(sid) => renderStoreCard(sid)}
              </MasonryGrid>
            )}
          </div>

          {orderedStoreIds.length === 0 &&
          <div className="rounded-xl border border-dashed border-border p-12 text-center text-tertiary">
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

export { ThisWeekView };
