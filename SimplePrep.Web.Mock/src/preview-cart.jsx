// Preview Cart modal — reusable. Takes a set of items (each with storeId)
// and shows them grouped by store, with a "Open {store} cart" button per store
// that mirrors the "Send to {store}" functionality on the main store cards.

import React from "react";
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
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal--wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal__head">
          <div>
            <h2 className="modal__title">Preview cart</h2>
            <div className="text-tertiary" style={{ fontSize: 13, marginTop: 4 }}>
              {title}
              {subtitle && <span className="text-quaternary"> · {subtitle}</span>}
            </div>
          </div>
          <button className="btn btn--icon" onClick={onClose}><Icon name="x" /></button>
        </div>

        <div className="preview-summary">
          <span className="eyebrow">In cart</span>
          <span className="mono text-secondary" style={{ fontSize: 13 }}>
            {totalItems} item{totalItems === 1 ? "" : "s"} · {storeIds.length} store{storeIds.length === 1 ? "" : "s"}
          </span>
        </div>

        <div className="preview-stores">
          {storeIds.map((sid) => {
            const store = window.findStore(sid);
            const storeItems = byStore[sid];
            const opened = !!openedStores[sid];
            return (
              <div className="preview-store" key={sid} style={{ "--store": `var(${store.colorVar})` }}>
                <div className="preview-store__head">
                  <StorePill storeId={sid} />
                  <span className="text-tertiary mono" style={{ fontSize: 11 }}>
                    {storeItems.length} item{storeItems.length === 1 ? "" : "s"}
                  </span>
                </div>
                <div className="preview-store__items">
                  {storeItems.map((it, i) => (
                    <div className="preview-item" key={i}>
                      <div className="preview-item__name">
                        {it.name}
                        {it.brand && <span className="text-tertiary"> · {it.brand}</span>}
                      </div>
                      <div className="preview-item__qty mono">
                        {window.fmtQty(it.qty)} {it.unit}
                      </div>
                    </div>
                  ))}
                </div>
                <button
                  className={`btn ${opened ? "btn--secondary" : "btn--store"}`}
                  onClick={() => openCart(sid)}
                  style={!opened ? { "--store": `var(${store.colorVar})` } : null}
                >
                  {opened ? <><Icon name="check" size={12} /> Opened in new tab</> : <>Open {store.short} cart <Icon name="external" size={12} /></>}
                </button>
              </div>
            );
          })}

          {unassigned.length > 0 && (
            <div className="preview-store preview-store--unassigned">
              <div className="preview-store__head">
                <span className="unassigned-card__title">Unassigned</span>
                <span className="text-tertiary mono" style={{ fontSize: 11 }}>
                  {unassigned.length} item{unassigned.length === 1 ? "" : "s"}
                </span>
              </div>
              <div className="preview-store__items">
                {unassigned.map((it, i) => (
                  <div className="preview-item" key={i}>
                    <div className="preview-item__name">
                      {it.name}
                      {it.brand && <span className="text-tertiary"> · {it.brand}</span>}
                    </div>
                    <div className="preview-item__qty mono">
                      {window.fmtQty(it.qty)} {it.unit}
                    </div>
                  </div>
                ))}
              </div>
              <div className="text-tertiary" style={{ fontSize: 12, padding: "8px 2px 0" }}>
                Assign a store before checkout.
              </div>
            </div>
          )}
        </div>

        {storeIds.length === 0 && unassigned.length === 0 && (
          <div style={{ padding: 32, textAlign: "center", color: "var(--text-tertiary)" }}>
            Nothing to preview yet.
          </div>
        )}
      </div>
    </div>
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
