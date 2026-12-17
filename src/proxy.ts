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

  // Keep this check aligned with loadCurrentProfile(). getUser() validates the
  // access token with Supabase, while getClaims() only validates JWT claims.
  const { data, error } = await supabase.auth.getUser();
  const user = error ? null : data.user;

  const redirectWithUpdatedCookies = (url: URL): NextResponse => {
    const redirectResponse = NextResponse.redirect(url);
    response.cookies.getAll().forEach(({ name, value, ...options }) => {
      redirectResponse.cookies.set(name, value, options);
    });
    return redirectResponse;
  };

  if (!user && isPrivate) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    loginUrl.searchParams.set("next", `${pathname}${request.nextUrl.search}`);
    if (request.cookies.getAll().some(({ name }) => name.includes("auth-token"))) {
      loginUrl.searchParams.set("reason", "session");
    }
    return redirectWithUpdatedCookies(loginUrl);
  }

  if (user && pathname === "/login") {
    const destination = request.nextUrl.searchParams.get("next");
    const safeDestination = getSafeInternalPath(destination);
    return redirectWithUpdatedCookies(new URL(safeDestination, request.url));
  }

  return response;
}

export const config = {
  matcher: ["/login", "/inicio/:path*", "/negociacoes/:path*", "/cotacoes/:path*", "/configuracoes/:path*"],
};
