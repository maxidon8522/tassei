import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, bigint } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * position: organizational hierarchy level
 * - ceo: C-level, can view all actions company-wide
 * - manager: team leads, can view team actions
 * - member: regular employees, can view own actions
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  position: mysqlEnum("position", ["ceo", "manager", "member"]).default("member").notNull(),
  teamId: int("teamId"),
  // Profile fields
  displayName: varchar("displayName", { length: 255 }), // 実名表示用
  avatarUrl: text("avatarUrl"), // プロフィール画像 URL
  department: varchar("department", { length: 255 }), // 部署名
  jobTitle: varchar("jobTitle", { length: 255 }), // 役職名
  bio: text("bio"), // 自己紹介
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Teams/Organizations table
 */
export const teams = mysqlTable("teams", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Team = typeof teams.$inferSelect;
export type InsertTeam = typeof teams.$inferInsert;

/**
 * Goals table - 3-level hierarchy (company/department/individual)
 * level: 1 = company (大目標), 2 = department (中目標), 3 = individual (小目標)
 */
export const goals = mysqlTable("goals", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  level: mysqlEnum("level", ["company", "department", "individual"]).notNull(),
  parentGoalId: int("parentGoalId"),
  teamId: int("teamId"),
  createdById: int("createdById").notNull(),
  targetValue: int("targetValue").default(100),
  currentValue: int("currentValue").default(0),
  status: mysqlEnum("status", ["active", "completed", "archived"]).default("active").notNull(),
  // Deadline for goal completion
  deadline: timestamp("deadline"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Goal = typeof goals.$inferSelect;
export type InsertGoal = typeof goals.$inferInsert;

/**
 * Actions table - daily work activities linked to goals
 * 
 * Point calculation:
 * - Base points by difficulty: easy=1, medium=3, hard=5, critical=10
 * - Time multiplier: 15min=1x, 30min=1.2x, 1h=1.5x, 2h=2x, 4h+=3x
 * - Impact bonus: low=0, medium=+2, high=+5, critical=+10
 * 
 * AI Impact Score (1-10):
 * - Evaluated by AI based on how much the action contributes to department/company goals
 * - 1-3: Low impact (routine tasks)
 * - 4-6: Medium impact (meaningful contribution)
 * - 7-9: High impact (significant business value)
 * - 10: Critical impact (game-changing)
 * 
 * Approval Status:
 * - pending: Waiting for manager/executive approval
 * - approved: Approved by manager/executive
 * - rejected: Rejected with feedback
 */
export const actions = mysqlTable("actions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  goalId: int("goalId"),
  // Title: 定量的な成果を含む一言要約
  title: varchar("title", { length: 255 }),
  // Content: 背景、行動内容、関係者、成果などの詳細
  content: text("content").notNull(),
  // Action lifecycle status
  // draft: 下書き, planned: 予定, in_progress: 進行中, completed: 達成申請中, approved: TASSEI, rejected: 却下
  actionStatus: mysqlEnum("actionStatus", ["draft", "planned", "in_progress", "completed", "approved", "rejected"]).default("planned").notNull(),
  // Assigned by (manager/executive who requested this action)
  assignedById: int("assignedById"),
  // Assignment note from manager
  assignmentNote: text("assignmentNote"),
  aiMeaning: text("aiMeaning"),
  aiWhyImportant: text("aiWhyImportant"),
  // AI Impact Score (1-10) - evaluated by AI after submission
  aiImpactScore: int("aiImpactScore").default(5),
  aiImpactReason: text("aiImpactReason"),
  // AI-evaluated difficulty (set by AI, not user)
  aiDifficulty: mysqlEnum("aiDifficulty", ["easy", "medium", "hard", "critical"]),
  // Time tracking (in minutes)
  durationMinutes: int("durationMinutes").default(30),
  // Legacy difficulty level (kept for backward compatibility, but no longer user-input)
  difficulty: mysqlEnum("difficulty", ["easy", "medium", "hard", "critical"]).default("medium").notNull(),
  // Legacy business impact level (kept for backward compatibility, but no longer user-input)
  impact: mysqlEnum("impact", ["low", "medium", "high", "critical"]).default("medium").notNull(),
  // Calculated contribution points (now based on AI evaluation)
  contributionValue: int("contributionValue").default(1),
  // Bonus points from approval
  approvalBonus: int("approvalBonus").default(0),
  // Bonus points from received feedback/praise
  feedbackBonus: int("feedbackBonus").default(0),
  // Priority level (user-selected)
  priority: mysqlEnum("priority", ["low", "medium", "high", "urgent"]).default("medium").notNull(),
  // Importance level (user-selected)
  importance: mysqlEnum("importance", ["low", "medium", "high", "critical"]).default("medium").notNull(),
  // Deadline for action completion
  deadline: timestamp("deadline"),
  // Approval workflow
  // none: 承認不要（自分のタスクとして管理）
  approvalStatus: mysqlEnum("approvalStatus", ["none", "pending", "approved", "rejected"]).default("pending").notNull(),
  approvedById: int("approvedById"),
  approvedAt: timestamp("approvedAt"),
  approvalComment: text("approvalComment"),
  // Rejection reason (for rejected actions)
  rejectionReason: text("rejectionReason"),
  // Comprehensive contribution score (1-10) - combines goal impact + manager feedback
  comprehensiveScore: int("comprehensiveScore"),
  comprehensiveScoreReason: text("comprehensiveScoreReason"),
  // Number of praises received for this action
  praiseCount: int("praiseCount").default(0),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Action = typeof actions.$inferSelect;
export type InsertAction = typeof actions.$inferInsert;

/**
 * Feedbacks table - praise and feedback from managers to employees
 */
export const feedbacks = mysqlTable("feedbacks", {
  id: int("id").autoincrement().primaryKey(),
  fromUserId: int("fromUserId").notNull(),
  toUserId: int("toUserId").notNull(),
  actionId: int("actionId"),
  content: text("content").notNull(),
  isAiGenerated: mysqlEnum("isAiGenerated", ["yes", "no"]).default("no").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Feedback = typeof feedbacks.$inferSelect;
export type InsertFeedback = typeof feedbacks.$inferInsert;

/**
 * Action suggestions for stagnant users
 */
export const actionSuggestions = mysqlTable("actionSuggestions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  goalId: int("goalId"),
  suggestion: text("suggestion").notNull(),
  aiReason: text("aiReason"),
  isCompleted: mysqlEnum("isCompleted", ["yes", "no"]).default("no").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ActionSuggestion = typeof actionSuggestions.$inferSelect;
export type InsertActionSuggestion = typeof actionSuggestions.$inferInsert;

/**
 * Invitation codes for team joining
 */
export const invitationCodes = mysqlTable("invitationCodes", {
  id: int("id").autoincrement().primaryKey(),
  code: varchar("code", { length: 32 }).notNull().unique(),
  teamId: int("teamId"),
  createdById: int("createdById").notNull(),
  maxUses: int("maxUses").default(0), // 0 = unlimited
  usedCount: int("usedCount").default(0),
  expiresAt: timestamp("expiresAt"),
  isActive: mysqlEnum("isActive", ["yes", "no"]).default("yes").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type InvitationCode = typeof invitationCodes.$inferSelect;
export type InsertInvitationCode = typeof invitationCodes.$inferInsert;

/**
 * Email invitations sent to users
 */
export const emailInvitations = mysqlTable("emailInvitations", {
  id: int("id").autoincrement().primaryKey(),
  email: varchar("email", { length: 320 }).notNull(),
  teamId: int("teamId"),
  invitedById: int("invitedById").notNull(),
  token: varchar("token", { length: 64 }).notNull().unique(),
  status: mysqlEnum("status", ["pending", "accepted", "expired"]).default("pending").notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
  acceptedAt: timestamp("acceptedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type EmailInvitation = typeof emailInvitations.$inferSelect;
export type InsertEmailInvitation = typeof emailInvitations.$inferInsert;

/**
 * Reactions on actions - quick emoji reactions
 */
export const reactions = mysqlTable("reactions", {
  id: int("id").autoincrement().primaryKey(),
  actionId: int("actionId").notNull(),
  userId: int("userId").notNull(),
  emoji: varchar("emoji", { length: 32 }).notNull(), // 👏, 🎉, 🔥, ❤️, 💪, ⭐
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Reaction = typeof reactions.$inferSelect;
export type InsertReaction = typeof reactions.$inferInsert;

/**
 * Notifications for users
 */
export const notifications = mysqlTable("notifications", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(), // recipient
  type: mysqlEnum("type", ["new_action", "reaction", "feedback", "mention", "system", "approval", "deadline", "collaborator"]).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  message: text("message").notNull(),
  relatedActionId: int("relatedActionId"),
  relatedUserId: int("relatedUserId"), // who triggered the notification
  isRead: mysqlEnum("isRead", ["yes", "no"]).default("no").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;

/**
 * Feedback replies - replies to praise/feedback
 */
export const feedbackReplies = mysqlTable("feedbackReplies", {
  id: int("id").autoincrement().primaryKey(),
  feedbackId: int("feedbackId").notNull(),
  userId: int("userId").notNull(), // who replied
  content: text("content").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type FeedbackReply = typeof feedbackReplies.$inferSelect;
export type InsertFeedbackReply = typeof feedbackReplies.$inferInsert;

/**
 * Feedback reactions - emoji reactions to praise/feedback
 */
export const feedbackReactions = mysqlTable("feedbackReactions", {
  id: int("id").autoincrement().primaryKey(),
  feedbackId: int("feedbackId").notNull(),
  userId: int("userId").notNull(),
  emoji: varchar("emoji", { length: 32 }).notNull(), // 🙏, ❤️, 😊, 👍, 🎉
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type FeedbackReaction = typeof feedbackReactions.$inferSelect;
export type InsertFeedbackReaction = typeof feedbackReactions.$inferInsert;

/**
 * Weekly summaries - AI-generated weekly reports
 */
export const weeklySummaries = mysqlTable("weeklySummaries", {
  id: int("id").autoincrement().primaryKey(),
  // Week identifier (e.g., "2024-W51")
  weekId: varchar("weekId", { length: 16 }).notNull(),
  // Scope: company-wide, team-specific, or individual
  scope: mysqlEnum("scope", ["company", "team", "individual"]).notNull(),
  // Related team or user (null for company scope)
  teamId: int("teamId"),
  userId: int("userId"),
  // AI-generated content
  impactAnalysis: text("impactAnalysis"), // How actions affected goals
  retrospective: text("retrospective"), // What went well, what didn't
  nextWeekSuggestions: text("nextWeekSuggestions"), // Recommended actions
  // Stats
  totalActions: int("totalActions").default(0),
  totalImpactScore: int("totalImpactScore").default(0),
  avgImpactScore: int("avgImpactScore").default(0), // Stored as integer (x10 for precision)
  // Email status
  emailSentAt: timestamp("emailSentAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type WeeklySummary = typeof weeklySummaries.$inferSelect;
export type InsertWeeklySummary = typeof weeklySummaries.$inferInsert;

/**
 * Badges - achievement badges for gamification
 */
export const badges = mysqlTable("badges", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description").notNull(),
  icon: varchar("icon", { length: 32 }).notNull(), // Emoji or icon name
  // Badge criteria type
  criteriaType: mysqlEnum("criteriaType", [
    "total_points",      // Total contribution points
    "action_streak",     // Consecutive days with actions
    "feedback_count",    // Number of feedbacks given
    "feedback_received", // Number of feedbacks received
    "goal_completion",   // Number of goals completed
    "high_impact",       // Number of high-impact actions (score >= 8)
    "team_player",       // Actions that help team goals
    "first_action",      // First action recorded
    "weekly_top",        // Top contributor of the week
  ]).notNull(),
  // Threshold value for earning the badge
  criteriaValue: int("criteriaValue").notNull(),
  // Badge tier (bronze, silver, gold, platinum)
  tier: mysqlEnum("tier", ["bronze", "silver", "gold", "platinum"]).default("bronze").notNull(),
  isActive: mysqlEnum("isActive", ["yes", "no"]).default("yes").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Badge = typeof badges.$inferSelect;
export type InsertBadge = typeof badges.$inferInsert;

/**
 * User badges - badges earned by users
 */
export const userBadges = mysqlTable("userBadges", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  badgeId: int("badgeId").notNull(),
  earnedAt: timestamp("earnedAt").defaultNow().notNull(),
  // Optional: specific achievement details
  achievementDetails: text("achievementDetails"),
});

export type UserBadge = typeof userBadges.$inferSelect;
export type InsertUserBadge = typeof userBadges.$inferInsert;


/**
 * Action mentions - users mentioned in actions for confirmation
 * Used for reporting/communication purposes (報連相)
 */
export const actionMentions = mysqlTable("actionMentions", {
  id: int("id").autoincrement().primaryKey(),
  actionId: int("actionId").notNull(),
  mentionedUserId: int("mentionedUserId").notNull(),
  // Whether the mentioned user has confirmed seeing the action
  isConfirmed: mysqlEnum("isConfirmed", ["yes", "no"]).default("no").notNull(),
  confirmedAt: timestamp("confirmedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ActionMention = typeof actionMentions.$inferSelect;
export type InsertActionMention = typeof actionMentions.$inferInsert;

/**
 * Action collaborators - users who collaborated on an action
 * Used to track team contributions
 */
export const actionCollaborators = mysqlTable("actionCollaborators", {
  id: int("id").autoincrement().primaryKey(),
  actionId: int("actionId").notNull(),
  userId: int("userId").notNull(),
  // Contribution percentage (optional, for splitting points)
  contributionPercent: int("contributionPercent").default(100),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ActionCollaborator = typeof actionCollaborators.$inferSelect;
export type InsertActionCollaborator = typeof actionCollaborators.$inferInsert;


/**
 * Approval history - tracks all approval/rejection events for actions
 * Even after resubmission, previous history is preserved for learning
 */
export const approvalHistory = mysqlTable("approvalHistory", {
  id: int("id").autoincrement().primaryKey(),
  actionId: int("actionId").notNull(),
  // The status at this point in time
  status: mysqlEnum("status", ["pending", "approved", "rejected"]).notNull(),
  // Who made this decision (null for initial pending state)
  reviewerId: int("reviewerId"),
  // Comment from reviewer
  comment: text("comment"),
  // Communication feedback for rejected actions
  // Specific suggestions to improve reporting/communication skills
  communicationFeedback: text("communicationFeedback"),
  // Snapshot of action content at this point (for comparison)
  actionTitleSnapshot: varchar("actionTitleSnapshot", { length: 255 }),
  actionContentSnapshot: text("actionContentSnapshot"),
  // Version number (increments with each resubmission)
  version: int("version").default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ApprovalHistory = typeof approvalHistory.$inferSelect;
export type InsertApprovalHistory = typeof approvalHistory.$inferInsert;


/**
 * Action requests - managers/executives can request actions from team members
 * Includes TO (assignee), mentions (watchers), and deadline
 */
export const actionRequests = mysqlTable("actionRequests", {
  id: int("id").autoincrement().primaryKey(),
  // Who created this request (manager/executive)
  requesterId: int("requesterId").notNull(),
  // Who should complete this action (assignee)
  assigneeId: int("assigneeId").notNull(),
  // Title of the requested action
  title: varchar("title", { length: 255 }).notNull(),
  // Detailed description of what needs to be done
  description: text("description"),
  // Goal this request relates to (optional)
  goalId: int("goalId"),
  // Deadline for completion
  deadline: timestamp("deadline"),
  // Priority level
  priority: mysqlEnum("priority", ["low", "medium", "high", "urgent"]).default("medium").notNull(),
  // Importance level
  importance: mysqlEnum("importance", ["low", "medium", "high", "critical"]).default("medium").notNull(),
  // Request status
  status: mysqlEnum("status", ["pending", "accepted", "declined", "in_progress", "completed", "cancelled"]).default("pending").notNull(),
  // Linked action ID (when assignee creates an action from this request)
  linkedActionId: int("linkedActionId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ActionRequest = typeof actionRequests.$inferSelect;
export type InsertActionRequest = typeof actionRequests.$inferInsert;

/**
 * Action request mentions - users who should be notified about this request
 * These are watchers/stakeholders who need to be aware of the action
 */
export const actionRequestMentions = mysqlTable("actionRequestMentions", {
  id: int("id").autoincrement().primaryKey(),
  requestId: int("requestId").notNull(),
  mentionedUserId: int("mentionedUserId").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ActionRequestMention = typeof actionRequestMentions.$inferSelect;
export type InsertActionRequestMention = typeof actionRequestMentions.$inferInsert;

/**
 * Deadline alerts - tracks which alerts have been sent for actions
 * Prevents duplicate alerts and tracks alert history
 */
export const deadlineAlerts = mysqlTable("deadlineAlerts", {
  id: int("id").autoincrement().primaryKey(),
  actionId: int("actionId").notNull(),
  // Alert type based on time before deadline
  alertType: mysqlEnum("alertType", ["3_days", "1_day", "12_hours", "3_hours", "1_hour", "30_minutes", "5_minutes"]).notNull(),
  // Whether this alert has been sent
  isSent: mysqlEnum("isSent", ["yes", "no"]).default("no").notNull(),
  sentAt: timestamp("sentAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type DeadlineAlert = typeof deadlineAlerts.$inferSelect;
export type InsertDeadlineAlert = typeof deadlineAlerts.$inferInsert;

/**
 * Manager deadline notifications - alerts sent to managers about overdue actions
 * Sent when team members have actions approaching or past deadline
 */
export const managerDeadlineNotifications = mysqlTable("managerDeadlineNotifications", {
  id: int("id").autoincrement().primaryKey(),
  // Manager/executive who received the notification
  managerId: int("managerId").notNull(),
  // The action that is overdue or approaching deadline
  actionId: int("actionId").notNull(),
  // The team member who owns the action
  memberId: int("memberId").notNull(),
  // Type of notification
  notificationType: mysqlEnum("notificationType", ["approaching", "overdue"]).notNull(),
  // Whether this notification has been read
  isRead: mysqlEnum("isRead", ["yes", "no"]).default("no").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ManagerDeadlineNotification = typeof managerDeadlineNotifications.$inferSelect;
export type InsertManagerDeadlineNotification = typeof managerDeadlineNotifications.$inferInsert;


/**
 * Notification settings - user preferences for different notification types
 */
export const notificationSettings = mysqlTable("notificationSettings", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  // Notification types
  approvalNotification: mysqlEnum("approvalNotification", ["yes", "no"]).default("yes").notNull(),
  feedbackNotification: mysqlEnum("feedbackNotification", ["yes", "no"]).default("yes").notNull(),
  deadlineNotification: mysqlEnum("deadlineNotification", ["yes", "no"]).default("yes").notNull(),
  mentionNotification: mysqlEnum("mentionNotification", ["yes", "no"]).default("yes").notNull(),
  actionRequestNotification: mysqlEnum("actionRequestNotification", ["yes", "no"]).default("yes").notNull(),
  weeklySummaryNotification: mysqlEnum("weeklySummaryNotification", ["yes", "no"]).default("yes").notNull(),
  badgeNotification: mysqlEnum("badgeNotification", ["yes", "no"]).default("yes").notNull(),
  // Push notification enabled
  pushEnabled: mysqlEnum("pushEnabled", ["yes", "no"]).default("no").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type NotificationSetting = typeof notificationSettings.$inferSelect;
export type InsertNotificationSetting = typeof notificationSettings.$inferInsert;

/**
 * Push subscriptions - stores web push notification subscriptions
 */
export const pushSubscriptions = mysqlTable("pushSubscriptions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  // Push subscription endpoint
  endpoint: text("endpoint").notNull(),
  // P256DH key for encryption
  p256dh: text("p256dh").notNull(),
  // Auth key for encryption
  auth: text("auth").notNull(),
  // Device info for identification
  deviceInfo: varchar("deviceInfo", { length: 255 }),
  // User agent for device type detection
  userAgent: text("userAgent"),
  // Whether this subscription is active
  isActive: mysqlEnum("isActive", ["yes", "no"]).default("yes").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type PushSubscription = typeof pushSubscriptions.$inferSelect;
export type InsertPushSubscription = typeof pushSubscriptions.$inferInsert;


/**
 * Action reminders - scheduled reminders for users to record actions
 * Users can set daily/weekly reminders to encourage consistent action recording
 */
export const actionReminders = mysqlTable("actionReminders", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  // Reminder type
  type: mysqlEnum("type", ["daily", "weekly", "custom"]).default("daily").notNull(),
  // Time of day to send reminder (HH:MM format)
  reminderTime: varchar("reminderTime", { length: 5 }).notNull(),
  // Days of week for weekly reminders (comma-separated: "1,2,3,4,5" for weekdays)
  daysOfWeek: varchar("daysOfWeek", { length: 20 }),
  // Whether reminder is active
  isActive: mysqlEnum("isActive", ["yes", "no"]).default("yes").notNull(),
  // Custom message for the reminder
  customMessage: text("customMessage"),
  // Last time reminder was sent
  lastSentAt: timestamp("lastSentAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ActionReminder = typeof actionReminders.$inferSelect;
export type InsertActionReminder = typeof actionReminders.$inferInsert;
