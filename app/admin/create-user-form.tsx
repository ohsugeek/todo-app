"use client";

import { useActionState, useState } from "react";
import {
  createUserAction,
  type CreateUserState,
  type Leader,
} from "@/app/admin-actions";

const initialState: CreateUserState = {};

const inputClass =
  "rounded-lg border border-zinc-300 bg-white px-4 py-2 text-zinc-900 outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50";

// 管理者がユーザーを新規作成するフォーム
export default function CreateUserForm({ leaders }: { leaders: Leader[] }) {
  const [state, formAction, isPending] = useActionState(createUserAction, initialState);
  // 役割が "user" のときだけ配下リーダーのプルダウンを有効にする
  const [role, setRole] = useState("user");

  return (
    <form
      action={formAction}
      className="flex flex-col gap-3 rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
    >
      <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
        ユーザーを追加
      </h2>

      <div className="flex flex-col gap-1">
        <label htmlFor="new-userId" className="text-sm text-zinc-600 dark:text-zinc-400">
          ユーザーID
        </label>
        <input id="new-userId" name="userId" type="text" required className={inputClass} />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="new-password" className="text-sm text-zinc-600 dark:text-zinc-400">
          パスワード
        </label>
        <input
          id="new-password"
          name="password"
          type="password"
          required
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="new-role" className="text-sm text-zinc-600 dark:text-zinc-400">
          役割
        </label>
        <select
          id="new-role"
          name="role"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className={inputClass}
        >
          <option value="user">一般</option>
          <option value="leader">リーダー</option>
          <option value="admin">管理者</option>
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="new-leaderId" className="text-sm text-zinc-600 dark:text-zinc-400">
          配下リーダー(一般ユーザーのみ)
        </label>
        <select
          id="new-leaderId"
          name="leaderId"
          disabled={role !== "user"}
          className={`${inputClass} disabled:opacity-50`}
        >
          <option value="">未割当</option>
          {leaders.map((leader) => (
            <option key={leader.id} value={leader.id}>
              {leader.user_id}
            </option>
          ))}
        </select>
      </div>

      {state.error && (
        <p className="text-sm text-red-500" role="alert">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="text-sm text-green-600 dark:text-green-500">{state.success}</p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="rounded-lg bg-zinc-900 px-5 py-2 font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-300"
      >
        作成
      </button>
    </form>
  );
}
