// Lists library + editor (reuses IngredientRowEditor pattern)
import React from "react";
import { Icon } from "./components.jsx";
import { IngredientRowEditor } from "./recipes.jsx";
import { PreviewCartModal } from "./preview-cart.jsx";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Card } from "@/components/ui/card";

const { useState: useState_L } = React;

function ListsLibrary({ lists, onOpen, onNew, creating }) {
  return (
    <div>
      <div className="mb-10 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-4">
          <h1 className="m-0 font-display text-[34px] font-semibold leading-[1.1] tracking-[-0.02em] text-foreground">Lists</h1>
          <Button onClick={onNew} disabled={creating}>
            <Icon name="plus" /> {creating ? "Creating..." : "New list"}
          </Button>
        </div>
      </div>

      <div className="flex max-w-[720px] flex-col gap-2">
        {lists.map((l) =>
        <Card
          className="flex cursor-pointer items-center justify-between px-[18px] py-3.5 hover:border-border-strong"
          key={l.id}
          onClick={() => onOpen(l.id)}
        >
            <div>
              <button className="cursor-pointer text-left font-display text-base font-medium tracking-[-0.01em] text-foreground hover:text-primary" onClick={(e) => { e.stopPropagation(); onOpen(l.id); }}>{l.name}</button>
              <div className="mt-0.5 text-xs text-tertiary">
                Default store: {window.findStore(l.defaultStore)?.name || "—"}
              </div>
            </div>
            <span className="font-mono text-xs text-tertiary">{l.itemCount ?? l.items.length} items</span>
          </Card>
        )}
        {lists.length === 0 &&
        <div className="rounded-xl border border-dashed border-border p-12 text-center text-tertiary">
            No lists yet. Create a list for snacks, staples, or anything you buy regularly.
          </div>
        }
      </div>
    </div>);

}

function ListEditor({ list, onUpdate, onSave, onDelete, onBack, plan, onToggleActive }) {
  const [showPreview, setShowPreview] = useState_L(false);
  const [saveState, setSaveState] = useState_L("idle");
  const [saveMessage, setSaveMessage] = useState_L("");
  const [isDirty, setIsDirty] = useState_L(false);
  const markEdited = () => {
    setIsDirty(true);
    if (saveState === "saved" || saveState === "error") {
      setSaveState("idle");
      setSaveMessage("");
    }
  };
  const active = plan.activeLists.includes(list.id);

  function setField(key, val) {onUpdate({ ...list, [key]: val });markEdited();}
  function updateItem(idx, item) {
    const items = [...list.items];items[idx] = item;
    onUpdate({ ...list, items });markEdited();
  }
  function deleteItem(idx) {
    onUpdate({ ...list, items: list.items.filter((_, i) => i !== idx) });markEdited();
  }
  function addItem() {
    onUpdate({
      ...list,
      items: [...list.items, { id: "li" + Date.now(), qty: "", unit: "each", name: "", brand: "" }]
    });
    markEdited();
  }
  async function saveList() {
    if (!isDirty) return;
    if (!list.name.trim()) {
      setSaveState("error");
      setSaveMessage("List name is required");
      return;
    }
    if (!(list.items || []).some(i => i.name?.trim())) {
      setSaveState("error");
      setSaveMessage("Add at least one item");
      return;
    }

    try {
      setSaveState("saving");
      setSaveMessage("");
      await onSave(list);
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
        <Icon name="chevron-left" /> Back to lists
      </button>

      <div className="mb-6 flex items-center justify-between gap-4">
        <input
          className="-ml-2 w-full rounded-md border border-transparent bg-transparent px-2 py-1 font-display text-[34px] font-semibold leading-[1.1] tracking-[-0.02em] text-foreground outline-none placeholder:text-quaternary hover:bg-muted focus:border-primary focus:bg-card focus:ring-[3px] focus:ring-accent"
          value={list.name}
          onChange={(e) => setField("name", e.target.value)}
          placeholder="List name" />

        <div className="flex items-center gap-3">
          <Button
            variant={isDirty ? "default" : "secondary"}
            onClick={saveList}
            disabled={saveState === "saving" || !isDirty}
            title={isDirty ? "Save list changes" : "No changes to save"}
          >
            {saveState === "saving" ? "Saving..." : isDirty ? "Save" : "Saved"}
          </Button>
          {saveState === "saved" && (
            <span className="font-mono text-xs text-tertiary">{saveMessage}</span>
          )}
          {saveState === "error" && (
            <span className="font-mono text-xs text-tertiary">{saveMessage}</span>
          )}
          <Button variant="secondary" onClick={() => setShowPreview(true)} title="Preview cart">
            <Icon name="cart" size={13} /> Preview cart
          </Button>
          {active ?
          <Button variant="secondary" disabled>
              <Icon name="check" size={13} /> Active this week
            </Button> :

          <Button variant="secondary" onClick={onToggleActive}>
              <Icon name="plus" /> This week
            </Button>
          }
        </div>
      </div>

      <div className="mb-8 flex flex-wrap items-center gap-6 border-b border-border pb-5">
        <div className="inline-flex items-center gap-2 text-[13px] text-muted-foreground">
          <label className="text-[11px] font-semibold tracking-[0.08em] uppercase text-tertiary">Default store</label>
          <Select
            wrapperClassName="w-[200px]"
            value={list.defaultStore || ""}
            onChange={(e) => setField("defaultStore", e.target.value)}>

            {window.STORES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
        </div>
        <div className="inline-flex items-center gap-2 text-[13px] text-muted-foreground">
          <label className="text-[11px] font-semibold tracking-[0.08em] uppercase text-tertiary">Items</label>
          <span className="font-mono text-[13px] text-muted-foreground">{list.items.length}</span>
        </div>
      </div>

      <div className="mb-10">
        <div>
          {list.items.map((it, idx) =>
          <IngredientRowEditor
            key={it.id}
            ing={it}
            isLast={idx === list.items.length - 1}
            onChange={(v) => updateItem(idx, v)}
            onDelete={() => deleteItem(idx)}
            onEnter={addItem}
            onBackspaceEmpty={idx > 0 ? () => deleteItem(idx) : null} />

          )}
        </div>
        <button
          className="mt-2 w-full cursor-pointer rounded-lg border border-dashed border-border bg-transparent px-3.5 py-2.5 text-left text-[13px] font-medium text-tertiary transition-colors duration-100 hover:border-primary hover:bg-accent hover:text-primary"
          onClick={addItem}
        >
          + Add item
        </button>
      </div>

      <div className="mt-12 flex items-center justify-between border-t border-border pt-5">
        <span className="text-xs font-semibold tracking-[0.08em] uppercase text-quaternary">Danger zone</span>
        <Button variant="destructive" onClick={onDelete}>Delete list</Button>
      </div>

      {showPreview && (
        <PreviewCartModal
          title={list.name}
          subtitle={`${list.items.length} items`}
          items={window.buildListItems(list)}
          onClose={() => setShowPreview(false)}
        />
      )}
    </div>);

}

export { ListsLibrary, ListEditor };
