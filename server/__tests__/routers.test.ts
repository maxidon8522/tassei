import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "../routers";
import { COOKIE_NAME } from "../shared/const";
import type { TrpcContext } from "./_core/context";

// Mock the database functions
vi.mock("../db", () => ({
  getAllGoals: vi.fn().mockResolvedValue([
    { id: 1, title: "Company Goal", level: "company", status: "active", currentValue: 50, targetValue: 100 },
    { id: 2, title: "Department Goal", level: "department", parentGoalId: 1, status: "active", currentValue: 30, targetValue: 100 },
  ]),
  getGoalsByLevel: vi.fn().mockResolvedValue([
    { id: 1, title: "Company Goal", level: "company", status: "active" },
  ]),
  getGoalById: vi.fn().mockResolvedValue({ id: 1, title: "Test Goal", level: "company", status: "active", currentValue: 50, targetValue: 100 }),
  createGoal: vi.fn().mockResolvedValue({ id: 3, title: "New Goal", level: "individual" }),
  updateGoal: vi.fn().mockResolvedValue(undefined),
  deleteGoal: vi.fn().mockResolvedValue(undefined),
  getChildGoals: vi.fn().mockResolvedValue([]),
  incrementGoalProgress: vi.fn().mockResolvedValue(undefined),
  getGoalProgress: vi.fn().mockResolvedValue({ current: 50, target: 100, percentage: 50 }),
  
  getActionsByUser: vi.fn().mockResolvedValue([
    { id: 1, userId: 1, content: "Test action", goalId: 1, contributionValue: 1, createdAt: new Date() },
  ]),
  getAllActions: vi.fn().mockResolvedValue([
    { id: 1, userId: 1, content: "Test action", goalId: 1, contributionValue: 1, createdAt: new Date() },
  ]),
  getActionsByGoal: vi.fn().mockResolvedValue([]),
  getActionById: vi.fn().mockResolvedValue({ id: 1, userId: 1, content: "Test action", goalId: 1, contributionValue: 1, createdAt: new Date() }),
  createAction: vi.fn().mockImplementation((data) => Promise.resolve({ 
    id: 2, 
    userId: 1, 
    title: data.title || "大学4校に営業メール送信", 
    content: data.content || "New action", 
    goalId: data.goalId || 1, 
    contributionValue: data.contributionValue || 1,
    approvalStatus: data.approvalStatus || "pending",
    actionStatus: data.actionStatus || "completed",
  })),
  updateAction: vi.fn().mockResolvedValue(undefined),
  deleteAction: vi.fn().mockResolvedValue(undefined),
  decrementGoalProgress: vi.fn().mockResolvedValue(undefined),
  
  getFeedbacksForUser: vi.fn().mockResolvedValue([
    { id: 1, fromUserId: 2, toUserId: 1, content: "Great job!", isAiGenerated: "no", createdAt: new Date() },
  ]),
  getFeedbacksFromUser: vi.fn().mockResolvedValue([]),
  getFeedbacksByAction: vi.fn().mockResolvedValue([]),
  createFeedback: vi.fn().mockResolvedValue({ id: 2, fromUserId: 1, toUserId: 2, content: "Well done!" }),
  
  getAllTeams: vi.fn().mockResolvedValue([
    { id: 1, name: "Engineering", description: "Engineering team" },
  ]),
  getTeamById: vi.fn().mockResolvedValue({ id: 1, name: "Engineering", description: "Engineering team" }),
  createTeam: vi.fn().mockResolvedValue({ id: 2, name: "Sales" }),
  updateTeam: vi.fn().mockResolvedValue(undefined),
  deleteTeam: vi.fn().mockResolvedValue(undefined),
  getUsersByTeam: vi.fn().mockResolvedValue([]),
  getTeamActionsStats: vi.fn().mockResolvedValue({ total: 10, byGoal: [] }),
  
  getAllUsers: vi.fn().mockResolvedValue([
    { id: 1, openId: "user1", name: "Test User", role: "admin" },
  ]),
  getUserById: vi.fn().mockResolvedValue({ id: 1, openId: "user1", name: "Test User", role: "admin" }),
  getUserStats: vi.fn().mockResolvedValue({ totalActions: 5, totalContribution: 10, feedbacksReceived: 2 }),
  updateUserTeam: vi.fn().mockResolvedValue(undefined),
  updateUserRole: vi.fn().mockResolvedValue(undefined),
  
  getSuggestionsForUser: vi.fn().mockResolvedValue([]),
  createActionSuggestion: vi.fn().mockResolvedValue({ id: 1, suggestion: "Try this action" }),
  markSuggestionCompleted: vi.fn().mockResolvedValue(undefined),
  getStagnantUsers: vi.fn().mockResolvedValue([]),
  
  // Invitation code functions
  createInvitationCode: vi.fn().mockResolvedValue({ id: 1, code: "TESTCODE", teamId: 1, createdById: 1 }),
  getInvitationCodeByCode: vi.fn().mockResolvedValue({ id: 1, code: "TESTCODE", teamId: 1, isActive: "yes", maxUses: 10, usedCount: 0, expiresAt: null }),
  getInvitationCodesByTeam: vi.fn().mockResolvedValue([{ id: 1, code: "TESTCODE", teamId: 1 }]),
  getAllInvitationCodes: vi.fn().mockResolvedValue([{ id: 1, code: "TESTCODE", teamId: 1, isActive: "yes" }]),
  incrementInvitationCodeUsage: vi.fn().mockResolvedValue(undefined),
  deactivateInvitationCode: vi.fn().mockResolvedValue(undefined),
  deleteInvitationCode: vi.fn().mockResolvedValue(undefined),
  
  // Email invitation functions
  createEmailInvitation: vi.fn().mockResolvedValue({ id: 1, email: "test@example.com", token: "testtoken", teamId: 1 }),
  getEmailInvitationByToken: vi.fn().mockResolvedValue({ id: 1, email: "test@example.com", token: "testtoken", teamId: 1, status: "pending", expiresAt: new Date(Date.now() + 86400000) }),
  getEmailInvitationsByEmail: vi.fn().mockResolvedValue([]),
  getAllEmailInvitations: vi.fn().mockResolvedValue([{ id: 1, email: "test@example.com", status: "pending" }]),
  getPendingEmailInvitations: vi.fn().mockResolvedValue([]),
  updateEmailInvitationStatus: vi.fn().mockResolvedValue(undefined),
  deleteEmailInvitation: vi.fn().mockResolvedValue(undefined),
  
  // Organization functions
  getOrganizationStructure: vi.fn().mockResolvedValue({ teams: [{ id: 1, name: "Engineering" }], users: [{ id: 1, name: "Test User", teamId: 1 }] }),
  
  // Position functions
  updateUserPosition: vi.fn().mockResolvedValue(undefined),
  
  // Reaction functions
  addReaction: vi.fn().mockResolvedValue({ id: 1, actionId: 1, userId: 1, emoji: "👏" }),
  removeReaction: vi.fn().mockResolvedValue(undefined),
  getReactionsByAction: vi.fn().mockResolvedValue([{ id: 1, actionId: 1, userId: 1, emoji: "👏" }]),
  getReactionCounts: vi.fn().mockResolvedValue([{ emoji: "👏", count: 1 }]),
  getUserReaction: vi.fn().mockResolvedValue(null),
  notifyAboutReaction: vi.fn().mockResolvedValue(undefined),
  
  // Notification functions
  notifyAboutNewAction: vi.fn().mockResolvedValue(undefined),
  createNotification: vi.fn().mockResolvedValue({ id: 1, userId: 1, type: "new_action", title: "Test", message: "Test message" }),
  getNotificationsForUser: vi.fn().mockResolvedValue([{ id: 1, userId: 1, type: "new_action", title: "Test", message: "Test message", isRead: "no", createdAt: new Date() }]),
  markNotificationAsRead: vi.fn().mockResolvedValue(undefined),
  markAllNotificationsAsRead: vi.fn().mockResolvedValue(undefined),
  getUnreadNotificationCount: vi.fn().mockResolvedValue(5),
  getUnreadNotificationsCount: vi.fn().mockResolvedValue({ count: 5 }),
  deleteNotification: vi.fn().mockResolvedValue(undefined),
  
  // Action feed functions
  getRecentActions: vi.fn().mockResolvedValue([{ id: 1, userId: 1, content: "Test action", goalId: 1, contributionValue: 1, createdAt: new Date() }]),
  getTeamActions: vi.fn().mockResolvedValue([{ id: 1, userId: 1, content: "Test action", goalId: 1, contributionValue: 1, createdAt: new Date() }]),
  getRecentActionsForExecutive: vi.fn().mockResolvedValue([{ id: 1, userId: 1, content: "Test action", goalId: 1, contributionValue: 1, createdAt: new Date() }]),
  getRecentActionsForManager: vi.fn().mockResolvedValue([{ id: 1, userId: 1, content: "Test action", goalId: 1, contributionValue: 1, createdAt: new Date() }]),
  
  // User helpers
  getExecutivesAndManagers: vi.fn().mockResolvedValue([{ id: 2, name: "Manager", position: "manager" }]),
  
  // Point calculation
  calculateContributionPoints: vi.fn().mockReturnValue(5),
  
  // All feedbacks
  getAllFeedbacks: vi.fn().mockResolvedValue([{ id: 1, fromUserId: 2, toUserId: 1, content: "Great job!", isAiGenerated: "no", createdAt: new Date() }]),
  
  // Feedback reply functions
  createFeedbackReply: vi.fn().mockResolvedValue({ id: 1, feedbackId: 1, userId: 1, content: "Thank you!" }),
  getFeedbackReplies: vi.fn().mockResolvedValue([{ id: 1, feedbackId: 1, userId: 1, content: "Thank you!", createdAt: new Date() }]),
  
  // Feedback reaction functions
  addFeedbackReaction: vi.fn().mockResolvedValue({ id: 1, feedbackId: 1, userId: 1, emoji: "👍" }),
  removeFeedbackReaction: vi.fn().mockResolvedValue(undefined),
  getFeedbackReactionCounts: vi.fn().mockResolvedValue([{ emoji: "👍", count: 1 }]),
  getUserFeedbackReaction: vi.fn().mockResolvedValue(null),
  
  // All feedbacks with details
  getAllFeedbacksWithDetails: vi.fn().mockResolvedValue([{ id: 1, fromUserId: 2, toUserId: 1, content: "Great job!", isAiGenerated: "no", createdAt: new Date(), fromUser: { id: 2, name: "User 2" }, toUser: { id: 1, name: "User 1" }, replies: [], reactionCounts: [], replyCount: 0 }]),
  
  // Notification functions for feedback
  notifyAboutFeedbackReply: vi.fn().mockResolvedValue(undefined),
  notifyAboutFeedbackReaction: vi.fn().mockResolvedValue(undefined),
}));

// Mock LLM
vi.mock("./_core/llm", () => ({
  invokeLLM: vi.fn().mockResolvedValue({
    choices: [{ message: { content: "AI generated response" } }],
  }),
}));

type CookieCall = {
  name: string;
  options: Record<string, unknown>;
};

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(role: "user" | "admin" = "user", position: "member" | "manager" | "ceo" = "member"): { ctx: TrpcContext; clearedCookies: CookieCall[] } {
  const clearedCookies: CookieCall[] = [];

  const user: AuthenticatedUser = {
    id: 1,
    openId: "sample-user",
    email: "sample@example.com",
    name: "Sample User",
    loginMethod: "manus",
    role,
    teamId: null,
    position,
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: (name: string, options: Record<string, unknown>) => {
        clearedCookies.push({ name, options });
      },
    } as TrpcContext["res"],
  };

  return { ctx, clearedCookies };
}

function createUnauthContext(): TrpcContext {
  return {
    user: null,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: vi.fn(),
    } as TrpcContext["res"],
  };
}

describe("auth.logout", () => {
  it("clears the session cookie and reports success", async () => {
    const { ctx, clearedCookies } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.auth.logout();

    expect(result).toEqual({ success: true });
    expect(clearedCookies).toHaveLength(1);
    expect(clearedCookies[0]?.name).toBe(COOKIE_NAME);
  });
});

describe("auth.me", () => {
  it("returns user when authenticated", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.auth.me();

    expect(result).toBeDefined();
    expect(result?.name).toBe("Sample User");
  });

  it("returns null when not authenticated", async () => {
    const ctx = createUnauthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.auth.me();

    expect(result).toBeNull();
  });
});

describe("goal router", () => {
  it("lists all goals for authenticated user", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.goal.list();

    expect(result).toHaveLength(2);
    expect(result[0].title).toBe("Company Goal");
  });

  it("gets goals by level", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.goal.byLevel({ level: "company" });

    expect(result).toHaveLength(1);
  });

  it("creates a new goal (executive only)", async () => {
    // Use executive position to create goals
    const { ctx } = createAuthContext("user", "ceo");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.goal.create({
      title: "New Goal",
      level: "individual",
    });

    expect(result.title).toBe("New Goal");
  });

  it("allows all members to create individual goals", async () => {
    const { ctx } = createAuthContext("user", "member");
    const caller = appRouter.createCaller(ctx);

    // All members can now create goals (level restrictions handled in frontend)
    const result = await caller.goal.create({
      title: "New Goal",
      level: "individual",
    });
    expect(result.title).toBe("New Goal");
  });

  it("gets goal progress", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.goal.progress({ id: 1 });

    expect(result.percentage).toBe(50);
  });
});

describe("action router", () => {
  it("lists user actions", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.action.list();

    expect(result).toHaveLength(1);
    expect(result[0].content).toBe("Test action");
  });

  it("creates a new action", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.action.create({
      title: "大学4校に営業メール送信",
      content: "New action",
      goalId: 1,
    });

    expect(result.content).toBe("New action");
    expect(result.title).toBe("大学4校に営業メール送信");
  });

  it("generates AI meaning for action", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.action.generateMeaning({ actionId: 1 });

    expect(result.meaning).toBe("AI generated response");
  });

  it("generates why important explanation", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.action.generateWhyImportant({ actionId: 1 });

    expect(result.whyImportant).toBe("AI generated response");
  });

  it("deletes own action successfully", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.action.delete({ id: 1 });

    expect(result).toEqual({ success: true });
  });

  it("admin can delete any action", async () => {
    const { ctx } = createAuthContext("admin");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.action.delete({ id: 1 });

    expect(result).toEqual({ success: true });
  });
});

describe("feedback router", () => {
  it("lists received feedbacks", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.feedback.received();

    expect(result).toHaveLength(1);
    expect(result[0].content).toBe("Great job!");
  });

  it("creates feedback", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.feedback.create({
      toUserId: 2,
      content: "Well done!",
    });

    expect(result.content).toBe("Well done!");
  });

  it("generates AI praise", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.feedback.generatePraise({ actionId: 1 });

    expect(result.praise).toBe("AI generated response");
  });
});

describe("team router", () => {
  it("lists all teams", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.team.list();

    expect(result).toHaveLength(1);
    expect(result[0].name).toBe("Engineering");
  });

  it("creates team (admin only)", async () => {
    const { ctx } = createAuthContext("admin");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.team.create({
      name: "Sales",
    });

    expect(result.name).toBe("Sales");
  });

  it("rejects team creation for non-admin", async () => {
    const { ctx } = createAuthContext("user");
    const caller = appRouter.createCaller(ctx);

    await expect(caller.team.create({ name: "Sales" })).rejects.toThrow();
  });
});

describe("user router", () => {
  it("lists all users (admin only)", async () => {
    const { ctx } = createAuthContext("admin");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.user.list();

    expect(result).toHaveLength(1);
  });

  it("gets user stats", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.user.stats();

    expect(result.totalActions).toBe(5);
    expect(result.totalContribution).toBe(10);
  });

  it("allows user list for all authenticated users", async () => {
    const { ctx } = createAuthContext("user");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.user.list();
    expect(Array.isArray(result)).toBe(true);
  });
});

describe("suggestion router", () => {
  it("lists suggestions for user", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.suggestion.list();

    expect(result).toEqual([]);
  });

  it("gets stagnant users (admin only)", async () => {
    const { ctx } = createAuthContext("admin");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.suggestion.stagnantUsers({ days: 7 });

    expect(result).toEqual([]);
  });
});

describe("invitation.codes router", () => {
  it("lists all invitation codes (admin only)", async () => {
    const { ctx } = createAuthContext("admin");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.invitation.codes.list();

    expect(result).toHaveLength(1);
    expect(result[0].code).toBe("TESTCODE");
  });

  it("creates invitation code (admin only)", async () => {
    const { ctx } = createAuthContext("admin");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.invitation.codes.create({
      teamId: 1,
      maxUses: 10,
      expiresInDays: 30,
    });

    expect(result.teamId).toBe(1);
  });

  it("validates invitation code (public)", async () => {
    const ctx = createUnauthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.invitation.codes.validate({ code: "TESTCODE" });

    expect(result.valid).toBe(true);
  });

  it("uses invitation code (authenticated)", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.invitation.codes.use({ code: "TESTCODE" });

    expect(result.success).toBe(true);
  });

  it("deactivates invitation code (admin only)", async () => {
    const { ctx } = createAuthContext("admin");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.invitation.codes.deactivate({ id: 1 });

    expect(result.success).toBe(true);
  });

  it("deletes invitation code (admin only)", async () => {
    const { ctx } = createAuthContext("admin");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.invitation.codes.delete({ id: 1 });

    expect(result.success).toBe(true);
  });

  it("rejects code creation for non-admin", async () => {
    const { ctx } = createAuthContext("user");
    const caller = appRouter.createCaller(ctx);

    await expect(caller.invitation.codes.create({ teamId: 1 })).rejects.toThrow();
  });
});

describe("invitation.email router", () => {
  it("lists all email invitations (admin only)", async () => {
    const { ctx } = createAuthContext("admin");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.invitation.email.list();

    expect(result).toHaveLength(1);
  });

  it("sends email invitation (admin only)", async () => {
    const { ctx } = createAuthContext("admin");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.invitation.email.send({
      email: "newuser@example.com",
      teamId: 1,
      expiresInDays: 7,
    });

    expect(result.success).toBe(true);
    expect(result.inviteUrl).toContain("/join?token=");
  });

  it("validates email token (public)", async () => {
    const ctx = createUnauthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.invitation.email.validateToken({ token: "testtoken" });

    expect(result.valid).toBe(true);
  });

  it("accepts email invitation (authenticated)", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.invitation.email.accept({ token: "testtoken" });

    expect(result.success).toBe(true);
  });

  it("deletes email invitation (admin only)", async () => {
    const { ctx } = createAuthContext("admin");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.invitation.email.delete({ id: 1 });

    expect(result.success).toBe(true);
  });

  it("rejects email invitation for non-admin", async () => {
    const { ctx } = createAuthContext("user");
    const caller = appRouter.createCaller(ctx);

    await expect(caller.invitation.email.send({ email: "test@example.com" })).rejects.toThrow();
  });
});

describe("organization router", () => {
  it("gets organization structure", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.organization.structure();

    expect(result.teams).toHaveLength(1);
    expect(result.users).toHaveLength(1);
  });

  it("gets team members", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.organization.teamMembers({ teamId: 1 });

    expect(result).toEqual([]);
  });

  it("gets unassigned users (admin only)", async () => {
    const { ctx } = createAuthContext("admin");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.organization.unassignedUsers();

    // Users without teamId are considered unassigned
    expect(Array.isArray(result)).toBe(true);
  });

  it("rejects unassigned users for non-admin", async () => {
    const { ctx } = createAuthContext("user");
    const caller = appRouter.createCaller(ctx);

    await expect(caller.organization.unassignedUsers()).rejects.toThrow();
  });
});


describe("position router", () => {
  it("updates user position (admin only)", async () => {
    const { ctx } = createAuthContext("admin");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.position.update({
      userId: 2,
      position: "manager",
    });

    expect(result.success).toBe(true);
  });

  it("rejects position update for non-admin", async () => {
    const { ctx } = createAuthContext("user");
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.position.update({ userId: 2, position: "manager" })
    ).rejects.toThrow();
  });
});

describe("reaction router", () => {
  it("adds reaction to action", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.reaction.add({
      actionId: 1,
      emoji: "👏",
    });

    expect(result.id).toBe(1);
    expect(result.emoji).toBe("👏");
  });

  it("removes reaction from action", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.reaction.remove({
      actionId: 1,
      emoji: "👏",
    });

    expect(result.success).toBe(true);
  });

  it("gets reaction counts for action", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.reaction.byAction({ actionId: 1 });

    expect(result).toHaveLength(1);
    expect(result[0].emoji).toBe("👏");
    expect(result[0].count).toBe(1);
  });

  it("rejects reaction for unauthenticated user", async () => {
    const ctx = createUnauthContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.reaction.add({ actionId: 1, emoji: "👏" })
    ).rejects.toThrow();
  });
});

describe("notification router", () => {
  it("lists notifications for user", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.notification.list();

    expect(result).toHaveLength(1);
    expect(result[0].type).toBe("new_action");
  });

  it("gets unread count", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.notification.unreadCount();

    expect(result.count).toBe(5);
  });

  it("marks notification as read", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.notification.markRead({ id: 1 });

    expect(result.success).toBe(true);
  });

  it("marks all notifications as read", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.notification.markAllRead();

    expect(result.success).toBe(true);
  });

  it("deletes notification", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.notification.delete({ id: 1 });

    expect(result.success).toBe(true);
  });

  it("rejects notification list for unauthenticated user", async () => {
    const ctx = createUnauthContext();
    const caller = appRouter.createCaller(ctx);

    await expect(caller.notification.list()).rejects.toThrow();
  });
});

describe("actionFeed router", () => {
  it("gets recent actions (executive/manager only)", async () => {
    // Create context with executive position
    const clearedCookies: { name: string; options: Record<string, unknown> }[] = [];
    const ctx: TrpcContext = {
      user: {
        id: 1,
        openId: "exec-user",
        email: "exec@example.com",
        name: "Executive User",
        loginMethod: "manus",
        role: "admin",
        teamId: null,
        position: "ceo" as const,
        createdAt: new Date(),
        updatedAt: new Date(),
        lastSignedIn: new Date(),
      },
      req: {
        protocol: "https",
        headers: {},
      } as TrpcContext["req"],
      res: {
        clearCookie: (name: string, options: Record<string, unknown>) => {
          clearedCookies.push({ name, options });
        },
      } as TrpcContext["res"],
    };
    const caller = appRouter.createCaller(ctx);

    const result = await caller.actionFeed.recent({ limit: 10 });

    expect(result).toHaveLength(1);
  });

  it("returns own actions for regular members", async () => {
    const { ctx } = createAuthContext("user");
    const caller = appRouter.createCaller(ctx);

    // Members can access action feed but only see their own actions
    const result = await caller.actionFeed.recent({ limit: 10 });
    expect(Array.isArray(result)).toBe(true);
  });
});


describe("feedback reply and reaction", () => {
  it("adds reply to feedback", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.feedback.reply({
      feedbackId: 1,
      content: "Thank you!",
    });

    // reply returns the created reply object
    expect(result.id).toBe(1);
    expect(result.content).toBe("Thank you!");
  });

  it("adds reaction to feedback", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.feedback.addReaction({
      feedbackId: 1,
      emoji: "👍",
    });

    // addReaction returns the created reaction object
    expect(result.id).toBe(1);
    expect(result.emoji).toBe("👍");
  });

  it("removes reaction from feedback", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.feedback.removeReaction({
      feedbackId: 1,
      emoji: "👍",
    });

    expect(result.success).toBe(true);
  });

  it("gets all feedbacks with details", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.feedback.allWithDetails();

    expect(Array.isArray(result)).toBe(true);
  });

  it("rejects reply for unauthenticated user", async () => {
    const ctx = createUnauthContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.feedback.reply({ feedbackId: 1, content: "Test" })
    ).rejects.toThrow();
  });

  it("rejects reaction for unauthenticated user", async () => {
    const ctx = createUnauthContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.feedback.addReaction({ feedbackId: 1, emoji: "👍" })
    ).rejects.toThrow();
  });
});


describe("action skipApproval option", () => {
  it("creates action with skipApproval=true and approvalStatus=none", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.action.create({
      title: "自分のタスク",
      content: "承認不要のアクション",
      goalId: 1,
      skipApproval: true,
      actionStatus: "in_progress",
    });

    expect(result.content).toBe("承認不要のアクション");
    expect(result.approvalStatus).toBe("none");
  });

  it("creates action with skipApproval=false and approvalStatus=pending", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.action.create({
      title: "承認が必要なタスク",
      content: "承認待ちのアクション",
      goalId: 1,
      skipApproval: false,
      actionStatus: "completed",
    });

    expect(result.content).toBe("承認待ちのアクション");
    expect(result.approvalStatus).toBe("pending");
  });

  it("creates action without skipApproval defaults to pending", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.action.create({
      title: "デフォルトのタスク",
      content: "skipApprovalを指定しないアクション",
      goalId: 1,
    });

    expect(result.approvalStatus).toBe("pending");
  });
});
