import "server-only";
import { createSupabaseServer } from "@/lib/supabase/server";
import { cmsConfigured } from "@/lib/supabase/env";

export type Role = "admin" | "editor";
export type AdminSession = {
  supabase: Awaited<ReturnType<typeof createSupabaseServer>>;
  userId: string;
  email: string;
  role: Role | null;
};

/** The signed-in user and their CMS role (null role = signed in but not on the team). */
export async function getAdminSession(): Promise<AdminSession | null> {
  if (!cmsConfigured) return null;
  const supabase = await createSupabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("admin_users").select("role").eq("user_id", user.id).maybeSingle();
  return { supabase, userId: user.id, email: user.email ?? "", role: (data?.role as Role | undefined) ?? null };
}

export class AuthError extends Error {}

/** For server actions and route handlers: throws unless the user has the required role. RLS still applies underneath. */
export async function requireRole(min: Role = "editor") {
  const s = await getAdminSession();
  if (!s) throw new AuthError("Please sign in again.");
  if (!s.role) throw new AuthError("Your account does not have CMS access.");
  if (min === "admin" && s.role !== "admin") throw new AuthError("Only admins can do this.");
  return s as AdminSession & { role: Role };
}
