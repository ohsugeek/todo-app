import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { verifySession } from "@/app/lib/session";
import { logoutAction } from "@/app/auth-actions";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "タスク管理アプリ",
  description: "TypeScript と Next.js で作るシンプルな ToDo アプリ",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await verifySession();

  return (
    <html
      lang="ja"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {session && (
          <header className="flex items-center justify-end gap-4 border-b border-zinc-200 bg-white px-4 py-3 text-sm dark:border-zinc-800 dark:bg-zinc-900">
            {/* 管理者だけがユーザー管理へ、リーダーだけがメンバー進捗へアクセスできる */}
            {session.role === "admin" && (
              <Link
                href="/admin"
                className="text-zinc-600 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50"
              >
                ユーザー管理
              </Link>
            )}
            {session.role === "leader" && (
              <Link
                href="/team"
                className="text-zinc-600 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50"
              >
                メンバー進捗
              </Link>
            )}
            <span className="text-zinc-600 dark:text-zinc-400">
              {session.userLoginId} でログイン中
            </span>
            <form action={logoutAction}>
              <button
                type="submit"
                className="rounded px-3 py-1 text-zinc-600 transition-colors hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
              >
                ログアウト
              </button>
            </form>
          </header>
        )}
        {children}
      </body>
    </html>
  );
}
