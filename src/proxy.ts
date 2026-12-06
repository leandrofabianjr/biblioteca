import { type NextRequest, NextResponse } from "next/server";

import { auth } from "@/lib/auth";

const protectedRoutes = ["/inicio", "/itens", "/bibliotecas", "/usuario", "/autores", "/generos", "/editoras", "/localizacoes", "/duplicados"];
const guestRoutes = new Set(["/", "/login"]);

function matchesProtectedRoute(pathname: string) {
  return protectedRoutes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = await auth.api.getSession({ headers: request.headers });

  if (matchesProtectedRoute(pathname) && !session) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (guestRoutes.has(pathname) && session) {
    return NextResponse.redirect(new URL("/inicio", request.url));
  }

  if (pathname === "/") {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/login", "/inicio/:path*", "/itens/:path*", "/bibliotecas/:path*", "/usuario/:path*", "/autores/:path*", "/generos/:path*", "/editoras/:path*", "/localizacoes/:path*", "/duplicados/:path*"],
};
