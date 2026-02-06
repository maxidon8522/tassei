/**
 * Slack情報をDBに登録するスクリプト
 * 
 * 使い方:
 * 1. scripts/slack-users.json を編集して、各ユーザーのSlack情報を入力
 * 2. npx tsx scripts/import-slack-users.ts を実行
 * 
 * slack-users.json の記入例:
 * {
 *   "email": "berght2@gmail.com",
 *   "slackUserId": "U07V5TYQY7C",        ← SlackのメンバーID (プロフィール→メンバーIDをコピー)
 *   "slackUsername": "Yu Shibasaki"      ← Slackでメンション時に表示したい名前
 * }
 */

import "dotenv/config";
import { Pool } from "@neondatabase/serverless";
import * as fs from "fs";
import * as path from "path";

interface SlackUserData {
  email: string;
  slackUserId: string;
  slackUsername: string;
}

interface SlackUsersJson {
  users: SlackUserData[];
}

async function importSlackUsers() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });

  try {
    // JSONファイルを読み込み
    const jsonPath = path.join(__dirname, "slack-users.json");
    const jsonContent = fs.readFileSync(jsonPath, "utf-8");
    const data: SlackUsersJson = JSON.parse(jsonContent);

    console.log("=== Slack情報インポート ===\n");

    let updated = 0;
    let skipped = 0;

    for (const user of data.users) {
      // 空のデータはスキップ
      if (!user.slackUserId && !user.slackUsername) {
        skipped++;
        continue;
      }

      // メールでユーザーを検索してアップデート
      const result = await pool.query(
        `UPDATE users 
         SET slack_user_id = COALESCE(NULLIF($1, ''), slack_user_id),
             slack_username = COALESCE(NULLIF($2, ''), slack_username),
             updated_at = NOW()
         WHERE email = $3
         RETURNING id, name, email, slack_user_id, slack_username`,
        [user.slackUserId, user.slackUsername, user.email]
      );

      if (result.rowCount && result.rowCount > 0) {
        const row = result.rows[0];
        console.log(`✅ ${row.email}`);
        console.log(`   Name: ${row.name}`);
        console.log(`   Slack ID: ${row.slack_user_id || "(未設定)"}`);
        console.log(`   Slack Name: ${row.slack_username || "(未設定)"}`);
        console.log("");
        updated++;
      } else {
        console.log(`⚠️  ${user.email} - ユーザーが見つかりません`);
      }
    }

    console.log("=== 結果 ===");
    console.log(`更新: ${updated}件`);
    console.log(`スキップ: ${skipped}件 (空データ)`);

    // 現在のSlack連携状況を表示
    console.log("\n=== 現在のSlack連携状況 ===\n");
    const allUsers = await pool.query(
      `SELECT name, email, slack_user_id, slack_username 
       FROM users 
       ORDER BY id`
    );
    
    for (const row of allUsers.rows) {
      const hasSlack = row.slack_user_id || row.slack_username;
      const status = hasSlack ? "✅" : "❌";
      console.log(`${status} ${row.name || row.email}`);
      if (hasSlack) {
        console.log(`   ID: ${row.slack_user_id || "-"} | Name: ${row.slack_username || "-"}`);
      }
    }

  } catch (error) {
    console.error("エラー:", error);
  } finally {
    await pool.end();
  }
}

importSlackUsers();
