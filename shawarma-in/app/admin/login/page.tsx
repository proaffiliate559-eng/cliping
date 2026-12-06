import type { Metadata } from "next";
import { cmsConfigured } from "@/lib/supabase/env";
import { LoginForm } from "./login-form";
import { SetupNotice } from "@/components/admin/setup-notice";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false, follow: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  const safeNext = next && next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin";
  return (
    <div className="grid min-h-dvh place-items-center bg-cream px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/figma/logo-orange.svg" alt="Shawarma.in" className="mx-auto h-10 w-auto" />
          <p className="mt-3 text-sm font-semibold uppercase tracking-wider text-muted">Content manager</p>
        </div>
        {cmsConfigured ? <LoginForm next={safeNext} initialError={error} /> : <SetupNotice />}
      </div>
    </div>
  );
}
