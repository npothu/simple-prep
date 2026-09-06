// Sidebar nav for Mise
import React from "react";
import { CalendarDays, BookOpen, ListChecks, History } from "lucide-react";
import { Icon, Wordmark } from "./components.jsx";
import { cn } from "@/lib/utils";

function Sidebar({ route, onRoute, onOpenSettings, account, onSignOut }) {
  const items = [
    { id: "week",    label: "This week", icon: CalendarDays },
    { id: "recipes", label: "Recipes", icon: BookOpen },
    { id: "lists",   label: "Lists", icon: ListChecks },
    { id: "history", label: "History", icon: History },
  ];
  return (
    <aside className="app-sidebar">
      <div className="sidebar-brand px-3 py-2">
        <Wordmark className="text-[22px]" />
      </div>
      <nav aria-label="Main navigation" className="sidebar-nav">
        {items.map(it => {
          const active = route.startsWith(it.id);
          return (
            <button
              key={it.id}
              className={cn(
                "nav-item flex cursor-pointer items-center gap-3 rounded-lg border-none px-3 py-3 text-left text-sm font-medium transition-colors duration-200",
                active
                  ? "bg-accent text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
              aria-current={active ? "page" : undefined}
              onClick={() => onRoute(it.id)}
            >
              <it.icon size={18} strokeWidth={1.7} aria-hidden="true" />
              {it.label}
            </button>
          );
        })}
      </nav>
      <div className="sidebar-footer mt-auto flex flex-col gap-1 border-t border-border pt-4">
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
