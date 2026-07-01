"use client";

import { useState } from "react";

// ToDo 1 件分の型
type Todo = {
  id: number;
  text: string;
  completed: boolean;
};

export default function Home() {
  // 入力欄の文字列
  const [input, setInput] = useState("");
  // ToDo の一覧（今はメモリ上だけで保持。リロードすると消えます）
  const [todos, setTodos] = useState<Todo[]>([]);

  // ToDo を追加する
  const addTodo = () => {
    const text = input.trim();
    if (text === "") return; // 空文字は追加しない
    const newTodo: Todo = {
      id: Date.now(),
      text,
      completed: false,
    };
    setTodos((prev) => [newTodo, ...prev]);
    setInput("");
  };

  // 完了 / 未完了を切り替える
  const toggleTodo = (id: number) => {
    setTodos((prev) =>
      prev.map((todo) =>
        todo.id === id ? { ...todo, completed: !todo.completed } : todo
      )
    );
  };

  // ToDo を削除する
  const deleteTodo = (id: number) => {
    setTodos((prev) => prev.filter((todo) => todo.id !== id));
  };

  // 残りの未完了件数
  const remaining = todos.filter((todo) => !todo.completed).length;

  return (
    <main className="flex flex-1 items-start justify-center bg-zinc-50 px-4 py-16 dark:bg-zinc-950">
      <div className="w-full max-w-md">
        <h1 className="mb-6 text-center text-3xl font-bold text-zinc-900 dark:text-zinc-50">
          タスク管理アプリ
        </h1>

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
            className="rounded-lg bg-zinc-900 px-5 py-2 font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-300"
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
    </main>
  );
}
