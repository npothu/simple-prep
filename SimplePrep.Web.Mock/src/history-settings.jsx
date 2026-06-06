// History view + Settings modal

const { useState: useState_H } = React;

function HistoryView() {
  const [open, setOpen] = useState_H({ "2026-05-11": true });
  return (
    <div>
      <div className="page-header">
        <div className="page-header__row">
          <h1 className="h-display">History</h1>
          <span className="text-tertiary mono" style={{ fontSize: 12 }}>
            {window.HISTORY.length} past weeks
          </span>
        </div>
      </div>

      <div className="history-stack">
        {window.HISTORY.map(w => {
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
                  <div className="history-week__col">
                    <h4>Meals</h4>
                    <ul>
                      {w.meals.map((m, i) => (
                        <li key={i}>
                          <span className="label">{m.title}</span>
                          <span className="meta">{m.servings} servings</span>
                        </li>
                      ))}
                    </ul>
                    {w.lists.length > 0 && (
                      <>
                        <h4 style={{ marginTop: 20 }}>Lists active</h4>
                        <ul>
                          {w.lists.map((l, i) => <li key={i}><span className="label">{l}</span></li>)}
                        </ul>
                      </>
                    )}
                    {w.quickAdds.length > 0 && (
                      <>
                        <h4 style={{ marginTop: 20 }}>Quick adds</h4>
                        <ul>
                          {w.quickAdds.map((q, i) => (
                            <li key={i}>
                              <span className="label">{q.name}</span>
                              <span className="meta">{q.qty} {q.unit}</span>
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                  </div>
                  <div className="history-week__col">
                    <h4>Orders</h4>
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      {w.orders.map((o, i) => (
                        <div className="order-line" key={i}>
                          <div className="order-line__top">
                            <span className="store-pill" style={{ "--store": `var(${o.colorVar})` }}>
                              {o.store}
                            </span>
                            <span className="badge badge--confirmed" style={{ fontSize: 10 }}>
                              {o.status}
                            </span>
                            {typeof o.cost === "number" && (
                              <span className="order-line__cost">${o.cost.toFixed(2)}</span>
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

Object.assign(window, { HistoryView, SettingsModal });
