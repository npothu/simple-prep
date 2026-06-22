// History view + Settings modal
import React from "react";
import { Icon, LoadingScreen } from "./components.jsx";
import { PreviewCartModal } from "./preview-cart.jsx";

const { useState: useState_H, useEffect: useEffect_H } = React;

function HistoryView() {
  const [open, setOpen] = useState_H({ "2026-05-11": true });
  const [weeks, setWeeks] = useState_H([]);
  const [loading, setLoading] = useState_H(true);
  const [error, setError] = useState_H(null);
  const [previewOrder, setPreviewOrder] = useState_H(null);

  useEffect_H(() => {
    let cancelled = false;

    async function loadHistory() {
      setLoading(true);
      setError(null);
      try {
        const historyWeeks = await window.api.getHistoryWeeks();
        if (cancelled) return;

        setWeeks(historyWeeks);
        if (historyWeeks[0]) {
          setOpen(o => ({ ...o, [historyWeeks[0].weekStart]: true }));
        }
      } catch (err) {
        if (cancelled) return;
        console.error(err);
        setError("Could not load history from the API.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadHistory();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div>
      <div className="page-header">
        <div className="page-header__row">
          <h1 className="h-display">History</h1>
          <span className="text-tertiary mono" style={{ fontSize: 12 }}>
            {weeks.length} past weeks
          </span>
        </div>
      </div>

      {loading && (
        <LoadingScreen variant="inline" message="Loading history…" />
      )}

      {error && (
        <div style={{
          padding: 16,
          border: "1px solid var(--border)",
          borderRadius: 8,
          color: "var(--text-secondary)"
        }}>
          {error}
        </div>
      )}

      {!loading && !error && weeks.length === 0 && (
        <div style={{
          padding: 48,
          textAlign: "center",
          border: "1px dashed var(--border)",
          borderRadius: 14,
          color: "var(--text-tertiary)"
        }}>
          Completed orders will appear here.
        </div>
      )}

      <div className="history-stack">
        {weeks.map(w => {
          const isOpen = !!open[w.weekStart];
          const confirmed = w.orders.filter(o => o.status === "confirmed").length;
          const pending = w.orders.filter(o => o.status === "pending").length;
          const ordersWithCost = w.orders.filter(o => typeof o.cost === "number");
          const total = ordersWithCost.reduce((s, o) => s + o.cost, 0);
          const isPartial = ordersWithCost.length > 0 && ordersWithCost.length < w.orders.length;
          const hasAnyCost = ordersWithCost.length > 0;
          return (
            <div key={w.weekStart} className={`history-week ${isOpen ? "history-week--open" : ""}`}>
              <div
                className="history-week__head"
                onClick={() => setOpen(o => ({ ...o, [w.weekStart]: !o[w.weekStart] }))}
              >
                <div>
                  <div className="history-week__date">{w.weekLabel}</div>
                  <div className="history-week__summary">
                    {w.meals.length} meals · {confirmed} order{confirmed === 1 ? "" : "s"} confirmed
                    {pending > 0 && ` · ${pending} pending`}
                  </div>
                </div>
                <div className="history-week__head-right">
                  {hasAnyCost && (
                    <span>
                      <span className="history-week__cost">${total.toFixed(2)}</span>
                      {isPartial && <span className="history-week__cost-partial">(partial)</span>}
                    </span>
                  )}
                  <span className="history-week__toggle">
                    <Icon name="chevron-down" />
                  </span>
                </div>
              </div>
              {isOpen && (
                <div className="history-week__body">
                  <div className="history-week__col history-week__planned">
                    <section className="history-section">
                      <h4>Meals</h4>
                      {w.meals.length > 0 ? (
                        <ul>
                          {w.meals.map((m, i) => (
                            <li key={i}>
                              <span className="label">{m.title}</span>
                              <span className="meta">{m.servings} servings</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <div className="history-section__empty">No meals planned.</div>
                      )}
                    </section>

                    <section className="history-section">
                      <h4>Lists</h4>
                      {w.lists.length > 0 ? (
                        <ul>
                          {w.lists.map((l, i) => <li key={i}><span className="label">{l.name}</span></li>)}
                        </ul>
                      ) : (
                        <div className="history-section__empty">No active lists.</div>
                      )}
                    </section>

                    <section className="history-section">
                      <h4>Quick Adds</h4>
                      {w.quickAdds.length > 0 ? (
                        <ul>
                          {w.quickAdds.map((q, i) => (
                            <li key={i}>
                              <span className="label">{q.name}</span>
                              <span className="meta">{q.qty} {q.unit}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <div className="history-section__empty">No quick-add items.</div>
                      )}
                    </section>
                  </div>
                  <div className="history-week__col">
                    <h4>Orders</h4>
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      {w.orders.map((o, i) => (
                        <div className="order-line" key={i}>
                          <div className="order-line__top">
                            <span className="order-line__store">
                              <span className="store-pill" style={{ "--store": `var(${o.colorVar})` }}>
                                {o.store}
                              </span>
                              <button
                                className="preview-cart-btn preview-cart-btn--inline"
                                onClick={() => setPreviewOrder({ week: w, order: o })}
                                title="Preview order items"
                                aria-label={`Preview ${o.store} order items`}
                              >
                                <Icon name="cart" size={12} />
                              </button>
                            </span>
                            {typeof o.cost === "number" ? (
                              <span className="order-line__cost">${o.cost.toFixed(2)}</span>
                            ) : (
                              <span className={o.status === "pending" ? "badge badge--pending" : "badge badge--confirmed"} style={{ fontSize: 10 }}>
                                {o.status}
                              </span>
                            )}
                          </div>
                          <div className="order-line__meta">
                            Confirmed {o.at} · {o.items} items
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {previewOrder && (
        <PreviewCartModal
          title={previewOrder.order.store}
          subtitle={`${previewOrder.week.weekLabel} · ${previewOrder.order.items} item${previewOrder.order.items === 1 ? "" : "s"}`}
          items={previewOrder.order.orderItems.map(item => ({
            ...item,
            storeId: previewOrder.order.storeId
          }))}
          onClose={() => setPreviewOrder(null)}
        />
      )}
    </div>
  );
}

// ---------- Settings Modal ----------
function SettingsModal({ open, onClose, settings, setSettings }) {
  if (!open) return null;
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal__head">
          <h2 className="modal__title">Settings</h2>
          <button className="btn btn--icon" onClick={onClose}><Icon name="x" /></button>
        </div>

        <div className="modal__row">
          <label>Week starts on</label>
          <select
            className="select"
            style={{ width: 140 }}
            value={settings.weekStart}
            onChange={(e) => setSettings({ ...settings, weekStart: e.target.value })}
          >
            <option value="sunday">Sunday</option>
            <option value="monday">Monday</option>
            <option value="saturday">Saturday</option>
          </select>
        </div>

        <div className="modal__divider">Account</div>

        <div className="modal__row">
          <label>Email</label>
          <span className="mono text-secondary" style={{ fontSize: 13 }}>you@example.com</span>
        </div>

        <div className="modal__row">
          <label>Password</label>
          <button className="btn btn--secondary btn--sm">Change…</button>
        </div>

        <div className="modal__row" style={{ justifyContent: "flex-end", marginTop: 16 }}>
          <button className="btn btn--ghost">Log out</button>
        </div>
      </div>
    </div>
  );
}

export { HistoryView, SettingsModal };
