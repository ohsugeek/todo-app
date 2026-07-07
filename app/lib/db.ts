import { neon } from "@neondatabase/serverless";

// Neon への接続クライアント(サーバー側でのみ使用)
export const sql = neon(process.env.DATABASE_URL!);

// todos テーブルが無ければ作成する(初回アクセス時に自動セットアップ)
// 開発サーバーのホットリロードで並行リクエストが発生すると CREATE TABLE 同士が
// 競合することがあるため、「既に存在する」系のエラーは無視する
export async function ensureSchema() {
  try {
    await sql`
      CREATE TABLE IF NOT EXISTS todos (
        id SERIAL PRIMARY KEY,
        text TEXT NOT NULL,
        completed BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    if (!/already exists/i.test(message)) throw err;
  }
}
