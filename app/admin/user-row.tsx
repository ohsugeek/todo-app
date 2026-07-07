"use client";

import { useState } from "react";
import {
  deleteUserAction,
  updateUserAction,
  type AdminUser,
  type Leader,
} from "@/app/admin-actions";

const roleLabel: Record<AdminUser["role"], string> = {
  admin: "管理者",
  leader: "リーダー",
  user: "一般",
};

const controlClass =
  "rounded border border-zinc-300 bg-white px-2 py-1 text-sm text-zinc-900 outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50";

// 管理画面のユーザー1行。role・配下(leader_id)の変更と削除を行う。
export default function UserRow({
  user,
  leaders,
  currentUserId,
}: {
  user: AdminUser;
  leaders: Leader[];
  currentUserId: number;
}) {
  const [role, setRole] = useState<AdminUser["role"]>(user.role);
  const [leaderId, setLeaderId] = useState(user.leader_id ? String(user.leader_id) : "");
  const isSelf = user.id === currentUserId;

  return (
    <li className="flex flex-wrap items-center gap-3 rounded-lg border border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900">
      <span className="min-w-24 font-medium text-zinc-900 dark:text-zinc-50">
        {user.user_id}
        {isSelf && (
          <span className="ml-1 text-xs text-zinc-400 dark:text-zinc-500">(自分)</span>
        )}
      </span>

      {/* role・配下の変更フォーム */}
      <form action={updateUserAction} className="flex flex-1 flex-wrap items-center gap-2">
        <input type="hidden" name="id" value={user.id} />

        <label className="text-xs text-zinc-500 dark:text-zinc-400">役割</label>
        <select
          name="role"
          value={role}
          onChange={(e) => setRole(e.target.value as AdminUser["role"])}
          className={controlClass}
          aria-label={`${user.user_id} の役割`}
        >
          <option value="user">一般</option>
          <option value="leader">リーダー</option>
          <option value="admin">管理者</option>
        </select>

        <label className="text-xs text-zinc-500 dark:text-zinc-400">配下先</label>
        <select
          name="leaderId"
          value={leaderId}
          onChange={(e) => setLeaderId(e.target.value)}
          disabled={role !== "user"}
          className={`${controlClass} disabled:opacity-50`}
          aria-label={`${user.user_id} の配下リーダー`}
        >
          <option value="">未割当</option>
          {leaders
            .filter((leader) => leader.id !== user.id)
            .map((leader) => (
              <option key={leader.id} value={leader.id}>
                {leader.user_id}
              </option>
            ))}
        </select>

        <button
          type="submit"
          className="rounded bg-zinc-900 px-3 py-1 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          更新
        </button>
      </form>

      {/* 現在の役割表示 */}
      <span className="rounded bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
        現在: {roleLabel[user.role]}
      </span>

      {/* 削除フォーム(自分自身は無効) */}
      <form action={deleteUserAction}>
        <input type="hidden" name="id" value={user.id} />
        <button
          type="submit"
          disabled={isSelf}
          className="rounded px-2 py-1 text-sm text-red-500 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 dark:hover:bg-red-950"
        >
          削除
        </button>
      </form>
    </li>
  );
}
