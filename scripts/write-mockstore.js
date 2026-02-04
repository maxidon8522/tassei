const fs = require('fs');

const content = `/**
 * インメモリモックデータベース
 * Vercel Serverless Functions 対応版
 */

import manusData from '../data/manus-export.json' with { type: 'json' };

export type Goal = { id: number; title: string; description: string | null; level: 'company' | 'department' | 'individual'; parentGoalId: number | null; teamId: number | null; createdById: number; targetValue: number; currentValue: number; status: 'active' | 'completed' | 'archived'; deadline: Date | null; createdAt: Date; updatedAt: Date; };
export type Action = { id: number; userId: number; goalId: number | null; title: string | null; content: string; actionStatus: 'draft' | 'planned' | 'in_progress' | 'completed' | 'approved' | 'rejected'; assignedById: number | null; assignmentNote: string | null; aiMeaning: string | null; aiWhyImportant: string | null; aiImpactScore: number; aiImpactReason: string | null; aiDifficulty: 'easy' | 'medium' | 'hard' | 'critical' | null; durationMinutes: number; difficulty: 'easy' | 'medium' | 'hard' | 'critical'; impact: 'low' | 'medium' | 'high' | 'critical'; contributionValue: number; approvalBonus: number; feedbackBonus: number; priority: 'low' | 'medium' | 'high' | 'urgent'; importance: 'low' | 'medium' | 'high' | 'critical'; deadline: Date | null; approvalStatus: 'none' | 'pending' | 'approved' | 'rejected'; approvedById: number | null; approvedAt: Date | null; approvalComment: string | null; rejectionReason: string | null; comprehensiveScore: number | null; comprehensiveScoreReason: string | null; praiseCount: number; createdAt: Date; updatedAt: Date; };
export type Feedback = { id: number; fromUserId: number; toUserId: number; actionId: number | null; content: string; isAiGenerated: 'yes' | 'no'; createdAt: Date; };
export type Team = { id: number; name: string; description: string | null; createdAt: Date; updatedAt: Date; };
export type User = { id: number; openId: string; name: string | null; email: string | null; loginMethod: string | null; role: 'user' | 'admin'; position: 'ceo' | 'manager' | 'member'; teamId: number | null; displayName: string | null; avatarUrl: string | null; department: string | null; jobTitle: string | null; bio: string | null; createdAt: Date; updatedAt: Date; lastSignedIn: Date; };
export type Notification = { id: number; userId: number; type: string; title: string; message: string; isRead: boolean; createdAt: Date; };
export type Reaction = { id: number; actionId: number; userId: number; emoji: string; createdAt: Date; };

function parseDate(v: string | Date | null): Date { if (!v) return new Date(); if (v instanceof Date) return v; return new Date(v); }
function parseUser(r: any): User { return { id: r.id, openId: r.openId, name: r.name, email: r.email, loginMethod: r.loginMethod, role: r.role || 'user', position: r.position || 'member', teamId: r.teamId, displayName: r.displayName, avatarUrl: r.avatarUrl, department: r.department, jobTitle: r.jobTitle, bio: r.bio, createdAt: parseDate(r.createdAt), updatedAt: parseDate(r.updatedAt), lastSignedIn: parseDate(r.lastSignedIn) }; }
function parseTeam(r: any): Team { return { id: r.id, name: r.name, description: r.description, createdAt: parseDate(r.createdAt), updatedAt: parseDate(r.updatedAt) }; }
function parseGoal(r: any): Goal { return { id: r.id, title: r.title, description: r.description, level: r.level || 'company', parentGoalId: r.parentGoalId, teamId: r.teamId, createdById: r.createdById, targetValue: r.targetValue ?? 100, currentValue: r.currentValue ?? 0, status: r.status || 'active', deadline: r.deadline ? parseDate(r.deadline) : null, createdAt: parseDate(r.createdAt), updatedAt: parseDate(r.updatedAt) }; }
function parseAction(r: any): Action { return { id: r.id, userId: r.userId, goalId: r.goalId, title: r.title, content: r.content || '', actionStatus: r.actionStatus ?? 'planned', assignedById: r.assignedById, assignmentNote: r.assignmentNote, aiMeaning: r.aiMeaning, aiWhyImportant: r.aiWhyImportant, aiImpactScore: r.aiImpactScore ?? 5, aiImpactReason: r.aiImpactReason, aiDifficulty: r.aiDifficulty, durationMinutes: r.durationMinutes ?? 30, difficulty: r.difficulty ?? 'medium', impact: r.impact ?? 'medium', contributionValue: r.contributionValue ?? 1, approvalBonus: r.approvalBonus ?? 0, feedbackBonus: r.feedbackBonus ?? 0, priority: r.priority ?? 'medium', importance: r.importance ?? 'medium', deadline: r.deadline ? parseDate(r.deadline) : null, approvalStatus: r.approvalStatus ?? 'pending', approvedById: r.approvedById, approvedAt: r.approvedAt ? parseDate(r.approvedAt) : null, approvalComment: r.approvalComment, rejectionReason: r.rejectionReason, comprehensiveScore: r.comprehensiveScore, comprehensiveScoreReason: r.comprehensiveScoreReason, praiseCount: r.praiseCount ?? 0, createdAt: parseDate(r.createdAt), updatedAt: parseDate(r.updatedAt) }; }
function parseFeedback(r: any): Feedback { return { id: r.id, fromUserId: r.fromUserId, toUserId: r.toUserId, actionId: r.actionId, content: r.content || '', isAiGenerated: r.isAiGenerated ?? 'no', createdAt: parseDate(r.createdAt) }; }
function parseNotification(r: any): Notification { return { id: r.id, userId: r.userId, type: r.type || 'info', title: r.title || '', message: r.message || '', isRead: r.isRead === 'yes' || r.isRead === true, createdAt: parseDate(r.createdAt) }; }
function parseReaction(r: any): Reaction { return { id: r.id, actionId: r.actionId, userId: r.userId, emoji: r.emoji || '👍', createdAt: parseDate(r.createdAt) }; }

class MockStore {
  private goalIdCounter = 1; private actionIdCounter = 1; private feedbackIdCounter = 1; private notificationIdCounter = 1; private reactionIdCounter = 1;
  goals: Goal[] = []; actions: Action[] = []; feedbacks: Feedback[] = []; notifications: Notification[] = []; teams: Team[] = []; users: User[] = []; reactions: Reaction[] = [];
  constructor() { this.loadData(); }
  private loadData(): void {
    try {
      console.log('[MockStore] Loading data from manus-export.json...');
      const rawData = manusData as any;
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
      console.log('[MockStore] Loaded: ' + this.users.length + ' users, ' + this.teams.length + ' teams, ' + this.goals.length + ' goals, ' + this.actions.length + ' actions');
    } catch (e) { console.error('[MockStore] Error:', e); this.loadDefaultData(); }
  }
  private loadDefaultData(): void {
    this.teams = [{ id: 1, name: '経営陣', description: 'CEO・経営幹部チーム', createdAt: new Date(), updatedAt: new Date() }];
    this.users = [{ id: 1, openId: 'dev-admin-001', name: 'Admin User', email: 'admin@example.com', loginMethod: 'dev', role: 'admin', position: 'ceo', teamId: 1, displayName: '管理者', avatarUrl: null, department: '経営企画部', jobTitle: 'CEO', bio: '開発用アドミンユーザー', createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() }];
  }
  getUserById(id: number): User | undefined { return this.users.find(u => u.id === id); }
  getUserByOpenId(openId: string): User | undefined { return this.users.find(u => u.openId === openId); }
  getAllUsers(): User[] { return this.users; }
  createGoal(data: Omit<Goal, 'id' | 'createdAt' | 'updatedAt'>): Goal { const goal: Goal = { ...data, id: this.goalIdCounter++, createdAt: new Date(), updatedAt: new Date() }; this.goals.push(goal); return goal; }
  getGoals(): Goal[] { return this.goals.filter(g => g.status !== 'archived'); }
  getGoalById(id: number): Goal | undefined { return this.goals.find(g => g.id === id); }
  updateGoal(id: number, data: Partial<Goal>): Goal | null { const i = this.goals.findIndex(g => g.id === id); if (i === -1) return null; this.goals[i] = { ...this.goals[i], ...data, updatedAt: new Date() }; return this.goals[i]; }
  deleteGoal(id: number): boolean { const i = this.goals.findIndex(g => g.id === id); if (i === -1) return false; this.goals.splice(i, 1); return true; }
  createAction(data: Omit<Action, 'id' | 'createdAt' | 'updatedAt'>): Action { const action: Action = { ...data, id: this.actionIdCounter++, createdAt: new Date(), updatedAt: new Date() }; this.actions.push(action); return action; }
  getActions(): Action[] { return this.actions; }
  getActionById(id: number): Action | undefined { return this.actions.find(a => a.id === id); }
  getActionsByUserId(userId: number): Action[] { return this.actions.filter(a => a.userId === userId); }
  updateAction(id: number, data: Partial<Action>): Action | null { const i = this.actions.findIndex(a => a.id === id); if (i === -1) return null; this.actions[i] = { ...this.actions[i], ...data, updatedAt: new Date() }; return this.actions[i]; }
  deleteAction(id: number): boolean { const i = this.actions.findIndex(a => a.id === id); if (i === -1) return false; this.actions.splice(i, 1); return true; }
  getPendingActions(): Action[] { return this.actions.filter(a => a.approvalStatus === 'pending' && a.actionStatus === 'completed'); }
  createFeedback(data: Omit<Feedback, 'id' | 'createdAt'>): Feedback { const fb: Feedback = { ...data, id: this.feedbackIdCounter++, createdAt: new Date() }; this.feedbacks.push(fb); return fb; }
  getFeedbacks(): Feedback[] { return this.feedbacks; }
  getFeedbacksForUser(userId: number): Feedback[] { return this.feedbacks.filter(f => f.toUserId === userId); }
  getFeedbacksFromUser(userId: number): Feedback[] { return this.feedbacks.filter(f => f.fromUserId === userId); }
  getFeedbackById(id: number): Feedback | undefined { return this.feedbacks.find(f => f.id === id); }
  createNotification(data: Omit<Notification, 'id' | 'createdAt'>): Notification { const n: Notification = { ...data, id: this.notificationIdCounter++, createdAt: new Date() }; this.notifications.push(n); return n; }
  getNotificationsForUser(userId: number): Notification[] { return this.notifications.filter(n => n.userId === userId).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()); }
  markNotificationAsRead(id: number): boolean { const n = this.notifications.find(x => x.id === id); if (!n) return false; n.isRead = true; return true; }
  markAllNotificationsAsRead(userId: number): number { let c = 0; for (const n of this.notifications) { if (n.userId === userId && !n.isRead) { n.isRead = true; c++; } } return c; }
  getTeams(): Team[] { return this.teams; }
  getTeamById(id: number): Team | undefined { return this.teams.find(t => t.id === id); }
  getReactionsForAction(actionId: number): Reaction[] { return this.reactions.filter(r => r.actionId === actionId); }
  addReaction(data: Omit<Reaction, 'id' | 'createdAt'>): Reaction { const r: Reaction = { ...data, id: this.reactionIdCounter++, createdAt: new Date() }; this.reactions.push(r); return r; }
  removeReaction(actionId: number, userId: number, emoji: string): boolean { const i = this.reactions.findIndex(r => r.actionId === actionId && r.userId === userId && r.emoji === emoji); if (i === -1) return false; this.reactions.splice(i, 1); return true; }
}

export const mockStore = new MockStore();
`;

fs.writeFileSync('server/mockStore.ts', content, 'utf8');
console.log('File written:', fs.statSync('server/mockStore.ts').size, 'bytes');
