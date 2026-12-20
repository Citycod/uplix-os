import { NextResponse, type NextRequest } from "next/server";
import { createMiddlewareClient } from "@/lib/supabase/middleware";

function redirectWithCookies(request: NextRequest, destination: string, response: NextResponse) {
  const redirect = NextResponse.redirect(new URL(destination, request.url));
  for (const cookie of response.cookies.getAll()) {
    redirect.cookies.set(cookie);
  }
  return redirect;
}

export async function proxy(request: NextRequest) {
  const { client, getResponse } = createMiddlewareClient(request);
  const { data: { user } } = await client.auth.getUser();
  const path = request.nextUrl.pathname;

  if (path.startsWith("/app") && !user) {
    return redirectWithCookies(request, "/login", getResponse());
  }
  if ((path === "/login" || path === "/signup") && user) {
    return redirectWithCookies(request, "/app/today", getResponse());
  }
  return getResponse();
}

export const config = {
  matcher: ["/app/:path*", "/login", "/signup", "/reset-password"],
};
