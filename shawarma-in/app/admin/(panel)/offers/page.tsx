import { loadSection } from "@/lib/admin/load";
import { OffersEditor } from "@/components/admin/editors/offers-editor";

export const metadata = { title: "Offers" };

export default async function Page() {
  const { session, doc, meta, get } = await loadSection("offers", ["menu"]);
  const items = get("menu").doc.items.map((i) => ({ value: i.id, label: `${i.name} (₹${i.price})`, price: i.price }));
  return <OffersEditor initial={doc} meta={meta} role={session.role} items={items} />;
}
