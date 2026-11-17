import { type NextRequest, NextResponse } from "next/server";

import { auth } from "@/lib/auth";

const protectedRoutes = new Set(["/itens", "/usuario"]);
const guestRoutes = new Set(["/", "/login"]);

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = await auth.api.getSession({ headers: request.headers });

  if (protectedRoutes.has(pathname) && !session) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (guestRoutes.has(pathname) && session) {
    return NextResponse.redirect(new URL("/usuario", request.url));
  }

  if (pathname === "/") {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/login", "/itens", "/usuario"],
};
