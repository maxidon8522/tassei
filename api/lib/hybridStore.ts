/**
 * インメモリ + Redis永続化ハイブリッドストア
 * Vercelサーバーレス環境対応
 * - Redisがある場合: 永続化
 * - Redisがない場合: インメモリ（開発用）
 */

import { Redis } from '@upstash/redis';
import { manusData } from './manusData.js';

// Types
export type Goal = {
  id: number;
  title: string;
  description: string | null;
  level: "company" | "department" | "individual";
  parentGoalId: number | null;
  teamId: number | null;
  createdById: number;
  targetValue: number;
  currentValue: number;
  status: "active" | "completed" | "archived";
  deadline: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export type Action = {
  id: number;
  userId: number;
  goalId: number | null;
  title: string | null;
  content: string;
  actionStatus: "draft" | "planned" | "in_progress" | "completed" | "approved" | "rejected";
  assignedById: number | null;
  assignmentNote: string | null;
  aiMeaning: string | null;
  aiWhyImportant: string | null;
  aiImpactScore: number;
  aiImpactReason: string | null;
  aiDifficulty: "easy" | "medium" | "hard" | "critical" | null;
  durationMinutes: number;
  difficulty: "easy" | "medium" | "hard" | "critical";
  impact: "low" | "medium" | "high" | "critical";
  contributionValue: number;
  approvalBonus: number;
  feedbackBonus: number;
  priority: "low" | "medium" | "high" | "urgent";
  importance: "low" | "medium" | "high" | "critical";
  deadline: Date | null;
  approvalStatus: "none" | "pending" | "approved" | "rejected";
  approvedById: number | null;
  approvedAt: Date | null;
  approvalComment: string | null;
  rejectionReason: string | null;
  comprehensiveScore: number | null;
  comprehensiveScoreReason: string | null;
  praiseCount: number;
  createdAt: Date;
  updatedAt: Date;
};

export type Feedback = {
  id: number;
  fromUserId: number;
  toUserId: number;
  actionId: number | null;
  content: string;
  isAiGenerated: "yes" | "no";
  createdAt: Date;
};

export type Team = {
  id: number;
  name: string;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type User = {
  id: number;
  openId: string;
  name: string | null;
  email: string | null;
  loginMethod: string | null;
  role: "user" | "admin";
  position: "ceo" | "manager" | "member";
  teamId: number | null;
  displayName: string | null;
  avatarUrl: string | null;
  department: string | null;
  jobTitle: string | null;
  bio: string | null;
  createdAt: Date;
  updatedAt: Date;
  lastSignedIn: Date;
};

export type Notification = {
  id: number;
  userId: number;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: Date;
};

export type Reaction = {
  id: number;
  actionId: number;
  userId: number;
  emoji: string;
  createdAt: Date;
};

// Redis client (lazy init)
let redisClient: Redis | null = null;

function getRedis(): Redis | null {
  if (redisClient) return redisClient;
  
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  
  if (url && token) {
    redisClient = new Redis({ url, token });
    console.log('[HybridStore] Redis client initialized');
    return redisClient;
  }
  
  console.log('[HybridStore] No Redis credentials, using in-memory only');
  return null;
}

const REDIS_KEYS = {
  goals: 'tassei:v2:goals',
  actions: 'tassei:v2:actions',
  feedbacks: 'tassei:v2:feedbacks',
  notifications: 'tassei:v2:notifications',
  reactions: 'tassei:v2:reactions',
  counters: 'tassei:v2:counters',
};

// Parsers
function parseDate(value: string | Date | null | undefined): Date {
  if (!value) return new Date();
  if (value instanceof Date) return value;
  return new Date(value);
}

function parseUser(raw: any): User {
  return {
    id: raw.id, openId: raw.openId, name: raw.name, email: raw.email,
    loginMethod: raw.loginMethod, role: raw.role || "user", position: raw.position || "member",
    teamId: raw.teamId, displayName: raw.displayName, avatarUrl: raw.avatarUrl,
    department: raw.department, jobTitle: raw.jobTitle, bio: raw.bio,
    createdAt: parseDate(raw.createdAt), updatedAt: parseDate(raw.updatedAt),
    lastSignedIn: parseDate(raw.lastSignedIn),
  };
}

function parseTeam(raw: any): Team {
  return {
    id: raw.id, name: raw.name, description: raw.description,
    createdAt: parseDate(raw.createdAt), updatedAt: parseDate(raw.updatedAt),
  };
}

function parseGoal(raw: any): Goal {
  return {
    id: raw.id, title: raw.title, description: raw.description, level: raw.level || "company",
    parentGoalId: raw.parentGoalId, teamId: raw.teamId, createdById: raw.createdById,
    targetValue: raw.targetValue ?? 100, currentValue: raw.currentValue ?? 0, status: raw.status || "active",
    deadline: raw.deadline ? parseDate(raw.deadline) : null,
    createdAt: parseDate(raw.createdAt), updatedAt: parseDate(raw.updatedAt),
  };
}

function parseAction(raw: any): Action {
  return {
    id: raw.id, userId: raw.userId, goalId: raw.goalId, title: raw.title, content: raw.content || "",
    actionStatus: raw.actionStatus ?? "planned", assignedById: raw.assignedById, assignmentNote: raw.assignmentNote,
    aiMeaning: raw.aiMeaning, aiWhyImportant: raw.aiWhyImportant, aiImpactScore: raw.aiImpactScore ?? 5,
    aiImpactReason: raw.aiImpactReason, aiDifficulty: raw.aiDifficulty, durationMinutes: raw.durationMinutes ?? 30,
    difficulty: raw.difficulty ?? "medium", impact: raw.impact ?? "medium", contributionValue: raw.contributionValue ?? 1,
    approvalBonus: raw.approvalBonus ?? 0, feedbackBonus: raw.feedbackBonus ?? 0, priority: raw.priority ?? "medium",
    importance: raw.importance ?? "medium", deadline: raw.deadline ? parseDate(raw.deadline) : null,
    approvalStatus: raw.approvalStatus ?? "pending", approvedById: raw.approvedById,
    approvedAt: raw.approvedAt ? parseDate(raw.approvedAt) : null, approvalComment: raw.approvalComment,
    rejectionReason: raw.rejectionReason, comprehensiveScore: raw.comprehensiveScore,
    comprehensiveScoreReason: raw.comprehensiveScoreReason, praiseCount: raw.praiseCount ?? 0,
    createdAt: parseDate(raw.createdAt), updatedAt: parseDate(raw.updatedAt),
  };
}

function parseFeedback(raw: any): Feedback {
  return {
    id: raw.id, fromUserId: raw.fromUserId, toUserId: raw.toUserId, actionId: raw.actionId,
    content: raw.content || "", isAiGenerated: raw.isAiGenerated ?? "no", createdAt: parseDate(raw.createdAt),
  };
}

function parseNotification(raw: any): Notification {
  return {
    id: raw.id, userId: raw.userId, type: raw.type || "info", title: raw.title || "",
    message: raw.message || "", isRead: raw.isRead === "yes" || raw.isRead === true,
    createdAt: parseDate(raw.createdAt),
  };
}

function parseReaction(raw: any): Reaction {
  return {
    id: raw.id, actionId: raw.actionId, userId: raw.userId, emoji: raw.emoji || "👍",
    createdAt: parseDate(raw.createdAt),
  };
}

// Initial data loader
function loadInitialData() {
  const raw = manusData as any;
  return {
    users: (raw.users || []).map(parseUser),
    teams: (raw.teams || []).map(parseTeam),
    goals: (raw.goals || []).map(parseGoal),
    actions: (raw.actions || []).map(parseAction),
    feedbacks: (raw.feedbacks || []).map(parseFeedback),
    notifications: (raw.notifications || []).map(parseNotification),
    reactions: (raw.reactions || []).map(parseReaction),
  };
}

interface Counters {
  goalId: number;
  actionId: number;
  feedbackId: number;
  notificationId: number;
  reactionId: number;
  teamId: number;
}

class HybridMockStore {
  // In-memory cache
  private _goals: Goal[] = [];
  private _actions: Action[] = [];
  private _feedbacks: Feedback[] = [];
  private _notifications: Notification[] = [];
  private _reactions: Reaction[] = [];
  private _teams: Team[] = [];
  private _users: User[] = [];
  
  private _counters: Counters = {
    goalId: 1, actionId: 1, feedbackId: 1,
    notificationId: 1, reactionId: 1, teamId: 1,
  };
  
  private _initialized = false;

  constructor() {
    this.loadFromInitialData();
  }

  private loadFromInitialData() {
    const data = loadInitialData();
    this._users = data.users;
    this._teams = data.teams;
    this._goals = data.goals;
    this._actions = data.actions;
    this._feedbacks = data.feedbacks;
    this._notifications = data.notifications;
    this._reactions = data.reactions;
    
    this._counters = {
      goalId: Math.max(0, ...this._goals.map(g => g.id)) + 1,
      actionId: Math.max(0, ...this._actions.map(a => a.id)) + 1,
      feedbackId: Math.max(0, ...this._feedbacks.map(f => f.id)) + 1,
      notificationId: Math.max(0, ...this._notifications.map(n => n.id)) + 1,
      reactionId: Math.max(0, ...this._reactions.map(r => r.id)) + 1,
      teamId: Math.max(0, ...this._teams.map(t => t.id)) + 1,
    };
    
    console.log(`[HybridStore] Loaded initial data: ${this._users.length} users, ${this._teams.length} teams, ${this._goals.length} goals, ${this._actions.length} actions`);
  }

  // Load from Redis if available
  async ensureLoaded(): Promise<void> {
    if (this._initialized) return;
    
    const redis = getRedis();
    if (!redis) {
      this._initialized = true;
      return;
    }

    try {
      // Load from Redis
      const [goals, actions, feedbacks, notifications, reactions, counters] = await Promise.all([
        redis.get<Goal[]>(REDIS_KEYS.goals),
        redis.get<Action[]>(REDIS_KEYS.actions),
        redis.get<Feedback[]>(REDIS_KEYS.feedbacks),
        redis.get<Notification[]>(REDIS_KEYS.notifications),
        redis.get<Reaction[]>(REDIS_KEYS.reactions),
        redis.get<Counters>(REDIS_KEYS.counters),
      ]);

      // Merge with initial data (Redis takes priority)
      if (goals) this._goals = goals.map(parseGoal);
      if (actions) this._actions = actions.map(parseAction);
      if (feedbacks) this._feedbacks = feedbacks.map(parseFeedback);
      if (notifications) this._notifications = notifications.map(parseNotification);
      if (reactions) this._reactions = reactions.map(parseReaction);
      if (counters) this._counters = counters;

      console.log(`[HybridStore] Loaded from Redis: ${this._actions.length} actions, ${this._feedbacks.length} feedbacks`);
    } catch (e) {
      console.error('[HybridStore] Failed to load from Redis:', e);
    }

    this._initialized = true;
  }

  private async saveToRedis(): Promise<void> {
    const redis = getRedis();
    if (!redis) return;

    try {
      await Promise.all([
        redis.set(REDIS_KEYS.goals, this._goals),
        redis.set(REDIS_KEYS.actions, this._actions),
        redis.set(REDIS_KEYS.feedbacks, this._feedbacks),
        redis.set(REDIS_KEYS.notifications, this._notifications),
        redis.set(REDIS_KEYS.reactions, this._reactions),
        redis.set(REDIS_KEYS.counters, this._counters),
      ]);
    } catch (e) {
      console.error('[HybridStore] Failed to save to Redis:', e);
    }
  }

  // === Users (read-only from initial data) ===
  get users(): User[] { return this._users; }
  getUserById(id: number): User | undefined { return this._users.find(u => u.id === id); }
  getUserByOpenId(openId: string): User | undefined { return this._users.find(u => u.openId === openId); }
  getAllUsers(): User[] { return this._users; }
  
  updateUserTeam(userId: number, teamId: number | null): boolean {
    const user = this._users.find(u => u.id === userId);
    if (!user) return false;
    user.teamId = teamId;
    user.updatedAt = new Date();
    return true;
  }

  // === Teams ===
  get teams(): Team[] { return this._teams; }
  getTeams(): Team[] { return this._teams; }
  getTeamById(id: number): Team | undefined { return this._teams.find(t => t.id === id); }
  
  createTeam(data: { name: string; description: string | null }): Team {
    const team: Team = {
      id: this._counters.teamId++,
      name: data.name,
      description: data.description,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this._teams.push(team);
    this.saveToRedis();
    return team;
  }

  updateTeam(id: number, data: { name?: string; description?: string }): Team | null {
    const index = this._teams.findIndex(t => t.id === id);
    if (index === -1) return null;
    this._teams[index] = { ...this._teams[index], ...data, updatedAt: new Date() };
    this.saveToRedis();
    return this._teams[index];
  }

  deleteTeam(id: number): boolean {
    const index = this._teams.findIndex(t => t.id === id);
    if (index === -1) return false;
    this._teams.splice(index, 1);
    this.saveToRedis();
    return true;
  }

  // === Goals ===
  get goals(): Goal[] { return this._goals.filter(g => g.status !== "archived"); }
  getGoals(): Goal[] { return this._goals.filter(g => g.status !== "archived"); }
  getGoalById(id: number): Goal | undefined { return this._goals.find(g => g.id === id); }
  
  createGoal(data: Omit<Goal, "id" | "createdAt" | "updatedAt">): Goal {
    const goal: Goal = { ...data, id: this._counters.goalId++, createdAt: new Date(), updatedAt: new Date() };
    this._goals.push(goal);
    this.saveToRedis();
    return goal;
  }

  updateGoal(id: number, data: Partial<Goal>): Goal | null {
    const i = this._goals.findIndex(g => g.id === id);
    if (i === -1) return null;
    this._goals[i] = { ...this._goals[i], ...data, updatedAt: new Date() };
    this.saveToRedis();
    return this._goals[i];
  }

  deleteGoal(id: number): boolean {
    const i = this._goals.findIndex(g => g.id === id);
    if (i === -1) return false;
    this._goals.splice(i, 1);
    this.saveToRedis();
    return true;
  }

  // === Actions ===
  get actions(): Action[] { return this._actions; }
  getActions(options?: { userId?: number; limit?: number }): Action[] {
    let result = this._actions;
    if (options?.userId) result = result.filter(a => a.userId === options.userId);
    if (options?.limit) result = result.slice(0, options.limit);
    return result;
  }
  getActionById(id: number): Action | undefined { return this._actions.find(a => a.id === id); }
  getActionsByUserId(userId: number): Action[] { return this._actions.filter(a => a.userId === userId); }
  getPendingActions(): Action[] {
    return this._actions.filter(a => a.approvalStatus === "pending" && a.actionStatus === "completed");
  }

  createAction(data: Omit<Action, "id" | "createdAt" | "updatedAt">): Action {
    const action: Action = { ...data, id: this._counters.actionId++, createdAt: new Date(), updatedAt: new Date() };
    this._actions.push(action);
    this.saveToRedis();
    return action;
  }

  updateAction(id: number, data: Partial<Action>): Action | null {
    const i = this._actions.findIndex(a => a.id === id);
    if (i === -1) return null;
    this._actions[i] = { ...this._actions[i], ...data, updatedAt: new Date() };
    this.saveToRedis();
    return this._actions[i];
  }

  deleteAction(id: number): boolean {
    const i = this._actions.findIndex(a => a.id === id);
    if (i === -1) return false;
    this._actions.splice(i, 1);
    this.saveToRedis();
    return true;
  }

  // === Feedbacks ===
  get feedbacks(): Feedback[] { return this._feedbacks; }
  getFeedbacks(): Feedback[] { return this._feedbacks; }
  getFeedbacksForUser(userId: number): Feedback[] { return this._feedbacks.filter(f => f.toUserId === userId); }
  getFeedbacksFromUser(userId: number): Feedback[] { return this._feedbacks.filter(f => f.fromUserId === userId); }
  getFeedbackById(id: number): Feedback | undefined { return this._feedbacks.find(f => f.id === id); }
  getFeedbacksByAction(actionId: number): Feedback[] { return this._feedbacks.filter(f => f.actionId === actionId); }

  createFeedback(data: Omit<Feedback, "id" | "createdAt">): Feedback {
    const fb: Feedback = { ...data, id: this._counters.feedbackId++, createdAt: new Date() };
    this._feedbacks.push(fb);
    this.saveToRedis();
    return fb;
  }

  // === Notifications ===
  getNotificationsForUser(userId: number): Notification[] {
    return this._notifications.filter(n => n.userId === userId).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  createNotification(data: Omit<Notification, "id" | "createdAt">): Notification {
    const n: Notification = { ...data, id: this._counters.notificationId++, createdAt: new Date() };
    this._notifications.push(n);
    this.saveToRedis();
    return n;
  }

  markNotificationAsRead(id: number): boolean {
    const n = this._notifications.find(x => x.id === id);
    if (!n) return false;
    n.isRead = true;
    this.saveToRedis();
    return true;
  }

  markAsRead(id: number): boolean { return this.markNotificationAsRead(id); }

  markAllNotificationsAsRead(userId: number): number {
    let c = 0;
    for (const n of this._notifications) {
      if (n.userId === userId && !n.isRead) { n.isRead = true; c++; }
    }
    if (c > 0) this.saveToRedis();
    return c;
  }

  getUnreadCount(userId: number): number {
    return this._notifications.filter(n => n.userId === userId && !n.isRead).length;
  }

  // === Reactions ===
  getReactionsForAction(actionId: number): Reaction[] { return this._reactions.filter(r => r.actionId === actionId); }
  
  addReaction(data: Omit<Reaction, "id" | "createdAt">): Reaction {
    const r: Reaction = { ...data, id: this._counters.reactionId++, createdAt: new Date() };
    this._reactions.push(r);
    this.saveToRedis();
    return r;
  }

  removeReaction(actionId: number, userId: number, emoji: string): boolean {
    const i = this._reactions.findIndex(r => r.actionId === actionId && r.userId === userId && r.emoji === emoji);
    if (i === -1) return false;
    this._reactions.splice(i, 1);
    this.saveToRedis();
    return true;
  }
}

export const mockStore = new HybridMockStore();
