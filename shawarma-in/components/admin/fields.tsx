"use client";

import { useId } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";

/* Small, mobile-friendly form kit for the CMS editors. */

export const inputCls =
  "w-full rounded-xl border border-charcoal/15 bg-white px-3.5 py-2.5 text-base outline-none transition focus:border-orange focus:ring-4 focus:ring-orange/15 aria-[invalid=true]:border-alert md:text-[15px]";

export function Field({ label, hint, error, children, className = "" }: {
  label: string; hint?: string; error?: string; children: (id: string) => React.ReactNode; className?: string;
}) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold text-charcoal">{label}</label>
      {children(id)}
      {error ? <p className="mt-1 text-sm text-alert" role="alert">{error}</p> : hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

type Common = { label: string; hint?: string; error?: string; className?: string };

export function TextInput({ value, onChange, placeholder, type = "text", maxLength, ...f }: Common & {
  value: string; onChange: (v: string) => void; placeholder?: string; type?: string; maxLength?: number;
}) {
  return (
    <Field {...f}>
      {(id) => <input id={id} type={type} className={inputCls} value={value} placeholder={placeholder} maxLength={maxLength}
        aria-invalid={!!f.error} onChange={(e) => onChange(e.target.value)} />}
    </Field>
  );
}

export function TextArea({ value, onChange, rows = 3, maxLength, ...f }: Common & { value: string; onChange: (v: string) => void; rows?: number; maxLength?: number }) {
  return (
    <Field {...f}>
      {(id) => <textarea id={id} rows={rows} className={inputCls} value={value} maxLength={maxLength}
        aria-invalid={!!f.error} onChange={(e) => onChange(e.target.value)} />}
    </Field>
  );
}

export function PriceInput({ value, onChange, ...f }: Common & { value: number; onChange: (v: number) => void }) {
  return (
    <Field {...f}>
      {(id) => (
        <div className="relative">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-semibold text-muted">₹</span>
          <input id={id} type="number" inputMode="numeric" min={0} max={100000} step={1} className={`${inputCls} pl-8`}
            value={Number.isFinite(value) ? value : ""} aria-invalid={!!f.error}
            onChange={(e) => onChange(e.target.value === "" ? NaN : Math.round(Number(e.target.value)))} />
        </div>
      )}
    </Field>
  );
}

export function Select<T extends string>({ value, onChange, options, ...f }: Common & {
  value: T; onChange: (v: T) => void; options: { value: T; label: string }[];
}) {
  return (
    <Field {...f}>
      {(id) => (
        <select id={id} className={inputCls} value={value} aria-invalid={!!f.error} onChange={(e) => onChange(e.target.value as T)}>
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      )}
    </Field>
  );
}

export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-charcoal/10 bg-white p-3">
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="h-6 w-11 rounded-full bg-charcoal/20 transition peer-checked:bg-success peer-focus-visible:ring-4 peer-focus-visible:ring-orange/30" />
        <span className="absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
      </span>
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
    </label>
  );
}

export function Card({ title, description, children, actions }: { title: string; description?: string; children: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-charcoal/10 bg-white p-4 shadow-sm md:p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
        </div>
        {actions}
      </div>
      <div className="grid gap-4">{children}</div>
    </section>
  );
}

export const Grid2 = ({ children }: { children: React.ReactNode }) => <div className="grid gap-4 sm:grid-cols-2">{children}</div>;

/** Editable list with add, remove and reorder. */
export function ListEditor<T>({ items, onChange, render, create, addLabel, max, min = 0, itemTitle }: {
  items: T[];
  onChange: (items: T[]) => void;
  render: (item: T, update: (patch: Partial<T>) => void, index: number) => React.ReactNode;
  create: () => T;
  addLabel: string;
  max?: number;
  min?: number;
  itemTitle?: (item: T, index: number) => string;
}) {
  const move = (i: number, d: number) => {
    const next = [...items];
    const [x] = next.splice(i, 1);
    next.splice(i + d, 0, x);
    onChange(next);
  };
  return (
    <div className="grid gap-3">
      {items.map((item, i) => (
        <div key={i} className="rounded-xl border border-charcoal/10 bg-cream/60 p-3 md:p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="truncate text-sm font-bold text-muted">{itemTitle ? itemTitle(item, i) : `#${i + 1}`}</span>
            <div className="flex shrink-0 gap-1">
              <IconBtn label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="size-4" /></IconBtn>
              <IconBtn label="Move down" disabled={i === items.length - 1} onClick={() => move(i, 1)}><ArrowDown className="size-4" /></IconBtn>
              <IconBtn label="Remove" danger disabled={items.length <= min} onClick={() => onChange(items.filter((_, j) => j !== i))}><Trash2 className="size-4" /></IconBtn>
            </div>
          </div>
          <div className="grid gap-3">{render(item, (patch) => onChange(items.map((x, j) => (j === i ? { ...x, ...patch } : x))), i)}</div>
        </div>
      ))}
      {(max === undefined || items.length < max) && (
        <button type="button" onClick={() => onChange([...items, create()])}
          className="flex h-11 items-center justify-center gap-2 rounded-xl border-2 border-dashed border-charcoal/20 text-sm font-semibold text-charcoal/70 hover:border-orange hover:text-orange">
          <Plus className="size-4" /> {addLabel}
        </button>
      )}
    </div>
  );
}

export function IconBtn({ label, onClick, disabled, danger, children }: { label: string; onClick: () => void; disabled?: boolean; danger?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled}
      className={`grid size-9 place-items-center rounded-lg border border-charcoal/10 bg-white transition disabled:opacity-30 ${danger ? "text-alert hover:bg-alert/10" : "hover:bg-beige"}`}>
      {children}
    </button>
  );
}
