// Preview Cart modal — reusable. Takes a set of items (each with storeId)
// and shows them grouped by store, with a "Open {store} cart" button per store
// that mirrors the "Send to {store}" functionality on the main store cards.

import React from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogCloseButton,
} from "@/components/ui/dialog";
import { Icon, StorePill } from "./components.jsx";

const { useState: useState_PC } = React;

function PreviewCartModal({ title, subtitle, items, onClose }) {
  const [openedStores, setOpenedStores] = useState_PC({});

  // Group items by storeId
  const byStore = {};
  const unassigned = [];
  items.forEach((it) => {
    if (!it.storeId) {
      unassigned.push(it);
    } else {
      byStore[it.storeId] = byStore[it.storeId] || [];
      byStore[it.storeId].push(it);
    }
  });
  const storeIds = window.STORES.map((s) => s.id).filter((sid) => (byStore[sid] || []).length > 0);
  const totalItems = items.length;

  function openCart(storeId) {
    setOpenedStores((s) => ({ ...s, [storeId]: true }));
    window.open("about:blank", "_blank");
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="flex max-h-[84vh] w-[640px] max-w-[92vw] flex-col">
        <DialogHeader>
          <div>
            <DialogTitle>Preview cart</DialogTitle>
            <div className="mt-1 text-[13px] text-tertiary">
              {title}
              {subtitle && <span className="text-quaternary"> · {subtitle}</span>}
            </div>
          </div>
          <DialogCloseButton />
        </DialogHeader>

        <div className="mb-4 flex items-center justify-between rounded-md bg-muted px-3.5 py-2.5">
          <span className="text-[11px] font-semibold tracking-[0.08em] uppercase text-tertiary">In cart</span>
          <span className="font-mono text-[13px] text-muted-foreground">
            {totalItems} item{totalItems === 1 ? "" : "s"} · {storeIds.length} store{storeIds.length === 1 ? "" : "s"}
          </span>
        </div>

        <div className="-mx-2 flex flex-col gap-3 overflow-y-auto px-2">
          {storeIds.map((sid) => {
            const store = window.findStore(sid);
            const storeItems = byStore[sid];
            const opened = !!openedStores[sid];
            return (
              <div
                className="flex flex-col gap-2.5 rounded-lg border border-border bg-card px-4 py-3.5"
                key={sid}
                style={{ "--store": `var(${store.colorVar})` }}
              >
                <div className="flex items-center justify-between">
                  <StorePill storeId={sid} />
                  <span className="font-mono text-[11px] text-tertiary">
                    {storeItems.length} item{storeItems.length === 1 ? "" : "s"}
                  </span>
                </div>
                <div className="flex flex-col divide-y divide-border border-t border-border">
                  {storeItems.map((it, i) => (
                    <div className="flex items-baseline justify-between gap-3 py-1.5 text-[13px]" key={i}>
                      <div className="min-w-0 flex-1">
                        {it.name}
                        {it.brand && <span className="text-tertiary"> · {it.brand}</span>}
                      </div>
                      <div className="font-mono text-xs whitespace-nowrap text-muted-foreground">
                        {window.fmtQty(it.qty)} {it.unit}
                      </div>
                    </div>
                  ))}
                </div>
                <Button
                  variant={opened ? "secondary" : "default"}
                  className={
                    opened
                      ? "w-full"
                      : "w-full border-(--store) bg-(--store) font-semibold hover:border-(--store) hover:bg-(--store) hover:brightness-[0.92]"
                  }
                  onClick={() => openCart(sid)}
                  style={!opened ? { "--store": `var(${store.colorVar})` } : null}
                >
                  {opened ? <><Icon name="check" size={12} /> Opened in new tab</> : <>Open {store.short} cart <Icon name="external" size={12} /></>}
                </Button>
              </div>
            );
          })}

          {unassigned.length > 0 && (
            <div className="flex flex-col gap-2.5 rounded-lg border border-dashed border-border-strong bg-background px-4 py-3.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold tracking-[0.08em] uppercase text-tertiary">Unassigned</span>
                <span className="font-mono text-[11px] text-tertiary">
                  {unassigned.length} item{unassigned.length === 1 ? "" : "s"}
                </span>
              </div>
              <div className="flex flex-col divide-y divide-border border-t border-border">
                {unassigned.map((it, i) => (
                  <div className="flex items-baseline justify-between gap-3 py-1.5 text-[13px]" key={i}>
                    <div className="min-w-0 flex-1">
                      {it.name}
                      {it.brand && <span className="text-tertiary"> · {it.brand}</span>}
                    </div>
                    <div className="font-mono text-xs whitespace-nowrap text-muted-foreground">
                      {window.fmtQty(it.qty)} {it.unit}
                    </div>
                  </div>
                ))}
              </div>
              <div className="px-0.5 pt-2 text-xs text-tertiary">
                Assign a store before checkout.
              </div>
            </div>
          )}
        </div>

        {storeIds.length === 0 && unassigned.length === 0 && (
          <div className="p-8 text-center text-tertiary">
            Nothing to preview yet.
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

// Helpers to build items for preview from a meal / list / quick-adds
window.buildMealItems = function(meal, recipe) {
  if (!recipe) return [];
  const scale = meal.servings / recipe.servings;
  return recipe.ingredients.map((ing) => ({
    qty: +(Number(ing.qty) * scale).toFixed(2),
    unit: ing.unit,
    name: ing.name,
    brand: ing.brand,
    storeId: meal.defaultStore,
  }));
};

window.buildListItems = function(list) {
  if (!list) return [];
  return list.items.map((it) => ({
    qty: it.qty,
    unit: it.unit,
    name: it.name,
    brand: it.brand,
    storeId: list.defaultStore,
  }));
};

window.buildQuickItems = function(quickAdds) {
  return quickAdds.map((q) => ({
    qty: q.qty, unit: q.unit, name: q.name, brand: q.brand, storeId: q.storeId,
  }));
};

export { PreviewCartModal };
