// テストユーザーをNeonのusersテーブルに直接登録するスクリプト
// 使い方: node scripts/create-user.mjs <ユーザーID> <パスワード>
import { readFileSync } from "node:fs";
import bcrypt from "bcryptjs";
import { neon } from "@neondatabase/serverless";

const [, , userId, password] = process.argv;
if (!userId || !password) {
  console.error("使い方: node scripts/create-user.mjs <ユーザーID> <パスワード>");
  process.exit(1);
}

const env = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
const match = env.match(/^DATABASE_URL=(.+)$/m);
if (!match) throw new Error("DATABASE_URL not found in .env.local");

const sql = neon(match[1].trim());

await sql`
  CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    user_id TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )
`;

const passwordHash = await bcrypt.hash(password, 10);

await sql`
  INSERT INTO users (user_id, password_hash)
  VALUES (${userId}, ${passwordHash})
  ON CONFLICT (user_id) DO UPDATE SET password_hash = EXCLUDED.password_hash
`;

console.log(`ユーザー "${userId}" を登録しました。`);
