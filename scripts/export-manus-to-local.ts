/**
 * Manus → ローカルmockStore データエクスポート
 * 
 * ManusのDBからデータを取得して、ローカルで使えるJSONファイルに保存
 * 
 * 使い方:
 * npx tsx scripts/export-manus-to-local.ts
 */

import mysql from 'mysql2/promise';
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 移行用の環境変数を読み込み
dotenv.config({ path: path.join(__dirname, '..', '.env.migration') });

async function exportData() {
  console.log('='.repeat(60));
  console.log('🚀 Manus → ローカルmockStore データエクスポート');
  console.log('='.repeat(60));

  // 1. Manus (MySQL) に接続
  console.log('\n📡 Manusデータベースに接続中...');
  
  const connection = await mysql.createConnection({
    host: process.env.MANUS_DB_HOST,
    port: parseInt(process.env.MANUS_DB_PORT || '3306'),
    user: process.env.MANUS_DB_USER,
    password: process.env.MANUS_DB_PASSWORD,
    database: process.env.MANUS_DB_NAME,
    ssl: process.env.MANUS_DB_SSL === 'true' ? { rejectUnauthorized: true } : undefined,
  });

  console.log('✅ Manusデータベースに接続しました');

  try {
    // 2. データ取得
    console.log('\n📊 データを取得中...');

    const [users] = await connection.execute('SELECT * FROM users');
    const [teams] = await connection.execute('SELECT * FROM teams');
    const [goals] = await connection.execute('SELECT * FROM goals');
    const [actions] = await connection.execute('SELECT * FROM actions');
    const [feedbacks] = await connection.execute('SELECT * FROM feedbacks');
    
    let notifications: any[] = [];
    let reactions: any[] = [];
    
    try {
      const [notifs] = await connection.execute('SELECT * FROM notifications');
      notifications = notifs as any[];
    } catch (e) {
      console.log('   ⚠️ notificationsテーブルが存在しないか空です');
    }
    
    try {
      const [reacts] = await connection.execute('SELECT * FROM reactions');
      reactions = reacts as any[];
    } catch (e) {
      console.log('   ⚠️ reactionsテーブルが存在しないか空です');
    }

    console.log('\n📈 取得したデータ:');
    console.log(`   👤 ユーザー: ${(users as any[]).length}件`);
    console.log(`   🏢 チーム: ${(teams as any[]).length}件`);
    console.log(`   🎯 目標: ${(goals as any[]).length}件`);
    console.log(`   ⚡ アクション: ${(actions as any[]).length}件`);
    console.log(`   💖 フィードバック: ${(feedbacks as any[]).length}件`);
    console.log(`   🔔 通知: ${notifications.length}件`);
    console.log(`   👏 リアクション: ${reactions.length}件`);

    // 3. JSONファイルとして保存
    const exportData = {
      exportedAt: new Date().toISOString(),
      users: users,
      teams: teams,
      goals: goals,
      actions: actions,
      feedbacks: feedbacks,
      notifications: notifications,
      reactions: reactions,
    };

    const outputPath = path.join(__dirname, '..', 'data', 'manus-export.json');
    
    // dataディレクトリがなければ作成
    const dataDir = path.join(__dirname, '..', 'data');
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    fs.writeFileSync(outputPath, JSON.stringify(exportData, null, 2));
    console.log(`\n✅ データを保存しました: ${outputPath}`);

    // 4. mockStore用のTypeScriptファイルも生成
    const mockStoreDataPath = path.join(__dirname, '..', 'server', 'mockStoreData.ts');
    
    const mockStoreContent = `/**
 * Manusからエクスポートした本番データ
 * 生成日時: ${new Date().toISOString()}
 * 
 * このファイルは自動生成されました。手動で編集しないでください。
 */

import type { User, Team, Goal, Action, Feedback, Notification, Reaction } from './schema';

// ============================================
// ユーザーデータ
// ============================================
export const importedUsers: Omit<User, 'id'>[] = ${JSON.stringify((users as any[]).map(u => ({
  openId: u.openId,
  name: u.name,
  email: u.email,
  loginMethod: u.loginMethod,
  role: u.role,
  position: u.position,
  teamId: u.teamId,
  displayName: u.displayName,
  avatarUrl: u.avatarUrl,
  department: u.department,
  jobTitle: u.jobTitle,
  bio: u.bio,
  createdAt: u.createdAt,
  updatedAt: u.updatedAt,
  lastSignedIn: u.lastSignedIn,
})), null, 2)};

// ID付きの完全なユーザーデータ
export const importedUsersWithId: User[] = ${JSON.stringify(users, null, 2)};

// ============================================
// チームデータ
// ============================================
export const importedTeams: Team[] = ${JSON.stringify(teams, null, 2)};

// ============================================
// 目標データ
// ============================================
export const importedGoals: Goal[] = ${JSON.stringify(goals, null, 2)};

// ============================================
// アクションデータ
// ============================================
export const importedActions: Action[] = ${JSON.stringify(actions, null, 2)};

// ============================================
// フィードバックデータ
// ============================================
export const importedFeedbacks: Feedback[] = ${JSON.stringify(feedbacks, null, 2)};

// ============================================
// 通知データ
// ============================================
export const importedNotifications: Notification[] = ${JSON.stringify(notifications, null, 2)};

// ============================================
// リアクションデータ
// ============================================
export const importedReactions: Reaction[] = ${JSON.stringify(reactions, null, 2)};
`;

    fs.writeFileSync(mockStoreDataPath, mockStoreContent);
    console.log(`✅ mockStoreデータを保存しました: ${mockStoreDataPath}`);

    console.log('\n' + '='.repeat(60));
    console.log('🎉 エクスポート完了！');
    console.log('='.repeat(60));
    console.log('\n📝 次のステップ:');
    console.log('   1. server/mockStore.ts を更新してインポートしたデータを使用');
    console.log('   2. npm run dev でローカルサーバーを起動');
    console.log('   3. 本番データでアプリを確認！');

  } catch (error) {
    console.error('\n❌ エラー:', error);
  } finally {
    await connection.end();
    console.log('\n📡 データベース接続を閉じました');
  }
}

// 実行
exportData().catch(console.error);
