import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

const PUBLIC_PATHS = [
  "/",                    // Homepage (absensi) - PUBLIC
  "/signin",
  "/api/auth",
  "/api/absensi-web",    // API absensi - PUBLIC
  "/_next",
  "/favicon.ico",
  "/public",
  "/api/socketio",
];

// Protected paths that require authentication
const PROTECTED_PATHS = [
  "/admin",               // Admin dashboard - PROTECTED
];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  
  // Allow public paths
  const isPublic = PUBLIC_PATHS.some((p) => pathname.startsWith(p));
  if (isPublic) return NextResponse.next();
  
  // Check if path requires authentication
  const isProtected = PROTECTED_PATHS.some((p) => pathname.startsWith(p));
  
  if (isProtected) {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token) {
      const loginUrl = new URL("/signin", req.url);
      loginUrl.searchParams.set("callbackUrl", pathname || "/admin");
      return NextResponse.redirect(loginUrl);
    }
  }
  
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|api/auth|signin).*)",
  ],
};
