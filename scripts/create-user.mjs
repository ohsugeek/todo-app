// テストユーザーをNeonのusersテーブルに直接登録するスクリプト
// 使い方: node scripts/create-user.mjs <ユーザーID> <パスワード> [役割]
//   役割は admin / leader / user のいずれか(省略時は user)
//   配下(リーダーへの割当)は管理画面から行う
import { readFileSync } from "node:fs";
import bcrypt from "bcryptjs";
import { neon } from "@neondatabase/serverless";

const [, , userId, password, roleArg = "user"] = process.argv;
if (!userId || !password) {
  console.error("使い方: node scripts/create-user.mjs <ユーザーID> <パスワード> [admin|leader|user]");
  process.exit(1);
}

const role = ["admin", "leader", "user"].includes(roleArg) ? roleArg : null;
if (!role) {
  console.error(`役割は admin / leader / user のいずれかです(指定値: ${roleArg})`);
  process.exit(1);
}

const env = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
const match = env.match(/^DATABASE_URL=(.+)$/m);
if (!match) throw new Error("DATABASE_URL not found in .env.local");

const sql = neon(match[1].trim());

// スキーマの正は app/lib/db.ts の ensureSchema()。このスクリプトはアプリ起動前でも
// seed できるよう、同じ定義(role / leader_id の後付け ALTER 含む)をミラーする。
await sql`
  CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    user_id TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )
`;
await sql`
  ALTER TABLE users
  ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'user'
  CHECK (role IN ('admin', 'leader', 'user'))
`;
await sql`
  ALTER TABLE users
  ADD COLUMN IF NOT EXISTS leader_id INTEGER REFERENCES users(id) ON DELETE SET NULL
`;

const passwordHash = await bcrypt.hash(password, 10);

await sql`
  INSERT INTO users (user_id, password_hash, role)
  VALUES (${userId}, ${passwordHash}, ${role})
  ON CONFLICT (user_id) DO UPDATE
    SET password_hash = EXCLUDED.password_hash, role = EXCLUDED.role
`;

console.log(`ユーザー "${userId}"(役割: ${role})を登録しました。`);
