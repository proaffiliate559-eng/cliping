import { requirePanel } from "@/lib/admin/load";
import { PasswordForm } from "@/components/admin/password-form";

export const metadata = { title: "Account" };

export default async function Page() {
  const s = await requirePanel();
  return (
    <div className="grid gap-5">
      <div>
        <h1 className="text-2xl font-extrabold md:text-3xl">Your account</h1>
        <p className="mt-1 text-sm text-muted">Signed in as <b>{s.email}</b> · <span className="capitalize">{s.role}</span></p>
      </div>
      <PasswordForm />
    </div>
  );
}
