import { pgTable, serial, text, timestamp, varchar, integer, pgEnum } from "drizzle-orm/pg-core";

// Enums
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
export const badgeCriteriaEnum = pgEnum("badge_criteria", [
  "total_points", "action_streak", "feedback_count", "feedback_received",
  "goal_completion", "high_impact", "team_player", "first_action", "weekly_top"
]);
export const badgeTierEnum = pgEnum("badge_tier", ["bronze", "silver", "gold", "platinum"]);
export const weeklyScopeEnum = pgEnum("weekly_scope", ["company", "team", "individual"]);
export const requestStatusEnum = pgEnum("request_status", ["pending", "accepted", "declined", "in_progress", "completed", "cancelled"]);
export const deadlineAlertTypeEnum = pgEnum("deadline_alert_type", ["3_days", "1_day", "12_hours", "3_hours", "1_hour", "30_minutes", "5_minutes"]);
export const managerNotificationTypeEnum = pgEnum("manager_notification_type", ["approaching", "overdue"]);
export const invitationStatusEnum = pgEnum("invitation_status", ["pending", "accepted", "expired"]);
export const reminderTypeEnum = pgEnum("reminder_type", ["daily", "weekly", "custom"]);

/**
 * Users table
 */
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
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  lastSignedIn: timestamp("last_signed_in").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Teams table
 */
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

export type Team = typeof teams.$inferSelect;
export type InsertTeam = typeof teams.$inferInsert;

/**
 * Goals table
 */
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

export type Goal = typeof goals.$inferSelect;
export type InsertGoal = typeof goals.$inferInsert;

/**
 * Goal Assignees table
 */
export const goalAssignees = pgTable("goal_assignees", {
  id: serial("id").primaryKey(),
  goalId: integer("goal_id").notNull(),
  userId: integer("user_id").notNull(),
  role: varchar("role", { length: 20 }).default("contributor").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/**
 * Actions table
 */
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

export type Action = typeof actions.$inferSelect;
export type InsertAction = typeof actions.$inferInsert;

/**
 * Feedbacks table
 */
export const feedbacks = pgTable("feedbacks", {
  id: serial("id").primaryKey(),
  fromUserId: integer("from_user_id").notNull(),
  toUserId: integer("to_user_id").notNull(),
  actionId: integer("action_id"),
  content: text("content").notNull(),
  isAiGenerated: yesNoEnum("is_ai_generated").default("no").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Feedback = typeof feedbacks.$inferSelect;
export type InsertFeedback = typeof feedbacks.$inferInsert;

/**
 * Reactions table
 */
export const reactions = pgTable("reactions", {
  id: serial("id").primaryKey(),
  actionId: integer("action_id").notNull(),
  userId: integer("user_id").notNull(),
  emoji: varchar("emoji", { length: 32 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Reaction = typeof reactions.$inferSelect;
export type InsertReaction = typeof reactions.$inferInsert;

/**
 * Notifications table
 */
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

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;

/**
 * Badges table
 */
export const badges = pgTable("badges", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description").notNull(),
  icon: varchar("icon", { length: 32 }).notNull(),
  criteriaType: badgeCriteriaEnum("criteria_type").notNull(),
  criteriaValue: integer("criteria_value").notNull(),
  tier: badgeTierEnum("tier").default("bronze").notNull(),
  isActive: yesNoEnum("is_active").default("yes").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Badge = typeof badges.$inferSelect;
export type InsertBadge = typeof badges.$inferInsert;

/**
 * User Badges table
 */
export const userBadges = pgTable("user_badges", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  badgeId: integer("badge_id").notNull(),
  earnedAt: timestamp("earned_at").defaultNow().notNull(),
  achievementDetails: text("achievement_details"),
});

export type UserBadge = typeof userBadges.$inferSelect;
export type InsertUserBadge = typeof userBadges.$inferInsert;

/**
 * Weekly Summaries table
 */
export const weeklySummaries = pgTable("weekly_summaries", {
  id: serial("id").primaryKey(),
  weekId: varchar("week_id", { length: 16 }).notNull(),
  scope: weeklyScopeEnum("scope").notNull(),
  teamId: integer("team_id"),
  userId: integer("user_id"),
  impactAnalysis: text("impact_analysis"),
  retrospective: text("retrospective"),
  nextWeekSuggestions: text("next_week_suggestions"),
  totalActions: integer("total_actions").default(0),
  totalImpactScore: integer("total_impact_score").default(0),
  avgImpactScore: integer("avg_impact_score").default(0),
  emailSentAt: timestamp("email_sent_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type WeeklySummary = typeof weeklySummaries.$inferSelect;
export type InsertWeeklySummary = typeof weeklySummaries.$inferInsert;

/**
 * Invitation Codes table
 */
export const invitationCodes = pgTable("invitation_codes", {
  id: serial("id").primaryKey(),
  code: varchar("code", { length: 32 }).notNull().unique(),
  teamId: integer("team_id"),
  createdById: integer("created_by_id").notNull(),
  maxUses: integer("max_uses").default(0),
  usedCount: integer("used_count").default(0),
  expiresAt: timestamp("expires_at"),
  isActive: yesNoEnum("is_active").default("yes").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type InvitationCode = typeof invitationCodes.$inferSelect;
export type InsertInvitationCode = typeof invitationCodes.$inferInsert;

/**
 * Push Subscriptions table
 */
export const pushSubscriptions = pgTable("push_subscriptions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  endpoint: text("endpoint").notNull(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  deviceInfo: varchar("device_info", { length: 255 }),
  userAgent: text("user_agent"),
  isActive: yesNoEnum("is_active").default("yes").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type PushSubscription = typeof pushSubscriptions.$inferSelect;
export type InsertPushSubscription = typeof pushSubscriptions.$inferInsert;

/**
 * Notification Settings table
 */
export const notificationSettings = pgTable("notification_settings", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  approvalNotification: yesNoEnum("approval_notification").default("yes").notNull(),
  feedbackNotification: yesNoEnum("feedback_notification").default("yes").notNull(),
  deadlineNotification: yesNoEnum("deadline_notification").default("yes").notNull(),
  mentionNotification: yesNoEnum("mention_notification").default("yes").notNull(),
  actionRequestNotification: yesNoEnum("action_request_notification").default("yes").notNull(),
  weeklySummaryNotification: yesNoEnum("weekly_summary_notification").default("yes").notNull(),
  badgeNotification: yesNoEnum("badge_notification").default("yes").notNull(),
  pushEnabled: yesNoEnum("push_enabled").default("no").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type NotificationSetting = typeof notificationSettings.$inferSelect;
export type InsertNotificationSetting = typeof notificationSettings.$inferInsert;
