import "server-only";

import { cookies } from "next/headers";
import { cache } from "react";
import { SignJWT, jwtVerify } from "jose";

const SESSION_COOKIE = "session";
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000; // 7日間

const secretKey = process.env.SESSION_SECRET;
if (!secretKey) throw new Error("SESSION_SECRET が設定されていません");
const encodedKey = new TextEncoder().encode(secretKey);

export type SessionPayload = {
  userId: number;
  userLoginId: string;
};

// セッション用JWTを発行してhttpOnly Cookieにセットする
export async function createSession(payload: SessionPayload) {
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
  const token = await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(encodedKey);

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    expires: expiresAt,
    path: "/",
  });
}

// セッションCookieを削除する(ログアウト)
export async function deleteSession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

// Cookie内のJWTを検証し、ログイン中のユーザー情報を返す(未ログインならnull)
// React cache() で同一リクエスト内の重複検証を避ける
export const verifySession = cache(async (): Promise<SessionPayload | null> => {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, encodedKey, {
      algorithms: ["HS256"],
    });
    if (typeof payload.userId !== "number" || typeof payload.userLoginId !== "string") {
      return null;
    }
    return { userId: payload.userId, userLoginId: payload.userLoginId };
  } catch {
    return null;
  }
});
