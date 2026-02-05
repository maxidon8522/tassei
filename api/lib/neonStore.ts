/**
 * Neon PostgreSQL + Drizzle ストア
 * DBがあればDB使用、なければインメモリ（開発/フォールバック用）
 */

import { eq, desc, and, gte, lte, sql } from "drizzle-orm";
import { db, schema } from "./db.js";
import { manusData } from "./manusData.js";

// Types re-export
export type User = typeof schema.users.$inferSelect;
export type Team = typeof schema.teams.$inferSelect;
export type Goal = typeof schema.goals.$inferSelect;
export type Action = typeof schema.actions.$inferSelect;
export type Feedback = typeof schema.feedbacks.$inferSelect;
export type Notification = typeof schema.notifications.$inferSelect;
export type Reaction = typeof schema.reactions.$inferSelect;

// Helper: parse date
function parseDate(value: string | Date | null | undefined): Date {
  if (!value) return new Date();
  if (value instanceof Date) return value;
  return new Date(value);
}

// Initial data loader for fallback
function loadInitialData() {
  const raw = manusData as any;
  return {
    users: raw.users || [],
    teams: raw.teams || [],
    goals: raw.goals || [],
    actions: raw.actions || [],
    feedbacks: raw.feedbacks || [],
    notifications: raw.notifications || [],
    reactions: raw.reactions || [],
  };
}

class NeonStore {
  private initialData = loadInitialData();
  private inMemoryMode = !db;

  constructor() {
    if (this.inMemoryMode) {
      console.log('[NeonStore] Running in-memory mode (no DATABASE_URL)');
    } else {
      console.log('[NeonStore] Connected to Neon PostgreSQL');
    }
  }

  // ============================================
  // Users (read-only from initial data or DB)
  // ============================================
  get users(): User[] {
    return this.initialData.users;
  }

  getUserById(id: number): User | undefined {
    return this.initialData.users.find((u: any) => u.id === id);
  }

  async getUserByIdAsync(id: number): Promise<User | null> {
    if (!db) return this.getUserById(id) || null;
    const result = await db.select().from(schema.users).where(eq(schema.users.id, id)).limit(1);
    return result[0] || null;
  }

  getUserByOpenId(openId: string): User | undefined {
    return this.initialData.users.find((u: any) => u.openId === openId);
  }

  getAllUsers(): User[] {
    return this.initialData.users;
  }

  async getAllUsersAsync(): Promise<User[]> {
    if (!db) return this.getAllUsers();
    return db.select().from(schema.users);
  }

  updateUserTeam(userId: number, teamId: number | null): boolean {
    const user = this.initialData.users.find((u: any) => u.id === userId);
    if (!user) return false;
    user.teamId = teamId;
    return true;
  }

  async updateUserAsync(userId: number, data: Partial<Omit<User, 'id'>>): Promise<User | null> {
    if (!db) {
      const user = this.initialData.users.find((u: any) => u.id === userId);
      if (!user) return null;
      Object.assign(user, data);
      return user;
    }
    const result = await db.update(schema.users)
      .set(data)
      .where(eq(schema.users.id, userId))
      .returning();
    return result[0] || null;
  }

  // ============================================
  // Teams
  // ============================================
  get teams(): Team[] {
    return this.initialData.teams;
  }

  getTeams(): Team[] {
    return this.initialData.teams;
  }

  async getTeamsAsync(): Promise<Team[]> {
    if (!db) return this.getTeams();
    return db.select().from(schema.teams);
  }

  getTeamById(id: number): Team | undefined {
    return this.initialData.teams.find((t: any) => t.id === id);
  }

  createTeam(data: { name: string; description: string | null }): Team {
    const team = {
      id: Math.max(0, ...this.initialData.teams.map((t: any) => t.id)) + 1,
      name: data.name,
      description: data.description,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as Team;
    this.initialData.teams.push(team);
    return team;
  }

  updateTeam(id: number, data: { name?: string; description?: string }): Team | null {
    const index = this.initialData.teams.findIndex((t: any) => t.id === id);
    if (index === -1) return null;
    this.initialData.teams[index] = { ...this.initialData.teams[index], ...data, updatedAt: new Date() };
    return this.initialData.teams[index];
  }

  deleteTeam(id: number): boolean {
    const index = this.initialData.teams.findIndex((t: any) => t.id === id);
    if (index === -1) return false;
    this.initialData.teams.splice(index, 1);
    return true;
  }

  // ============================================
  // Goals
  // ============================================
  getGoals(): Goal[] {
    return this.initialData.goals.filter((g: any) => g.status !== "archived");
  }

  async getGoalsAsync(): Promise<Goal[]> {
    if (!db) return this.getGoals();
    return db.select().from(schema.goals).where(sql`${schema.goals.status} != 'archived'`);
  }

  getGoalById(id: number): Goal | undefined {
    return this.initialData.goals.find((g: any) => g.id === id);
  }

  async getGoalByIdAsync(id: number): Promise<Goal | null> {
    if (!db) return this.getGoalById(id) || null;
    const result = await db.select().from(schema.goals).where(eq(schema.goals.id, id)).limit(1);
    return result[0] || null;
  }

  createGoal(data: Omit<Goal, "id" | "createdAt" | "updatedAt">): Goal {
    const goal = {
      ...data,
      id: Math.max(0, ...this.initialData.goals.map((g: any) => g.id)) + 1,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as Goal;
    this.initialData.goals.push(goal);
    return goal;
  }

  async createGoalAsync(data: typeof schema.goals.$inferInsert): Promise<Goal> {
    if (!db) return this.createGoal(data as any);
    const result = await db.insert(schema.goals).values(data).returning();
    return result[0];
  }

  updateGoal(id: number, data: Partial<Goal>): Goal | null {
    const index = this.initialData.goals.findIndex((g: any) => g.id === id);
    if (index === -1) return null;
    this.initialData.goals[index] = { ...this.initialData.goals[index], ...data, updatedAt: new Date() };
    return this.initialData.goals[index];
  }

  async updateGoalAsync(id: number, data: Partial<typeof schema.goals.$inferInsert>): Promise<Goal | null> {
    if (!db) return this.updateGoal(id, data as any);
    const result = await db.update(schema.goals).set({ ...data, updatedAt: new Date() }).where(eq(schema.goals.id, id)).returning();
    return result[0] || null;
  }

  deleteGoal(id: number): boolean {
    const index = this.initialData.goals.findIndex((g: any) => g.id === id);
    if (index === -1) return false;
    this.initialData.goals.splice(index, 1);
    return true;
  }

  async deleteGoalAsync(id: number): Promise<boolean> {
    if (!db) return this.deleteGoal(id);
    const result = await db.delete(schema.goals).where(eq(schema.goals.id, id)).returning();
    return result.length > 0;
  }

  // ============================================
  // Actions
  // ============================================
  get actions(): Action[] {
    return this.initialData.actions;
  }

  getActions(options?: { userId?: number; limit?: number }): Action[] {
    let result = this.initialData.actions;
    if (options?.userId) result = result.filter((a: any) => a.userId === options.userId);
    if (options?.limit) result = result.slice(0, options.limit);
    return result;
  }

  async getActionsAsync(options?: { userId?: number; limit?: number }): Promise<Action[]> {
    if (!db) return this.getActions(options);
    
    let query = db.select().from(schema.actions).orderBy(desc(schema.actions.createdAt));
    
    if (options?.userId) {
      query = query.where(eq(schema.actions.userId, options.userId)) as any;
    }
    if (options?.limit) {
      query = query.limit(options.limit) as any;
    }
    
    return query;
  }

  getActionById(id: number): Action | undefined {
    return this.initialData.actions.find((a: any) => a.id === id);
  }

  async getActionByIdAsync(id: number): Promise<Action | null> {
    if (!db) return this.getActionById(id) || null;
    const result = await db.select().from(schema.actions).where(eq(schema.actions.id, id)).limit(1);
    return result[0] || null;
  }

  getActionsByUserId(userId: number): Action[] {
    return this.initialData.actions.filter((a: any) => a.userId === userId);
  }

  getPendingActions(): Action[] {
    return this.initialData.actions.filter((a: any) => a.approvalStatus === "pending" && a.actionStatus === "completed");
  }

  async getPendingActionsAsync(): Promise<Action[]> {
    if (!db) return this.getPendingActions();
    return db.select().from(schema.actions)
      .where(and(
        eq(schema.actions.approvalStatus, "pending"),
        eq(schema.actions.actionStatus, "completed")
      ));
  }

  createAction(data: Omit<Action, "id" | "createdAt" | "updatedAt">): Action {
    const action = {
      ...data,
      id: Math.max(0, ...this.initialData.actions.map((a: any) => a.id)) + 1,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as Action;
    this.initialData.actions.push(action);
    return action;
  }

  async createActionAsync(data: typeof schema.actions.$inferInsert): Promise<Action> {
    if (!db) return this.createAction(data as any);
    const result = await db.insert(schema.actions).values(data).returning();
    return result[0];
  }

  updateAction(id: number, data: Partial<Action>): Action | null {
    const index = this.initialData.actions.findIndex((a: any) => a.id === id);
    if (index === -1) return null;
    this.initialData.actions[index] = { ...this.initialData.actions[index], ...data, updatedAt: new Date() };
    return this.initialData.actions[index];
  }

  async updateActionAsync(id: number, data: Partial<typeof schema.actions.$inferInsert>): Promise<Action | null> {
    if (!db) return this.updateAction(id, data as any);
    const result = await db.update(schema.actions).set({ ...data, updatedAt: new Date() }).where(eq(schema.actions.id, id)).returning();
    return result[0] || null;
  }

  deleteAction(id: number): boolean {
    const index = this.initialData.actions.findIndex((a: any) => a.id === id);
    if (index === -1) return false;
    this.initialData.actions.splice(index, 1);
    return true;
  }

  async deleteActionAsync(id: number): Promise<boolean> {
    if (!db) return this.deleteAction(id);
    const result = await db.delete(schema.actions).where(eq(schema.actions.id, id)).returning();
    return result.length > 0;
  }

  // ============================================
  // Feedbacks
  // ============================================
  get feedbacks(): Feedback[] {
    return this.initialData.feedbacks;
  }

  getFeedbacks(): Feedback[] {
    return this.initialData.feedbacks;
  }

  async getFeedbacksAsync(): Promise<Feedback[]> {
    if (!db) return this.getFeedbacks();
    return db.select().from(schema.feedbacks).orderBy(desc(schema.feedbacks.createdAt));
  }

  getFeedbacksForUser(userId: number): Feedback[] {
    return this.initialData.feedbacks.filter((f: any) => f.toUserId === userId);
  }

  async getFeedbacksForUserAsync(userId: number): Promise<Feedback[]> {
    if (!db) return this.getFeedbacksForUser(userId);
    return db.select().from(schema.feedbacks).where(eq(schema.feedbacks.toUserId, userId)).orderBy(desc(schema.feedbacks.createdAt));
  }

  getFeedbacksFromUser(userId: number): Feedback[] {
    return this.initialData.feedbacks.filter((f: any) => f.fromUserId === userId);
  }

  async getFeedbacksFromUserAsync(userId: number): Promise<Feedback[]> {
    if (!db) return this.getFeedbacksFromUser(userId);
    return db.select().from(schema.feedbacks).where(eq(schema.feedbacks.fromUserId, userId)).orderBy(desc(schema.feedbacks.createdAt));
  }

  getFeedbackById(id: number): Feedback | undefined {
    return this.initialData.feedbacks.find((f: any) => f.id === id);
  }

  getFeedbacksByAction(actionId: number): Feedback[] {
    return this.initialData.feedbacks.filter((f: any) => f.actionId === actionId);
  }

  createFeedback(data: Omit<Feedback, "id" | "createdAt">): Feedback {
    const feedback = {
      ...data,
      id: Math.max(0, ...this.initialData.feedbacks.map((f: any) => f.id)) + 1,
      createdAt: new Date(),
    } as Feedback;
    this.initialData.feedbacks.push(feedback);
    return feedback;
  }

  async createFeedbackAsync(data: typeof schema.feedbacks.$inferInsert): Promise<Feedback> {
    if (!db) return this.createFeedback(data as any);
    const result = await db.insert(schema.feedbacks).values(data).returning();
    return result[0];
  }

  // ============================================
  // Notifications
  // ============================================
  getNotificationsForUser(userId: number): Notification[] {
    return this.initialData.notifications
      .filter((n: any) => n.userId === userId)
      .sort((a: any, b: any) => parseDate(b.createdAt).getTime() - parseDate(a.createdAt).getTime());
  }

  async getNotificationsForUserAsync(userId: number): Promise<Notification[]> {
    if (!db) return this.getNotificationsForUser(userId);
    return db.select().from(schema.notifications)
      .where(eq(schema.notifications.userId, userId))
      .orderBy(desc(schema.notifications.createdAt));
  }

  createNotification(data: Omit<Notification, "id" | "createdAt">): Notification {
    const notification = {
      ...data,
      id: Math.max(0, ...this.initialData.notifications.map((n: any) => n.id)) + 1,
      createdAt: new Date(),
    } as Notification;
    this.initialData.notifications.push(notification);
    return notification;
  }

  async createNotificationAsync(data: typeof schema.notifications.$inferInsert): Promise<Notification> {
    if (!db) return this.createNotification(data as any);
    const result = await db.insert(schema.notifications).values(data).returning();
    return result[0];
  }

  markNotificationAsRead(id: number): boolean {
    const n = this.initialData.notifications.find((x: any) => x.id === id);
    if (!n) return false;
    n.isRead = true;
    return true;
  }

  markAsRead(id: number): boolean {
    return this.markNotificationAsRead(id);
  }

  async markAsReadAsync(id: number): Promise<boolean> {
    if (!db) return this.markAsRead(id);
    const result = await db.update(schema.notifications)
      .set({ isRead: "yes" })
      .where(eq(schema.notifications.id, id))
      .returning();
    return result.length > 0;
  }

  markAllNotificationsAsRead(userId: number): number {
    let count = 0;
    for (const n of this.initialData.notifications) {
      if ((n as any).userId === userId && !(n as any).isRead) {
        (n as any).isRead = true;
        count++;
      }
    }
    return count;
  }

  getUnreadCount(userId: number): number {
    return this.initialData.notifications.filter((n: any) => n.userId === userId && !n.isRead).length;
  }

  async getUnreadCountAsync(userId: number): Promise<number> {
    if (!db) return this.getUnreadCount(userId);
    const result = await db.select({ count: sql<number>`count(*)` })
      .from(schema.notifications)
      .where(and(eq(schema.notifications.userId, userId), eq(schema.notifications.isRead, "no")));
    return Number(result[0]?.count || 0);
  }

  // ============================================
  // Reactions
  // ============================================
  getReactionsForAction(actionId: number): Reaction[] {
    return this.initialData.reactions.filter((r: any) => r.actionId === actionId);
  }

  async getReactionsForActionAsync(actionId: number): Promise<Reaction[]> {
    if (!db) return this.getReactionsForAction(actionId);
    return db.select().from(schema.reactions).where(eq(schema.reactions.actionId, actionId));
  }

  addReaction(data: Omit<Reaction, "id" | "createdAt">): Reaction {
    const reaction = {
      ...data,
      id: Math.max(0, ...this.initialData.reactions.map((r: any) => r.id)) + 1,
      createdAt: new Date(),
    } as Reaction;
    this.initialData.reactions.push(reaction);
    return reaction;
  }

  async addReactionAsync(data: typeof schema.reactions.$inferInsert): Promise<Reaction> {
    if (!db) return this.addReaction(data as any);
    const result = await db.insert(schema.reactions).values(data).returning();
    return result[0];
  }

  removeReaction(actionId: number, userId: number, emoji: string): boolean {
    const index = this.initialData.reactions.findIndex((r: any) => 
      r.actionId === actionId && r.userId === userId && r.emoji === emoji
    );
    if (index === -1) return false;
    this.initialData.reactions.splice(index, 1);
    return true;
  }

  async removeReactionAsync(actionId: number, userId: number, emoji: string): Promise<boolean> {
    if (!db) return this.removeReaction(actionId, userId, emoji);
    const result = await db.delete(schema.reactions)
      .where(and(
        eq(schema.reactions.actionId, actionId),
        eq(schema.reactions.userId, userId),
        eq(schema.reactions.emoji, emoji)
      ))
      .returning();
    return result.length > 0;
  }

  // ============================================
  // Feedback Replies
  // ============================================
  async createFeedbackReplyAsync(data: { feedbackId: number; userId: number; content: string }): Promise<any> {
    if (!db) {
      // Fallback to in-memory
      return { id: Date.now(), ...data, createdAt: new Date() };
    }
    const result = await db.insert(schema.feedbackReplies).values({
      feedbackId: data.feedbackId,
      userId: data.userId,
      content: data.content,
    }).returning();
    return result[0];
  }

  async getFeedbackRepliesAsync(feedbackId: number): Promise<any[]> {
    if (!db) return [];
    return db.select().from(schema.feedbackReplies).where(eq(schema.feedbackReplies.feedbackId, feedbackId));
  }

  // ============================================
  // Action Mentions
  // ============================================
  async addActionMentionAsync(actionId: number, userId: number): Promise<any> {
    if (!db) {
      return { id: Date.now(), actionId, userId, createdAt: new Date() };
    }
    const result = await db.insert(schema.actionMentions).values({
      actionId,
      userId,
    }).returning();
    return result[0];
  }

  async getActionMentionsAsync(actionId: number): Promise<any[]> {
    if (!db) return [];
    return db.select().from(schema.actionMentions).where(eq(schema.actionMentions.actionId, actionId));
  }

  async getMentionedActionsForUserAsync(userId: number): Promise<any[]> {
    if (!db) return [];
    const mentions = await db.select().from(schema.actionMentions).where(eq(schema.actionMentions.userId, userId));
    const actionIds = mentions.map(m => m.actionId);
    if (actionIds.length === 0) return [];
    return db.select().from(schema.actions).where(sql`${schema.actions.id} IN (${sql.join(actionIds, sql`, `)})`);
  }

  // ============================================
  // Action Collaborators
  // ============================================
  async addActionCollaboratorAsync(actionId: number, userId: number, role: string = "collaborator"): Promise<any> {
    if (!db) {
      return { id: Date.now(), actionId, userId, role, createdAt: new Date() };
    }
    const result = await db.insert(schema.actionCollaborators).values({
      actionId,
      userId,
      role,
    }).returning();
    return result[0];
  }

  async getActionCollaboratorsAsync(actionId: number): Promise<any[]> {
    if (!db) return [];
    return db.select().from(schema.actionCollaborators).where(eq(schema.actionCollaborators.actionId, actionId));
  }

  async getCollaboratedActionsForUserAsync(userId: number): Promise<any[]> {
    if (!db) return [];
    const collaborations = await db.select().from(schema.actionCollaborators).where(eq(schema.actionCollaborators.userId, userId));
    const actionIds = collaborations.map(c => c.actionId);
    if (actionIds.length === 0) return [];
    return db.select().from(schema.actions).where(sql`${schema.actions.id} IN (${sql.join(actionIds, sql`, `)})`);
  }

  async removeActionCollaboratorAsync(actionId: number, userId: number): Promise<boolean> {
    if (!db) return false;
    const result = await db.delete(schema.actionCollaborators)
      .where(and(
        eq(schema.actionCollaborators.actionId, actionId),
        eq(schema.actionCollaborators.userId, userId)
      ))
      .returning();
    return result.length > 0;
  }

  // ============================================
  // Utility: Check if DB is available
  // ============================================
  get isDbAvailable(): boolean {
    return !!db;
  }
}

export const mockStore = new NeonStore();
