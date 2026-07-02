// History view + Settings modal
import React from "react";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogCloseButton,
} from "@/components/ui/dialog";
import { Icon, LoadingScreen } from "./components.jsx";
import { PreviewCartModal } from "./preview-cart.jsx";

const { useState: useState_H, useEffect: useEffect_H } = React;

const EYEBROW_H4 = "mb-3 text-[11px] font-semibold tracking-[0.08em] uppercase text-tertiary";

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
      <div className="mb-10 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-4">
          <h1 className="m-0 font-display text-[34px] font-semibold leading-[1.1] tracking-[-0.02em] text-foreground">
            History
          </h1>
          <span className="font-mono text-xs text-tertiary">
            {weeks.length} past weeks
          </span>
        </div>
      </div>

      {loading && (
        <LoadingScreen variant="inline" message="Loading history…" />
      )}

      {error && (
        <div className="rounded-md border border-border p-4 text-muted-foreground">
          {error}
        </div>
      )}

      {!loading && !error && weeks.length === 0 && (
        <div className="rounded-xl border border-dashed border-border p-12 text-center text-tertiary">
          Completed orders will appear here.
        </div>
      )}

      <div className="flex max-w-[820px] flex-col gap-3">
        {weeks.map(w => {
          const isOpen = !!open[w.weekStart];
          const confirmed = w.orders.filter(o => o.status === "confirmed").length;
          const pending = w.orders.filter(o => o.status === "pending").length;
          const ordersWithCost = w.orders.filter(o => typeof o.cost === "number");
          const total = ordersWithCost.reduce((s, o) => s + o.cost, 0);
          const isPartial = ordersWithCost.length > 0 && ordersWithCost.length < w.orders.length;
          const hasAnyCost = ordersWithCost.length > 0;
          return (
            <Card key={w.weekStart} className="overflow-hidden hover:border-border-strong">
              <div
                className="flex cursor-pointer items-center justify-between gap-4 px-5 py-4"
                onClick={() => setOpen(o => ({ ...o, [w.weekStart]: !o[w.weekStart] }))}
              >
                <div>
                  <div className="font-display text-[17px] font-medium tracking-[-0.01em]">{w.weekLabel}</div>
                  <div className="font-mono text-[13px] text-tertiary">
                    {w.meals.length} meals · {confirmed} order{confirmed === 1 ? "" : "s"} confirmed
                    {pending > 0 && ` · ${pending} pending`}
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  {hasAnyCost && (
                    <span>
                      <span className="font-mono text-sm font-medium whitespace-nowrap text-foreground">
                        ${total.toFixed(2)}
                      </span>
                      {isPartial && (
                        <span className="ml-1.5 text-[11px] font-normal italic text-tertiary">(partial)</span>
                      )}
                    </span>
                  )}
                  <span
                    className={cn(
                      "flex size-6 items-center justify-center text-tertiary transition-transform duration-100",
                      isOpen && "rotate-180"
                    )}
                  >
                    <Icon name="chevron-down" />
                  </span>
                </div>
              </div>
              {isOpen && (
                <div className="grid grid-cols-2 gap-6 border-t border-border px-5 pt-4 pb-5">
                  <div className="flex flex-col gap-5">
                    <section className="flex flex-col">
                      <h4 className={EYEBROW_H4}>Meals</h4>
                      {w.meals.length > 0 ? (
                        <ul className="flex flex-col gap-1.5 text-[13px]">
                          {w.meals.map((m, i) => (
                            <li key={i} className="flex justify-between gap-3">
                              <span className="text-foreground">{m.title}</span>
                              <span className="font-mono text-xs text-tertiary">{m.servings} servings</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <div className="text-xs italic text-tertiary">No meals planned.</div>
                      )}
                    </section>

                    <section className="flex flex-col">
                      <h4 className={EYEBROW_H4}>Lists</h4>
                      {w.lists.length > 0 ? (
                        <ul className="flex flex-col gap-1.5 text-[13px]">
                          {w.lists.map((l, i) => (
                            <li key={i} className="flex justify-between gap-3">
                              <span className="text-foreground">{l.name}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <div className="text-xs italic text-tertiary">No active lists.</div>
                      )}
                    </section>

                    <section className="flex flex-col">
                      <h4 className={EYEBROW_H4}>Quick Adds</h4>
                      {w.quickAdds.length > 0 ? (
                        <ul className="flex flex-col gap-1.5 text-[13px]">
                          {w.quickAdds.map((q, i) => (
                            <li key={i} className="flex justify-between gap-3">
                              <span className="text-foreground">{q.name}</span>
                              <span className="font-mono text-xs text-tertiary">{q.qty} {q.unit}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <div className="text-xs italic text-tertiary">No quick-add items.</div>
                      )}
                    </section>
                  </div>
                  <div>
                    <h4 className={EYEBROW_H4}>Orders</h4>
                    <div className="flex flex-col gap-2.5">
                      {w.orders.map((o, i) => (
                        <div className="flex flex-col gap-0.5 py-1" key={i}>
                          <div className="flex items-center justify-between">
                            <span className="inline-flex min-w-0 items-center gap-2">
                              <span
                                className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.08em] uppercase text-(--store) before:size-2 before:rounded-[2px] before:bg-(--store) before:content-['']"
                                style={{ "--store": `var(${o.colorVar})` }}
                              >
                                {o.store}
                              </span>
                              <button
                                type="button"
                                className="inline-flex size-[22px] shrink-0 cursor-pointer items-center justify-center rounded-md border border-border bg-transparent p-0 text-muted-foreground transition-colors duration-100 hover:border-primary hover:bg-accent hover:text-primary"
                                onClick={() => setPreviewOrder({ week: w, order: o })}
                                title="Preview order items"
                                aria-label={`Preview ${o.store} order items`}
                              >
                                <Icon name="cart" size={12} />
                              </button>
                            </span>
                            {typeof o.cost === "number" ? (
                              <span className="ml-auto font-mono text-[13px] font-medium text-foreground">
                                ${o.cost.toFixed(2)}
                              </span>
                            ) : (
                              <Badge
                                variant={o.status === "pending" ? "pending" : "confirmed"}
                                className="text-[10px]"
                              >
                                {o.status}
                              </Badge>
                            )}
                          </div>
                          <div className="font-mono text-[11px] text-tertiary">
                            Confirmed {o.at} · {o.items} items
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </Card>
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
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Settings</DialogTitle>
          <DialogCloseButton />
        </DialogHeader>

        <div className="flex items-center justify-between gap-4 py-3">
          <label className="text-[13px] text-muted-foreground">Week starts on</label>
          <Select
            wrapperClassName="w-[140px]"
            value={settings.weekStart}
            onChange={(e) => setSettings({ ...settings, weekStart: e.target.value })}
          >
            <option value="sunday">Sunday</option>
            <option value="monday">Monday</option>
            <option value="saturday">Saturday</option>
          </Select>
        </div>

        <div className="mt-3 border-t border-border pt-3 text-[11px] font-semibold tracking-[0.08em] uppercase text-tertiary">
          Account
        </div>

        <div className="flex items-center justify-between gap-4 py-3">
          <label className="text-[13px] text-muted-foreground">Email</label>
          <span className="font-mono text-[13px] text-muted-foreground">you@example.com</span>
        </div>

        <div className="flex items-center justify-between gap-4 py-3">
          <label className="text-[13px] text-muted-foreground">Password</label>
          <Button variant="secondary" size="sm">Change…</Button>
        </div>

        <div className="mt-4 flex items-center justify-end gap-4 py-3">
          <Button variant="ghost">Log out</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export { HistoryView, SettingsModal };
