/**
 * Vercel Serverless用 Neon PostgreSQL接続
 * スキーマをインラインで定義してインポートエラーを回避
 */
import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import { pgTable, serial, text, timestamp, varchar, integer, pgEnum } from "drizzle-orm/pg-core";

// ============================================
// Enums
// ============================================
export const roleEnum = pgEnum("role", ["user", "admin"]);
export const positionEnum = pgEnum("position", ["ceo", "manager", "member"]);
export const goalLevelEnum = pgEnum("goal_level", ["company", "department", "individual"]);
export const goalStatusEnum = pgEnum("goal_status", ["active", "completed", "archived"]);
export const actionStatusEnum = pgEnum("action_status", ["draft", "planned", "in_progress", "completed", "approved", "rejected"]);
export const difficultyEnum = pgEnum("difficulty", ["easy", "medium", "hard", "critical"]);
export const impactEnum = pgEnum("impact", ["low", "medium", "high", "critical"]);
export const priorityEnum = pgEnum("priority", ["low", "medium", "high", "urgent"]);
export const importanceEnum = pgEnum("importance", ["low", "medium", "high", "critical"]);
export const approvalStatusEnum = pgEnum("approval_status", ["none", "pending", "approved", "rejected"]);
export const yesNoEnum = pgEnum("yes_no", ["yes", "no"]);
export const notificationTypeEnum = pgEnum("notification_type", ["new_action", "reaction", "feedback", "mention", "system", "approval", "deadline", "collaborator"]);

// ============================================
// Tables
// ============================================
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  openId: varchar("open_id", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("login_method", { length: 64 }),
  role: roleEnum("role").default("user").notNull(),
  position: positionEnum("position").default("member").notNull(),
  teamId: integer("team_id"),
  displayName: varchar("display_name", { length: 255 }),
  avatarUrl: text("avatar_url"),
  department: varchar("department", { length: 255 }),
  jobTitle: varchar("job_title", { length: 255 }),
  bio: text("bio"),
  slackUserId: varchar("slack_user_id", { length: 32 }),  // Slack連携用: U1234567890 形式
  slackUsername: varchar("slack_username", { length: 100 }),  // Slackメンション時の表示名: @Yu Shibasaki
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  lastSignedIn: timestamp("last_signed_in").defaultNow().notNull(),
});

export const teams = pgTable("teams", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  parentTeamId: integer("parent_team_id"),
  managerId: integer("manager_id"),
  color: varchar("color", { length: 7 }),
  icon: varchar("icon", { length: 32 }),
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const goals = pgTable("goals", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  level: goalLevelEnum("level").notNull(),
  parentGoalId: integer("parent_goal_id"),
  teamId: integer("team_id"),
  createdById: integer("created_by_id").notNull(),
  targetValue: integer("target_value").default(100),
  currentValue: integer("current_value").default(0),
  status: goalStatusEnum("status").default("active").notNull(),
  deadline: timestamp("deadline"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const actions = pgTable("actions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  goalId: integer("goal_id"),
  title: varchar("title", { length: 255 }),
  content: text("content").notNull(),
  actionStatus: actionStatusEnum("action_status").default("planned").notNull(),
  assignedById: integer("assigned_by_id"),
  assignmentNote: text("assignment_note"),
  aiMeaning: text("ai_meaning"),
  aiWhyImportant: text("ai_why_important"),
  aiImpactScore: integer("ai_impact_score").default(5),
  aiImpactReason: text("ai_impact_reason"),
  aiDifficulty: difficultyEnum("ai_difficulty"),
  durationMinutes: integer("duration_minutes").default(30),
  difficulty: difficultyEnum("difficulty").default("medium").notNull(),
  impact: impactEnum("impact").default("medium").notNull(),
  contributionValue: integer("contribution_value").default(1),
  approvalBonus: integer("approval_bonus").default(0),
  feedbackBonus: integer("feedback_bonus").default(0),
  priority: priorityEnum("priority").default("medium").notNull(),
  importance: importanceEnum("importance").default("medium").notNull(),
  deadline: timestamp("deadline"),
  approvalStatus: approvalStatusEnum("approval_status").default("pending").notNull(),
  approvalRequestedToId: integer("approval_requested_to_id"),  // 承認依頼先のユーザーID（この人のみ承認可能）
  approvedById: integer("approved_by_id"),
  approvedAt: timestamp("approved_at"),
  approvalComment: text("approval_comment"),
  rejectionReason: text("rejection_reason"),
  comprehensiveScore: integer("comprehensive_score"),
  comprehensiveScoreReason: text("comprehensive_score_reason"),
  praiseCount: integer("praise_count").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const feedbacks = pgTable("feedbacks", {
  id: serial("id").primaryKey(),
  fromUserId: integer("from_user_id").notNull(),
  toUserId: integer("to_user_id").notNull(),
  actionId: integer("action_id"),
  content: text("content").notNull(),
  isAiGenerated: yesNoEnum("is_ai_generated").default("no").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const reactions = pgTable("reactions", {
  id: serial("id").primaryKey(),
  actionId: integer("action_id").notNull(),
  userId: integer("user_id").notNull(),
  emoji: varchar("emoji", { length: 32 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  type: notificationTypeEnum("type").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  message: text("message").notNull(),
  relatedActionId: integer("related_action_id"),
  relatedUserId: integer("related_user_id"),
  isRead: yesNoEnum("is_read").default("no").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const feedbackReplies = pgTable("feedback_replies", {
  id: serial("id").primaryKey(),
  feedbackId: integer("feedback_id").notNull(),
  userId: integer("user_id").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const actionMentions = pgTable("action_mentions", {
  id: serial("id").primaryKey(),
  actionId: integer("action_id").notNull(),
  userId: integer("user_id").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const actionCollaborators = pgTable("action_collaborators", {
  id: serial("id").primaryKey(),
  actionId: integer("action_id").notNull(),
  userId: integer("user_id").notNull(),
  role: varchar("role", { length: 50 }).default("collaborator"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ============================================
// Schema object for Drizzle
// ============================================
export const schema = {
  users,
  teams,
  goals,
  actions,
  feedbacks,
  reactions,
  notifications,
  feedbackReplies,
  actionMentions,
  actionCollaborators,
};

// ============================================
// Database connection
// ============================================
function createDb() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.warn('[DB] DATABASE_URL not set, database features will be unavailable');
    return null;
  }
  try {
    const pool = new Pool({ connectionString: url });
    return drizzle(pool, { schema });
  } catch (e) {
    console.error('[DB] Failed to create connection:', e);
    return null;
  }
}

export const db = createDb();
export type DbType = NonNullable<typeof db>;

// ============================================
// Types
// ============================================
export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type Team = typeof teams.$inferSelect;
export type InsertTeam = typeof teams.$inferInsert;
export type Goal = typeof goals.$inferSelect;
export type InsertGoal = typeof goals.$inferInsert;
export type Action = typeof actions.$inferSelect;
export type InsertAction = typeof actions.$inferInsert;
export type Feedback = typeof feedbacks.$inferSelect;
export type InsertFeedback = typeof feedbacks.$inferInsert;
export type Reaction = typeof reactions.$inferSelect;
export type InsertReaction = typeof reactions.$inferInsert;
export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;
