// Shared components for Mise meal planner
import React from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Search,
  Plus,
  X,
  Settings,
  GripVertical,
  Check,
  Undo2,
  ExternalLink,
  ShoppingCart,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Select, InlineSelect } from "@/components/ui/select";

const { useState, useRef, useEffect } = React;

// ---------- Icons (lucide, keyed by the legacy name-based API) ----------
const ICONS = {
  "chevron-left": ChevronLeft,
  "chevron-right": ChevronRight,
  "chevron-down": ChevronDown,
  search: Search,
  plus: Plus,
  x: X,
  settings: Settings,
  grip: GripVertical,
  check: Check,
  undo: Undo2,
  external: ExternalLink,
  cart: ShoppingCart,
};

function Icon({ name, size = 14, className }) {
  const Cmp = ICONS[name];
  if (!Cmp) return null;
  return <Cmp size={size} strokeWidth={1.8} className={className} aria-hidden="true" />;
}

// ---------- Wordmark ----------
function Wordmark({ className }) {
  return (
    <span className={cn("font-display font-semibold tracking-[-0.02em] text-foreground", className)}>
      mise<em className="not-italic text-primary">.</em>
    </span>
  );
}

// ---------- StorePill ----------
function StorePill({ storeId, withName = true }) {
  const store = window.findStore(storeId);
  if (!store) return null;
  return (
    <span
      className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.08em] uppercase text-(--store) before:size-2 before:rounded-[2px] before:bg-(--store) before:content-['']"
      style={{ "--store": `var(${store.colorVar})` }}
    >
      {withName ? store.name : ""}
    </span>
  );
}

// ---------- StatusBadge ----------
function StatusBadge({ status = "draft" }) {
  const variant = status === "pending" || status === "confirmed" ? status : "draft";
  const text = status === "pending" ? "Pending" : status === "confirmed" ? "Confirmed" : "Draft";
  return <Badge variant={variant}>{text}</Badge>;
}

// ---------- StoreSelect ----------
function StoreSelect({ value, onChange, className, inline = false, allowNone = false, ...rest }) {
  const Cmp = inline ? InlineSelect : Select;
  return (
    <Cmp className={className} value={value || ""} onChange={(e) => onChange(e.target.value || null)} {...rest}>
      {allowNone && <option value="">Unassigned</option>}
      {window.STORES.map(s => (
        <option key={s.id} value={s.id}>{s.name}</option>
      ))}
    </Cmp>
  );
}

// ---------- UnitSelect ----------
function UnitSelect({ value, onChange, className, inline = false, ...rest }) {
  const Cmp = inline ? InlineSelect : Select;
  return (
    <Cmp className={className} value={value} onChange={(e) => onChange(e.target.value)} {...rest}>
      {window.UNITS.map(u => <option key={u} value={u}>{u}</option>)}
    </Cmp>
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
    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-tertiary">
      <span
        className={cn(
          "size-1.5 rounded-full",
          state === "saving" && "animate-pulse bg-pending",
          state === "saved" && "bg-confirmed",
          state === "idle" && "bg-quaternary"
        )}
      />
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
        className={cn(
          "-ml-[3px] inline-block cursor-text rounded-[3px] px-[3px] py-px text-[13.5px] font-medium text-foreground hover:bg-background",
          className
        )}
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
      className="-ml-[3px] w-full rounded-[3px] border border-primary bg-card px-[3px] py-px font-body text-[13.5px] font-medium ring-2 ring-accent outline-none"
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
      <span
        className={cn(
          "inline-flex items-center rounded-md border border-primary bg-card font-mono ring-2 ring-accent",
          compact ? "px-1.5 py-0.5 text-xs" : "px-2 py-[3px] text-[13px]"
        )}
      >
        <span className="mr-px text-tertiary">$</span>
        <input
          ref={ref}
          className={cn(
            "border-none bg-transparent p-0 font-mono outline-none",
            compact ? "w-[60px] text-xs" : "w-[70px] text-[13px]"
          )}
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
      className={cn(
        "inline-flex cursor-text items-center gap-px rounded-md border border-transparent font-mono font-medium text-foreground transition-colors duration-100 hover:border-border hover:bg-muted",
        compact ? "px-1.5 py-0.5 text-xs" : "px-2 py-[3px] text-[13px]",
        !hasValue && "font-body font-normal italic text-quaternary"
      )}
      onClick={() => setEditing(true)}
      title="Click to edit"
    >
      {hasValue
        ? <><span className="mr-px font-normal text-tertiary">$</span>{Number(value).toFixed(2)}</>
        : <span className="font-body italic">{emptyText || placeholder}</span>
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
    <span className="flex items-center gap-[7px] motion-reduce:*:animate-none motion-reduce:*:opacity-55" aria-hidden="true">
      <span className="size-[7px] animate-loading-dot rounded-full bg-primary opacity-[0.28]" />
      <span className="size-[7px] animate-loading-dot rounded-full bg-primary opacity-[0.28] [animation-delay:0.16s]" />
      <span className="size-[7px] animate-loading-dot rounded-full bg-primary opacity-[0.28] [animation-delay:0.32s]" />
    </span>
  );
}

function LoadingScreen({ message = "Loading…", variant = "splash" }) {
  const isSplash = variant === "splash";
  return (
    <div
      className={
        isSplash
          ? "flex min-h-screen items-center justify-center bg-background"
          : "flex min-h-40 items-center justify-center px-6 py-12"
      }
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="flex flex-col items-center gap-5 text-center">
        {isSplash && <Wordmark className="text-[32px]" />}
        <LoadingDots />
        {message && <p className="m-0 text-[13px] tracking-[0.01em] text-tertiary">{message}</p>}
      </div>
    </div>
  );
}

export {
  Icon, Wordmark, StorePill, StatusBadge, StoreSelect, UnitSelect,
  AutoTextarea, useClickOutside, SaveIndicator, InlineEdit, CurrencyInput,
  LoadingScreen,
};
