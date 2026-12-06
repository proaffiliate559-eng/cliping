import { loadSection } from "@/lib/admin/load";
import { GalleryEditor } from "@/components/admin/editors/gallery-editor";

export const metadata = { title: "About & gallery" };

export default async function Page() {
  const { session, doc, meta } = await loadSection("gallery");
  return <GalleryEditor initial={doc} meta={meta} role={session.role} />;
}
