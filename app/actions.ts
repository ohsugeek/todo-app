"use server";

import { revalidatePath } from "next/cache";
import { ensureSchema, sql } from "@/app/lib/db";
import { verifySession } from "@/app/lib/session";

export type Todo = {
  id: number;
  text: string;
  completed: boolean;
};

// ログイン中のユーザーを取得する。未ログインならエラーにする
async function requireUserId(): Promise<number> {
  const session = await verifySession();
  if (!session) throw new Error("ログインが必要です");
  return session.userId;
}

// ログイン中ユーザーの ToDo 一覧を取得する
export async function getTodos(): Promise<Todo[]> {
  const userId = await requireUserId();
  await ensureSchema();
  const rows = await sql`
    SELECT id, text, completed FROM todos
    WHERE user_id = ${userId}
    ORDER BY id DESC
  `;
  return rows as Todo[];
}

// ToDo を追加する
export async function addTodoAction(text: string) {
  const trimmed = text.trim();
  if (trimmed === "") return;
  const userId = await requireUserId();
  await ensureSchema();
  await sql`INSERT INTO todos (user_id, text) VALUES (${userId}, ${trimmed})`;
  revalidatePath("/");
}

// 完了 / 未完了を切り替える(他ユーザーの ToDo は操作できない)
export async function toggleTodoAction(id: number) {
  const userId = await requireUserId();
  await ensureSchema();
  await sql`
    UPDATE todos SET completed = NOT completed
    WHERE id = ${id} AND user_id = ${userId}
  `;
  revalidatePath("/");
}

// ToDo を削除する(他ユーザーの ToDo は操作できない)
export async function deleteTodoAction(id: number) {
  const userId = await requireUserId();
  await ensureSchema();
  await sql`DELETE FROM todos WHERE id = ${id} AND user_id = ${userId}`;
  revalidatePath("/");
}
