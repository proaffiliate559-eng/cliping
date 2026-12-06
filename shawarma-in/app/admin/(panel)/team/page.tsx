import { redirect } from "next/navigation";
import { listMembers } from "@/app/admin/actions";
import { requirePanel } from "@/lib/admin/load";
import { TeamManager } from "@/components/admin/team-manager";

export const metadata = { title: "Team" };

export default async function Page() {
  const s = await requirePanel();
  if (s.role !== "admin") redirect("/admin");
  const r = await listMembers();
  return (
    <div>
      <h1 className="text-2xl font-extrabold md:text-3xl">Team</h1>
      <p className="mb-5 mt-1 text-sm text-muted">Who can sign in to this admin, and what they can do.</p>
      {r.ok ? <TeamManager members={r.data ?? []} me={s.userId} /> : <p className="text-alert">{r.error}</p>}
    </div>
  );
}
