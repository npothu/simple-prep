// Shared components for Mise meal planner
import React from "react";

const { useState, useRef, useEffect, useCallback, useMemo } = React;

// ---------- Icons (inline minimal strokes; no decorative SVG) ----------
function Icon({ name, size = 14 }) {
  const s = size;
  const stroke = "currentColor";
  const sw = 1.6;
  switch (name) {
    case "chevron-left":
      return (
        <svg width={s} height={s} viewBox="0 0 16 16" fill="none">
          <path d="M10 3l-5 5 5 5" stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      );
    case "chevron-right":
      return (
        <svg width={s} height={s} viewBox="0 0 16 16" fill="none">
          <path d="M6 3l5 5-5 5" stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      );
    case "chevron-down":
      return (
        <svg width={s} height={s} viewBox="0 0 16 16" fill="none">
          <path d="M3 6l5 5 5-5" stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      );
    case "search":
      return (
        <svg width={s} height={s} viewBox="0 0 16 16" fill="none">
          <circle cx="7" cy="7" r="4.5" stroke={stroke} strokeWidth={sw}/>
          <path d="M10.5 10.5L14 14" stroke={stroke} strokeWidth={sw} strokeLinecap="round"/>
        </svg>
      );
    case "plus":
      return (
        <svg width={s} height={s} viewBox="0 0 16 16" fill="none">
          <path d="M8 3v10M3 8h10" stroke={stroke} strokeWidth={sw} strokeLinecap="round"/>
        </svg>
      );
    case "x":
      return (
        <svg width={s} height={s} viewBox="0 0 16 16" fill="none">
          <path d="M4 4l8 8M12 4l-8 8" stroke={stroke} strokeWidth={sw} strokeLinecap="round"/>
        </svg>
      );
    case "settings":
      return (
        <svg width={s} height={s} viewBox="0 0 16 16" fill="none">
          <circle cx="8" cy="8" r="2.2" stroke={stroke} strokeWidth={sw}/>
          <path d="M8 1.5v1.8M8 12.7v1.8M14.5 8h-1.8M3.3 8H1.5M12.6 3.4l-1.3 1.3M4.7 11.3l-1.3 1.3M12.6 12.6l-1.3-1.3M4.7 4.7L3.4 3.4" stroke={stroke} strokeWidth={sw} strokeLinecap="round"/>
        </svg>
      );
    case "grip":
      return (
        <svg width={s} height={s} viewBox="0 0 16 16" fill="none">
          <circle cx="6" cy="4" r="1" fill={stroke}/>
          <circle cx="10" cy="4" r="1" fill={stroke}/>
          <circle cx="6" cy="8" r="1" fill={stroke}/>
          <circle cx="10" cy="8" r="1" fill={stroke}/>
          <circle cx="6" cy="12" r="1" fill={stroke}/>
          <circle cx="10" cy="12" r="1" fill={stroke}/>
        </svg>
      );
    case "check":
      return (
        <svg width={s} height={s} viewBox="0 0 16 16" fill="none">
          <path d="M3 8.5l3 3 7-7" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      );
    case "undo":
      return (
        <svg width={s} height={s} viewBox="0 0 16 16" fill="none">
          <path d="M5 5H2v3M2.6 5.4A5.5 5.5 0 1 1 3.8 12" stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      );
    case "external":
      return (
        <svg width={s} height={s} viewBox="0 0 16 16" fill="none">
          <path d="M6 3H3v10h10v-3M9 3h4v4M13 3l-6 6" stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      );
    case "cart":
      return (
        <svg width={s} height={s} viewBox="0 0 16 16" fill="none">
          <path d="M1.5 2.5h2l1.6 8a1 1 0 0 0 1 .8H12a1 1 0 0 0 1-.78L14 5H4.2" stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"/>
          <circle cx="6" cy="13.5" r="1" fill={stroke}/>
          <circle cx="11.5" cy="13.5" r="1" fill={stroke}/>
        </svg>
      );
    default:
      return null;
  }
}

// ---------- StorePill ----------
function StorePill({ storeId, withName = true }) {
  const store = window.findStore(storeId);
  if (!store) return null;
  return (
    <span className="store-pill" style={{ "--store": `var(${store.colorVar})` }}>
      {withName ? store.name : ""}
    </span>
  );
}

// ---------- StatusBadge ----------
function StatusBadge({ status = "draft" }) {
  const cls =
    status === "pending" ? "badge badge--pending" :
    status === "confirmed" ? "badge badge--confirmed" :
    "badge";
  const text = status === "pending" ? "Pending" : status === "confirmed" ? "Confirmed" : "Draft";
  return <span className={cls}>{text}</span>;
}

// ---------- StoreSelect ----------
function StoreSelect({ value, onChange, className = "select", allowNone = false }) {
  return (
    <select className={className} value={value || ""} onChange={(e) => onChange(e.target.value || null)}>
      {allowNone && <option value="">Unassigned</option>}
      {window.STORES.map(s => (
        <option key={s.id} value={s.id}>{s.name}</option>
      ))}
    </select>
  );
}

// ---------- UnitSelect ----------
function UnitSelect({ value, onChange, className = "select" }) {
  return (
    <select className={className} value={value} onChange={(e) => onChange(e.target.value)}>
      {window.UNITS.map(u => <option key={u} value={u}>{u}</option>)}
    </select>
  );
}

// ---------- Auto-resizing textarea ----------
function AutoTextarea({ value, onChange, placeholder, className = "", onEnter, onBackspaceEmpty }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current) return;
    ref.current.style.height = "auto";
    ref.current.style.height = ref.current.scrollHeight + "px";
  }, [value]);
  return (
    <textarea
      ref={ref}
      className={className}
      placeholder={placeholder}
      value={value}
      rows={1}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter" && !e.shiftKey && onEnter) {
          e.preventDefault();
          onEnter();
        } else if (e.key === "Backspace" && !value && onBackspaceEmpty) {
          e.preventDefault();
          onBackspaceEmpty();
        }
      }}
    />
  );
}

// ---------- Hook: click-outside ----------
function useClickOutside(ref, onClose) {
  useEffect(() => {
    function onDown(e) {
      if (ref.current && !ref.current.contains(e.target)) onClose();
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [ref, onClose]);
}

// ---------- Save indicator (fake debounced) ----------
function SaveIndicator({ trigger }) {
  // trigger: a value that changes when user edits
  const [state, setState] = useState("idle"); // idle | saving | saved
  const firstRef = useRef(true);
  useEffect(() => {
    if (firstRef.current) { firstRef.current = false; return; }
    setState("saving");
    const t1 = setTimeout(() => setState("saved"), 600);
    const t2 = setTimeout(() => setState("idle"), 2200);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [trigger]);
  if (state === "idle") return null;
  return (
    <span className={`save-indicator save-indicator--${state}`}>
      <span className="save-indicator__dot" />
      {state === "saving" ? "Saving…" : "Saved"}
    </span>
  );
}

// ---------- Inline editable ----------
function InlineEdit({ value, onChange, className = "", readOnly = false }) {
  const [editing, setEditing] = useState(false);
  const [local, setLocal] = useState(value);
  const ref = useRef(null);
  useEffect(() => setLocal(value), [value]);
  useEffect(() => { if (editing && ref.current) { ref.current.focus(); ref.current.select(); } }, [editing]);
  if (!editing) {
    return (
      <span
        className={`item-row__name ${className}`}
        onClick={(e) => {
          e.stopPropagation();
          if (!readOnly) setEditing(true);
        }}
      >
        {value}
      </span>
    );
  }
  return (
    <input
      ref={ref}
      className="item-row__name-input"
      value={local}
      onChange={(e) => setLocal(e.target.value)}
      onBlur={() => { onChange(local); setEditing(false); }}
      onKeyDown={(e) => {
        if (e.key === "Enter") { onChange(local); setEditing(false); }
        if (e.key === "Escape") { setLocal(value); setEditing(false); }
      }}
    />
  );
}

// ---------- Currency input — $-prefixed, click-to-edit, blur/enter to save ----------
function CurrencyInput({ value, onChange, placeholder = "Add cost", emptyText, compact = false }) {
  const [editing, setEditing] = useState(false);
  const [local, setLocal] = useState(value != null ? String(value) : "");
  const ref = useRef(null);

  useEffect(() => { setLocal(value != null ? String(value) : ""); }, [value]);
  useEffect(() => { if (editing && ref.current) { ref.current.focus(); ref.current.select(); } }, [editing]);

  function commit() {
    const trimmed = local.trim();
    if (trimmed === "") {
      if (value != null) onChange(null); // explicit clear
      setEditing(false);
      return;
    }
    const n = Number(trimmed.replace(/[, $]/g, ""));
    if (isNaN(n) || n < 0) {
      setLocal(value != null ? String(value) : "");
      setEditing(false);
      return;
    }
    if (n !== value) onChange(+n.toFixed(2));
    setEditing(false);
  }

  if (editing) {
    return (
      <span className={`currency-input ${compact ? "currency-input--compact" : ""}`}>
        <span className="currency-input__prefix">$</span>
        <input
          ref={ref}
          className="currency-input__field"
          value={local}
          inputMode="decimal"
          onChange={(e) => setLocal(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit();
            if (e.key === "Escape") {
              setLocal(value != null ? String(value) : "");
              setEditing(false);
            }
          }}
        />
      </span>
    );
  }

  const hasValue = value != null && !isNaN(value);
  return (
    <button
      type="button"
      className={`currency-display ${!hasValue ? "currency-display--empty" : ""} ${compact ? "currency-display--compact" : ""}`}
      onClick={() => setEditing(true)}
      title="Click to edit"
    >
      {hasValue
        ? <><span className="currency-display__prefix">$</span>{Number(value).toFixed(2)}</>
        : <span className="currency-display__placeholder">{emptyText || placeholder}</span>
      }
    </button>
  );
}

// Format cents value into $X.YZ ; null/undefined → "—"
window.fmtCost = function(n) {
  if (n == null || isNaN(n)) return null;
  return `$${Number(n).toFixed(2)}`;
};

function LoadingDots() {
  return (
    <span className="loading-dots" aria-hidden="true">
      <span className="loading-dots__dot" />
      <span className="loading-dots__dot" />
      <span className="loading-dots__dot" />
    </span>
  );
}

function LoadingScreen({ message = "Loading…", variant = "splash" }) {
  const isSplash = variant === "splash";
  return (
    <div
      className={isSplash ? "loading-screen" : "loading-block"}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className={isSplash ? "loading-screen__inner" : "loading-block__inner"}>
        {isSplash && (
          <div className="loading-screen__wordmark">
            mise<em>.</em>
          </div>
        )}
        <LoadingDots />
        {message && <p className="loading-screen__message">{message}</p>}
      </div>
    </div>
  );
}

export {
  Icon, StorePill, StatusBadge, StoreSelect, UnitSelect,
  AutoTextarea, useClickOutside, SaveIndicator, InlineEdit, CurrencyInput,
  LoadingScreen,
};
