import { listMedia } from "@/app/admin/actions";
import { requirePanel } from "@/lib/admin/load";
import { MediaLibrary } from "@/components/admin/media-library";

export const metadata = { title: "Media" };

export default async function Page() {
  const s = await requirePanel();
  const r = await listMedia();
  return (
    <div>
      <h1 className="text-2xl font-extrabold md:text-3xl">Media library</h1>
      <p className="mb-5 mt-1 text-sm text-muted">Images uploaded for the website. {s.role === "admin" ? "Images still in use cannot be deleted." : "Only admins can delete images."}</p>
      {r.ok ? <MediaLibrary files={r.data ?? []} role={s.role} /> : <p className="text-alert">{r.error}</p>}
    </div>
  );
}
