// Lists library + editor (reuses IngredientRowEditor pattern)

const { useState: useState_L } = React;

function ListsLibrary({ lists, onOpen, onNew }) {
  return (
    <div>
      <div className="page-header">
        <div className="page-header__row">
          <h1 className="h-display">Lists</h1>
          <button className="btn btn--primary" onClick={onNew}>
            <Icon name="plus" /> New list
          </button>
        </div>
      </div>

      <div className="list-stack">
        {lists.map((l) =>
        <div className="list-stack__item" key={l.id} onClick={() => onOpen(l.id)}>
            <div>
              <div className="list-stack__name">{l.name}</div>
              <div className="text-tertiary" style={{ fontSize: 12, marginTop: 2 }}>
                Default store: {window.findStore(l.defaultStore)?.name || "—"}
              </div>
            </div>
            <span className="list-stack__count">{l.items.length} items</span>
          </div>
        )}
        {lists.length === 0 &&
        <div style={{
          padding: 48, textAlign: "center", color: "var(--text-tertiary)",
          border: "1px dashed var(--border)", borderRadius: 14
        }}>
            No lists yet. Create a list for snacks, staples, or anything you buy regularly.
          </div>
        }
      </div>
    </div>);

}

function ListEditor({ list, onUpdate, onDelete, onBack, plan, onToggleActive }) {
  const [editTrigger, setEditTrigger] = useState_L(0);
  const [showPreview, setShowPreview] = useState_L(false);
  const bump = () => setEditTrigger((t) => t + 1);
  const active = plan.activeLists.includes(list.id);

  function setField(key, val) {onUpdate({ ...list, [key]: val });bump();}
  function updateItem(idx, item) {
    const items = [...list.items];items[idx] = item;
    onUpdate({ ...list, items });bump();
  }
  function deleteItem(idx) {
    onUpdate({ ...list, items: list.items.filter((_, i) => i !== idx) });bump();
  }
  function addItem() {
    onUpdate({
      ...list,
      items: [...list.items, { id: "li" + Date.now(), qty: "", unit: "each", name: "", brand: "" }]
    });
    bump();
  }

  return (
    <div style={{ maxWidth: 820 }}>
      <button className="back-link" onClick={onBack}>
        <Icon name="chevron-left" /> Back to lists
      </button>

      <div className="editor-title-wrap">
        <input
          className="editor-title"
          value={list.name}
          onChange={(e) => setField("name", e.target.value)}
          placeholder="List name" />
        
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <SaveIndicator trigger={editTrigger} />
          <button className="btn btn--secondary" onClick={() => setShowPreview(true)} title="Preview cart">
            <Icon name="cart" size={13} /> Preview cart
          </button>
          {active ?
          <button className="btn btn--secondary" disabled>
              <Icon name="check" size={13} /> Active this week
            </button> :

          <button className="btn btn--secondary" onClick={onToggleActive}>
              <Icon name="plus" /> This week
            </button>
          }
        </div>
      </div>

      <div className="editor-meta">
        <div className="editor-meta__row">
          <label>Default store</label>
          <select
            className="select"
            style={{ width: 200 }}
            value={list.defaultStore || ""}
            onChange={(e) => setField("defaultStore", e.target.value)}>
            
            {window.STORES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div className="editor-meta__row">
          <label>Items</label>
          <span className="mono text-secondary" style={{ fontSize: 13 }}>{list.items.length}</span>
        </div>
      </div>

      <div className="editor-section">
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
        <button className="add-link" onClick={addItem} style={{ marginTop: 8 }}>
          + Add item
        </button>
      </div>

      <div className="danger-zone">
        <span className="danger-zone__label">Danger zone</span>
        <button className="btn btn--danger" onClick={onDelete}>Delete list</button>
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

Object.assign(window, { ListsLibrary, ListEditor });