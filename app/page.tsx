import { redirect } from "next/navigation";
import { getTodos } from "@/app/actions";
import { verifySession } from "@/app/lib/session";
import TodoList from "@/app/todo-list";

// サーバーコンポーネント: 未ログインならログイン画面へ、ログイン中なら Neon から
// ToDo 一覧を取得してクライアントに渡す。管理者は全ユーザーのタスクを扱える。
export default async function Home() {
  const session = await verifySession();
  if (!session) redirect("/login");

  const todos = await getTodos();
  const isAdmin = session.role === "admin";

  return (
    <main className="flex flex-1 items-start justify-center bg-zinc-50 px-4 py-16 dark:bg-zinc-950">
      <TodoList initialTodos={todos} showOwner={isAdmin} />
    </main>
  );
}
