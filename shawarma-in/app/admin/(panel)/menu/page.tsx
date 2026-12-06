import { loadSection } from "@/lib/admin/load";
import { MenuEditor } from "@/components/admin/editors/menu-editor";

export const metadata = { title: "Menu & prices" };

export default async function Page() {
  const { session, doc, meta, get } = await loadSection("menu", ["home", "offers"]);
  const references = [...get("home").doc.featured, ...get("offers").doc.comboParts];
  return <MenuEditor initial={doc} meta={meta} role={session.role} references={references} />;
}
