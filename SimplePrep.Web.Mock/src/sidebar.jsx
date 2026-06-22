// Sidebar nav for Mise
import React from "react";
import { Icon } from "./components.jsx";

function Sidebar({ route, onRoute, onOpenSettings, account, onSignOut }) {
  const items = [
    { id: "week",    label: "This Week" },
    { id: "recipes", label: "Recipes" },
    { id: "lists",   label: "Lists" },
    { id: "history", label: "History" },
  ];
  return (
    <aside className="sidebar">
      <div className="sidebar__wordmark">
        mise<em>.</em>
      </div>
      <nav className="sidebar__nav">
        {items.map(it => (
          <button
            key={it.id}
            className={`sidebar__navitem ${route.startsWith(it.id) ? "sidebar__navitem--active" : ""}`}
            onClick={() => onRoute(it.id)}
          >
            <span className="dot" />
            {it.label}
          </button>
        ))}
      </nav>
      <div className="sidebar__footer">
        {account && (
          <span className="text-quaternary" style={{ fontSize: 11, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={account.username}>
            {account.name || account.username}
          </span>
        )}
        <button className="sidebar__settings-btn" onClick={onSignOut}>
          Sign out
        </button>
        <button className="sidebar__settings-btn" onClick={onOpenSettings}>
          <Icon name="settings" size={14} />
          Settings
        </button>
        <span className="text-quaternary" style={{ fontSize: 11, fontFamily: "var(--font-mono)" }}>v0.4</span>
      </div>
    </aside>
  );
}

export { Sidebar };
