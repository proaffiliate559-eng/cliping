"use client";

import { useState } from "react";
import { ChevronDown, Copy, Plus, Search, Trash2 } from "lucide-react";
import { TAGS, type MenuContent } from "@/lib/content/schema";
import type { Role } from "@/lib/admin/auth";
import { slugify } from "@/lib/admin/util";
import { inr } from "@/lib/site";
import { SectionEditor, type SectionMeta } from "../section-editor";
import { Card, Grid2, inputCls, ListEditor, PriceInput, Select, TextArea, TextInput, Toggle } from "../fields";
import { ImagePicker } from "../image-picker";

type Item = MenuContent["items"][number];

function uniqueId(base: string, taken: Set<string>) {
  let id = slugify(base) || "item";
  if (id === "combo") id = "combo-item";
  let n = 2;
  const root = id;
  while (taken.has(id)) id = `${root}-${n++}`.slice(0, 40);
  return id;
}

export function MenuEditor({ initial, meta, role, references }: { initial: MenuContent; meta: SectionMeta; role: Role; references: string[] }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [open, setOpen] = useState<number | null>(null);

  return (
    <SectionEditor sectionKey="menu" title="Menu & prices" description="Categories, dishes, prices, photos and availability. Prices update in the cart and WhatsApp orders too." initial={initial} meta={meta} role={role}>
      {(d, set, err) => {
        const setItems = (items: Item[]) => set({ items });
        const update = (i: number, patch: Partial<Item>) => setItems(d.items.map((x, j) => (j === i ? { ...x, ...patch } : x)));
        const ids = new Set(d.items.map((i) => i.id));
        const catOpts = d.categories.map((c) => ({ value: c.id, label: c.label || c.id }));
        const shown = d.items
          .map((item, index) => ({ item, index }))
          .filter(({ item }) => (cat === "all" || item.category === cat) && (!q || item.name.toLowerCase().includes(q.toLowerCase())));

        const addItem = () => {
          const category = cat !== "all" ? cat : d.categories[0]?.id ?? "";
          const item: Item = { id: uniqueId("new-item", ids), name: "", description: "", price: 0, category, tags: [], available: true };
          setItems([...d.items, item]);
          setOpen(d.items.length);
          setQ("");
        };

        return (
          <>
            <Card title="Categories" description="Tabs on the menu page. The id is used in links, keep it short.">
              <ListEditor items={d.categories} onChange={(categories) => set({ categories })} min={1} max={20} addLabel="Add category"
                itemTitle={(c) => c.label || "New category"}
                create={() => ({ id: uniqueId("category", new Set(d.categories.map((c) => c.id))), label: "", blurb: "" })}
                render={(c, up, i) => (
                  <>
                    <Grid2>
                      <TextInput label="Name" value={c.label} error={err(`categories.${i}.label`)}
                        onChange={(label) => up(c.label === "" && c.id.startsWith("category") ? { label, id: uniqueId(label, new Set(d.categories.filter((_, j) => j !== i).map((x) => x.id))) } : { label })} />
                      <TextInput label="Id" value={c.id} error={err(`categories.${i}.id`)} hint={d.items.some((it) => it.category === c.id) ? "Items use this id; changing it moves them too." : undefined}
                        onChange={(v) => {
                          const id = v.toLowerCase().replace(/[^a-z0-9-]/g, "");
                          set({ categories: d.categories.map((x, j) => (j === i ? { ...x, id } : x)), items: d.items.map((it) => (it.category === c.id ? { ...it, category: id } : it)) });
                        }} />
                    </Grid2>
                    <TextInput label="Short description" value={c.blurb} onChange={(blurb) => up({ blurb })} />
                  </>
                )} />
            </Card>

            <Card title={`Dishes (${d.items.length})`} description="Tap a dish to edit it. Switch off “Available” to hide it without deleting.">
              <div className="flex flex-col gap-2 sm:flex-row">
                <label className="relative flex-1">
                  <span className="sr-only">Search dishes</span>
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
                  <input className={`${inputCls} pl-9`} placeholder="Search dishes" value={q} onChange={(e) => setQ(e.target.value)} />
                </label>
                <select aria-label="Filter by category" className={`${inputCls} sm:w-52`} value={cat} onChange={(e) => setCat(e.target.value)}>
                  <option value="all">All categories</option>
                  {catOpts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>

              <ul className="grid gap-2">
                {shown.map(({ item, index: i }) => {
                  const hasErr = ["id", "name", "price", "category", "description", "image"].some((f) => err(`items.${i}.${f}`));
                  const isOpen = open === i || hasErr;
                  return (
                    <li key={i} className={`rounded-xl border bg-cream/60 ${hasErr ? "border-alert/50" : "border-charcoal/10"}`}>
                      <button type="button" onClick={() => setOpen(isOpen ? null : i)} aria-expanded={isOpen}
                        className="flex w-full items-center gap-3 p-3 text-left">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {item.image ? <img src={item.image} alt="" className="size-12 shrink-0 rounded-lg object-cover" /> : <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-beige text-xs text-muted">No photo</span>}
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-bold">{item.name || "Untitled dish"}</span>
                          <span className="text-sm text-muted">{Number.isFinite(item.price) ? inr(item.price) : "—"} · {catOpts.find((c) => c.value === item.category)?.label ?? item.category}</span>
                        </span>
                        {item.available === false && <span className="rounded-full bg-charcoal/10 px-2 py-0.5 text-xs font-semibold">Hidden</span>}
                        <ChevronDown className={`size-5 shrink-0 text-muted transition ${isOpen ? "rotate-180" : ""}`} />
                      </button>
                      {isOpen && (
                        <div className="grid gap-3 border-t border-charcoal/10 p-3 md:p-4">
                          <Toggle label="Available" hint="Hidden dishes stay saved but are not shown or orderable." checked={item.available !== false} onChange={(available) => update(i, { available })} />
                          <Grid2>
                            <TextInput label="Name" value={item.name} error={err(`items.${i}.name`)}
                              onChange={(name) => update(i, item.id.startsWith("new-item") ? { name, id: uniqueId(name, new Set(d.items.filter((_, j) => j !== i).map((x) => x.id))) } : { name })} />
                            <PriceInput label="Price" value={item.price} onChange={(price) => update(i, { price })} error={err(`items.${i}.price`)} />
                            <Select label="Category" value={item.category} onChange={(category) => update(i, { category })} options={catOpts} error={err(`items.${i}.category`)} />
                            <TextInput label="Id" value={item.id} error={err(`items.${i}.id`)}
                              hint={references.includes(item.id) ? "Used by the homepage or combo. Changing it removes it there." : "Used in the cart, lowercase-with-dashes."}
                              onChange={(v) => update(i, { id: v.toLowerCase().replace(/[^a-z0-9-]/g, "") })} />
                          </Grid2>
                          <TextArea label="Description" rows={2} value={item.description} onChange={(description) => update(i, { description })} error={err(`items.${i}.description`)} />
                          <fieldset>
                            <legend className="mb-1 text-sm font-semibold">Labels</legend>
                            <div className="flex flex-wrap gap-2">
                              {TAGS.map((t) => {
                                const on = item.tags?.includes(t) ?? false;
                                return (
                                  <label key={t} className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm font-semibold ${on ? "border-orange bg-orange text-white" : "border-charcoal/15 bg-white"}`}>
                                    <input type="checkbox" className="sr-only" checked={on} onChange={() => update(i, { tags: on ? item.tags?.filter((x) => x !== t) : [...(item.tags ?? []), t] })} />
                                    {t}
                                  </label>
                                );
                              })}
                            </div>
                          </fieldset>
                          <ImagePicker label="Photo" folder="menu" value={item.image ?? ""} onChange={(image) => update(i, { image })} error={err(`items.${i}.image`)} aspect="aspect-square"
                            hint={item.art ? "Without a photo, the built-in illustration is shown." : "Square photos work best."} />
                          <div className="flex flex-wrap justify-end gap-2">
                            <button type="button" className="inline-flex h-10 items-center gap-1.5 rounded-full border border-charcoal/15 bg-white px-4 text-sm font-semibold"
                              onClick={() => { setItems([...d.items, { ...item, id: uniqueId(item.id, ids), name: `${item.name} (copy)` }]); setOpen(d.items.length); }}>
                              <Copy className="size-4" /> Duplicate
                            </button>
                            <button type="button" className="inline-flex h-10 items-center gap-1.5 rounded-full border border-alert/30 bg-white px-4 text-sm font-semibold text-alert"
                              onClick={() => { if (confirm(`Delete “${item.name || "this dish"}”?`)) { setItems(d.items.filter((_, j) => j !== i)); setOpen(null); } }}>
                              <Trash2 className="size-4" /> Delete
                            </button>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
                {shown.length === 0 && <li className="py-6 text-center text-sm text-muted">No dishes match.</li>}
              </ul>
              <button type="button" onClick={addItem}
                className="flex h-11 items-center justify-center gap-2 rounded-xl border-2 border-dashed border-charcoal/20 text-sm font-semibold text-charcoal/70 hover:border-orange hover:text-orange">
                <Plus className="size-4" /> Add dish
              </button>
            </Card>
          </>
        );
      }}
    </SectionEditor>
  );
}


