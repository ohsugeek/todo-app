import Link from "next/link";
import { requireLeader } from "@/app/lib/session";
import { listTeamProgress } from "@/app/team-actions";

// リーダー専用: 配下メンバーのタスク進捗を読み取り専用で表示する
export default async function TeamPage() {
  await requireLeader(); // リーダー以外は "/" へリダイレクト
  const members = await listTeamProgress();

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">メンバー進捗</h1>
        <Link href="/" className="text-sm text-zinc-500 hover:underline dark:text-zinc-400">
          ← タスクへ戻る
        </Link>
      </div>

      {members.length === 0 ? (
        <p className="text-center text-zinc-500 dark:text-zinc-400">
          配下のメンバーがいません。管理者にリーダーとしての割当を依頼してください。
        </p>
      ) : (
        <div className="space-y-6">
          {members.map((member) => {
            const done = member.tasks.filter((task) => task.completed).length;
            const total = member.tasks.length;
            return (
              <section
                key={member.userId}
                className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="font-semibold text-zinc-900 dark:text-zinc-50">
                    {member.member}
                  </h2>
                  <span className="rounded bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                    完了 {done} / {total}
                  </span>
                </div>

                {total === 0 ? (
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">タスクはありません。</p>
                ) : (
                  <ul className="space-y-1.5">
                    {member.tasks.map((task) => (
                      <li key={task.id} className="flex items-center gap-2 text-sm">
                        <span
                          aria-hidden
                          className={
                            task.completed
                              ? "text-green-600 dark:text-green-500"
                              : "text-zinc-300 dark:text-zinc-600"
                          }
                        >
                          {task.completed ? "✓" : "○"}
                        </span>
                        <span
                          className={
                            task.completed
                              ? "text-zinc-400 line-through dark:text-zinc-600"
                              : "text-zinc-900 dark:text-zinc-50"
                          }
                        >
                          {task.text}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
    </main>
  );
}
