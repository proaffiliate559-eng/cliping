import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin/auth";
import { cmsConfigured } from "@/lib/supabase/env";
import { signOut } from "@/app/admin/actions";
import { AdminShell } from "@/components/admin/shell";
import { SetupNotice } from "@/components/admin/setup-notice";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  if (!cmsConfigured) {
    return <div className="grid min-h-dvh place-items-center bg-cream px-4"><div className="w-full max-w-md"><SetupNotice /></div></div>;
  }
  const s = await getAdminSession();
  if (!s) redirect("/admin/login");
  if (!s.role) {
    return (
      <div className="grid min-h-dvh place-items-center bg-cream px-4">
        <div className="w-full max-w-sm rounded-2xl border border-charcoal/10 bg-white p-6 text-center shadow-sm">
          <h1 className="text-lg font-extrabold">No access yet</h1>
          <p className="mt-2 text-sm text-muted">You are signed in as <b>{s.email}</b>, but this account is not on the website team. Ask an admin to add you.</p>
          <form action={signOut} className="mt-5"><button className="h-11 w-full rounded-full border-[1.5px] border-charcoal font-bold">Sign out</button></form>
        </div>
      </div>
    );
  }
  return <AdminShell email={s.email} role={s.role}>{children}</AdminShell>;
}
