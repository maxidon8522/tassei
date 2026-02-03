/**
 * シンプルなインメモリストア
 * データベースを使わず、manusDataからデータを読み込む
 */

import { manusData } from "./manusData.js";

// Types
export interface User {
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
}

export interface Team {
  id: number;
  name: string;
  description: string | null;
  parentTeamId: number | null;
  managerId: number | null;
  color: string | null;
  icon: string | null;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface Goal {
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
}

export interface Action {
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
}

export interface Feedback {
  id: number;
  fromUserId: number;
  toUserId: number;
  actionId: number | null;
  content: string;
  isAiGenerated: "yes" | "no";
  createdAt: Date;
}

export interface Notification {
  id: number;
  userId: number;
  type: string;
  title: string;
  message: string;
  relatedActionId: number | null;
  relatedUserId: number | null;
  isRead: "yes" | "no";
  createdAt: Date;
}

export interface Reaction {
  id: number;
  actionId: number;
  userId: number;
  emoji: string;
  createdAt: Date;
}

// Helper: parse date
function parseDate(value: string | Date | null | undefined): Date {
  if (!value) return new Date();
  if (value instanceof Date) return value;
  return new Date(value);
}

// Load initial data
function loadData() {
  const raw = manusData as any;
  return {
    users: (raw.users || []) as User[],
    teams: (raw.teams || []) as Team[],
    goals: (raw.goals || []) as Goal[],
    actions: (raw.actions || []) as Action[],
    feedbacks: (raw.feedbacks || []) as Feedback[],
    notifications: (raw.notifications || []) as Notification[],
    reactions: (raw.reactions || []) as Reaction[],
  };
}

class SimpleStore {
  private data = loadData();
  private nextActionId = Math.max(...this.data.actions.map(a => a.id), 0) + 1;
  private nextFeedbackId = Math.max(...this.data.feedbacks.map(f => f.id), 0) + 1;
  private nextNotificationId = Math.max(...this.data.notifications.map(n => n.id), 0) + 1;
  private nextReactionId = Math.max(...this.data.reactions.map(r => r.id), 0) + 1;

  // ============================================
  // Users
  // ============================================
  get users(): User[] {
    return this.data.users;
  }

  getUserById(id: number): User | undefined {
    return this.data.users.find(u => u.id === id);
  }

  getUserByOpenId(openId: string): User | undefined {
    return this.data.users.find(u => u.openId === openId);
  }

  getAllUsers(): User[] {
    return this.data.users;
  }

  updateUserTeam(userId: number, teamId: number | null): boolean {
    const user = this.data.users.find(u => u.id === userId);
    if (!user) return false;
    user.teamId = teamId;
    return true;
  }

  // ============================================
  // Teams
  // ============================================
  get teams(): Team[] {
    return this.data.teams;
  }

  getTeams(): Team[] {
    return this.data.teams;
  }

  getTeamById(id: number): Team | undefined {
    return this.data.teams.find(t => t.id === id);
  }

  // ============================================
  // Goals
  // ============================================
  get goals(): Goal[] {
    return this.data.goals;
  }

  getGoals(): Goal[] {
    return this.data.goals;
  }

  getGoalById(id: number): Goal | undefined {
    return this.data.goals.find(g => g.id === id);
  }

  getGoalsByTeam(teamId: number): Goal[] {
    return this.data.goals.filter(g => g.teamId === teamId);
  }

  getGoalsByUser(userId: number): Goal[] {
    return this.data.goals.filter(g => g.createdById === userId);
  }

  // ============================================
  // Actions
  // ============================================
  get actions(): Action[] {
    return this.data.actions;
  }

  getActions(options?: { userId?: number; limit?: number }): Action[] {
    let result = this.data.actions;
    if (options?.userId) {
      result = result.filter(a => a.userId === options.userId);
    }
    if (options?.limit) {
      result = result.slice(0, options.limit);
    }
    return result;
  }

  getActionById(id: number): Action | undefined {
    return this.data.actions.find(a => a.id === id);
  }

  getActionsByUser(userId: number): Action[] {
    return this.data.actions.filter(a => a.userId === userId);
  }

  getActionsByGoal(goalId: number): Action[] {
    return this.data.actions.filter(a => a.goalId === goalId);
  }

  createAction(data: Omit<Action, 'id' | 'createdAt' | 'updatedAt'>): Action {
    const action: Action = {
      ...data,
      id: this.nextActionId++,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.data.actions.push(action);
    return action;
  }

  updateAction(id: number, updates: Partial<Action>): Action | null {
    const action = this.data.actions.find(a => a.id === id);
    if (!action) return null;
    Object.assign(action, updates, { updatedAt: new Date() });
    return action;
  }

  deleteAction(id: number): boolean {
    const index = this.data.actions.findIndex(a => a.id === id);
    if (index === -1) return false;
    this.data.actions.splice(index, 1);
    return true;
  }

  // ============================================
  // Feedbacks
  // ============================================
  get feedbacks(): Feedback[] {
    return this.data.feedbacks;
  }

  getFeedbacks(): Feedback[] {
    return this.data.feedbacks;
  }

  getFeedbackById(id: number): Feedback | undefined {
    return this.data.feedbacks.find(f => f.id === id);
  }

  getFeedbacksByAction(actionId: number): Feedback[] {
    return this.data.feedbacks.filter(f => f.actionId === actionId);
  }

  getFeedbacksByUser(userId: number): Feedback[] {
    return this.data.feedbacks.filter(f => f.toUserId === userId);
  }

  createFeedback(data: Omit<Feedback, 'id' | 'createdAt'>): Feedback {
    const feedback: Feedback = {
      ...data,
      id: this.nextFeedbackId++,
      createdAt: new Date(),
    };
    this.data.feedbacks.push(feedback);
    return feedback;
  }

  deleteFeedback(id: number): boolean {
    const index = this.data.feedbacks.findIndex(f => f.id === id);
    if (index === -1) return false;
    this.data.feedbacks.splice(index, 1);
    return true;
  }

  // ============================================
  // Notifications
  // ============================================
  get notifications(): Notification[] {
    return this.data.notifications;
  }

  getNotifications(): Notification[] {
    return this.data.notifications;
  }

  getNotificationsByUser(userId: number): Notification[] {
    return this.data.notifications.filter(n => n.userId === userId);
  }

  getUnreadNotifications(userId: number): Notification[] {
    return this.data.notifications.filter(n => n.userId === userId && n.isRead === 'no');
  }

  createNotification(data: Omit<Notification, 'id' | 'createdAt'>): Notification {
    const notification: Notification = {
      ...data,
      id: this.nextNotificationId++,
      createdAt: new Date(),
    };
    this.data.notifications.push(notification);
    return notification;
  }

  markNotificationRead(id: number): boolean {
    const notification = this.data.notifications.find(n => n.id === id);
    if (!notification) return false;
    notification.isRead = 'yes';
    return true;
  }

  markAllNotificationsRead(userId: number): number {
    let count = 0;
    this.data.notifications.forEach(n => {
      if (n.userId === userId && n.isRead === 'no') {
        n.isRead = 'yes';
        count++;
      }
    });
    return count;
  }

  // ============================================
  // Reactions
  // ============================================
  get reactions(): Reaction[] {
    return this.data.reactions;
  }

  getReactions(): Reaction[] {
    return this.data.reactions;
  }

  getReactionsByAction(actionId: number): Reaction[] {
    return this.data.reactions.filter(r => r.actionId === actionId);
  }

  createReaction(data: Omit<Reaction, 'id' | 'createdAt'>): Reaction {
    const reaction: Reaction = {
      ...data,
      id: this.nextReactionId++,
      createdAt: new Date(),
    };
    this.data.reactions.push(reaction);
    return reaction;
  }

  deleteReaction(actionId: number, userId: number, emoji: string): boolean {
    const index = this.data.reactions.findIndex(
      r => r.actionId === actionId && r.userId === userId && r.emoji === emoji
    );
    if (index === -1) return false;
    this.data.reactions.splice(index, 1);
    return true;
  }

  // ============================================
  // Goals CRUD
  // ============================================
  private nextGoalId = Math.max(...this.data.goals.map(g => g.id), 0) + 1;

  createGoal(data: Omit<Goal, 'id' | 'createdAt' | 'updatedAt'>): Goal {
    const goal: Goal = {
      ...data,
      id: this.nextGoalId++,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.data.goals.push(goal);
    return goal;
  }

  updateGoal(id: number, updates: Partial<Goal>): Goal | null {
    const goal = this.data.goals.find(g => g.id === id);
    if (!goal) return null;
    Object.assign(goal, updates, { updatedAt: new Date() });
    return goal;
  }

  deleteGoal(id: number): boolean {
    const index = this.data.goals.findIndex(g => g.id === id);
    if (index === -1) return false;
    this.data.goals.splice(index, 1);
    return true;
  }

  // ============================================
  // Teams CRUD
  // ============================================
  private nextTeamId = Math.max(...this.data.teams.map(t => t.id), 0) + 1;

  createTeam(data: Partial<Omit<Team, 'id' | 'createdAt' | 'updatedAt'>> & { name: string }): Team {
    const team: Team = {
      parentTeamId: null,
      managerId: null,
      color: null,
      icon: null,
      sortOrder: 0,
      description: null,
      ...data,
      id: this.nextTeamId++,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.data.teams.push(team);
    return team;
  }

  updateTeam(id: number, updates: Partial<Team>): Team | null {
    const team = this.data.teams.find(t => t.id === id);
    if (!team) return null;
    Object.assign(team, updates, { updatedAt: new Date() });
    return team;
  }

  deleteTeam(id: number): boolean {
    const index = this.data.teams.findIndex(t => t.id === id);
    if (index === -1) return false;
    this.data.teams.splice(index, 1);
    return true;
  }

  // ============================================
  // Alias methods for compatibility
  // ============================================
  getFeedbacksForUser(userId: number): Feedback[] {
    return this.data.feedbacks.filter(f => f.toUserId === userId);
  }

  getFeedbacksFromUser(userId: number): Feedback[] {
    return this.data.feedbacks.filter(f => f.fromUserId === userId);
  }

  getNotificationsForUser(userId: number): Notification[] {
    return this.data.notifications.filter(n => n.userId === userId);
  }

  getUnreadCount(userId: number): number {
    return this.data.notifications.filter(n => n.userId === userId && n.isRead === 'no').length;
  }

  markAsRead(id: number): boolean {
    return this.markNotificationRead(id);
  }

  getReactionsForAction(actionId: number): Reaction[] {
    return this.getReactionsByAction(actionId);
  }

  addReaction(data: Omit<Reaction, 'id' | 'createdAt'>): Reaction {
    return this.createReaction(data);
  }

  removeReaction(actionId: number, userId: number, emoji: string): boolean {
    return this.deleteReaction(actionId, userId, emoji);
  }
}

// Export singleton instance
export const mockStore = new SimpleStore();
