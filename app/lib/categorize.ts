import "server-only";

import Anthropic from "@anthropic-ai/sdk";

// AI が選択できる固定カテゴリ(表記ゆれを防ぐため列挙を固定)。UI からも再利用する。
export const CATEGORIES = [
  "仕事",
  "プライベート",
  "買い物",
  "健康",
  "学習",
  "その他",
] as const;

export type Category = (typeof CATEGORIES)[number];

// ANTHROPIC_API_KEY を環境変数(.env.local)から自動取得するクライアント。
// サーバー側(server-only)でのみ生成されるため、キーがブラウザに露出することはない。
const client = new Anthropic();

// ToDo 本文を Claude Haiku 4.5 で固定カテゴリのいずれか1つに分類する。
// 構造化出力(json_schema + enum)で、返り値を必ず CATEGORIES のどれかに制約する。
// API 失敗・想定外レスポンス時は "その他" にフォールバックし、タスク追加自体は必ず成功させる。
export async function categorizeTodo(text: string): Promise<Category> {
  try {
    const response = await client.messages.create({
      model: "claude-haiku-4-5",
      max_tokens: 100,
      system:
        "あなたはToDoタスクを分類するアシスタントです。" +
        "与えられたタスク本文を読み、最もふさわしいカテゴリを1つだけ選んでください。",
      messages: [{ role: "user", content: `次のタスクを分類してください:「${text}」` }],
      output_config: {
        format: {
          type: "json_schema",
          schema: {
            type: "object",
            properties: {
              category: { type: "string", enum: [...CATEGORIES] },
            },
            required: ["category"],
            additionalProperties: false,
          },
        },
      },
    });

    // 構造化出力の結果は text ブロックの JSON 文字列として返る。
    const block = response.content.find((b) => b.type === "text");
    if (block && block.type === "text") {
      const parsed = JSON.parse(block.text) as { category?: string };
      if (parsed.category && (CATEGORIES as readonly string[]).includes(parsed.category)) {
        return parsed.category as Category;
      }
    }
  } catch (err) {
    // ネットワーク障害・APIエラー・パース失敗などはすべてフォールバックで握りつぶす。
    console.error("カテゴリ分類に失敗しました。'その他' にフォールバックします:", err);
  }
  return "その他";
}
