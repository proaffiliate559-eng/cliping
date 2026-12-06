"use client";

import { FEATURE_ICONS, type HomeContent } from "@/lib/content/schema";
import type { Role } from "@/lib/admin/auth";
import { SectionEditor, type SectionMeta } from "../section-editor";
import { Card, Grid2, ListEditor, Select, TextArea, TextInput, Toggle } from "../fields";
import { ImagePicker } from "../image-picker";

type Opt = { value: string; label: string };

export function HomeEditor({ initial, meta, role, items }: { initial: HomeContent; meta: SectionMeta; role: Role; items: Opt[] }) {
  return (
    <SectionEditor sectionKey="home" title="Homepage" description="Hero banner, bestsellers, reasons to visit, app promo and reviews." initial={initial} meta={meta} role={role}>
      {(d, set, err) => {
        const t = (k: keyof HomeContent, label: string, hint?: string) => (
          <TextInput label={label} hint={hint} value={d[k] as string} onChange={(v) => set({ [k]: v } as Partial<HomeContent>)} error={err(k)} />
        );
        const a = (k: keyof HomeContent, label: string, hint?: string) => (
          <TextArea label={label} hint={hint} value={d[k] as string} onChange={(v) => set({ [k]: v } as Partial<HomeContent>)} error={err(k)} />
        );
        const featured = [0, 1, 2, 3].map((i) => d.featured[i] ?? "");
        return (
          <>
            <Card title="Hero banner" description="The first thing visitors see.">
              <Grid2>
                <ImagePicker label="Banner image (desktop)" folder="banners" value={d.heroImage} onChange={(v) => set({ heroImage: v })} error={err("heroImage")} aspect="aspect-[16/9]" allowEmpty={false} hint="Landscape, at least 1600px wide." />
                <ImagePicker label="Banner image (mobile)" folder="banners" value={d.heroImageMobile} onChange={(v) => set({ heroImageMobile: v })} error={err("heroImageMobile")} aspect="aspect-[4/5]" hint="Optional portrait crop for phones." />
              </Grid2>
              {t("heroImageAlt", "Image description", "For screen readers and Google")}
              <Grid2>
                {t("heroTitle1", "Headline line 1")}
                {t("heroTitle2", "Headline line 2 (orange)")}
                {t("heroChip", "Badge text")}
                {t("heroChipShort", "Badge text (mobile)")}
              </Grid2>
              {a("heroText", "Intro text")}
              {a("heroTextShort", "Intro text (mobile)")}
            </Card>

            <Card title="Bestsellers" description="Up to four menu items shown on the homepage. The first one is the large featured card.">
              <Grid2>
                {featured.map((id, i) => (
                  <Select key={i} label={i === 0 ? "Featured (large card)" : `Item ${i + 1}`} value={id}
                    options={[{ value: "", label: "— none —" }, ...items]}
                    error={err(`featured.${i}`)}
                    onChange={(v) => {
                      const next = [...featured];
                      next[i] = v;
                      set({ featured: next.filter(Boolean) });
                    }} />
                ))}
              </Grid2>
              <Grid2>
                {t("menuEyebrow", "Small heading")}
                {t("menuTitle", "Section title")}
              </Grid2>
              {a("menuIntro", "Section intro")}
            </Card>

            <Card title="Why choose us">
              {t("whyTitle", "Section title")}
              {a("whyIntro", "Section intro")}
              <ListEditor items={d.features} onChange={(features) => set({ features })} min={1} max={6} addLabel="Add reason"
                itemTitle={(f) => f.title || "New reason"}
                create={() => ({ icon: "star" as const, title: "", text: "", short: "" })}
                render={(f, up, i) => (
                  <>
                    <Grid2>
                      <Select label="Icon" value={f.icon} onChange={(icon) => up({ icon })} options={FEATURE_ICONS.map((x) => ({ value: x, label: x[0].toUpperCase() + x.slice(1) }))} />
                      <TextInput label="Title" value={f.title} onChange={(title) => up({ title })} error={err(`features.${i}.title`)} />
                    </Grid2>
                    <TextArea label="Text" rows={2} value={f.text} onChange={(text) => up({ text })} error={err(`features.${i}.text`)} />
                    <TextInput label="Short text (mobile)" value={f.short} onChange={(short) => up({ short })} />
                  </>
                )} />
            </Card>

            <Card title="App promo">
              <Toggle label="Show the app section" checked={d.appEnabled} onChange={(appEnabled) => set({ appEnabled })} hint="Store links are under Brand & contact." />
              {d.appEnabled && (
                <>
                  <Grid2>
                    {t("appTitle", "Title")}
                    {t("appTitleShort", "Title (mobile)")}
                  </Grid2>
                  {a("appText", "Text")}
                  {t("appTextShort", "Text (mobile)")}
                </>
              )}
            </Card>

            <Card title="Customer reviews" description="Remove all reviews to hide the section.">
              {t("reviewsTitle", "Section title")}
              <ListEditor items={d.reviews} onChange={(reviews) => set({ reviews })} max={9} addLabel="Add review"
                itemTitle={(r) => r.name || "New review"}
                create={() => ({ name: "", source: "Google review", text: "" })}
                render={(r, up, i) => (
                  <>
                    <Grid2>
                      <TextInput label="Customer name" value={r.name} onChange={(name) => up({ name })} error={err(`reviews.${i}.name`)} />
                      <TextInput label="Source" value={r.source} onChange={(source) => up({ source })} />
                    </Grid2>
                    <TextArea label="Review" value={r.text} onChange={(text) => up({ text })} error={err(`reviews.${i}.text`)} />
                  </>
                )} />
            </Card>

            <Card title="Visit us">
              {t("visitTitle", "Section title", "Address, hours and map come from Brand & contact.")}
            </Card>
          </>
        );
      }}
    </SectionEditor>
  );
}
