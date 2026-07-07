"use server";

import { ensureSchema, sql } from "@/app/lib/db";
import { requireLeader } from "@/app/lib/session";

export type TeamTask = {
  id: number;
  text: string;
  completed: boolean;
};

export type MemberProgress = {
  userId: number;
  member: string; // 配下ユーザーのログインID
  tasks: TeamTask[];
};

// リーダー専用: 配下の一般ユーザーごとのタスク進捗を取得する(読み取り専用)
export async function listTeamProgress(): Promise<MemberProgress[]> {
  const leader = await requireLeader();
  await ensureSchema();

  // 配下ユーザー(leader_id が自分)を全員取得し、その ToDo を LEFT JOIN で取る。
  // タスクが1件も無い配下も一覧に出したいので LEFT JOIN + NULL 判定でグループ化する。
  const rows = (await sql`
    SELECT u.id AS user_id, u.user_id AS member,
           t.id AS task_id, t.text, t.completed
    FROM users u
    LEFT JOIN todos t ON t.user_id = u.id
    WHERE u.leader_id = ${leader.userId}
    ORDER BY u.user_id ASC, t.id DESC
  `) as {
    user_id: number;
    member: string;
    task_id: number | null;
    text: string | null;
    completed: boolean | null;
  }[];

  // 配下ユーザーごとにグループ化する
  const byMember = new Map<number, MemberProgress>();
  for (const row of rows) {
    let entry = byMember.get(row.user_id);
    if (!entry) {
      entry = { userId: row.user_id, member: row.member, tasks: [] };
      byMember.set(row.user_id, entry);
    }
    if (row.task_id !== null) {
      entry.tasks.push({
        id: row.task_id,
        text: row.text ?? "",
        completed: row.completed ?? false,
      });
    }
  }

  return [...byMember.values()];
}
