// Sidebar nav for Mise

function Sidebar({ route, onRoute, onOpenSettings }) {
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
        <button className="sidebar__settings-btn" onClick={onOpenSettings}>
          <Icon name="settings" size={14} />
          Settings
        </button>
        <span className="text-quaternary" style={{ fontSize: 11, fontFamily: "var(--font-mono)" }}>v0.4</span>
      </div>
    </aside>
  );
}

Object.assign(window, { Sidebar });
