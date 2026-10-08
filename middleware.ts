import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { updateSupabaseSession } from "./lib/supabase/middleware";
import { hasSupabaseEnv } from "./lib/supabase/env";

const PROTECTED_PREFIXES = ["/dashboard", "/leads", "/conversations", "/settings"];

export async function middleware(request: NextRequest) {
  const response = await updateSupabaseSession(request);

  if (!hasSupabaseEnv()) return response;

  const pathname = request.nextUrl.pathname;
  const isProtected = PROTECTED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

  if (isProtected) {
    const { user } = await updateSupabaseSession(request).then(async (result) => {
      const cookieHeader = result.headers.get("set-cookie");
      if (cookieHeader) request.headers.set("cookie", cookieHeader);
      const { createServerClient } = await import("@supabase/ssr");
      const { getSupabasePublicEnv } = await import("./lib/supabase/env");
      const { url, anonKey } = getSupabasePublicEnv();
      const supabase = createServerClient(url, anonKey, {
        cookies: {
          getAll() { return request.cookies.getAll(); },
          setAll() {},
        },
      });
      const { data } = await supabase.auth.getUser();
      return { user: data.user };
    });

    if (!user) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
