"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { ensureSchema, sql } from "@/app/lib/db";
import { requireAdmin, type Role } from "@/app/lib/session";

export type AdminUser = {
  id: number;
  user_id: string;
  role: Role;
  leader_id: number | null;
  created_at: string;
};

export type Leader = { id: number; user_id: string };

// role 文字列を安全に正規化する
function normalizeRole(value: FormDataEntryValue | null): Role {
  return value === "admin" || value === "leader" ? value : "user";
}

// 実行中の管理者が「今も」管理者かを DB で再確認する。
// JWT は最大7日有効なので、途中で降格された管理者の古いトークンで
// 破壊的操作が通らないようにするための二重チェック。
async function assertStillAdmin(userId: number): Promise<boolean> {
  const rows = (await sql`SELECT role FROM users WHERE id = ${userId}`) as {
    role?: string;
  }[];
  return rows[0]?.role === "admin";
}

// 全ユーザーの一覧(管理画面用)
export async function listUsers(): Promise<AdminUser[]> {
  await requireAdmin();
  await ensureSchema();
  const rows = await sql`
    SELECT id, user_id, role, leader_id, created_at
    FROM users
    ORDER BY id ASC
  `;
  return rows as AdminUser[];
}

// リーダーの一覧(配下割当のプルダウン用)
export async function listLeaders(): Promise<Leader[]> {
  await requireAdmin();
  await ensureSchema();
  const rows = await sql`
    SELECT id, user_id FROM users WHERE role = 'leader' ORDER BY user_id ASC
  `;
  return rows as Leader[];
}

export type CreateUserState = { error?: string; success?: string };

// ユーザーを新規作成する(useActionState 用シグネチャ)
export async function createUserAction(
  _prev: CreateUserState,
  formData: FormData
): Promise<CreateUserState> {
  const admin = await requireAdmin();
  if (!(await assertStillAdmin(admin.userId))) return { error: "権限がありません" };

  const userId = String(formData.get("userId") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const role = normalizeRole(formData.get("role"));
  // leader_id は一般ユーザーのときだけ意味を持つ
  const rawLeader = Number(formData.get("leaderId"));
  let leaderId: number | null =
    role === "user" && Number.isInteger(rawLeader) && rawLeader > 0 ? rawLeader : null;

  if (userId === "" || password === "") {
    return { error: "ユーザーIDとパスワードを入力してください" };
  }

  await ensureSchema();

  // 指定されたリーダーが本当にリーダーか検証する
  if (leaderId !== null) {
    const rows = (await sql`SELECT role FROM users WHERE id = ${leaderId}`) as {
      role?: string;
    }[];
    if (rows[0]?.role !== "leader") leaderId = null;
  }

  const hash = await bcrypt.hash(password, 10);
  const inserted = await sql`
    INSERT INTO users (user_id, password_hash, role, leader_id)
    VALUES (${userId}, ${hash}, ${role}, ${leaderId})
    ON CONFLICT (user_id) DO NOTHING
    RETURNING id
  `;
  if (inserted.length === 0) {
    return { error: "そのユーザーIDは既に使われています" };
  }

  revalidatePath("/admin");
  return { success: `ユーザー "${userId}" を作成しました` };
}

// 既存ユーザーの role・配下(leader_id)を変更する
export async function updateUserAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  if (!(await assertStillAdmin(admin.userId))) throw new Error("権限がありません");

  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return;
  const role = normalizeRole(formData.get("role"));
  const rawLeader = Number(formData.get("leaderId"));
  let leaderId: number | null =
    role === "user" && Number.isInteger(rawLeader) && rawLeader > 0 ? rawLeader : null;

  await ensureSchema();

  // 自己参照は禁止
  if (leaderId === id) leaderId = null;

  // 指定されたリーダーが本当にリーダーか検証する
  if (leaderId !== null) {
    const rows = (await sql`SELECT role FROM users WHERE id = ${leaderId}`) as {
      role?: string;
    }[];
    if (rows[0]?.role !== "leader") leaderId = null;
  }

  await sql`
    UPDATE users SET role = ${role}, leader_id = ${leaderId} WHERE id = ${id}
  `;

  // リーダー以外に変更した場合、そのユーザーを上長にしていた配下の紐づけを解除する
  if (role !== "leader") {
    await sql`UPDATE users SET leader_id = NULL WHERE leader_id = ${id}`;
  }

  revalidatePath("/admin");
}

// ユーザーを削除する(<form action={deleteUserAction}> に直結)
export async function deleteUserAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  if (!(await assertStillAdmin(admin.userId))) throw new Error("権限がありません");

  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return;

  // 安全策1: 自分自身は削除できない(ロックアウト防止)
  if (id === admin.userId) throw new Error("自分自身は削除できません");

  await ensureSchema();

  const target = (await sql`SELECT role FROM users WHERE id = ${id}`)[0] as
    | { role?: string }
    | undefined;
  if (!target) return;

  // 安全策2: 最後の管理者は削除できない
  // Neon は COUNT を bigint→文字列で返すため ::int にキャストして数値比較する
  if (target.role === "admin") {
    const [{ count }] = (await sql`
      SELECT COUNT(*)::int AS count FROM users WHERE role = 'admin'
    `) as { count: number }[];
    if (count <= 1) throw new Error("最後の管理者は削除できません");
  }

  // todos は FK の ON DELETE CASCADE で自動削除、配下の leader_id は ON DELETE SET NULL で NULL になる
  await sql`DELETE FROM users WHERE id = ${id}`;
  revalidatePath("/admin");
}
