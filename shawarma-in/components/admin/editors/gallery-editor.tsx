"use client";

import type { GalleryContent } from "@/lib/content/schema";
import type { Role } from "@/lib/admin/auth";
import { SectionEditor, type SectionMeta } from "../section-editor";
import { Card, Grid2, ListEditor, TextArea, TextInput } from "../fields";
import { ImagePicker } from "../image-picker";

export function GalleryEditor({ initial, meta, role }: { initial: GalleryContent; meta: SectionMeta; role: Role }) {
  return (
    <SectionEditor sectionKey="gallery" title="About & gallery" description="Your story, team photo and the photo gallery on the About page." initial={initial} meta={meta} role={role}>
      {(d, set, err) => (
        <>
          <Card title="Our story">
            <Grid2>
              <TextInput label="Title" value={d.storyTitle} onChange={(storyTitle) => set({ storyTitle })} error={err("storyTitle")} />
              <TextInput label="Title ending (orange)" value={d.storyAccent} onChange={(storyAccent) => set({ storyAccent })} error={err("storyAccent")} />
            </Grid2>
            <ListEditor items={d.storyParagraphs.map((text) => ({ text }))} onChange={(p) => set({ storyParagraphs: p.map((x) => x.text) })}
              min={1} max={6} addLabel="Add paragraph" itemTitle={(_, i) => `Paragraph ${i + 1}`} create={() => ({ text: "" })}
              render={(p, up, i) => <TextArea label="Text" rows={4} value={p.text} onChange={(text) => up({ text })} error={err(`storyParagraphs.${i}`)} />} />
            <ImagePicker label="Story photo" folder="gallery" value={d.storyImage} onChange={(storyImage) => set({ storyImage })} error={err("storyImage")} />
            <TextInput label="Photo description" value={d.storyImageAlt} onChange={(storyImageAlt) => set({ storyImageAlt })} />
          </Card>

          <Card title="Team">
            <TextInput label="Title" value={d.teamTitle} onChange={(teamTitle) => set({ teamTitle })} error={err("teamTitle")} />
            <TextArea label="Intro" rows={2} value={d.teamIntro} onChange={(teamIntro) => set({ teamIntro })} />
            <ImagePicker label="Team photo" folder="gallery" value={d.teamImage} onChange={(teamImage) => set({ teamImage })} error={err("teamImage")} aspect="aspect-[16/9]" />
            <TextInput label="Photo description" value={d.teamImageAlt} onChange={(teamImageAlt) => set({ teamImageAlt })} />
          </Card>

          <Card title={`Gallery (${d.items.length}/12)`} description="Remove all photos to hide the gallery.">
            <ListEditor items={d.items} onChange={(items) => set({ items })} max={12} addLabel="Add photo"
              itemTitle={(g) => g.title || "New photo"} create={() => ({ title: "", src: "" })}
              render={(g, up, i) => (
                <>
                  <TextInput label="Caption" value={g.title} onChange={(title) => up({ title })} error={err(`items.${i}.title`)} />
                  <ImagePicker label="Photo" folder="gallery" value={g.src} onChange={(src) => up({ src })} error={err(`items.${i}.src`)} allowEmpty={false} />
                </>
              )} />
          </Card>
        </>
      )}
    </SectionEditor>
  );
}
