
// tweaks-panel.jsx
// Reusable Tweaks shell + form-control helpers.
import React from "react";

import { cn } from "@/lib/utils";
//
// Owns the host protocol (listens for __activate_edit_mode / __deactivate_edit_mode,
// posts __edit_mode_available / __edit_mode_set_keys / __edit_mode_dismissed) so
// individual prototypes don't re-roll it. Ships a consistent set of controls so you
// don't hand-draw <input type="range">, segmented radios, steppers, etc.
//
// Usage (in an HTML file that loads React + Babel):
//
//   const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
//     "primaryColor": "#D97757",
//     "palette": ["#D97757", "#29261b", "#f6f4ef"],
//     "fontSize": 16,
//     "density": "regular",
//     "dark": false
//   }/*EDITMODE-END*/;
//
//   function App() {
//     const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);
//     return (
//       <div style={{ fontSize: t.fontSize, color: t.primaryColor }}>
//         Hello
//         <TweaksPanel>
//           <TweakSection label="Typography" />
//           <TweakSlider label="Font size" value={t.fontSize} min={10} max={32} unit="px"
//                        onChange={(v) => setTweak('fontSize', v)} />
//           <TweakRadio  label="Density" value={t.density}
//                        options={['compact', 'regular', 'comfy']}
//                        onChange={(v) => setTweak('density', v)} />
//           <TweakSection label="Theme" />
//           <TweakColor  label="Primary" value={t.primaryColor}
//                        options={['#D97757', '#2A6FDB', '#1F8A5B', '#7A5AE0']}
//                        onChange={(v) => setTweak('primaryColor', v)} />
//           <TweakColor  label="Palette" value={t.palette}
//                        options={[['#D97757', '#29261b', '#f6f4ef'],
//                                  ['#475569', '#0f172a', '#f1f5f9']]}
//                        onChange={(v) => setTweak('palette', v)} />
//           <TweakToggle label="Dark mode" value={t.dark}
//                        onChange={(v) => setTweak('dark', v)} />
//         </TweaksPanel>
//       </div>
//     );
//   }
//
// ─────────────────────────────────────────────────────────────────────────────

// The panel deliberately keeps its own frosted-glass look (fixed light chrome,
// not the app theme tokens) — it floats over prototypes of any palette.
const __TWK_ROW = "flex flex-col gap-[5px]";
const __TWK_ROW_H = "flex items-center justify-between gap-2.5";
const __TWK_LBL = "flex items-baseline justify-between text-[rgba(41,38,27,.72)]";
const __TWK_VAL = "text-[rgba(41,38,27,.5)] tabular-nums";
const __TWK_FIELD =
  "h-[26px] w-full min-w-0 appearance-none rounded-[7px] border-[0.5px] border-black/10 bg-white/60 px-2 outline-none focus:border-black/25 focus:bg-white/85";

// ── useTweaks ───────────────────────────────────────────────────────────────
// Single source of truth for tweak values. setTweak persists via the host
// (__edit_mode_set_keys → host rewrites the EDITMODE block on disk).
function useTweaks(defaults) {
  const [values, setValues] = React.useState(defaults);
  // Accepts either setTweak('key', value) or setTweak({ key: value, ... }) so a
  // useState-style call doesn't write a "[object Object]" key into the persisted
  // JSON block.
  const setTweak = React.useCallback((keyOrEdits, val) => {
    const edits = typeof keyOrEdits === 'object' && keyOrEdits !== null
      ? keyOrEdits : { [keyOrEdits]: val };
    setValues((prev) => ({ ...prev, ...edits }));
    window.parent.postMessage({ type: '__edit_mode_set_keys', edits }, '*');
    // Same-window signal so in-page listeners (deck-stage rail thumbnails)
    // can react — the parent message only reaches the host, not peers.
    window.dispatchEvent(new CustomEvent('tweakchange', { detail: edits }));
  }, []);
  return [values, setTweak];
}

// ── TweaksPanel ─────────────────────────────────────────────────────────────
// Floating shell. Registers the protocol listener BEFORE announcing
// availability — if the announce ran first, the host's activate could land
// before our handler exists and the toolbar toggle would silently no-op.
// The close button posts __edit_mode_dismissed so the host's toolbar toggle
// flips off in lockstep; the host echoes __deactivate_edit_mode back which
// is what actually hides the panel.
function TweaksPanel({ title = 'Tweaks', children }) {
  const [open, setOpen] = React.useState(false);
  const dragRef = React.useRef(null);
  const offsetRef = React.useRef({ x: 16, y: 16 });
  const PAD = 16;

  const clampToViewport = React.useCallback(() => {
    const panel = dragRef.current;
    if (!panel) return;
    const w = panel.offsetWidth, h = panel.offsetHeight;
    const maxRight = Math.max(PAD, window.innerWidth - w - PAD);
    const maxBottom = Math.max(PAD, window.innerHeight - h - PAD);
    offsetRef.current = {
      x: Math.min(maxRight, Math.max(PAD, offsetRef.current.x)),
      y: Math.min(maxBottom, Math.max(PAD, offsetRef.current.y)),
    };
    panel.style.right = offsetRef.current.x + 'px';
    panel.style.bottom = offsetRef.current.y + 'px';
  }, []);

  React.useEffect(() => {
    if (!open) return;
    clampToViewport();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', clampToViewport);
      return () => window.removeEventListener('resize', clampToViewport);
    }
    const ro = new ResizeObserver(clampToViewport);
    ro.observe(document.documentElement);
    return () => ro.disconnect();
  }, [open, clampToViewport]);

  React.useEffect(() => {
    const onMsg = (e) => {
      const t = e?.data?.type;
      if (t === '__activate_edit_mode') setOpen(true);
      else if (t === '__deactivate_edit_mode') setOpen(false);
    };
    window.addEventListener('message', onMsg);
    window.parent.postMessage({ type: '__edit_mode_available' }, '*');
    return () => window.removeEventListener('message', onMsg);
  }, []);

  const dismiss = () => {
    setOpen(false);
    window.parent.postMessage({ type: '__edit_mode_dismissed' }, '*');
  };

  const onDragStart = (e) => {
    const panel = dragRef.current;
    if (!panel) return;
    const r = panel.getBoundingClientRect();
    const sx = e.clientX, sy = e.clientY;
    const startRight = window.innerWidth - r.right;
    const startBottom = window.innerHeight - r.bottom;
    const move = (ev) => {
      offsetRef.current = {
        x: startRight - (ev.clientX - sx),
        y: startBottom - (ev.clientY - sy),
      };
      clampToViewport();
    };
    const up = () => {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
    };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
  };

  if (!open) return null;
  return (
    <div
      ref={dragRef}
      data-omelette-chrome=""
      className="fixed z-[2147483646] flex max-h-[calc(100vh-32px)] w-70 origin-bottom-right flex-col overflow-hidden rounded-xl border-[0.5px] border-white/60 bg-[rgba(250,249,247,.78)] font-[ui-sans-serif,system-ui,sans-serif] text-[11.5px] leading-[1.4] text-[#29261b] shadow-[0_1px_0_rgba(255,255,255,.5)_inset,0_12px_40px_rgba(0,0,0,.18)] backdrop-blur-[24px] backdrop-saturate-[1.6] [transform:scale(var(--dc-inv-zoom,1))]"
      style={{ right: offsetRef.current.x, bottom: offsetRef.current.y }}
    >
      <div
        className="flex cursor-move items-center justify-between py-2.5 pr-2 pl-3.5 select-none"
        onMouseDown={onDragStart}
      >
        <b className="text-xs font-semibold tracking-[0.01em]">{title}</b>
        <button
          className="size-[22px] cursor-default appearance-none rounded-md border-0 bg-transparent text-[13px] leading-none text-[rgba(41,38,27,.55)] hover:bg-[rgba(0,0,0,.06)] hover:text-[#29261b]"
          aria-label="Close tweaks"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={dismiss}
        >✕</button>
      </div>
      <div className="flex min-h-0 flex-col gap-2.5 overflow-x-hidden overflow-y-auto px-3.5 pt-0.5 pb-3.5 [scrollbar-color:rgba(0,0,0,.15)_transparent] [scrollbar-width:thin]">
        {children}
      </div>
    </div>
  );
}

// ── Layout helpers ──────────────────────────────────────────────────────────

function TweakSection({ label, children }) {
  return (
    <>
      <div className="pt-2.5 text-[10px] font-semibold tracking-[0.06em] uppercase text-[rgba(41,38,27,.45)] first:pt-0">
        {label}
      </div>
      {children}
    </>
  );
}

function TweakRow({ label, value, children, inline = false }) {
  return (
    <div className={inline ? __TWK_ROW_H : __TWK_ROW}>
      <div className={__TWK_LBL}>
        <span className="font-medium">{label}</span>
        {value != null && <span className={__TWK_VAL}>{value}</span>}
      </div>
      {children}
    </div>
  );
}

// ── Controls ────────────────────────────────────────────────────────────────

function TweakSlider({ label, value, min = 0, max = 100, step = 1, unit = '', onChange }) {
  return (
    <TweakRow label={label} value={`${value}${unit}`}>
      <input
        type="range"
        className={cn(
          "my-1.5 h-1 w-full appearance-none rounded-full bg-[rgba(0,0,0,.12)] outline-none",
          "[&::-webkit-slider-thumb]:size-3.5 [&::-webkit-slider-thumb]:cursor-default [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-[0.5px] [&::-webkit-slider-thumb]:border-solid [&::-webkit-slider-thumb]:border-black/10 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-[0_1px_3px_rgba(0,0,0,.2)]",
          "[&::-moz-range-thumb]:size-3.5 [&::-moz-range-thumb]:cursor-default [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-[0.5px] [&::-moz-range-thumb]:border-solid [&::-moz-range-thumb]:border-black/10 [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:shadow-[0_1px_3px_rgba(0,0,0,.2)]"
        )}
        min={min} max={max} step={step}
        value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </TweakRow>
  );
}

function TweakToggle({ label, value, onChange }) {
  return (
    <div className={__TWK_ROW_H}>
      <div className={__TWK_LBL}><span className="font-medium">{label}</span></div>
      <button
        type="button"
        className={cn(
          "relative h-[18px] w-8 shrink-0 cursor-default rounded-full border-0 p-0 transition-colors duration-150",
          value ? "bg-[#34c759]" : "bg-[rgba(0,0,0,.15)]"
        )}
        data-on={value ? '1' : '0'}
        role="switch" aria-checked={!!value}
        onClick={() => onChange(!value)}
      >
        <i className={cn(
          "absolute top-0.5 left-0.5 size-3.5 rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,.25)] transition-transform duration-150",
          value && "translate-x-3.5"
        )} />
      </button>
    </div>
  );
}

function TweakRadio({ label, value, options, onChange }) {
  const trackRef = React.useRef(null);
  const [dragging, setDragging] = React.useState(false);
  // The active value is read by pointer-move handlers attached for the lifetime
  // of a drag — ref it so a stale closure doesn't fire onChange for every move.
  const valueRef = React.useRef(value);
  valueRef.current = value;

  // Segments wrap mid-word once per-segment width runs out. The track is
  // ~248px (280 panel − 28 body pad − 4 seg pad), each button loses 12px
  // to its own padding, and 11.5px system-ui averages ~6.3px/char — so 2
  // options fit ~16 chars each, 3 fit ~10. Past that (or >3 options), fall
  // back to a dropdown rather than wrap.
  const labelLen = (o) => String(typeof o === 'object' ? o.label : o).length;
  const maxLen = options.reduce((m, o) => Math.max(m, labelLen(o)), 0);
  const fitsAsSegments = maxLen <= ({ 2: 16, 3: 10 }[options.length] ?? 0);
  if (!fitsAsSegments) {
    // <select> emits strings — map back to the original option value so the
    // fallback stays type-preserving (numbers, booleans) like the segment path.
    const resolve = (s) => {
      const m = options.find((o) => String(typeof o === 'object' ? o.value : o) === s);
      return m === undefined ? s : typeof m === 'object' ? m.value : m;
    };
    return <TweakSelect label={label} value={value} options={options}
                        onChange={(s) => onChange(resolve(s))} />;
  }
  const opts = options.map((o) => (typeof o === 'object' ? o : { value: o, label: o }));
  const idx = Math.max(0, opts.findIndex((o) => o.value === value));
  const n = opts.length;

  const segAt = (clientX) => {
    const r = trackRef.current.getBoundingClientRect();
    const inner = r.width - 4;
    const i = Math.floor(((clientX - r.left - 2) / inner) * n);
    return opts[Math.max(0, Math.min(n - 1, i))].value;
  };

  const onPointerDown = (e) => {
    setDragging(true);
    const v0 = segAt(e.clientX);
    if (v0 !== valueRef.current) onChange(v0);
    const move = (ev) => {
      if (!trackRef.current) return;
      const v = segAt(ev.clientX);
      if (v !== valueRef.current) onChange(v);
    };
    const up = () => {
      setDragging(false);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  return (
    <TweakRow label={label}>
      <div ref={trackRef} role="radiogroup" onPointerDown={onPointerDown}
           className="relative flex rounded-md bg-[rgba(0,0,0,.06)] p-0.5 select-none">
        <div
          className={cn(
            "absolute top-0.5 bottom-0.5 rounded-sm bg-white/90 shadow-[0_1px_2px_rgba(0,0,0,.12)] transition-[left,width] duration-150 ease-[cubic-bezier(.3,.7,.4,1)]",
            dragging && "transition-none"
          )}
          style={{ left: `calc(2px + ${idx} * (100% - 4px) / ${n})`,
                   width: `calc((100% - 4px) / ${n})` }} />
        {opts.map((o) => (
          <button
            key={o.value} type="button" role="radio" aria-checked={o.value === value}
            className="relative z-[1] min-h-[22px] flex-1 cursor-default appearance-none rounded-sm border-0 bg-transparent px-1.5 py-1 leading-[1.2] font-medium [overflow-wrap:anywhere]"
          >
            {o.label}
          </button>
        ))}
      </div>
    </TweakRow>
  );
}

function TweakSelect({ label, value, options, onChange }) {
  return (
    <TweakRow label={label}>
      <select
        className={cn(__TWK_FIELD, "bg-[position:right_8px_center] bg-no-repeat pr-[22px]")}
        style={{ backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'><path fill='rgba(0,0,0,.5)' d='M0 0h10L5 6z'/></svg>")` }}
        value={value} onChange={(e) => onChange(e.target.value)}
      >
        {options.map((o) => {
          const v = typeof o === 'object' ? o.value : o;
          const l = typeof o === 'object' ? o.label : o;
          return <option key={v} value={v}>{l}</option>;
        })}
      </select>
    </TweakRow>
  );
}

function TweakText({ label, value, placeholder, onChange }) {
  return (
    <TweakRow label={label}>
      <input className={__TWK_FIELD} type="text" value={value} placeholder={placeholder}
             onChange={(e) => onChange(e.target.value)} />
    </TweakRow>
  );
}

function TweakNumber({ label, value, min, max, step = 1, unit = '', onChange }) {
  const clamp = (n) => {
    if (min != null && n < min) return min;
    if (max != null && n > max) return max;
    return n;
  };
  const startRef = React.useRef({ x: 0, val: 0 });
  const onScrubStart = (e) => {
    e.preventDefault();
    startRef.current = { x: e.clientX, val: value };
    const decimals = (String(step).split('.')[1] || '').length;
    const move = (ev) => {
      const dx = ev.clientX - startRef.current.x;
      const raw = startRef.current.val + dx * step;
      const snapped = Math.round(raw / step) * step;
      onChange(clamp(Number(snapped.toFixed(decimals))));
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };
  return (
    <div className="flex h-[26px] min-w-0 items-center rounded-[7px] border-[0.5px] border-black/10 bg-white/60 pl-2">
      <span
        className="cursor-ew-resize pr-2 font-medium text-[rgba(41,38,27,.6)] select-none"
        onPointerDown={onScrubStart}
      >{label}</span>
      <input
        type="number"
        className="h-full min-w-0 flex-1 border-0 bg-transparent pr-2 text-right tabular-nums outline-none [-moz-appearance:textfield] [&::-webkit-inner-spin-button]:m-0 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:m-0 [&::-webkit-outer-spin-button]:appearance-none"
        value={value} min={min} max={max} step={step}
        onChange={(e) => onChange(clamp(Number(e.target.value)))} />
      {unit && <span className="pr-2 text-[rgba(41,38,27,.45)]">{unit}</span>}
    </div>
  );
}

// Relative-luminance contrast pick — checkmarks drawn over a swatch need to
// read on both #111 and #fafafa without per-option configuration. Hex input
// only (#rgb / #rrggbb); named or rgb()/hsl() colors fall through to "light".
function __twkIsLight(hex) {
  const h = String(hex).replace('#', '');
  const x = h.length === 3 ? h.replace(/./g, (c) => c + c) : h.padEnd(6, '0');
  const n = parseInt(x.slice(0, 6), 16);
  if (Number.isNaN(n)) return true;
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return r * 299 + g * 587 + b * 114 > 148000;
}

const __TwkCheck = ({ light }) => (
  <svg
    viewBox="0 0 14 14" aria-hidden="true"
    className="absolute top-1.5 left-1.5 h-[13px] w-[13px] drop-shadow-[0_1px_1px_rgba(0,0,0,.3)]"
  >
    <path d="M3 7.2 5.8 10 11 4.2" fill="none" strokeWidth="2.2"
          strokeLinecap="round" strokeLinejoin="round"
          stroke={light ? 'rgba(0,0,0,.78)' : '#fff'} />
  </svg>
);

// TweakColor — curated color/palette picker. Each option is either a single
// hex string or an array of 1-5 hex strings; the card adapts — a lone color
// renders solid, a palette renders colors[0] as the hero (left ~2/3) with the
// rest stacked in a sharp column on the right. onChange emits the
// option in the shape it was passed (string stays string, array stays array).
// Without options it falls back to the native color input for back-compat.
function TweakColor({ label, value, options, onChange }) {
  if (!options || !options.length) {
    return (
      <div className={__TWK_ROW_H}>
        <div className={__TWK_LBL}><span className="font-medium">{label}</span></div>
        <input
          type="color"
          className="h-[22px] w-14 shrink-0 cursor-default appearance-none rounded-sm border-[0.5px] border-black/10 bg-transparent p-0 [&::-moz-color-swatch]:rounded-[5.5px] [&::-moz-color-swatch]:border-0 [&::-webkit-color-swatch]:rounded-[5.5px] [&::-webkit-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0"
          value={value}
          onChange={(e) => onChange(e.target.value)} />
      </div>
    );
  }
  // Native <input type=color> emits lowercase hex per the HTML spec, so
  // compare case-insensitively. String() guards JSON.stringify(undefined),
  // which returns the primitive undefined (no .toLowerCase).
  const key = (o) => String(JSON.stringify(o)).toLowerCase();
  const cur = key(value);
  return (
    <TweakRow label={label}>
      <div className="flex gap-1.5" role="radiogroup">
        {options.map((o, i) => {
          const colors = Array.isArray(o) ? o : [o];
          const [hero, ...rest] = colors;
          const sup = rest.slice(0, 4);
          const on = key(o) === cur;
          return (
            <button
              key={i} type="button" role="radio"
              className={cn(
                "relative h-[46px] min-w-0 flex-1 cursor-default appearance-none overflow-hidden rounded-sm border-0 p-0 transition-[transform,box-shadow] duration-[120ms] ease-[cubic-bezier(.3,.7,.4,1)] hover:-translate-y-px",
                on
                  ? "shadow-[0_0_0_1.5px_rgba(0,0,0,.85),0_2px_6px_rgba(0,0,0,.15)]"
                  : "shadow-[0_0_0_.5px_rgba(0,0,0,.12),0_1px_2px_rgba(0,0,0,.06)] hover:shadow-[0_0_0_.5px_rgba(0,0,0,.18),0_4px_10px_rgba(0,0,0,.12)]"
              )}
              aria-checked={on} data-on={on ? '1' : '0'}
              aria-label={colors.join(', ')} title={colors.join(' · ')}
              style={{ background: hero }}
              onClick={() => onChange(o)}>
              {sup.length > 0 && (
                <span className="absolute top-0 right-0 bottom-0 flex w-[34%] flex-col shadow-[-1px_0_0_rgba(0,0,0,.1)]">
                  {sup.map((c, j) => (
                    <i
                      key={j}
                      className="flex-1 shadow-[0_-1px_0_rgba(0,0,0,.1)] first:shadow-none"
                      style={{ background: c }} />
                  ))}
                </span>
              )}
              {on && <__TwkCheck light={__twkIsLight(hero)} />}
            </button>
          );
        })}
      </div>
    </TweakRow>
  );
}

function TweakButton({ label, onClick, secondary = false }) {
  return (
    <button
      type="button"
      className={cn(
        "h-[26px] cursor-default appearance-none rounded-[7px] border-0 px-3 font-medium",
        secondary
          ? "bg-[rgba(0,0,0,.06)] hover:bg-[rgba(0,0,0,.1)]"
          : "bg-[rgba(0,0,0,.78)] text-white hover:bg-[rgba(0,0,0,.88)]"
      )}
      onClick={onClick}>{label}</button>
  );
}

export {
  useTweaks, TweaksPanel, TweakSection, TweakRow,
  TweakSlider, TweakToggle, TweakRadio, TweakSelect,
  TweakText, TweakNumber, TweakColor, TweakButton,
};
