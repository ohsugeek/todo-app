"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { ensureSchema, sql } from "@/app/lib/db";
import { createSession, deleteSession } from "@/app/lib/session";

export type LoginState = {
  error?: string;
};

// ユーザーID・パスワードを検証してログインする
export async function loginAction(
  _prevState: LoginState,
  formData: FormData
): Promise<LoginState> {
  const userId = String(formData.get("userId") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (userId === "" || password === "") {
    return { error: "ユーザーIDとパスワードを入力してください" };
  }

  await ensureSchema();
  const rows = await sql`
    SELECT id, user_id, password_hash, role FROM users WHERE user_id = ${userId}
  `;
  const user = rows[0] as
    | { id: number; user_id: string; password_hash: string; role: string }
    | undefined;

  // ユーザーが存在するかどうかを区別しない汎用エラーメッセージにする
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return { error: "ユーザーIDまたはパスワードが違います" };
  }

  // 不正値は "user" に倒してからセッションへ載せる
  const role = user.role === "admin" || user.role === "leader" ? user.role : "user";
  await createSession({ userId: user.id, userLoginId: user.user_id, role });
  redirect("/");
}

// ログアウトする
export async function logoutAction() {
  await deleteSession();
  redirect("/login");
}
