import { loadSection } from "@/lib/admin/load";
import { HomeEditor } from "@/components/admin/editors/home-editor";

export const metadata = { title: "Homepage" };

export default async function Page() {
  const { session, doc, meta, get } = await loadSection("home", ["menu"]);
  const items = get("menu").doc.items.map((i) => ({ value: i.id, label: `${i.name} (₹${i.price})` }));
  return <HomeEditor initial={doc} meta={meta} role={session.role} items={items} />;
}
