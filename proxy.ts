import { NextRequest, NextResponse } from "next/server";

// このNext.jsバージョンでは middleware.ts は proxy.ts にリネームされている
const PUBLIC_PATHS = ["/login"];

export function proxy(request: NextRequest) {
  const hasSession = request.cookies.has("session");
  const isPublicPath = PUBLIC_PATHS.includes(request.nextUrl.pathname);

  // 未ログインで保護ページにアクセス -> ログイン画面へ
  if (!hasSession && !isPublicPath) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // ログイン済みでログイン画面にアクセス -> トップへ
  if (hasSession && isPublicPath) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
