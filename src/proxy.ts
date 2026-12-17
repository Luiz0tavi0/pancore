//src/proxy.ts
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getPublicSupabaseConfig } from "@/lib/supabase/env";
import { getSafeInternalPath } from "@/lib/safe-internal-path";
import type { Database } from "@/types/database.types";

const privateRoutes = [
  "/inicio",
  "/negociacoes",
  "/cotacoes",
  "/configuracoes",
];

function isPrivateRoute(pathname: string): boolean {
  return privateRoutes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const isPrivate = isPrivateRoute(pathname);
  const config = getPublicSupabaseConfig();

  if (!config.configured) {
    if (isPrivate) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.search = "?error=configuration";
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient<Database>(config.url, config.publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const { data, error } = await supabase.auth.getClaims();
  const user = error ? null : data?.claims ?? null;

  if (!user && isPrivate) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    loginUrl.searchParams.set("next", `${pathname}${request.nextUrl.search}`);
    if (request.cookies.getAll().some(({ name }) => name.includes("auth-token"))) {
      loginUrl.searchParams.set("reason", "session");
    }
    return NextResponse.redirect(loginUrl);
  }

  if (user && pathname === "/login") {
    const destination = request.nextUrl.searchParams.get("next");
    const safeDestination = getSafeInternalPath(destination);
    return NextResponse.redirect(new URL(safeDestination, request.url));
  }

  return response;
}

export const config = {
  matcher: ["/login", "/inicio/:path*", "/negociacoes/:path*", "/cotacoes/:path*", "/configuracoes/:path*"],
};
