"use server";

import { revalidatePath } from "next/cache";
import { ensureSchema, sql } from "@/app/lib/db";

export type Todo = {
  id: number;
  text: string;
  completed: boolean;
};

// ToDo 一覧を取得する
export async function getTodos(): Promise<Todo[]> {
  await ensureSchema();
  const rows = await sql`
    SELECT id, text, completed FROM todos ORDER BY id DESC
  `;
  return rows as Todo[];
}

// ToDo を追加する
export async function addTodoAction(text: string) {
  const trimmed = text.trim();
  if (trimmed === "") return;
  await ensureSchema();
  await sql`INSERT INTO todos (text) VALUES (${trimmed})`;
  revalidatePath("/");
}

// 完了 / 未完了を切り替える
export async function toggleTodoAction(id: number) {
  await ensureSchema();
  await sql`UPDATE todos SET completed = NOT completed WHERE id = ${id}`;
  revalidatePath("/");
}

// ToDo を削除する
export async function deleteTodoAction(id: number) {
  await ensureSchema();
  await sql`DELETE FROM todos WHERE id = ${id}`;
  revalidatePath("/");
}
