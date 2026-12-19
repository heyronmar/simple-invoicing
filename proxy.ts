import { NextResponse, type NextRequest } from "next/server";
import { authEnabled, isValidSession, SESSION_COOKIE } from "@/lib/session";

// Everything except the sign-in page, its API and public share links (/share/<token>) needs a signed-in session.
export function proxy(request: NextRequest) {
  if (!authEnabled || isValidSession(request.cookies.get(SESSION_COOKIE)?.value)) return NextResponse.next();

  if (request.nextUrl.pathname.startsWith("/api/")) {
    return Response.json({ error: "Sign in required" }, { status: 401 });
  }
  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  matcher: ["/((?!login|api/session|share/|_next/static|_next/image|favicon.ico).*)"],
};
