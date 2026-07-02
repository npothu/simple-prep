// Sidebar nav for Mise
import React from "react";
import { Icon, Wordmark } from "./components.jsx";
import { cn } from "@/lib/utils";

function Sidebar({ route, onRoute, onOpenSettings, account, onSignOut }) {
  const items = [
    { id: "week",    label: "This Week" },
    { id: "recipes", label: "Recipes" },
    { id: "lists",   label: "Lists" },
    { id: "history", label: "History" },
  ];
  return (
    <aside className="sticky top-0 flex h-screen flex-col border-r border-border bg-card px-5 py-6">
      <div className="mb-8 px-3 py-2">
        <Wordmark className="text-[22px]" />
      </div>
      <nav className="flex flex-col gap-0.5">
        {items.map(it => {
          const active = route.startsWith(it.id);
          return (
            <button
              key={it.id}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-md border-none bg-transparent px-3 py-2 text-left text-sm font-medium transition-colors duration-100",
                active
                  ? "bg-accent text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
              onClick={() => onRoute(it.id)}
            >
              <span
                className={cn(
                  "size-1.5 shrink-0 rounded-full bg-current",
                  active ? "opacity-100" : "opacity-35"
                )}
              />
              {it.label}
            </button>
          );
        })}
      </nav>
      <div className="mt-auto flex flex-col gap-1 border-t border-border pt-4">
        {account && (
          <span
            className="overflow-hidden px-2.5 pb-1 text-[11px] text-ellipsis whitespace-nowrap text-quaternary"
            title={account.username}
          >
            {account.name || account.username}
          </span>
        )}
        <div className="flex items-center justify-between">
          <button
            className="flex cursor-pointer items-center gap-1.5 rounded-md px-1.5 py-1.5 text-[13px] whitespace-nowrap text-tertiary transition-colors duration-100 hover:bg-muted hover:text-foreground"
            onClick={onOpenSettings}
          >
            <Icon name="settings" size={14} />
            Settings
          </button>
          <button
            className="flex cursor-pointer items-center rounded-md px-1.5 py-1.5 text-[13px] whitespace-nowrap text-tertiary transition-colors duration-100 hover:bg-muted hover:text-foreground"
            onClick={onSignOut}
          >
            Sign out
          </button>
          <span className="pr-1 font-mono text-[11px] text-quaternary">v0.4</span>
        </div>
      </div>
    </aside>
  );
}

export { Sidebar };
