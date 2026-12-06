import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { SUPABASE_ANON_KEY, SUPABASE_URL, cmsConfigured } from "@/lib/supabase/env";

const PUBLIC_ADMIN_PATHS = ["/admin/login", "/admin/auth/callback"];

/** Refreshes the Supabase session cookie and keeps signed-out visitors out of /admin. */
export async function middleware(req: NextRequest) {
  if (!cmsConfigured) return NextResponse.next(); // the admin shows setup instructions

  let res = NextResponse.next({ request: req });
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });

  const { data: { user } } = await supabase.auth.getUser();
  const path = req.nextUrl.pathname;
  const isPublic = PUBLIC_ADMIN_PATHS.some((p) => path === p || path.startsWith(`${p}/`));

  const withCookies = (r: NextResponse) => {
    res.cookies.getAll().forEach((c) => r.cookies.set(c));
    return r;
  };

  if (!user && !isPublic) {
    if (path.startsWith("/api/")) return withCookies(NextResponse.json({ error: "Not signed in" }, { status: 401 }));
    const url = req.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = path === "/admin" ? "" : `?next=${encodeURIComponent(path)}`;
    return withCookies(NextResponse.redirect(url));
  }
  if (user && path === "/admin/login") {
    const url = req.nextUrl.clone();
    url.pathname = "/admin";
    url.search = "";
    return withCookies(NextResponse.redirect(url));
  }
  return res;
}

export const config = { matcher: ["/admin/:path*", "/api/admin/:path*"] };
