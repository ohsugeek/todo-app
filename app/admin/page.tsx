import Link from "next/link";
import { requireAdmin } from "@/app/lib/session";
import { listLeaders, listUsers } from "@/app/admin-actions";
import CreateUserForm from "./create-user-form";
import UserRow from "./user-row";

// 管理者専用: ユーザーの一覧・追加・削除・役割/配下の割当を行う画面
export default async function AdminPage() {
  const session = await requireAdmin(); // 管理者以外は "/" へリダイレクト
  const [users, leaders] = await Promise.all([listUsers(), listLeaders()]);

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">ユーザー管理</h1>
        <Link href="/" className="text-sm text-zinc-500 hover:underline dark:text-zinc-400">
          ← タスクへ戻る
        </Link>
      </div>

      <section className="mb-8">
        <h2 className="mb-3 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
          ユーザー一覧({users.length}人)
        </h2>
        <ul className="space-y-2">
          {users.map((user) => (
            <UserRow
              key={user.id}
              user={user}
              leaders={leaders}
              currentUserId={session.userId}
            />
          ))}
        </ul>
      </section>

      <CreateUserForm leaders={leaders} />
    </main>
  );
}
