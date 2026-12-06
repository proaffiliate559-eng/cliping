"use client";

import type { Offers } from "@/lib/content/schema";
import type { Role } from "@/lib/admin/auth";
import { inr } from "@/lib/site";
import { SectionEditor, type SectionMeta } from "../section-editor";
import { Card, Grid2, ListEditor, PriceInput, Select, TextArea, TextInput, Toggle } from "../fields";
import { ImagePicker } from "../image-picker";

type Opt = { value: string; label: string; price: number };

export function OffersEditor({ initial, meta, role, items }: { initial: Offers; meta: SectionMeta; role: Role; items: Opt[] }) {
  return (
    <SectionEditor sectionKey="offers" title="Offers" description="The promo bar at the top of every page and the combo deal." initial={initial} meta={meta} role={role}>
      {(d, set, err) => {
        const regular = d.comboParts.reduce((s, id) => s + (items.find((i) => i.value === id)?.price ?? 0), 0);
        return (
          <>
            <Card title="Promo bar">
              <Toggle label="Show the promo bar" checked={d.promoEnabled} onChange={(promoEnabled) => set({ promoEnabled })} />
              {d.promoEnabled && (
                <>
                  <TextInput label="Text" value={d.promoText} onChange={(promoText) => set({ promoText })} error={err("promoText")} />
                  <Grid2>
                    <TextInput label="Text (mobile)" value={d.promoTextShort} onChange={(promoTextShort) => set({ promoTextShort })} error={err("promoTextShort")} />
                    <TextInput label="Coupon code" hint="Leave empty for no code" value={d.promoCode} onChange={(promoCode) => set({ promoCode: promoCode.toUpperCase() })} error={err("promoCode")} />
                  </Grid2>
                </>
              )}
            </Card>

            <Card title="Combo deal" description="Shown on the homepage, menu and order pages, and orderable from the cart.">
              <Toggle label="Offer the combo" checked={d.comboEnabled} onChange={(comboEnabled) => set({ comboEnabled })} />
              <ImagePicker label="Combo image" folder="banners" value={d.comboImage} onChange={(comboImage) => set({ comboImage })} error={err("comboImage")} aspect="aspect-[16/10]" />
              <Grid2>
                <TextInput label="Name" value={d.comboName} onChange={(comboName) => set({ comboName })} error={err("comboName")} />
                <TextInput label="Headline" value={d.comboHeadline} onChange={(comboHeadline) => set({ comboHeadline })} error={err("comboHeadline")} />
              </Grid2>
              <TextArea label="Description" rows={2} value={d.comboDescription} onChange={(comboDescription) => set({ comboDescription })} error={err("comboDescription")} />
              <TextInput label="Small note" value={d.comboNote} onChange={(comboNote) => set({ comboNote })} error={err("comboNote")} />
              <PriceInput label="Combo price" value={d.comboPrice} onChange={(comboPrice) => set({ comboPrice })} error={err("comboPrice")}
                hint={regular ? `Items bought separately: ${inr(regular)}${regular > d.comboPrice ? ` · customer saves ${inr(regular - d.comboPrice)}` : ""}` : undefined} />
              <div>
                <p className="mb-2 text-sm font-semibold">What&apos;s in the combo</p>
                {err("comboParts") && <p className="mb-2 text-sm text-alert">{err("comboParts")}</p>}
                <ListEditor items={d.comboParts.map((id) => ({ id }))} onChange={(parts) => set({ comboParts: parts.map((p) => p.id) })}
                  min={1} max={8} addLabel="Add item" create={() => ({ id: items[0]?.value ?? "" })}
                  itemTitle={(p) => items.find((i) => i.value === p.id)?.label ?? p.id}
                  render={(p, up, i) => (
                    <Select label="Menu item" value={p.id} onChange={(id) => up({ id })} error={err(`comboParts.${i}`)}
                      options={items.some((o) => o.value === p.id) ? items : [{ value: p.id, label: `${p.id} (removed from menu)`, price: 0 }, ...items]} />
                  )} />
              </div>
            </Card>
          </>
        );
      }}
    </SectionEditor>
  );
}
