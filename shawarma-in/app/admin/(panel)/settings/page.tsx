import { loadSection } from "@/lib/admin/load";
import { SettingsEditor } from "@/components/admin/editors/settings-editor";

export const metadata = { title: "Brand & contact" };

export default async function Page() {
  const { session, doc, meta } = await loadSection("settings");
  return <SettingsEditor initial={doc} meta={meta} role={session.role} />;
}
