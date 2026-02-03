/**
 * 永続化ストア（Upstash Redis使用）
 * Vercelサーバーレス環境でもデータが永続化される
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
  deadline: string | null;
  createdAt: string;
  updatedAt: string;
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
  deadline: string | null;
  approvalStatus: "none" | "pending" | "approved" | "rejected";
  approvedById: number | null;
  approvedAt: string | null;
  approvalComment: string | null;
  rejectionReason: string | null;
  comprehensiveScore: number | null;
  comprehensiveScoreReason: string | null;
  praiseCount: number;
  createdAt: string;
  updatedAt: string;
};

export type Feedback = {
  id: number;
  fromUserId: number;
  toUserId: number;
  actionId: number | null;
  content: string;
  isAiGenerated: "yes" | "no";
  createdAt: string;
};

export type Team = {
  id: number;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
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
  createdAt: string;
  updatedAt: string;
  lastSignedIn: string;
};

export type Notification = {
  id: number;
  userId: number;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
};

export type Reaction = {
  id: number;
  actionId: number;
  userId: number;
  emoji: string;
  createdAt: string;
};

// Redis client
const redis = process.env.UPSTASH_REDIS_REST_URL 
  ? new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN!,
    })
  : null;

const KEYS = {
  goals: 'tassei:goals',
  actions: 'tassei:actions',
  feedbacks: 'tassei:feedbacks',
  notifications: 'tassei:notifications',
  reactions: 'tassei:reactions',
  counters: 'tassei:counters',
  initialized: 'tassei:initialized',
};

// Initial data from Manus export
function getInitialData() {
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

class PersistentStore {
  private initialData = getInitialData();

  // Users and Teams are read-only from initial data
  get users(): User[] {
    return this.initialData.users;
  }

  get teams(): Team[] {
    return this.initialData.teams;
  }

  getUserById(id: number): User | undefined {
    return this.users.find(u => u.id === id);
  }

  getUserByOpenId(openId: string): User | undefined {
    return this.users.find(u => u.openId === openId);
  }

  getAllUsers(): User[] {
    return this.users;
  }

  getTeams(): Team[] {
    return this.teams;
  }

  getTeamById(id: number): Team | undefined {
    return this.teams.find(t => t.id === id);
  }

  // Goals CRUD
  async getGoals(): Promise<Goal[]> {
    if (!redis) return this.initialData.goals;
    
    try {
      const goals = await redis.get<Goal[]>(KEYS.goals);
      return goals || this.initialData.goals;
    } catch (e) {
      console.error('[PersistentStore] Failed to get goals:', e);
      return this.initialData.goals;
    }
  }

  async getGoalById(id: number): Promise<Goal | undefined> {
    const goals = await this.getGoals();
    return goals.find(g => g.id === id);
  }

  async createGoal(data: Omit<Goal, "id" | "createdAt" | "updatedAt">): Promise<Goal> {
    const goals = await this.getGoals();
    const counters = await this.getCounters();
    
    const goal: Goal = {
      ...data,
      id: counters.goalId++,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    goals.push(goal);
    await this.saveGoals(goals);
    await this.saveCounters(counters);
    
    return goal;
  }

  async updateGoal(id: number, data: Partial<Goal>): Promise<Goal | null> {
    const goals = await this.getGoals();
    const index = goals.findIndex(g => g.id === id);
    if (index === -1) return null;
    
    goals[index] = { ...goals[index], ...data, updatedAt: new Date().toISOString() };
    await this.saveGoals(goals);
    
    return goals[index];
  }

  async deleteGoal(id: number): Promise<boolean> {
    const goals = await this.getGoals();
    const index = goals.findIndex(g => g.id === id);
    if (index === -1) return false;
    
    goals.splice(index, 1);
    await this.saveGoals(goals);
    
    return true;
  }

  private async saveGoals(goals: Goal[]): Promise<void> {
    if (!redis) return;
    try {
      await redis.set(KEYS.goals, goals);
    } catch (e) {
      console.error('[PersistentStore] Failed to save goals:', e);
    }
  }

  // Actions CRUD
  async getActions(options?: { userId?: number; limit?: number }): Promise<Action[]> {
    let actions: Action[];
    
    if (!redis) {
      actions = this.initialData.actions;
    } else {
      try {
        const stored = await redis.get<Action[]>(KEYS.actions);
        actions = stored || this.initialData.actions;
      } catch (e) {
        console.error('[PersistentStore] Failed to get actions:', e);
        actions = this.initialData.actions;
      }
    }
    
    if (options?.userId) {
      actions = actions.filter(a => a.userId === options.userId);
    }
    if (options?.limit) {
      actions = actions.slice(0, options.limit);
    }
    
    return actions;
  }

  async getActionById(id: number): Promise<Action | undefined> {
    const actions = await this.getActions();
    return actions.find(a => a.id === id);
  }

  async getActionsByUserId(userId: number): Promise<Action[]> {
    return this.getActions({ userId });
  }

  async getPendingActions(): Promise<Action[]> {
    const actions = await this.getActions();
    return actions.filter(a => a.approvalStatus === "pending" && a.actionStatus === "completed");
  }

  async createAction(data: Omit<Action, "id" | "createdAt" | "updatedAt">): Promise<Action> {
    const actions = await this.getActions();
    const counters = await this.getCounters();
    
    const action: Action = {
      ...data,
      id: counters.actionId++,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    actions.push(action);
    await this.saveActions(actions);
    await this.saveCounters(counters);
    
    return action;
  }

  async updateAction(id: number, data: Partial<Action>): Promise<Action | null> {
    const actions = await this.getActions();
    const index = actions.findIndex(a => a.id === id);
    if (index === -1) return null;
    
    actions[index] = { ...actions[index], ...data, updatedAt: new Date().toISOString() };
    await this.saveActions(actions);
    
    return actions[index];
  }

  async deleteAction(id: number): Promise<boolean> {
    const actions = await this.getActions();
    const index = actions.findIndex(a => a.id === id);
    if (index === -1) return false;
    
    actions.splice(index, 1);
    await this.saveActions(actions);
    
    return true;
  }

  private async saveActions(actions: Action[]): Promise<void> {
    if (!redis) return;
    try {
      await redis.set(KEYS.actions, actions);
    } catch (e) {
      console.error('[PersistentStore] Failed to save actions:', e);
    }
  }

  // Feedbacks CRUD
  async getFeedbacks(): Promise<Feedback[]> {
    if (!redis) return this.initialData.feedbacks;
    
    try {
      const feedbacks = await redis.get<Feedback[]>(KEYS.feedbacks);
      return feedbacks || this.initialData.feedbacks;
    } catch (e) {
      console.error('[PersistentStore] Failed to get feedbacks:', e);
      return this.initialData.feedbacks;
    }
  }

  async getFeedbacksForUser(userId: number): Promise<Feedback[]> {
    const feedbacks = await this.getFeedbacks();
    return feedbacks.filter(f => f.toUserId === userId);
  }

  async getFeedbacksFromUser(userId: number): Promise<Feedback[]> {
    const feedbacks = await this.getFeedbacks();
    return feedbacks.filter(f => f.fromUserId === userId);
  }

  async getFeedbackById(id: number): Promise<Feedback | undefined> {
    const feedbacks = await this.getFeedbacks();
    return feedbacks.find(f => f.id === id);
  }

  async getFeedbacksByAction(actionId: number): Promise<Feedback[]> {
    const feedbacks = await this.getFeedbacks();
    return feedbacks.filter(f => f.actionId === actionId);
  }

  async createFeedback(data: Omit<Feedback, "id" | "createdAt">): Promise<Feedback> {
    const feedbacks = await this.getFeedbacks();
    const counters = await this.getCounters();
    
    const feedback: Feedback = {
      ...data,
      id: counters.feedbackId++,
      createdAt: new Date().toISOString(),
    };
    
    feedbacks.push(feedback);
    await this.saveFeedbacks(feedbacks);
    await this.saveCounters(counters);
    
    return feedback;
  }

  private async saveFeedbacks(feedbacks: Feedback[]): Promise<void> {
    if (!redis) return;
    try {
      await redis.set(KEYS.feedbacks, feedbacks);
    } catch (e) {
      console.error('[PersistentStore] Failed to save feedbacks:', e);
    }
  }

  // Notifications CRUD
  async getNotificationsForUser(userId: number): Promise<Notification[]> {
    let notifications: Notification[];
    
    if (!redis) {
      notifications = this.initialData.notifications;
    } else {
      try {
        const stored = await redis.get<Notification[]>(KEYS.notifications);
        notifications = stored || this.initialData.notifications;
      } catch (e) {
        console.error('[PersistentStore] Failed to get notifications:', e);
        notifications = this.initialData.notifications;
      }
    }
    
    return notifications
      .filter(n => n.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async createNotification(data: Omit<Notification, "id" | "createdAt">): Promise<Notification> {
    let notifications: Notification[];
    
    if (!redis) {
      notifications = this.initialData.notifications;
    } else {
      try {
        const stored = await redis.get<Notification[]>(KEYS.notifications);
        notifications = stored || this.initialData.notifications;
      } catch (e) {
        notifications = this.initialData.notifications;
      }
    }
    
    const counters = await this.getCounters();
    
    const notification: Notification = {
      ...data,
      id: counters.notificationId++,
      createdAt: new Date().toISOString(),
    };
    
    notifications.push(notification);
    await this.saveNotifications(notifications);
    await this.saveCounters(counters);
    
    return notification;
  }

  async markNotificationAsRead(id: number): Promise<boolean> {
    let notifications: Notification[];
    
    if (!redis) {
      notifications = this.initialData.notifications;
    } else {
      try {
        const stored = await redis.get<Notification[]>(KEYS.notifications);
        notifications = stored || this.initialData.notifications;
      } catch (e) {
        notifications = this.initialData.notifications;
      }
    }
    
    const notification = notifications.find(n => n.id === id);
    if (!notification) return false;
    
    notification.isRead = true;
    await this.saveNotifications(notifications);
    
    return true;
  }

  async markAsRead(id: number): Promise<boolean> {
    return this.markNotificationAsRead(id);
  }

  async markAllNotificationsAsRead(userId: number): Promise<number> {
    let notifications: Notification[];
    
    if (!redis) {
      notifications = this.initialData.notifications;
    } else {
      try {
        const stored = await redis.get<Notification[]>(KEYS.notifications);
        notifications = stored || this.initialData.notifications;
      } catch (e) {
        notifications = this.initialData.notifications;
      }
    }
    
    let count = 0;
    for (const n of notifications) {
      if (n.userId === userId && !n.isRead) {
        n.isRead = true;
        count++;
      }
    }
    
    await this.saveNotifications(notifications);
    return count;
  }

  async getUnreadCount(userId: number): Promise<number> {
    const notifications = await this.getNotificationsForUser(userId);
    return notifications.filter(n => !n.isRead).length;
  }

  private async saveNotifications(notifications: Notification[]): Promise<void> {
    if (!redis) return;
    try {
      await redis.set(KEYS.notifications, notifications);
    } catch (e) {
      console.error('[PersistentStore] Failed to save notifications:', e);
    }
  }

  // Reactions
  async getReactionsForAction(actionId: number): Promise<Reaction[]> {
    let reactions: Reaction[];
    
    if (!redis) {
      reactions = this.initialData.reactions;
    } else {
      try {
        const stored = await redis.get<Reaction[]>(KEYS.reactions);
        reactions = stored || this.initialData.reactions;
      } catch (e) {
        reactions = this.initialData.reactions;
      }
    }
    
    return reactions.filter(r => r.actionId === actionId);
  }

  async addReaction(data: Omit<Reaction, "id" | "createdAt">): Promise<Reaction> {
    let reactions: Reaction[];
    
    if (!redis) {
      reactions = this.initialData.reactions;
    } else {
      try {
        const stored = await redis.get<Reaction[]>(KEYS.reactions);
        reactions = stored || this.initialData.reactions;
      } catch (e) {
        reactions = this.initialData.reactions;
      }
    }
    
    const counters = await this.getCounters();
    
    const reaction: Reaction = {
      ...data,
      id: counters.reactionId++,
      createdAt: new Date().toISOString(),
    };
    
    reactions.push(reaction);
    await this.saveReactions(reactions);
    await this.saveCounters(counters);
    
    return reaction;
  }

  async removeReaction(actionId: number, userId: number, emoji: string): Promise<boolean> {
    let reactions: Reaction[];
    
    if (!redis) {
      reactions = this.initialData.reactions;
    } else {
      try {
        const stored = await redis.get<Reaction[]>(KEYS.reactions);
        reactions = stored || this.initialData.reactions;
      } catch (e) {
        reactions = this.initialData.reactions;
      }
    }
    
    const index = reactions.findIndex(r => r.actionId === actionId && r.userId === userId && r.emoji === emoji);
    if (index === -1) return false;
    
    reactions.splice(index, 1);
    await this.saveReactions(reactions);
    
    return true;
  }

  private async saveReactions(reactions: Reaction[]): Promise<void> {
    if (!redis) return;
    try {
      await redis.set(KEYS.reactions, reactions);
    } catch (e) {
      console.error('[PersistentStore] Failed to save reactions:', e);
    }
  }

  // User team update
  updateUserTeam(userId: number, teamId: number | null): boolean {
    const user = this.users.find(u => u.id === userId);
    if (!user) return false;
    user.teamId = teamId;
    return true;
  }

  // Counters for ID generation
  private async getCounters(): Promise<{
    goalId: number;
    actionId: number;
    feedbackId: number;
    notificationId: number;
    reactionId: number;
  }> {
    const defaultCounters = {
      goalId: Math.max(0, ...this.initialData.goals.map((g: any) => g.id)) + 1,
      actionId: Math.max(0, ...this.initialData.actions.map((a: any) => a.id)) + 1,
      feedbackId: Math.max(0, ...this.initialData.feedbacks.map((f: any) => f.id)) + 1,
      notificationId: Math.max(0, ...this.initialData.notifications.map((n: any) => n.id)) + 1,
      reactionId: Math.max(0, ...this.initialData.reactions.map((r: any) => r.id)) + 1,
    };
    
    if (!redis) return defaultCounters;
    
    try {
      const counters = await redis.get<typeof defaultCounters>(KEYS.counters);
      return counters || defaultCounters;
    } catch (e) {
      console.error('[PersistentStore] Failed to get counters:', e);
      return defaultCounters;
    }
  }

  private async saveCounters(counters: {
    goalId: number;
    actionId: number;
    feedbackId: number;
    notificationId: number;
    reactionId: number;
  }): Promise<void> {
    if (!redis) return;
    try {
      await redis.set(KEYS.counters, counters);
    } catch (e) {
      console.error('[PersistentStore] Failed to save counters:', e);
    }
  }

  // Reset data (for testing)
  async resetData(): Promise<void> {
    if (!redis) return;
    try {
      await redis.del(KEYS.goals);
      await redis.del(KEYS.actions);
      await redis.del(KEYS.feedbacks);
      await redis.del(KEYS.notifications);
      await redis.del(KEYS.reactions);
      await redis.del(KEYS.counters);
    } catch (e) {
      console.error('[PersistentStore] Failed to reset data:', e);
    }
  }
}

export const persistentStore = new PersistentStore();
