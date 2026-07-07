"use client";

import { useState, useTransition } from "react";
import {
  addTodoAction,
  deleteTodoAction,
  toggleTodoAction,
  type Todo,
} from "@/app/actions";

// カテゴリごとのバッジ配色(ライト/ダーク両対応)。未知のカテゴリは灰色にフォールバックする。
const CATEGORY_STYLES: Record<string, string> = {
  仕事: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  プライベート: "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300",
  買い物: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  健康: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300",
  学習: "bg-pink-100 text-pink-700 dark:bg-pink-950 dark:text-pink-300",
  その他: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400",
};

function categoryClass(category?: string | null): string {
  return (
    (category && CATEGORY_STYLES[category]) ||
    "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
  );
}

export default function TodoList({
  initialTodos,
  showOwner = false,
}: {
  initialTodos: Todo[];
  showOwner?: boolean; // 管理者の全件表示時は所有者ラベルを出す
}) {
  // 入力欄の文字列
  const [input, setInput] = useState("");
  // ToDo の一覧(Neon から取得した初期値をベースに、DB更新後は再取得して同期する)
  const [todos, setTodos] = useState<Todo[]>(initialTodos);
  const [isPending, startTransition] = useTransition();

  // ToDo を追加する
  const addTodo = () => {
    const text = input.trim();
    if (text === "") return; // 空文字は追加しない
    setInput("");
    startTransition(async () => {
      // サーバー側で採番・カテゴリ分類まで済ませた実データを受け取り、そのまま先頭に追加する
      const created = await addTodoAction(text);
      if (created) {
        setTodos((prev) => [created, ...prev]);
      }
    });
  };

  // 完了 / 未完了を切り替える
  const toggleTodo = (id: number) => {
    setTodos((prev) =>
      prev.map((todo) =>
        todo.id === id ? { ...todo, completed: !todo.completed } : todo
      )
    );
    startTransition(async () => {
      await toggleTodoAction(id);
    });
  };

  // ToDo を削除する
  const deleteTodo = (id: number) => {
    setTodos((prev) => prev.filter((todo) => todo.id !== id));
    startTransition(async () => {
      await deleteTodoAction(id);
    });
  };

  // 残りの未完了件数
  const remaining = todos.filter((todo) => !todo.completed).length;

  return (
    <div className="w-full max-w-md">
      <h1 className="mb-2 text-center text-3xl font-bold text-zinc-900 dark:text-zinc-50">
        タスク管理アプリ
      </h1>
      {showOwner && (
        <p className="mb-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
          管理者モード: 全ユーザーのタスクを表示・操作できます
        </p>
      )}

      {/* 入力フォーム */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          addTodo();
        }}
        className="mb-6 flex gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="やることを入力..."
          className="flex-1 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-zinc-900 outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
        />
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-zinc-900 px-5 py-2 font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          追加
        </button>
      </form>

      {/* ToDo 一覧 */}
      {todos.length === 0 ? (
        <p className="text-center text-zinc-500 dark:text-zinc-400">
          まだ ToDo がありません。上の入力欄から追加してください。
        </p>
      ) : (
        <>
          <ul className="space-y-2">
            {todos.map((todo) => (
              <li
                key={todo.id}
                className="flex items-center gap-3 rounded-lg border border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <input
                  type="checkbox"
                  checked={todo.completed}
                  onChange={() => toggleTodo(todo.id)}
                  className="size-5 shrink-0 cursor-pointer accent-zinc-900 dark:accent-zinc-50"
                />
                <span
                  className={`flex-1 break-words ${
                    todo.completed
                      ? "text-zinc-400 line-through dark:text-zinc-600"
                      : "text-zinc-900 dark:text-zinc-50"
                  }`}
                >
                  {showOwner && todo.owner && (
                    <span className="mr-2 rounded bg-zinc-100 px-1.5 py-0.5 align-middle text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                      {todo.owner}
                    </span>
                  )}
                  {todo.category && (
                    <span
                      className={`mr-2 rounded px-1.5 py-0.5 align-middle text-xs font-medium ${categoryClass(
                        todo.category
                      )}`}
                    >
                      {todo.category}
                    </span>
                  )}
                  {todo.text}
                </span>
                <button
                  onClick={() => deleteTodo(todo.id)}
                  aria-label="削除"
                  className="shrink-0 rounded px-2 py-1 text-sm text-red-500 transition-colors hover:bg-red-50 dark:hover:bg-red-950"
                >
                  削除
                </button>
              </li>
            ))}
          </ul>

          <p className="mt-4 text-center text-sm text-zinc-500 dark:text-zinc-400">
            残り {remaining} 件 / 全 {todos.length} 件
          </p>
        </>
      )}
    </div>
  );
}
