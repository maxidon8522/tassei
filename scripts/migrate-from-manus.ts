/**
 * Manus → TASSEI データ移行スクリプト
 * 
 * 使い方:
 * 1. .env.migration に接続情報を入力
 * 2. npx tsx scripts/migrate-from-manus.ts --dry-run  (テスト実行)
 * 3. npx tsx scripts/migrate-from-manus.ts            (本番実行)
 */

import mysql from 'mysql2/promise';
import { drizzle as drizzlePg } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as dotenv from 'dotenv';
import * as path from 'path';
import { fileURLToPath } from 'url';

// ES Module用の__dirname代替
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 移行用の環境変数を読み込み
dotenv.config({ path: path.join(__dirname, '..', '.env.migration') });

// ============================================
// 型定義（Manusのテーブル構造）
// ============================================

interface ManusUser {
  id: number;
  openId: string;
  name: string | null;
  email: string | null;
  loginMethod: string | null;
  role: 'user' | 'admin';
  position: 'ceo' | 'manager' | 'member';
  teamId: number | null;
  displayName: string | null;
  avatarUrl: string | null;
  department: string | null;
  jobTitle: string | null;
  bio: string | null;
  createdAt: Date;
  updatedAt: Date;
  lastSignedIn: Date;
}

interface ManusTeam {
  id: number;
  name: string;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}

interface ManusGoal {
  id: number;
  title: string;
  description: string | null;
  level: 'company' | 'department' | 'individual';
  parentGoalId: number | null;
  teamId: number | null;
  createdById: number;
  targetValue: number | null;
  currentValue: number | null;
  status: 'active' | 'completed' | 'archived';
  deadline: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

interface ManusAction {
  id: number;
  userId: number;
  goalId: number | null;
  title: string | null;
  content: string;
  actionStatus: 'draft' | 'planned' | 'in_progress' | 'completed' | 'approved' | 'rejected';
  assignedById: number | null;
  assignmentNote: string | null;
  aiMeaning: string | null;
  aiWhyImportant: string | null;
  aiImpactScore: number | null;
  aiImpactReason: string | null;
  aiDifficulty: 'easy' | 'medium' | 'hard' | 'critical' | null;
  durationMinutes: number | null;
  difficulty: 'easy' | 'medium' | 'hard' | 'critical';
  impact: 'low' | 'medium' | 'high' | 'critical';
  contributionValue: number | null;
  approvalBonus: number | null;
  feedbackBonus: number | null;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  importance: 'low' | 'medium' | 'high' | 'critical';
  deadline: Date | null;
  approvalStatus: 'none' | 'pending' | 'approved' | 'rejected';
  approvedById: number | null;
  approvedAt: Date | null;
  approvalComment: string | null;
  rejectionReason: string | null;
  comprehensiveScore: number | null;
  comprehensiveScoreReason: string | null;
  praiseCount: number | null;
  createdAt: Date;
  updatedAt: Date;
}

interface ManusFeedback {
  id: number;
  fromUserId: number;
  toUserId: number;
  actionId: number | null;
  content: string;
  isAiGenerated: 'yes' | 'no';
  createdAt: Date;
}

interface ManusNotification {
  id: number;
  userId: number;
  type: string;
  title: string;
  message: string;
  relatedActionId: number | null;
  relatedUserId: number | null;
  isRead: 'yes' | 'no';
  createdAt: Date;
}

interface ManusReaction {
  id: number;
  actionId: number;
  userId: number;
  emoji: string;
  createdAt: Date;
}

// ============================================
// 移行統計
// ============================================

interface MigrationStats {
  users: { total: number; migrated: number; errors: number };
  teams: { total: number; migrated: number; errors: number };
  goals: { total: number; migrated: number; errors: number };
  actions: { total: number; migrated: number; errors: number };
  feedbacks: { total: number; migrated: number; errors: number };
  notifications: { total: number; migrated: number; errors: number };
  reactions: { total: number; migrated: number; errors: number };
}

// ============================================
// メイン移行関数
// ============================================

async function migrate() {
  const isDryRun = process.argv.includes('--dry-run');
  
  console.log('='.repeat(60));
  console.log('🚀 Manus → TASSEI データ移行');
  console.log(isDryRun ? '📋 モード: ドライラン（実際の書き込みなし）' : '⚡ モード: 本番実行');
  console.log('='.repeat(60));

  // 1. Manus (MySQL) に接続
  console.log('\n📡 Manusデータベースに接続中...');
  
  const manusConnection = await mysql.createConnection({
    host: process.env.MANUS_DB_HOST,
    port: parseInt(process.env.MANUS_DB_PORT || '3306'),
    user: process.env.MANUS_DB_USER,
    password: process.env.MANUS_DB_PASSWORD,
    database: process.env.MANUS_DB_NAME,
    ssl: process.env.MANUS_DB_SSL === 'true' ? { rejectUnauthorized: true } : undefined,
  });

  console.log('✅ Manusデータベースに接続しました');

  // 2. 統計初期化
  const stats: MigrationStats = {
    users: { total: 0, migrated: 0, errors: 0 },
    teams: { total: 0, migrated: 0, errors: 0 },
    goals: { total: 0, migrated: 0, errors: 0 },
    actions: { total: 0, migrated: 0, errors: 0 },
    feedbacks: { total: 0, migrated: 0, errors: 0 },
    notifications: { total: 0, migrated: 0, errors: 0 },
    reactions: { total: 0, migrated: 0, errors: 0 },
  };

  try {
    // 3. データ取得
    console.log('\n📊 データを取得中...');

    const [users] = await manusConnection.execute('SELECT * FROM users');
    const [teams] = await manusConnection.execute('SELECT * FROM teams');
    const [goals] = await manusConnection.execute('SELECT * FROM goals');
    const [actions] = await manusConnection.execute('SELECT * FROM actions');
    const [feedbacks] = await manusConnection.execute('SELECT * FROM feedbacks');
    
    // 存在確認付きでオプショナルテーブルを取得
    let notifications: any[] = [];
    let reactions: any[] = [];
    
    try {
      const [notifs] = await manusConnection.execute('SELECT * FROM notifications');
      notifications = notifs as any[];
    } catch (e) {
      console.log('   ⚠️ notificationsテーブルが存在しないか空です');
    }
    
    try {
      const [reacts] = await manusConnection.execute('SELECT * FROM reactions');
      reactions = reacts as any[];
    } catch (e) {
      console.log('   ⚠️ reactionsテーブルが存在しないか空です');
    }

    stats.users.total = (users as any[]).length;
    stats.teams.total = (teams as any[]).length;
    stats.goals.total = (goals as any[]).length;
    stats.actions.total = (actions as any[]).length;
    stats.feedbacks.total = (feedbacks as any[]).length;
    stats.notifications.total = notifications.length;
    stats.reactions.total = reactions.length;

    console.log('\n📈 取得したデータ:');
    console.log(`   👤 ユーザー: ${stats.users.total}件`);
    console.log(`   🏢 チーム: ${stats.teams.total}件`);
    console.log(`   🎯 目標: ${stats.goals.total}件`);
    console.log(`   ⚡ アクション: ${stats.actions.total}件`);
    console.log(`   💖 フィードバック: ${stats.feedbacks.total}件`);
    console.log(`   🔔 通知: ${stats.notifications.total}件`);
    console.log(`   👏 リアクション: ${stats.reactions.total}件`);

    if (isDryRun) {
      console.log('\n✅ ドライラン完了！データは正常に読み取れました。');
      console.log('   本番実行するには: npx tsx scripts/migrate-from-manus.ts');
    } else {
      // 4. TASSEI (PostgreSQL) に接続して書き込み
      console.log('\n📡 TASSEIデータベースに接続中...');
      
      if (!process.env.TASSEI_DATABASE_URL) {
        console.error('❌ TASSEI_DATABASE_URL が設定されていません');
        console.log('   .env.migration に TASSEI_DATABASE_URL を追加してください');
        return;
      }

      const tasseiClient = postgres(process.env.TASSEI_DATABASE_URL);
      console.log('✅ TASSEIデータベースに接続しました');

      // 移行実行
      console.log('\n🔄 データ移行中...');

      // Teams
      console.log('   📁 チームを移行中...');
      for (const team of teams as ManusTeam[]) {
        try {
          await tasseiClient`
            INSERT INTO teams (id, name, description, created_at, updated_at)
            VALUES (${team.id}, ${team.name}, ${team.description}, ${team.createdAt}, ${team.updatedAt})
            ON CONFLICT (id) DO UPDATE SET
              name = EXCLUDED.name,
              description = EXCLUDED.description,
              updated_at = EXCLUDED.updated_at
          `;
          stats.teams.migrated++;
        } catch (e: any) {
          console.error(`      ❌ チーム ${team.id} の移行エラー: ${e.message}`);
          stats.teams.errors++;
        }
      }

      // Users
      console.log('   👤 ユーザーを移行中...');
      for (const user of users as ManusUser[]) {
        try {
          await tasseiClient`
            INSERT INTO users (id, open_id, name, email, login_method, role, position, team_id, display_name, avatar_url, department, job_title, bio, created_at, updated_at, last_signed_in)
            VALUES (${user.id}, ${user.openId}, ${user.name}, ${user.email}, ${user.loginMethod}, ${user.role}, ${user.position}, ${user.teamId}, ${user.displayName}, ${user.avatarUrl}, ${user.department}, ${user.jobTitle}, ${user.bio}, ${user.createdAt}, ${user.updatedAt}, ${user.lastSignedIn})
            ON CONFLICT (id) DO UPDATE SET
              name = EXCLUDED.name,
              email = EXCLUDED.email,
              display_name = EXCLUDED.display_name,
              updated_at = EXCLUDED.updated_at
          `;
          stats.users.migrated++;
        } catch (e: any) {
          console.error(`      ❌ ユーザー ${user.id} の移行エラー: ${e.message}`);
          stats.users.errors++;
        }
      }

      // Goals
      console.log('   🎯 目標を移行中...');
      for (const goal of goals as ManusGoal[]) {
        try {
          await tasseiClient`
            INSERT INTO goals (id, title, description, level, parent_goal_id, team_id, created_by_id, target_value, current_value, status, deadline, created_at, updated_at)
            VALUES (${goal.id}, ${goal.title}, ${goal.description}, ${goal.level}, ${goal.parentGoalId}, ${goal.teamId}, ${goal.createdById}, ${goal.targetValue}, ${goal.currentValue}, ${goal.status}, ${goal.deadline}, ${goal.createdAt}, ${goal.updatedAt})
            ON CONFLICT (id) DO UPDATE SET
              title = EXCLUDED.title,
              description = EXCLUDED.description,
              current_value = EXCLUDED.current_value,
              status = EXCLUDED.status,
              updated_at = EXCLUDED.updated_at
          `;
          stats.goals.migrated++;
        } catch (e: any) {
          console.error(`      ❌ 目標 ${goal.id} の移行エラー: ${e.message}`);
          stats.goals.errors++;
        }
      }

      // Actions
      console.log('   ⚡ アクションを移行中...');
      for (const action of actions as ManusAction[]) {
        try {
          await tasseiClient`
            INSERT INTO actions (
              id, user_id, goal_id, title, content, action_status,
              assigned_by_id, assignment_note, ai_meaning, ai_why_important,
              ai_impact_score, ai_impact_reason, ai_difficulty, duration_minutes,
              difficulty, impact, contribution_value, approval_bonus, feedback_bonus,
              priority, importance, deadline, approval_status, approved_by_id,
              approved_at, approval_comment, rejection_reason, comprehensive_score,
              comprehensive_score_reason, praise_count, created_at, updated_at
            )
            VALUES (
              ${action.id}, ${action.userId}, ${action.goalId}, ${action.title}, ${action.content}, ${action.actionStatus},
              ${action.assignedById}, ${action.assignmentNote}, ${action.aiMeaning}, ${action.aiWhyImportant},
              ${action.aiImpactScore}, ${action.aiImpactReason}, ${action.aiDifficulty}, ${action.durationMinutes},
              ${action.difficulty}, ${action.impact}, ${action.contributionValue}, ${action.approvalBonus}, ${action.feedbackBonus},
              ${action.priority}, ${action.importance}, ${action.deadline}, ${action.approvalStatus}, ${action.approvedById},
              ${action.approvedAt}, ${action.approvalComment}, ${action.rejectionReason}, ${action.comprehensiveScore},
              ${action.comprehensiveScoreReason}, ${action.praiseCount}, ${action.createdAt}, ${action.updatedAt}
            )
            ON CONFLICT (id) DO UPDATE SET
              content = EXCLUDED.content,
              action_status = EXCLUDED.action_status,
              approval_status = EXCLUDED.approval_status,
              updated_at = EXCLUDED.updated_at
          `;
          stats.actions.migrated++;
        } catch (e: any) {
          console.error(`      ❌ アクション ${action.id} の移行エラー: ${e.message}`);
          stats.actions.errors++;
        }
      }

      // Feedbacks
      console.log('   💖 フィードバックを移行中...');
      for (const feedback of feedbacks as ManusFeedback[]) {
        try {
          await tasseiClient`
            INSERT INTO feedbacks (id, from_user_id, to_user_id, action_id, content, is_ai_generated, created_at)
            VALUES (${feedback.id}, ${feedback.fromUserId}, ${feedback.toUserId}, ${feedback.actionId}, ${feedback.content}, ${feedback.isAiGenerated}, ${feedback.createdAt})
            ON CONFLICT (id) DO UPDATE SET
              content = EXCLUDED.content
          `;
          stats.feedbacks.migrated++;
        } catch (e: any) {
          console.error(`      ❌ フィードバック ${feedback.id} の移行エラー: ${e.message}`);
          stats.feedbacks.errors++;
        }
      }

      // Notifications
      if (notifications.length > 0) {
        console.log('   🔔 通知を移行中...');
        for (const notif of notifications as ManusNotification[]) {
          try {
            await tasseiClient`
              INSERT INTO notifications (id, user_id, type, title, message, related_action_id, related_user_id, is_read, created_at)
              VALUES (${notif.id}, ${notif.userId}, ${notif.type}, ${notif.title}, ${notif.message}, ${notif.relatedActionId}, ${notif.relatedUserId}, ${notif.isRead}, ${notif.createdAt})
              ON CONFLICT (id) DO NOTHING
            `;
            stats.notifications.migrated++;
          } catch (e: any) {
            stats.notifications.errors++;
          }
        }
      }

      // Reactions
      if (reactions.length > 0) {
        console.log('   👏 リアクションを移行中...');
        for (const reaction of reactions as ManusReaction[]) {
          try {
            await tasseiClient`
              INSERT INTO reactions (id, action_id, user_id, emoji, created_at)
              VALUES (${reaction.id}, ${reaction.actionId}, ${reaction.userId}, ${reaction.emoji}, ${reaction.createdAt})
              ON CONFLICT (id) DO NOTHING
            `;
            stats.reactions.migrated++;
          } catch (e: any) {
            stats.reactions.errors++;
          }
        }
      }

      // シーケンスをリセット（IDの連番を最新に更新）
      console.log('\n🔧 シーケンスを更新中...');
      await tasseiClient`SELECT setval('users_id_seq', (SELECT MAX(id) FROM users))`;
      await tasseiClient`SELECT setval('teams_id_seq', (SELECT MAX(id) FROM teams))`;
      await tasseiClient`SELECT setval('goals_id_seq', (SELECT MAX(id) FROM goals))`;
      await tasseiClient`SELECT setval('actions_id_seq', (SELECT MAX(id) FROM actions))`;
      await tasseiClient`SELECT setval('feedbacks_id_seq', (SELECT MAX(id) FROM feedbacks))`;

      await tasseiClient.end();

      console.log('\n' + '='.repeat(60));
      console.log('✅ 移行完了！');
      console.log('='.repeat(60));
    }

    // 結果表示
    console.log('\n📊 移行結果:');
    console.log(`   👤 ユーザー: ${stats.users.migrated}/${stats.users.total} (エラー: ${stats.users.errors})`);
    console.log(`   🏢 チーム: ${stats.teams.migrated}/${stats.teams.total} (エラー: ${stats.teams.errors})`);
    console.log(`   🎯 目標: ${stats.goals.migrated}/${stats.goals.total} (エラー: ${stats.goals.errors})`);
    console.log(`   ⚡ アクション: ${stats.actions.migrated}/${stats.actions.total} (エラー: ${stats.actions.errors})`);
    console.log(`   💖 フィードバック: ${stats.feedbacks.migrated}/${stats.feedbacks.total} (エラー: ${stats.feedbacks.errors})`);
    console.log(`   🔔 通知: ${stats.notifications.migrated}/${stats.notifications.total} (エラー: ${stats.notifications.errors})`);
    console.log(`   👏 リアクション: ${stats.reactions.migrated}/${stats.reactions.total} (エラー: ${stats.reactions.errors})`);

  } catch (error) {
    console.error('\n❌ 移行エラー:', error);
  } finally {
    await manusConnection.end();
    console.log('\n📡 データベース接続を閉じました');
  }
}

// 実行
migrate().catch(console.error);
