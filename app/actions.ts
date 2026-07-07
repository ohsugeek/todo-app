"use server";

import { revalidatePath } from "next/cache";
import { ensureSchema, sql } from "@/app/lib/db";
import { categorizeTodo } from "@/app/lib/categorize";
import { requireSession, type SessionPayload } from "@/app/lib/session";

export type Todo = {
  id: number;
  text: string;
  completed: boolean;
  category?: string | null; // AI が自動分類したカテゴリ(未分類・分類失敗時は null)
  owner?: string | null; // 管理者の全件表示時のみ、所有者のログインIDが入る
};

// ログイン中のユーザー(userId + role)を取得する。未ログインなら /login へ。
async function requireUser(): Promise<SessionPayload> {
  return requireSession();
}

// ToDo 一覧を取得する。
// - 管理者: 全ユーザーの ToDo を所有者名つきで取得
// - リーダー / 一般: 自分の ToDo のみ(従来どおり)
export async function getTodos(): Promise<Todo[]> {
  const session = await requireUser();
  await ensureSchema();

  if (session.role === "admin") {
    const rows = await sql`
      SELECT t.id, t.text, t.completed, t.category, u.user_id AS owner
      FROM todos t
      JOIN users u ON u.id = t.user_id
      ORDER BY u.user_id ASC, t.id DESC
    `;
    return rows as Todo[];
  }

  const rows = await sql`
    SELECT id, text, completed, category FROM todos
    WHERE user_id = ${session.userId}
    ORDER BY id DESC
  `;
  return rows as Todo[];
}

// ToDo を追加する(常に自分のタスクとして追加する。管理者も自分の分)。
// 追加時に Claude で本文をカテゴリ分類し、確定した行(カテゴリ込み)を返す。
// 返り値をクライアントがそのまま楽観更新に使うことで、追加直後からカテゴリが表示される。
export async function addTodoAction(text: string): Promise<Todo | null> {
  const trimmed = text.trim();
  if (trimmed === "") return null;
  const session = await requireUser();
  await ensureSchema();
  const category = await categorizeTodo(trimmed);
  const rows = await sql`
    INSERT INTO todos (user_id, text, category)
    VALUES (${session.userId}, ${trimmed}, ${category})
    RETURNING id, text, completed, category
  `;
  revalidatePath("/");
  return rows[0] as Todo;
}

// 完了 / 未完了を切り替える。
// 管理者は全 ToDo を操作でき、それ以外は自分の ToDo のみ。
export async function toggleTodoAction(id: number) {
  const session = await requireUser();
  await ensureSchema();
  if (session.role === "admin") {
    await sql`UPDATE todos SET completed = NOT completed WHERE id = ${id}`;
  } else {
    await sql`
      UPDATE todos SET completed = NOT completed
      WHERE id = ${id} AND user_id = ${session.userId}
    `;
  }
  revalidatePath("/");
}

// ToDo を削除する。
// 管理者は全 ToDo を削除でき、それ以外は自分の ToDo のみ。
export async function deleteTodoAction(id: number) {
  const session = await requireUser();
  await ensureSchema();
  if (session.role === "admin") {
    await sql`DELETE FROM todos WHERE id = ${id}`;
  } else {
    await sql`DELETE FROM todos WHERE id = ${id} AND user_id = ${session.userId}`;
  }
  revalidatePath("/");
}
