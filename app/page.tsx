import { getTodos } from "@/app/actions";
import TodoList from "@/app/todo-list";

// サーバーコンポーネント: Neon から ToDo 一覧を取得してクライアントに渡す
export default async function Home() {
  const todos = await getTodos();

  return (
    <main className="flex flex-1 items-start justify-center bg-zinc-50 px-4 py-16 dark:bg-zinc-950">
      <TodoList initialTodos={todos} />
    </main>
  );
}
