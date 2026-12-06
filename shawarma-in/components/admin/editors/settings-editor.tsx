"use client";

import type { Settings } from "@/lib/content/schema";
import type { Role } from "@/lib/admin/auth";
import { SectionEditor, type SectionMeta } from "../section-editor";
import { Card, Grid2, TextArea, TextInput } from "../fields";
import { ImagePicker } from "../image-picker";

export function SettingsEditor({ initial, meta, role }: { initial: Settings; meta: SectionMeta; role: Role }) {
  return (
    <SectionEditor sectionKey="settings" title="Brand & contact" description="Logo, phone, WhatsApp, address, opening hours, map and social links used across the whole site." initial={initial} meta={meta} role={role}>
      {(d, set, err) => {
        const t = (k: keyof Settings, label: string, hint?: string, placeholder?: string) => (
          <TextInput label={label} hint={hint} placeholder={placeholder} value={d[k] as string} onChange={(v) => set({ [k]: v } as Partial<Settings>)} error={err(k)} />
        );
        return (
          <>
            <Card title="Brand">
              <Grid2>
                <ImagePicker label="Logo (header)" folder="branding" value={d.logo} onChange={(v) => set({ logo: v })} error={err("logo")} aspect="aspect-[3/1]" hint="SVG files cannot be uploaded; use PNG/WebP. Built-in logo is kept until replaced." />
                <ImagePicker label="Logo on dark (footer)" folder="branding" value={d.logoWhite} onChange={(v) => set({ logoWhite: v })} error={err("logoWhite")} aspect="aspect-[3/1]" dark />
              </Grid2>
              <Grid2>
                {t("name", "Business name")}
                {t("tagline", "Tagline", "Shown in the browser tab title")}
              </Grid2>
              {t("brandLine", "Footer slogan")}
              <TextArea label="Short description" hint="Used for Google search results and the footer." value={d.description} onChange={(v) => set({ description: v })} error={err("description")} />
            </Card>
            <Card title="Contact">
              <Grid2>
                {t("phoneDisplay", "Phone (as shown)", undefined, "+91 9999 66 33 22")}
                {t("phone", "Phone (for calling)", "With country code, no spaces", "+919999663322")}
                {t("whatsapp", "WhatsApp number", "Orders are sent here. Country code, digits only", "919999663322")}
                {t("email", "Email (optional)")}
              </Grid2>
            </Card>
            <Card title="Outlet & hours">
              <Grid2>
                {t("outletName", "Outlet name")}
                {t("area", "Area / town")}
              </Grid2>
              <TextArea label="Address" rows={2} value={d.address} onChange={(v) => set({ address: v })} error={err("address")} />
              {t("hours", "Opening hours", undefined, "Always Open / 11 AM – 2 AM")}
              {t("mapEmbed", "Google Maps embed link", "Google Maps → Share → Embed a map → copy the src=\"…\" link")}
              {t("mapLink", "Google Maps directions link")}
            </Card>
            <Card title="Links">
              <Grid2>
                {t("instagramHandle", "Instagram handle")}
                {t("instagramUrl", "Instagram link")}
                {t("facebookUrl", "Facebook link")}
                {t("youtubeUrl", "YouTube link")}
                {t("swiggyUrl", "Swiggy link")}
                {t("zomatoUrl", "Zomato link")}
                {t("appStoreUrl", "App Store link")}
                {t("playStoreUrl", "Google Play link")}
              </Grid2>
            </Card>
          </>
        );
      }}
    </SectionEditor>
  );
}
