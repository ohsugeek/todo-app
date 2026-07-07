import { neon } from "@neondatabase/serverless";

// Neon への接続クライアント(サーバー側でのみ使用)
export const sql = neon(process.env.DATABASE_URL!);

// テーブルが無ければ作成する(初回アクセス時に自動セットアップ)
// 開発サーバーのホットリロードで並行リクエストが発生すると CREATE TABLE 同士が
// 競合することがあるため、「既に存在する」系のエラーは無視する
export async function ensureSchema() {
  try {
    await sql`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        user_id TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    if (!/already exists/i.test(message)) throw err;
  }

  // ロール(管理者/リーダー/一般)。既存 users にも後付けできるよう冪等な ALTER で追加する。
  // CHECK は ADD COLUMN 内にインラインで書く: 列が既にあれば ALTER 全体がスキップされ、
  // 再実行は no-op になる(Postgres に ADD CONSTRAINT IF NOT EXISTS は無いため別文にしない)。
  try {
    await sql`
      ALTER TABLE users
      ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'user'
      CHECK (role IN ('admin', 'leader', 'user'))
    `;
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    if (!/already exists/i.test(message)) throw err;
  }

  // 一般ユーザーが所属するリーダーの id(admin/leader は NULL)。
  // リーダーが削除されたら配下の leader_id は自動的に NULL になる(ON DELETE SET NULL)。
  try {
    await sql`
      ALTER TABLE users
      ADD COLUMN IF NOT EXISTS leader_id INTEGER REFERENCES users(id) ON DELETE SET NULL
    `;
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    if (!/already exists/i.test(message)) throw err;
  }

  try {
    await sql`
      CREATE TABLE IF NOT EXISTS todos (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        text TEXT NOT NULL,
        completed BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    if (!/already exists/i.test(message)) throw err;
  }

  // AI が自動で割り当てるカテゴリ。既存 todos にも後付けできるよう冪等な ALTER で追加する。
  // 未分類(古い行)や分類失敗時は NULL のままになり得る。
  try {
    await sql`
      ALTER TABLE todos ADD COLUMN IF NOT EXISTS category TEXT
    `;
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    if (!/already exists/i.test(message)) throw err;
  }
}
