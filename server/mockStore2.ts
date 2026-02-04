/**
 * インメモリモックデータベース
 * Manusからエクスポートした本番データを使用
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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

function parseDate(value: string | Date | null): Date {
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

class MockStore {
  private goalIdCounter = 1;
  private actionIdCounter = 1;
  private feedbackIdCounter = 1;
  private notificationIdCounter = 1;
  private reactionIdCounter = 1;

  goals: Goal[] = [];
  actions: Action[] = [];
  feedbacks: Feedback[] = [];
  notifications: Notification[] = [];
  teams: Team[] = [];
  users: User[] = [];
  reactions: Reaction[] = [];

  constructor() {
    this.loadDataFromFile();
  }

  private loadDataFromFile(): void {
    const dataPath = path.join(__dirname, '..', 'data', 'manus-export.json');
    try {
      if (fs.existsSync(dataPath)) {
        console.log('[MockStore] Loading data from manus-export.json...');
        const rawData = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
        this.users = (rawData.users || []).map(parseUser);
        this.teams = (rawData.teams || []).map(parseTeam);
        this.goals = (rawData.goals || []).map(parseGoal);
        this.actions = (rawData.actions || []).map(parseAction);
        this.feedbacks = (rawData.feedbacks || []).map(parseFeedback);
        this.notifications = (rawData.notifications || []).map(parseNotification);
        this.reactions = (rawData.reactions || []).map(parseReaction);
        this.goalIdCounter = Math.max(0, ...this.goals.map(g => g.id)) + 1;
        this.actionIdCounter = Math.max(0, ...this.actions.map(a => a.id)) + 1;
        this.feedbackIdCounter = Math.max(0, ...this.feedbacks.map(f => f.id)) + 1;
        this.notificationIdCounter = Math.max(0, ...this.notifications.map(n => n.id)) + 1;
        this.reactionIdCounter = Math.max(0, ...this.reactions.map(r => r.id)) + 1;
        console.log(`[MockStore] Loaded: ${this.users.length} users, ${this.teams.length} teams, ${this.goals.length} goals, ${this.actions.length} actions`);
      } else {
        console.log('[MockStore] No manus-export.json found, using default data');
        this.loadDefaultData();
      }
    } catch (error) {
      console.error('[MockStore] Error loading data:', error);
      this.loadDefaultData();
    }
  }

  private loadDefaultData(): void {
    this.teams = [{ id: 1, name: "経営陣", description: "CEO・経営幹部チーム", createdAt: new Date(), updatedAt: new Date() }];
    this.users = [{ id: 1, openId: "dev-admin-001", name: "Admin User", email: "admin@example.com", loginMethod: "dev", role: "admin", position: "ceo", teamId: 1, displayName: "管理者", avatarUrl: null, department: "経営企画部", jobTitle: "CEO", bio: "開発用アドミンユーザー", createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() }];
  }

  getUserById(id: number): User | undefined { return this.users.find(u => u.id === id); }
  getUserByOpenId(openId: string): User | undefined { return this.users.find(u => u.openId === openId); }
  getAllUsers(): User[] { return this.users; }
  
  updateUserTeam(userId: number, teamId: number | null): boolean {
    const user = this.users.find(u => u.id === userId);
    if (!user) return false;
    user.teamId = teamId;
    user.updatedAt = new Date();
    return true;
  }

  createGoal(data: Omit<Goal, "id" | "createdAt" | "updatedAt">): Goal {
    const goal: Goal = { ...data, id: this.goalIdCounter++, createdAt: new Date(), updatedAt: new Date() };
    this.goals.push(goal);
    return goal;
  }
  getGoals(): Goal[] { return this.goals.filter(g => g.status !== "archived"); }
  getGoalById(id: number): Goal | undefined { return this.goals.find(g => g.id === id); }
  updateGoal(id: number, data: Partial<Goal>): Goal | null {
    const i = this.goals.findIndex(g => g.id === id);
    if (i === -1) return null;
    this.goals[i] = { ...this.goals[i], ...data, updatedAt: new Date() };
    return this.goals[i];
  }
  deleteGoal(id: number): boolean {
    const i = this.goals.findIndex(g => g.id === id);
    if (i === -1) return false;
    this.goals.splice(i, 1);
    return true;
  }

  createAction(data: Omit<Action, "id" | "createdAt" | "updatedAt">): Action {
    const action: Action = { ...data, id: this.actionIdCounter++, createdAt: new Date(), updatedAt: new Date() };
    this.actions.push(action);
    return action;
  }
  getActions(options?: { userId?: number; limit?: number }): Action[] {
    let result = this.actions;
    if (options?.userId) result = result.filter(a => a.userId === options.userId);
    if (options?.limit) result = result.slice(0, options.limit);
    return result;
  }
  getActionById(id: number): Action | undefined { return this.actions.find(a => a.id === id); }
  getActionsByUserId(userId: number): Action[] { return this.actions.filter(a => a.userId === userId); }
  updateAction(id: number, data: Partial<Action>): Action | null {
    const i = this.actions.findIndex(a => a.id === id);
    if (i === -1) return null;
    this.actions[i] = { ...this.actions[i], ...data, updatedAt: new Date() };
    return this.actions[i];
  }
  deleteAction(id: number): boolean {
    const i = this.actions.findIndex(a => a.id === id);
    if (i === -1) return false;
    this.actions.splice(i, 1);
    return true;
  }
  getPendingActions(): Action[] {
    return this.actions.filter(a => a.approvalStatus === "pending" && a.actionStatus === "completed");
  }

  createFeedback(data: Omit<Feedback, "id" | "createdAt">): Feedback {
    const fb: Feedback = { ...data, id: this.feedbackIdCounter++, createdAt: new Date() };
    this.feedbacks.push(fb);
    return fb;
  }
  getFeedbacks(): Feedback[] { return this.feedbacks; }
  getFeedbacksForUser(userId: number): Feedback[] { return this.feedbacks.filter(f => f.toUserId === userId); }
  getFeedbacksFromUser(userId: number): Feedback[] { return this.feedbacks.filter(f => f.fromUserId === userId); }
  getFeedbackById(id: number): Feedback | undefined { return this.feedbacks.find(f => f.id === id); }
  getFeedbacksByAction(actionId: number): Feedback[] { return this.feedbacks.filter(f => f.actionId === actionId); }

  createNotification(data: Omit<Notification, "id" | "createdAt">): Notification {
    const n: Notification = { ...data, id: this.notificationIdCounter++, createdAt: new Date() };
    this.notifications.push(n);
    return n;
  }
  getNotificationsForUser(userId: number): Notification[] {
    return this.notifications.filter(n => n.userId === userId).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }
  markNotificationAsRead(id: number): boolean {
    const n = this.notifications.find(x => x.id === id);
    if (!n) return false;
    n.isRead = true;
    return true;
  }
  markAsRead(id: number): boolean { return this.markNotificationAsRead(id); }
  markAllNotificationsAsRead(userId: number): number {
    let c = 0;
    for (const n of this.notifications) {
      if (n.userId === userId && !n.isRead) { n.isRead = true; c++; }
    }
    return c;
  }
  getUnreadCount(userId: number): number {
    return this.notifications.filter(n => n.userId === userId && !n.isRead).length;
  }

  getTeams(): Team[] { return this.teams; }
  getTeamById(id: number): Team | undefined { return this.teams.find(t => t.id === id); }

  getReactionsForAction(actionId: number): Reaction[] { return this.reactions.filter(r => r.actionId === actionId); }
  addReaction(data: Omit<Reaction, "id" | "createdAt">): Reaction {
    const r: Reaction = { ...data, id: this.reactionIdCounter++, createdAt: new Date() };
    this.reactions.push(r);
    return r;
  }
  removeReaction(actionId: number, userId: number, emoji: string): boolean {
    const i = this.reactions.findIndex(r => r.actionId === actionId && r.userId === userId && r.emoji === emoji);
    if (i === -1) return false;
    this.reactions.splice(i, 1);
    return true;
  }
}

export const mockStore = new MockStore();
