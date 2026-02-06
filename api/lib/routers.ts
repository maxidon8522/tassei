import { initTRPC, TRPCError } from "@trpc/server";
import { z } from "zod";
import superjson from "superjson";
import type { Context } from "./context.js";
import { mockStore } from "./neonStore.js";
import { 
  notifyActionCreated, 
  notifyActionCompleted, 
  notifyApprovalRequest,
  notifyApprovalResult,
  getSlackStatus,
  isSlackEnabled 
} from "./slack.js";

const t = initTRPC.context<Context>().create({
  transformer: superjson,
});

export const router = t.router;
export const publicProcedure = t.procedure;
const protectedProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.user) {
    throw new TRPCError({ code: "UNAUTHORIZED" });
  }
  return next({ ctx: { ...ctx, user: ctx.user } });
});

export const appRouter = router({
  // ============================================
  // Auth
  // ============================================
  auth: router({
    me: publicProcedure.query(({ ctx }) => {
      if (ctx.user) {
        return ctx.user;
      }
      return null;
    }),
    logout: protectedProcedure.mutation(({ ctx }) => {
      // Clear the mockUserId cookie (not session)
      ctx.res.clearCookie?.("mockUserId");
      return { success: true };
    }),
    // ログイン用: デモユーザー一覧（public）
    demoUsers: publicProcedure.query(() => {
      return mockStore.users.map(u => ({
        id: u.id,
        name: u.name,
        displayName: u.displayName,
        email: u.email,
        avatarUrl: u.avatarUrl,
        position: u.position,
      }));
    }),
    mockLogin: publicProcedure
      .input(z.object({ userId: z.number() }))
      .mutation(({ ctx, input }) => {
        const user = mockStore.getUserById(input.userId);
        if (!user) {
          throw new TRPCError({ code: "NOT_FOUND", message: "ユーザーが見つかりません" });
        }
        // Set cookie for session (in real app, would use proper session management)
        ctx.res.cookie?.("mockUserId", String(input.userId), { 
          httpOnly: true, 
          maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
        });
        return { success: true, user };
      }),
  }),

  // ============================================
  // Goals - 完全なCRUD
  // ============================================
  goal: router({
    list: protectedProcedure.query(async () => {
      const goals = await mockStore.getGoalsAsync();
      return goals.map(g => ({
        ...g,
        progress: (g.targetValue ?? 0) > 0 ? Math.round(((g.currentValue ?? 0) / (g.targetValue ?? 1)) * 100) : 0,
      }));
    }),

    byId: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const goal = await mockStore.getGoalByIdAsync(input.id);
        if (!goal) throw new TRPCError({ code: "NOT_FOUND" });
        return {
          ...goal,
          progress: (goal.targetValue ?? 0) > 0 ? Math.round(((goal.currentValue ?? 0) / (goal.targetValue ?? 1)) * 100) : 0,
        };
      }),

    create: protectedProcedure
      .input(z.object({
        title: z.string().min(1),
        description: z.string().optional(),
        level: z.enum(["company", "department", "individual"]),
        parentGoalId: z.number().optional(),
        teamId: z.number().optional(),
        targetValue: z.number().optional(),
        deadline: z.coerce.date().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const goal = await mockStore.createGoalAsync({
          title: input.title,
          description: input.description || null,
          level: input.level,
          parentGoalId: input.parentGoalId || null,
          teamId: input.teamId || ctx.user.teamId || null,
          createdById: ctx.user.id,
          targetValue: input.targetValue || 100,
          currentValue: 0,
          status: "active",
          deadline: input.deadline || null,
        });
        return { ...goal, progress: 0 };
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        title: z.string().optional(),
        description: z.string().optional(),
        currentValue: z.number().optional(),
        targetValue: z.number().optional(),
        status: z.enum(["active", "completed", "archived"]).optional(),
        deadline: z.coerce.date().optional(),
      }))
      .mutation(async ({ input }) => {
        const goal = await mockStore.updateGoalAsync(input.id, input);
        if (!goal) throw new TRPCError({ code: "NOT_FOUND" });
        return {
          ...goal,
          progress: (goal.targetValue ?? 0) > 0 ? Math.round(((goal.currentValue ?? 0) / (goal.targetValue ?? 1)) * 100) : 0,
        };
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const success = await mockStore.deleteGoalAsync(input.id);
        if (!success) throw new TRPCError({ code: "NOT_FOUND" });
        return { success: true };
      }),

    updateProgress: protectedProcedure
      .input(z.object({ id: z.number(), currentValue: z.number() }))
      .mutation(async ({ input }) => {
        const goal = await mockStore.updateGoalAsync(input.id, { currentValue: input.currentValue });
        if (!goal) throw new TRPCError({ code: "NOT_FOUND" });
        return {
          ...goal,
          progress: (goal.targetValue ?? 0) > 0 ? Math.round(((goal.currentValue ?? 0) / (goal.targetValue ?? 1)) * 100) : 0,
        };
      }),
  }),

  // ============================================
  // Actions - 完全なCRUD
  // ============================================
  action: router({
    list: protectedProcedure
      .input(z.object({ limit: z.number().optional() }).optional())
      .query(async ({ ctx, input }) => {
        const actions = await mockStore.getActionsAsync({ userId: ctx.user.id, limit: input?.limit });
        const results = await Promise.all(actions.map(async a => ({
          ...a,
          user: await mockStore.getUserByIdAsync(a.userId),
          goal: a.goalId ? await mockStore.getGoalByIdAsync(a.goalId) : null,
        })));
        return results;
      }),

    all: protectedProcedure
      .input(z.object({ limit: z.number().optional() }).optional())
      .query(async ({ input }) => {
        const actions = await mockStore.getActionsAsync({ limit: input?.limit });
        const results = await Promise.all(actions.map(async a => ({
          ...a,
          user: await mockStore.getUserByIdAsync(a.userId),
          goal: a.goalId ? await mockStore.getGoalByIdAsync(a.goalId) : null,
        })));
        return results;
      }),

    byId: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const action = await mockStore.getActionByIdAsync(input.id);
        if (!action) throw new TRPCError({ code: "NOT_FOUND" });
        return {
          ...action,
          user: await mockStore.getUserByIdAsync(action.userId),
          goal: action.goalId ? await mockStore.getGoalByIdAsync(action.goalId) : null,
        };
      }),

    inProgress: protectedProcedure.query(async ({ ctx }) => {
      const allActions = await mockStore.getActionsAsync({ userId: ctx.user.id });
      const filtered = allActions.filter(a => 
        a.actionStatus === "planned" || a.actionStatus === "in_progress"
      );
      return Promise.all(filtered.map(async a => ({
        ...a,
        user: await mockStore.getUserByIdAsync(a.userId),
        goal: a.goalId ? await mockStore.getGoalByIdAsync(a.goalId) : null,
      })));
    }),

    pending: protectedProcedure.query(async ({ ctx }) => {
      const allActions = await mockStore.getActionsAsync({ userId: ctx.user.id });
      const filtered = allActions.filter(a => 
        a.actionStatus === "completed" && a.approvalStatus === "pending"
      );
      return Promise.all(filtered.map(async a => ({
        ...a,
        user: await mockStore.getUserByIdAsync(a.userId),
        goal: a.goalId ? await mockStore.getGoalByIdAsync(a.goalId) : null,
      })));
    }),

    approved: protectedProcedure.query(async ({ ctx }) => {
      const allActions = await mockStore.getActionsAsync({ userId: ctx.user.id });
      const filtered = allActions.filter(a => a.actionStatus === "approved");
      return Promise.all(filtered.map(async a => ({
        ...a,
        user: await mockStore.getUserByIdAsync(a.userId),
        goal: a.goalId ? await mockStore.getGoalByIdAsync(a.goalId) : null,
      })));
    }),

    rejected: protectedProcedure.query(async ({ ctx }) => {
      const allActions = await mockStore.getActionsAsync({ userId: ctx.user.id });
      const filtered = allActions.filter(a => a.actionStatus === "rejected");
      return Promise.all(filtered.map(async a => ({
        ...a,
        user: await mockStore.getUserByIdAsync(a.userId),
        goal: a.goalId ? await mockStore.getGoalByIdAsync(a.goalId) : null,
      })));
    }),

    // マネージャー用：自分が承認すべきアクション（他のユーザーの承認待ち）
    pendingApprovals: protectedProcedure.query(async ({ ctx }) => {
      // マネージャー以上のみアクセス可能
      if (ctx.user.position !== "manager" && ctx.user.position !== "ceo") {
        return [];
      }
      const allActions = await mockStore.getActionsAsync({});
      const filtered = allActions.filter(a => 
        a.userId !== ctx.user.id &&  // 自分のアクションは除外
        a.actionStatus === "completed" && 
        a.approvalStatus === "pending"
      );
      return Promise.all(filtered.map(async a => ({
        ...a,
        user: await mockStore.getUserByIdAsync(a.userId),
        goal: a.goalId ? await mockStore.getGoalByIdAsync(a.goalId) : null,
      })));
    }),

    // 自分がメンションされているアクション
    mentioned: protectedProcedure.query(async ({ ctx }) => {
      const actions = await mockStore.getMentionedActionsForUserAsync(ctx.user.id);
      return Promise.all(actions.map(async a => ({
        ...a,
        user: await mockStore.getUserByIdAsync(a.userId),
        goal: a.goalId ? await mockStore.getGoalByIdAsync(a.goalId) : null,
      })));
    }),

    // 自分が共同作業者として参加しているアクション
    collaborated: protectedProcedure.query(async ({ ctx }) => {
      const actions = await mockStore.getCollaboratedActionsForUserAsync(ctx.user.id);
      return Promise.all(actions.map(async a => ({
        ...a,
        user: await mockStore.getUserByIdAsync(a.userId),
        goal: a.goalId ? await mockStore.getGoalByIdAsync(a.goalId) : null,
      })));
    }),

    create: protectedProcedure
      .input(z.object({
        title: z.string().optional(),
        content: z.string().min(1),
        goalId: z.number().optional(),
        durationMinutes: z.number().optional(),
        priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
        importance: z.enum(["low", "medium", "high", "critical"]).optional(),
        deadline: z.coerce.date().optional(),
        mentionUserIds: z.array(z.number()).optional(),
        collaboratorUserIds: z.array(z.number()).optional(),
        approvalRequestedToId: z.number().optional(),  // 承認依頼先のユーザーID
      }))
      .mutation(async ({ ctx, input }) => {
        const action = await mockStore.createActionAsync({
          userId: ctx.user.id,
          goalId: input.goalId || null,
          title: input.title || null,
          content: input.content,
          actionStatus: "planned",
          assignedById: null,
          assignmentNote: null,
          aiMeaning: null,
          aiWhyImportant: null,
          aiImpactScore: 5,
          aiImpactReason: null,
          aiDifficulty: null,
          durationMinutes: input.durationMinutes || 30,
          difficulty: "medium",
          impact: "medium",
          contributionValue: 1,
          approvalBonus: 0,
          feedbackBonus: 0,
          priority: input.priority || "medium",
          importance: input.importance || "medium",
          deadline: input.deadline || null,
          approvalStatus: "pending",
          approvalRequestedToId: input.approvalRequestedToId || null,  // 承認依頼先
          approvedById: null,
          approvedAt: null,
          approvalComment: null,
          rejectionReason: null,
          comprehensiveScore: null,
          comprehensiveScoreReason: null,
          praiseCount: 0,
        });

        if (action.goalId) {
          const goal = await mockStore.getGoalByIdAsync(action.goalId);
          if (goal) {
            await mockStore.updateGoalAsync(goal.id, { currentValue: (goal.currentValue ?? 0) + 1 });
          }
        }

        // メンション/共同作業者を保存
        if (input.mentionUserIds?.length) {
          for (const userId of input.mentionUserIds) {
            await mockStore.addActionMentionAsync(action.id, userId);
          }
        }
        if (input.collaboratorUserIds?.length) {
          for (const userId of input.collaboratorUserIds) {
            await mockStore.addActionCollaboratorAsync(action.id, userId);
          }
        }

        // Slack通知: アクション作成
        const goal = action.goalId ? await mockStore.getGoalByIdAsync(action.goalId) : null;
        notifyActionCreated({
          actionId: action.id,
          actionTitle: action.title,  // タイトルを追加
          actionContent: action.content,
          userName: ctx.user.displayName || ctx.user.name || "ユーザー",
          userId: ctx.user.id,
          userSlackId: (ctx.user as any).slackUserId,  // Slackメンション用
          userSlackUsername: (ctx.user as any).slackUsername,  // Slack表示名
          goalTitle: goal?.title || undefined,
          deadline: action.deadline,
          priority: action.priority,
        }).catch(console.error);

        // 承認が必要な場合、マネージャーに通知
        if (action.approvalStatus === "pending") {
          // 承認依頼先のユーザー情報を取得
          const approver = input.approvalRequestedToId 
            ? await mockStore.getUserByIdAsync(input.approvalRequestedToId)
            : null;
          notifyApprovalRequest({
            actionId: action.id,
            actionTitle: action.title,  // タイトルを追加
            actionContent: action.content,
            requesterName: ctx.user.displayName || ctx.user.name || "ユーザー",
            requesterId: ctx.user.id,
            requesterSlackId: (ctx.user as any).slackUserId,
            requesterSlackUsername: (ctx.user as any).slackUsername,
            approverName: approver?.displayName || approver?.name || undefined,
            approverId: approver?.id,
            approverSlackId: (approver as any)?.slackUserId,
            approverSlackUsername: (approver as any)?.slackUsername,
            goalTitle: goal?.title || undefined,
            deadline: action.deadline,
            priority: action.priority,
          }).catch(console.error);
        }

        // userとgoalはctxから取得するか、nullを返す
        return {
          ...action,
          user: ctx.user,
          goal: goal,
        };
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        title: z.string().optional(),
        content: z.string().optional(),
        goalId: z.number().optional(),
        durationMinutes: z.number().optional(),
        priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
        importance: z.enum(["low", "medium", "high", "critical"]).optional(),
        deadline: z.coerce.date().optional(),
      }))
      .mutation(async ({ input }) => {
        const action = await mockStore.updateActionAsync(input.id, input);
        if (!action) throw new TRPCError({ code: "NOT_FOUND" });
        return {
          ...action,
          user: mockStore.getUserById(action.userId),
          goal: action.goalId ? mockStore.getGoalById(action.goalId) : null,
        };
      }),

    complete: protectedProcedure
      .input(z.object({ 
        id: z.number(),
        approvalRequestedToId: z.number().optional(),  // 承認依頼先のユーザーID
      }))
      .mutation(async ({ ctx, input }) => {
        // まず現在のアクションを取得
        const existingAction = await mockStore.getActionByIdAsync(input.id);
        if (!existingAction) throw new TRPCError({ code: "NOT_FOUND" });
        
        // すでに承認待ちの場合は、承認依頼を再送信しない
        const wasAlreadyPending = existingAction.approvalStatus === "pending";
        
        const updateData: any = {
          actionStatus: "completed",
          approvalStatus: "pending",
        };
        // 承認依頼先が指定されていれば更新
        if (input.approvalRequestedToId) {
          updateData.approvalRequestedToId = input.approvalRequestedToId;
        }
        const action = await mockStore.updateActionAsync(input.id, updateData);
        if (!action) throw new TRPCError({ code: "NOT_FOUND" });

        // Slack通知: アクション完了
        const goal = action.goalId ? await mockStore.getGoalByIdAsync(action.goalId) : null;
        notifyActionCompleted({
          actionId: action.id,
          actionTitle: action.title,  // タイトルを追加
          actionContent: action.content,
          userName: ctx.user.displayName || ctx.user.name || "ユーザー",
          userId: ctx.user.id,
          userSlackId: (ctx.user as any).slackUserId,  // Slackメンション用
          userSlackUsername: (ctx.user as any).slackUsername,  // Slack表示名
          goalTitle: goal?.title || undefined,
        }).catch(console.error);

        // 承認依頼先のユーザー情報を取得
        const approvalRequestedToId = input.approvalRequestedToId || (action as any).approvalRequestedToId;
        const approver = approvalRequestedToId 
          ? await mockStore.getUserByIdAsync(approvalRequestedToId)
          : null;

        // すでに承認待ちだった場合は再送信しない（作成時に既に送信済み）
        if (!wasAlreadyPending) {
          // 承認待ちになったので、マネージャーに通知
          notifyApprovalRequest({
            actionId: action.id,
            actionTitle: action.title,  // タイトルを追加
            actionContent: action.content,
            requesterName: ctx.user.displayName || ctx.user.name || "ユーザー",
            requesterId: ctx.user.id,
            requesterSlackId: (ctx.user as any).slackUserId,
            requesterSlackUsername: (ctx.user as any).slackUsername,
            approverName: approver?.displayName || approver?.name || undefined,
            approverId: approver?.id,
            approverSlackId: (approver as any)?.slackUserId,
            approverSlackUsername: (approver as any)?.slackUsername,
            goalTitle: goal?.title || undefined,
            deadline: action.deadline,
            priority: action.priority,
          }).catch(console.error);
        }

        return { success: true, action };
      }),

    approve: protectedProcedure
      .input(z.object({ id: z.number(), comment: z.string().optional() }))
      .mutation(async ({ ctx, input }) => {
        // まず現在のアクションを取得して権限チェック
        const existingAction = await mockStore.getActionByIdAsync(input.id);
        if (!existingAction) throw new TRPCError({ code: "NOT_FOUND" });

        // 承認依頼先が指定されている場合、その人のみ承認可能
        const requestedToId = (existingAction as any).approvalRequestedToId;
        if (requestedToId && requestedToId !== ctx.user.id) {
          throw new TRPCError({ 
            code: "FORBIDDEN", 
            message: "この承認依頼はあなた宛てではありません。指定された承認者のみが承認できます。" 
          });
        }

        const action = await mockStore.updateActionAsync(input.id, {
          actionStatus: "approved",
          approvalStatus: "approved",
          approvedById: ctx.user.id,
          approvedAt: new Date(),
          approvalComment: input.comment || null,
          approvalBonus: 5,
        });
        if (!action) throw new TRPCError({ code: "NOT_FOUND" });

        await mockStore.createNotificationAsync({
          userId: action.userId,
          type: "approval",
          title: "アクションが承認されました！🎉",
          message: action.title || action.content.slice(0, 50),
          isRead: "no",
          relatedActionId: action.id,
          relatedUserId: null,
        });

        // Slack通知: 承認結果
        const approver = await mockStore.getUserByIdAsync(ctx.user.id);
        notifyApprovalResult({
          actionId: action.id,
          actionContent: action.content,
          requesterUserId: action.userId,
          approverName: approver?.displayName || approver?.name || "マネージャー",
          approved: true,
          comment: input.comment,
        }).catch(console.error);

        return { success: true, action };
      }),

    reject: protectedProcedure
      .input(z.object({ id: z.number(), reason: z.string() }))
      .mutation(async ({ ctx, input }) => {
        // まず現在のアクションを取得して権限チェック
        const existingAction = await mockStore.getActionByIdAsync(input.id);
        if (!existingAction) throw new TRPCError({ code: "NOT_FOUND" });

        // 承認依頼先が指定されている場合、その人のみ却下可能
        const requestedToId = (existingAction as any).approvalRequestedToId;
        if (requestedToId && requestedToId !== ctx.user.id) {
          throw new TRPCError({ 
            code: "FORBIDDEN", 
            message: "この承認依頼はあなた宛てではありません。指定された承認者のみが却下できます。" 
          });
        }

        const action = await mockStore.updateActionAsync(input.id, {
          actionStatus: "rejected",
          approvalStatus: "rejected",
          rejectionReason: input.reason,
        });
        if (!action) throw new TRPCError({ code: "NOT_FOUND" });

        await mockStore.createNotificationAsync({
          userId: action.userId,
          type: "system",
          title: "アクションが差し戻されました",
          message: input.reason,
          isRead: "no",
          relatedActionId: action.id,
          relatedUserId: null,
        });

        // Slack通知: 却下結果
        const rejecter = await mockStore.getUserByIdAsync(ctx.user.id);
        notifyApprovalResult({
          actionId: action.id,
          actionContent: action.content,
          requesterUserId: action.userId,
          approverName: rejecter?.displayName || rejecter?.name || "マネージャー",
          approved: false,
          comment: input.reason,
        }).catch(console.error);

        return { success: true, action };
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const success = await mockStore.deleteActionAsync(input.id);
        if (!success) throw new TRPCError({ code: "NOT_FOUND" });
        return { success: true };
      }),

    generateMeaning: protectedProcedure
      .input(z.object({ actionId: z.number() }))
      .mutation(async ({ input }) => {
        const action = mockStore.getActionById(input.actionId);
        if (!action) throw new TRPCError({ code: "NOT_FOUND" });
        
        const meaning = `このアクションは、チームの目標達成に向けた重要な一歩です。${action.content.slice(0, 30)}...という取り組みを通じて、組織全体の成長に貢献しています。`;
        await mockStore.updateActionAsync(input.actionId, { aiMeaning: meaning });
        
        return { meaning };
      }),

    generateWhyImportant: protectedProcedure
      .input(z.object({ actionId: z.number() }))
      .mutation(async ({ input }) => {
        const action = mockStore.getActionById(input.actionId);
        if (!action) throw new TRPCError({ code: "NOT_FOUND" });
        
        const whyImportant = `このアクションが重要な理由は、チームの目標達成に直接貢献するからです。継続的な努力が大きな成果につながります。`;
        await mockStore.updateActionAsync(input.actionId, { aiWhyImportant: whyImportant });
        
        return { whyImportant };
      }),

    stats: protectedProcedure.query(({ ctx }) => {
      const userActions = mockStore.getActions({ userId: ctx.user.id });
      const completedActions = userActions.filter(a => a.actionStatus === "completed" || a.actionStatus === "approved");
      const approvedActions = userActions.filter(a => a.approvalStatus === "approved");
      const pendingActions = userActions.filter(a => a.approvalStatus === "pending");
      
      return {
        total: userActions.length,
        completed: completedActions.length,
        approved: approvedActions.length,
        pending: pendingActions.length,
        totalPoints: completedActions.reduce((sum, a) => sum + (a.contributionValue ?? 0) + (a.approvalBonus ?? 0) + (a.feedbackBonus ?? 0), 0),
      };
    }),

    edit: protectedProcedure
      .input(z.object({
        id: z.number(),
        title: z.string().optional(),
        content: z.string().optional(),
        goalId: z.number().nullable().optional(),
        durationMinutes: z.number().optional(),
        priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
        importance: z.enum(["low", "medium", "high", "critical"]).optional(),
        deadline: z.string().optional(),
      }))
      .mutation(({ input }) => {
        const updateData: any = { ...input };
        delete updateData.id;
        if (input.deadline) {
          updateData.deadline = new Date(input.deadline);
        }
        const action = mockStore.updateAction(input.id, updateData);
        if (!action) throw new TRPCError({ code: "NOT_FOUND" });
        return {
          ...action,
          user: mockStore.getUserById(action.userId),
          goal: action.goalId ? mockStore.getGoalById(action.goalId) : null,
        };
      }),

    editOwn: protectedProcedure
      .input(z.object({
        id: z.number(),
        title: z.string().optional(),
        content: z.string().optional(),
        goalId: z.number().nullable().optional(),
        durationMinutes: z.number().optional(),
        priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
        importance: z.enum(["low", "medium", "high", "critical"]).optional(),
        deadline: z.string().optional(),
      }))
      .mutation(({ ctx, input }) => {
        const existingAction = mockStore.getActionById(input.id);
        if (!existingAction) throw new TRPCError({ code: "NOT_FOUND" });
        if (existingAction.userId !== ctx.user.id) {
          throw new TRPCError({ code: "FORBIDDEN", message: "自分のアクションのみ編集できます" });
        }
        
        const updateData: any = { ...input, approvalStatus: "pending" };
        delete updateData.id;
        if (input.deadline) {
          updateData.deadline = new Date(input.deadline);
        }
        
        const action = mockStore.updateAction(input.id, updateData);
        if (!action) throw new TRPCError({ code: "NOT_FOUND" });
        return {
          ...action,
          user: mockStore.getUserById(action.userId),
          goal: action.goalId ? mockStore.getGoalById(action.goalId) : null,
        };
      }),

    resubmit: protectedProcedure
      .input(z.object({
        id: z.number(),
        content: z.string().optional(),
      }))
      .mutation(({ ctx, input }) => {
        const existingAction = mockStore.getActionById(input.id);
        if (!existingAction) throw new TRPCError({ code: "NOT_FOUND" });
        if (existingAction.userId !== ctx.user.id) {
          throw new TRPCError({ code: "FORBIDDEN", message: "自分のアクションのみ再申請できます" });
        }
        
        const action = mockStore.updateAction(input.id, {
          content: input.content || existingAction.content,
          approvalStatus: "pending",
          actionStatus: "completed",
          rejectionReason: null,
        });
        if (!action) throw new TRPCError({ code: "NOT_FOUND" });
        return { success: true, action };
      }),

    evaluateImpact: protectedProcedure
      .input(z.object({ actionId: z.number() }))
      .mutation(({ input }) => {
        const action = mockStore.getActionById(input.actionId);
        if (!action) throw new TRPCError({ code: "NOT_FOUND" });
        
        // Simulate AI evaluation
        const score = Math.floor(Math.random() * 4) + 7; // 7-10
        const reason = `このアクションは組織の目標達成に大きく貢献しています。特に${action.content.slice(0, 20)}...という取り組みは、チーム全体の生産性向上に寄与しています。`;
        
        mockStore.updateAction(input.actionId, {
          aiImpactScore: score,
          aiImpactReason: reason,
        });
        
        return { score, reason };
      }),
  }),

  // ============================================
  // Feedback（称賛）
  // ============================================
  feedback: router({
    received: protectedProcedure.query(async ({ ctx }) => {
      const feedbacks = await mockStore.getFeedbacksForUserAsync(ctx.user.id);
      return Promise.all(feedbacks.map(async f => ({
        ...f,
        fromUser: await mockStore.getUserByIdAsync(f.fromUserId),
        action: f.actionId ? await mockStore.getActionByIdAsync(f.actionId) : null,
      })));
    }),

    sent: protectedProcedure.query(async ({ ctx }) => {
      const feedbacks = await mockStore.getFeedbacksFromUserAsync(ctx.user.id);
      return Promise.all(feedbacks.map(async f => ({
        ...f,
        fromUser: await mockStore.getUserByIdAsync(f.fromUserId),
        toUser: await mockStore.getUserByIdAsync(f.toUserId),
        action: f.actionId ? await mockStore.getActionByIdAsync(f.actionId) : null,
      })));
    }),

    // 全フィードバック（詳細付き）
    allWithDetails: protectedProcedure.query(async () => {
      const allFeedbacks = await mockStore.getFeedbacksAsync();
      const sorted = allFeedbacks.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      return Promise.all(sorted.map(async f => {
        const replies = await mockStore.getFeedbackRepliesAsync(f.id);
        const repliesWithUsers = await Promise.all(replies.map(async (r: any) => ({
          ...r,
          user: await mockStore.getUserByIdAsync(r.userId),
        })));
        return {
          ...f,
          fromUser: await mockStore.getUserByIdAsync(f.fromUserId),
          toUser: await mockStore.getUserByIdAsync(f.toUserId),
          action: f.actionId ? await mockStore.getActionByIdAsync(f.actionId) : null,
          replies: repliesWithUsers,
        };
      }));
    }),

    // 称賛受け取りランキング
    praiseRanking: protectedProcedure.query(async () => {
      const allFeedbacks = await mockStore.getFeedbacksAsync();
      const userPraiseCounts: Record<number, number> = {};
      
      for (const feedback of allFeedbacks) {
        userPraiseCounts[feedback.toUserId] = (userPraiseCounts[feedback.toUserId] || 0) + 1;
      }
      
      const results = await Promise.all(
        Object.entries(userPraiseCounts).map(async ([userId, count]) => ({
          user: await mockStore.getUserByIdAsync(parseInt(userId)),
          count,
        }))
      );
      
      return results
        .filter(item => item.user)
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);
    }),

    // 称賛送りランキング
    praiseGivenRanking: protectedProcedure.query(async () => {
      const allFeedbacks = await mockStore.getFeedbacksAsync();
      const userGivenCounts: Record<number, number> = {};
      
      for (const feedback of allFeedbacks) {
        userGivenCounts[feedback.fromUserId] = (userGivenCounts[feedback.fromUserId] || 0) + 1;
      }
      
      const results = await Promise.all(
        Object.entries(userGivenCounts).map(async ([userId, count]) => ({
          user: await mockStore.getUserByIdAsync(parseInt(userId)),
          count,
        }))
      );
      
      return results
        .filter(item => item.user)
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);
    }),

    create: protectedProcedure
      .input(z.object({
        toUserId: z.number(),
        actionId: z.number().optional(),
        content: z.string().min(1),
        isAiGenerated: z.boolean().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const feedback = await mockStore.createFeedbackAsync({
          fromUserId: ctx.user.id,
          toUserId: input.toUserId,
          actionId: input.actionId || null,
          content: input.content,
          isAiGenerated: input.isAiGenerated ? "yes" : "no",
        });
        return {
          ...feedback,
          fromUser: ctx.user,
        };
      }),

    generatePraise: protectedProcedure
      .input(z.object({ actionId: z.number() }))
      .mutation(async ({ input }) => {
        const action = await mockStore.getActionByIdAsync(input.actionId);
        if (!action) throw new TRPCError({ code: "NOT_FOUND" });
        
        const praise = `素晴らしいアクションですね！「${action.content.slice(0, 20)}...」という取り組みは、チーム全体にとって大きな価値があります。この調子で頑張ってください！🎉`;
        
        return { praise };
      }),

    // リプライ機能
    reply: protectedProcedure
      .input(z.object({ feedbackId: z.number(), content: z.string() }))
      .mutation(async ({ ctx, input }) => {
        const feedback = await mockStore.getFeedbacksAsync().then(f => f.find(fb => fb.id === input.feedbackId));
        if (!feedback) throw new TRPCError({ code: "NOT_FOUND", message: "フィードバックが見つかりません" });
        
        const reply = await mockStore.createFeedbackReplyAsync({
          feedbackId: input.feedbackId,
          userId: ctx.user.id,
          content: input.content,
        });
        
        return { success: true, reply };
      }),

    // リアクション機能（将来実装）
    addReaction: protectedProcedure
      .input(z.object({ feedbackId: z.number(), emoji: z.string() }))
      .mutation(({ input }) => {
        // TODO: 将来的にリアクションテーブルに保存
        console.log(`Add reaction ${input.emoji} to feedback ${input.feedbackId}`);
        return { success: true };
      }),

    removeReaction: protectedProcedure
      .input(z.object({ feedbackId: z.number(), emoji: z.string() }))
      .mutation(({ input }) => {
        // TODO: 将来的にリアクションテーブルから削除
        console.log(`Remove reaction ${input.emoji} from feedback ${input.feedbackId}`);
        return { success: true };
      }),
  }),

  // ============================================
  // User
  // ============================================
  user: router({
    list: protectedProcedure.query(async () => {
      return mockStore.getAllUsersAsync();
    }),

    profile: protectedProcedure.query(async ({ ctx }) => {
      const user = await mockStore.getUserByIdAsync(ctx.user.id);
      if (!user) throw new TRPCError({ code: "NOT_FOUND" });
      const teams = await mockStore.getTeamsAsync();
      const team = user.teamId ? teams.find(t => t.id === user.teamId) : null;
      return {
        ...user,
        team: team ? { id: team.id, name: team.name } : null,
      };
    }),

    // ログイン用: メールアドレスでユーザーを検索（public）
    findByEmail: publicProcedure
      .input(z.object({ email: z.string().email() }))
      .query(({ input }) => {
        const user = mockStore.users.find(u => u.email === input.email);
        if (!user) return null;
        // セキュリティのため、必要最小限の情報のみ返す
        return {
          id: user.id,
          name: user.name,
          displayName: user.displayName,
          email: user.email,
        };
      }),

    byId: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(({ input }) => {
        const user = mockStore.getUserById(input.id);
        if (!user) throw new TRPCError({ code: "NOT_FOUND" });
        return user;
      }),

    updateTeam: protectedProcedure
      .input(z.object({ userId: z.number(), teamId: z.number() }))
      .mutation(({ input }) => {
        const success = mockStore.updateUserTeam(input.userId, input.teamId);
        if (!success) throw new TRPCError({ code: "NOT_FOUND" });
        return { success: true };
      }),

    updateRole: protectedProcedure
      .input(z.object({ userId: z.number(), role: z.enum(["user", "admin"]) }))
      .mutation(({ input }) => {
        const user = mockStore.getUserById(input.userId);
        if (!user) throw new TRPCError({ code: "NOT_FOUND" });
        user.role = input.role;
        user.updatedAt = new Date();
        return { success: true };
      }),

    updateProfile: protectedProcedure
      .input(z.object({
        displayName: z.string().optional(),
        avatarUrl: z.string().nullable().optional(),
        department: z.string().optional(),
        jobTitle: z.string().optional(),
        bio: z.string().optional(),
        slackUserId: z.string().nullable().optional(),  // Slack連携用 (U1234567890形式)
        slackUsername: z.string().nullable().optional(),  // Slackメンション時の表示名
      }))
      .mutation(async ({ ctx, input }) => {
        const user = await mockStore.getUserByIdAsync(ctx.user.id);
        if (!user) throw new TRPCError({ code: "NOT_FOUND" });
        
        const updates: Record<string, any> = {};
        if (input.displayName !== undefined) updates.displayName = input.displayName;
        if (input.avatarUrl !== undefined) updates.avatarUrl = input.avatarUrl;
        if (input.department !== undefined) updates.department = input.department;
        if (input.jobTitle !== undefined) updates.jobTitle = input.jobTitle;
        if (input.bio !== undefined) updates.bio = input.bio;
        if (input.slackUserId !== undefined) updates.slackUserId = input.slackUserId;
        if (input.slackUsername !== undefined) updates.slackUsername = input.slackUsername;
        updates.updatedAt = new Date();
        
        await mockStore.updateUserAsync(ctx.user.id, updates);
        return { success: true };
      }),

    uploadAvatar: protectedProcedure
      .input(z.object({
        base64Data: z.string(),
        mimeType: z.string(),
      }))
      .mutation(async ({ ctx, input }) => {
        // In a real app, you would upload to a storage service
        // For now, just return the base64 as a data URL
        const url = `data:${input.mimeType};base64,${input.base64Data}`;
        return { url };
      }),

    stats: protectedProcedure.query(({ ctx }) => {
      const userActions = mockStore.getActions({ userId: ctx.user.id });
      const completedActions = userActions.filter(a => a.actionStatus === "completed" || a.actionStatus === "approved");
      const approvedActions = userActions.filter(a => a.approvalStatus === "approved");
      
      return {
        totalActions: userActions.length,
        completedActions: completedActions.length,
        approvedActions: approvedActions.length,
        totalPoints: completedActions.reduce((sum, a) => sum + (a.contributionValue ?? 0) + (a.approvalBonus ?? 0) + (a.feedbackBonus ?? 0), 0),
      };
    }),
  }),

  // ============================================
  // Organization
  // ============================================
  organization: router({
    structure: protectedProcedure.query(() => {
      return {
        teams: mockStore.teams,
        users: mockStore.users,
      };
    }),

    unassignedUsers: protectedProcedure.query(() => {
      return mockStore.users.filter(u => u.teamId === null);
    }),
  }),

  // ============================================
  // Team
  // ============================================
  team: router({
    list: protectedProcedure.query(() => {
      return mockStore.teams;
    }),

    byId: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(({ input }) => {
        const team = mockStore.getTeamById(input.id);
        if (!team) throw new TRPCError({ code: "NOT_FOUND" });
        return team;
      }),

    create: protectedProcedure
      .input(z.object({ name: z.string(), description: z.string().optional() }))
      .mutation(({ input }) => {
        const team = mockStore.createTeam({
          name: input.name,
          description: input.description || null,
        });
        return team;
      }),

    update: protectedProcedure
      .input(z.object({ id: z.number(), name: z.string().optional(), description: z.string().optional() }))
      .mutation(({ input }) => {
        const team = mockStore.updateTeam(input.id, { name: input.name, description: input.description });
        if (!team) throw new TRPCError({ code: "NOT_FOUND" });
        return team;
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(({ input }) => {
        const success = mockStore.deleteTeam(input.id);
        if (!success) throw new TRPCError({ code: "NOT_FOUND" });
        return { success: true };
      }),
  }),

  // ============================================
  // Notification
  // ============================================
  notification: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return mockStore.getNotificationsForUserAsync(ctx.user.id);
    }),

    unreadCount: protectedProcedure.query(async ({ ctx }) => {
      return { count: await mockStore.getUnreadCountAsync(ctx.user.id) };
    }),

    markAsRead: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await mockStore.markAsReadAsync(input.id);
        return { success: true };
      }),

    markAllAsRead: protectedProcedure.mutation(async ({ ctx }) => {
      const notifications = await mockStore.getNotificationsForUserAsync(ctx.user.id);
      await Promise.all(notifications.map(n => mockStore.markAsReadAsync(n.id)));
      return { success: true };
    }),

    getSettings: protectedProcedure.query(({ ctx }) => {
      return {
        userId: ctx.user.id,
        approvalNotification: true,
        feedbackNotification: true,
        deadlineNotification: true,
        mentionNotification: true,
        actionRequestNotification: true,
        weeklySummaryNotification: true,
        badgeNotification: true,
        pushEnabled: false,
      };
    }),

    updateSettings: protectedProcedure
      .input(z.object({
        approvalNotification: z.union([z.boolean(), z.enum(["yes", "no"])]).optional(),
        feedbackNotification: z.union([z.boolean(), z.enum(["yes", "no"])]).optional(),
        deadlineNotification: z.union([z.boolean(), z.enum(["yes", "no"])]).optional(),
        mentionNotification: z.union([z.boolean(), z.enum(["yes", "no"])]).optional(),
        actionRequestNotification: z.union([z.boolean(), z.enum(["yes", "no"])]).optional(),
        weeklySummaryNotification: z.union([z.boolean(), z.enum(["yes", "no"])]).optional(),
        badgeNotification: z.union([z.boolean(), z.enum(["yes", "no"])]).optional(),
        pushEnabled: z.union([z.boolean(), z.enum(["yes", "no"])]).optional(),
      }))
      .mutation(({ ctx, input }) => {
        // Convert "yes"/"no" strings to booleans for storage
        const normalized: Record<string, boolean | undefined> = {};
        for (const [key, value] of Object.entries(input)) {
          if (value === "yes") normalized[key] = true;
          else if (value === "no") normalized[key] = false;
          else if (typeof value === "boolean") normalized[key] = value;
        }
        // TODO: Save to database
        return { success: true, ...normalized };
      }),

    getPushSubscriptions: protectedProcedure.query(({ ctx }) => {
      return [];
    }),

    getVapidPublicKey: publicProcedure.query(() => {
      return { publicKey: process.env.VAPID_PUBLIC_KEY || "" };
    }),

    registerPush: protectedProcedure
      .input(z.object({
        endpoint: z.string(),
        p256dh: z.string(),
        auth: z.string(),
        deviceInfo: z.string().optional(),
        userAgent: z.string().optional(),
      }))
      .mutation(({ ctx, input }) => {
        // TODO: Save push subscription to database
        return { success: true };
      }),

    unregisterPush: protectedProcedure
      .input(z.object({ endpoint: z.string() }))
      .mutation(({ input }) => {
        // TODO: Remove push subscription from database
        return { success: true };
      }),

    subscribePush: protectedProcedure
      .input(z.object({
        endpoint: z.string(),
        p256dh: z.string(),
        auth: z.string(),
      }))
      .mutation(({ ctx, input }) => {
        return { success: true };
      }),

    unsubscribePush: protectedProcedure
      .input(z.object({ endpoint: z.string() }))
      .mutation(({ input }) => {
        return { success: true };
      }),
  }),

  // ============================================
  // Reaction
  // ============================================
  reaction: router({
    byActionWithUsers: protectedProcedure
      .input(z.object({ actionId: z.number() }))
      .query(async ({ input }) => {
        const reactions = await mockStore.getReactionsForActionAsync(input.actionId);
        // Group reactions by emoji and include user info
        const grouped: Record<string, { count: number; users: { id: number; name: string }[] }> = {};
        for (const r of reactions) {
          if (!grouped[r.emoji]) {
            grouped[r.emoji] = { count: 0, users: [] };
          }
          grouped[r.emoji].count++;
          const user = await mockStore.getUserByIdAsync(r.userId);
          if (user) {
            grouped[r.emoji].users.push({ id: user.id, name: user.name || "Unknown" });
          }
        }
        return grouped;
      }),

    add: protectedProcedure
      .input(z.object({ actionId: z.number(), emoji: z.string() }))
      .mutation(async ({ ctx, input }) => {
        await mockStore.addReactionAsync({
          actionId: input.actionId,
          userId: ctx.user.id,
          emoji: input.emoji,
        });
        return { success: true };
      }),

    remove: protectedProcedure
      .input(z.object({ actionId: z.number(), emoji: z.string() }))
      .mutation(async ({ ctx, input }) => {
        await mockStore.removeReactionAsync(input.actionId, ctx.user.id, input.emoji);
        return { success: true };
      }),
  }),

  // ============================================
  // Collaborator / Mention（プレースホルダー）
  // ============================================
  collaborator: router({
    myCollaborations: protectedProcedure.query(() => {
      return [];
    }),
  }),

  mention: router({
    list: protectedProcedure.query(() => {
      return [];
    }),
    pending: protectedProcedure.query(() => {
      return [];
    }),
    confirm: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(() => {
        return { success: true };
      }),
  }),

  // ============================================
  // Action Filter（検索用）
  // ============================================
  actionFilter: router({
    filtered: protectedProcedure
      .input(z.object({
        userId: z.union([z.string(), z.number()]).optional(),
        teamId: z.string().optional(),
        startDate: z.string().optional(),
        endDate: z.string().optional(),
        limit: z.number().optional(),
      }))
      .query(({ input }) => {
        let actions = mockStore.getActions({});
        
        if (input.userId && input.userId !== "all") {
          const userId = typeof input.userId === "number" ? input.userId : parseInt(input.userId);
          actions = actions.filter(a => a.userId === userId);
        }
        
        if (input.teamId && input.teamId !== "all") {
          const teamId = parseInt(input.teamId);
          const teamUsers = mockStore.users.filter(u => u.teamId === teamId);
          const teamUserIds = teamUsers.map(u => u.id);
          actions = actions.filter(a => teamUserIds.includes(a.userId));
        }

        if (input.limit) {
          actions = actions.slice(0, input.limit);
        }
        
        return actions.map(a => ({
          ...a,
          user: mockStore.getUserById(a.userId),
          goal: a.goalId ? mockStore.getGoalById(a.goalId) : null,
        }));
      }),
  }),

  // ============================================
  // Deadline Alert
  // ============================================
  deadlineAlert: router({
    myUpcoming: protectedProcedure.query(({ ctx }) => {
      const actions = mockStore.getActions({ userId: ctx.user.id });
      return actions
        .filter(a => a.deadline && new Date(a.deadline) > new Date())
        .slice(0, 10)
        .map(a => ({ action: a }));
    }),
    allOverdue: protectedProcedure
      .input(z.object({ showAll: z.boolean().optional() }).optional())
      .query(() => {
        const actions = mockStore.getActions({});
        return actions
          .filter(a => a.deadline && new Date(a.deadline) < new Date())
          .slice(0, 10)
          .map(a => ({ action: a, user: mockStore.getUserById(a.userId) }));
      }),
    checkAlerts: protectedProcedure.mutation(() => {
      return { checked: true };
    }),
  }),

  // ============================================
  // Stats（ホーム画面用）
  // ============================================
  stats: router({
    summary: protectedProcedure.query(({ ctx }) => {
      const userActions = mockStore.getActions({ userId: ctx.user.id });
      const userFeedbacks = mockStore.getFeedbacksForUser(ctx.user.id);
      
      return {
        actionCount: userActions.length,
        contributionPoints: userActions.reduce((sum, a) => sum + (a.contributionValue ?? 0) + (a.approvalBonus ?? 0) + (a.feedbackBonus ?? 0), 0),
        praiseCount: userFeedbacks.length,
        approvedCount: userActions.filter(a => a.actionStatus === "approved").length,
      };
    }),

    weeklyActions: protectedProcedure.query(({ ctx }) => {
      const userActions = mockStore.getActions({ userId: ctx.user.id });
      const now = new Date();
      const weekData: number[] = [];
      
      for (let i = 6; i >= 0; i--) {
        const date = new Date(now);
        date.setDate(date.getDate() - i);
        date.setHours(0, 0, 0, 0);
        const nextDate = new Date(date);
        nextDate.setDate(nextDate.getDate() + 1);
        
        const count = userActions.filter(a => {
          const actionDate = new Date(a.createdAt);
          return actionDate >= date && actionDate < nextDate;
        }).length;
        
        weekData.push(count);
      }
      
      return weekData;
    }),
  }),

  // ============================================
  // Approval（承認）
  // ============================================
  approval: router({
    // 承認待ちアクション一覧（マネージャー/CEO向け）
    pending: protectedProcedure.query(({ ctx }) => {
      // 自分のチームメンバーまたは全社のアクションで承認待ちのものを取得
      const allActions = mockStore.getActions({});
      
      let filteredActions = allActions.filter(a => 
        a.actionStatus === "completed" && a.approvalStatus === "pending"
      );

      // CEO以外は自分のチームのみ
      if (ctx.user.position !== "ceo") {
        const teamUserIds = mockStore.users
          .filter(u => u.teamId === ctx.user.teamId)
          .map(u => u.id);
        filteredActions = filteredActions.filter(a => teamUserIds.includes(a.userId));
      }

      return filteredActions
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .map(a => ({
          action: {
            ...a,
            goal: a.goalId ? mockStore.getGoalById(a.goalId) : null,
          },
          user: mockStore.getUserById(a.userId),
          team: mockStore.getUserById(a.userId)?.teamId 
            ? mockStore.getTeamById(mockStore.getUserById(a.userId)!.teamId!)
            : null,
        }));
    }),

    // 今後7日以内に期限が来るアクション
    upcomingDeadlines: protectedProcedure
      .input(z.object({ daysAhead: z.number().optional() }).optional())
      .query(({ ctx, input }) => {
        const daysAhead = input?.daysAhead || 7;
        const now = new Date();
        const future = new Date();
        future.setDate(future.getDate() + daysAhead);

        const actions = mockStore.getActions({});
        
        let filteredActions = actions.filter(a => 
          a.deadline && 
          new Date(a.deadline) > now &&
          new Date(a.deadline) < future &&
          a.actionStatus !== "approved"
        );

        // CEO以外は自分のチームのみ
        if (ctx.user.position !== "ceo") {
          const teamUserIds = mockStore.users
            .filter(u => u.teamId === ctx.user.teamId)
            .map(u => u.id);
          filteredActions = filteredActions.filter(a => teamUserIds.includes(a.userId));
        }

        return filteredActions
          .sort((a, b) => new Date(a.deadline!).getTime() - new Date(b.deadline!).getTime())
          .map(a => ({
            action: a,
            user: mockStore.getUserById(a.userId),
          }));
      }),

    // 承認する
    approve: protectedProcedure
      .input(z.object({ 
        actionId: z.number(),
        comment: z.string().optional(),
      }))
      .mutation(({ ctx, input }) => {
        const action = mockStore.updateAction(input.actionId, {
          actionStatus: "approved",
          approvalStatus: "approved",
          approvedById: ctx.user.id,
          approvedAt: new Date(),
          approvalComment: input.comment || null,
          approvalBonus: 5, // 承認ボーナスポイント
        });

        if (!action) throw new TRPCError({ code: "NOT_FOUND" });

        // 通知を作成
        mockStore.createNotification({
          userId: action.userId,
          type: "approval",
          title: "🎉 アクションが承認されました（TASSEI）！",
          message: `「${action.title || action.content.slice(0, 50)}」が承認されました！`,
          isRead: "no",
          relatedActionId: action.id,
          relatedUserId: null,
        });

        return { success: true, action };
      }),

    // 却下（差し戻し）
    reject: protectedProcedure
      .input(z.object({ 
        actionId: z.number(),
        comment: z.string().min(1),
        communicationFeedback: z.string().optional(),
      }))
      .mutation(({ input }) => {
        const action = mockStore.updateAction(input.actionId, {
          actionStatus: "rejected",
          approvalStatus: "rejected",
          rejectionReason: input.comment,
        });

        if (!action) throw new TRPCError({ code: "NOT_FOUND" });

        // 通知を作成
        mockStore.createNotification({
          userId: action.userId,
          type: "system",
          title: "アクションが差し戻されました",
          message: input.comment,
          isRead: "no",
          relatedActionId: action.id,
          relatedUserId: null,
        });

        return { success: true, action };
      }),

    // 期限を更新
    updateDeadline: protectedProcedure
      .input(z.object({
        actionId: z.number(),
        deadline: z.string().nullable(),
      }))
      .mutation(({ input }) => {
        const deadline = input.deadline ? new Date(input.deadline) : null;
        const action = mockStore.updateAction(input.actionId, {
          deadline,
        });

        if (!action) throw new TRPCError({ code: "NOT_FOUND" });

        if (deadline) {
          // 通知を作成
          mockStore.createNotification({
            userId: action.userId,
            type: "deadline",
            title: "アクションの期限が更新されました",
            message: `新しい期限: ${deadline.toLocaleDateString("ja-JP")}`,
            isRead: "no",
            relatedActionId: action.id,
            relatedUserId: null,
          });
        }

        return { success: true, action };
      }),
  }),

  // ============================================
  // Suggestion
  // ============================================
  suggestion: router({
    stagnantUsers: protectedProcedure
      .input(z.object({ days: z.number().default(7) }))
      .query(({ input }) => {
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - input.days);
        
        const stagnant = mockStore.users.filter(user => {
          const userActions = mockStore.getActions({ userId: user.id });
          if (userActions.length === 0) return true;
          const lastAction = userActions.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
          return new Date(lastAction.createdAt) < cutoff;
        });
        
        return stagnant.map(u => ({
          ...u,
          lastActionDate: mockStore.getActions({ userId: u.id })[0]?.createdAt || null,
        }));
      }),
  }),

  // ============================================
  // Position
  // ============================================
  position: router({
    update: protectedProcedure
      .input(z.object({ userId: z.number(), position: z.enum(["ceo", "manager", "member"]) }))
      .mutation(({ input }) => {
        const user = mockStore.getUserById(input.userId);
        if (!user) throw new TRPCError({ code: "NOT_FOUND" });
        user.position = input.position;
        user.updatedAt = new Date();
        return { success: true };
      }),
  }),

  // ============================================
  // Ranking
  // ============================================
  ranking: router({
    weekly: protectedProcedure.query(() => {
      const now = new Date();
      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() - now.getDay());
      weekStart.setHours(0, 0, 0, 0);

      const userPoints: Record<number, number> = {};
      for (const action of mockStore.actions) {
        if (new Date(action.createdAt) >= weekStart) {
          userPoints[action.userId] = (userPoints[action.userId] || 0) + (action.contributionValue || 1);
        }
      }

      return Object.entries(userPoints)
        .map(([userId, points]) => ({
          user: mockStore.getUserById(parseInt(userId)),
          points,
          rank: 0,
        }))
        .filter(item => item.user)
        .sort((a, b) => b.points - a.points)
        .map((item, index) => ({ ...item, rank: index + 1 }))
        .slice(0, 10);
    }),

    monthly: protectedProcedure.query(() => {
      const now = new Date();
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

      const userPoints: Record<number, number> = {};
      for (const action of mockStore.actions) {
        if (new Date(action.createdAt) >= monthStart) {
          userPoints[action.userId] = (userPoints[action.userId] || 0) + (action.contributionValue || 1);
        }
      }

      return Object.entries(userPoints)
        .map(([userId, points]) => ({
          user: mockStore.getUserById(parseInt(userId)),
          points,
          rank: 0,
        }))
        .filter(item => item.user)
        .sort((a, b) => b.points - a.points)
        .map((item, index) => ({ ...item, rank: index + 1 }))
        .slice(0, 10);
    }),

    team: protectedProcedure.query(() => {
      const teamPoints: Record<number, number> = {};
      for (const action of mockStore.actions) {
        const user = mockStore.getUserById(action.userId);
        if (user?.teamId) {
          teamPoints[user.teamId] = (teamPoints[user.teamId] || 0) + (action.contributionValue || 1);
        }
      }

      return Object.entries(teamPoints)
        .map(([teamId, points]) => ({
          team: mockStore.getTeamById(parseInt(teamId)),
          points,
          rank: 0,
        }))
        .filter(item => item.team)
        .sort((a, b) => b.points - a.points)
        .map((item, index) => ({ ...item, rank: index + 1 }))
        .slice(0, 10);
    }),
  }),

  // ============================================
  // Weekly Summary
  // ============================================
  weeklySummary: router({
    currentWeekId: publicProcedure.query(() => {
      const now = new Date();
      const year = now.getFullYear();
      const weekNum = Math.ceil((now.getTime() - new Date(year, 0, 1).getTime()) / (7 * 24 * 60 * 60 * 1000));
      return `${year}-W${String(weekNum).padStart(2, '0')}`;
    }),

    company: protectedProcedure.query(() => {
      const now = new Date();
      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() - now.getDay());
      weekStart.setHours(0, 0, 0, 0);

      const weekActions = mockStore.actions.filter(a => new Date(a.createdAt) >= weekStart);
      const totalPoints = weekActions.reduce((sum, a) => sum + (a.contributionValue || 1), 0);

      return {
        weekId: `${now.getFullYear()}-W${String(Math.ceil((now.getTime() - new Date(now.getFullYear(), 0, 1).getTime()) / (7 * 24 * 60 * 60 * 1000))).padStart(2, '0')}`,
        scope: "company",
        totalActions: weekActions.length,
        totalImpactScore: totalPoints,
        avgImpactScore: weekActions.length > 0 ? Math.round(totalPoints / weekActions.length) : 0,
        impactAnalysis: "今週のアクション分析",
        retrospective: "振り返り",
        nextWeekSuggestions: "来週の提案",
      };
    }),

    individual: protectedProcedure.query(({ ctx }) => {
      const now = new Date();
      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() - now.getDay());
      weekStart.setHours(0, 0, 0, 0);

      const userActions = mockStore.actions.filter(
        a => a.userId === ctx.user.id && new Date(a.createdAt) >= weekStart
      );
      const totalPoints = userActions.reduce((sum, a) => sum + (a.contributionValue || 1), 0);

      return {
        weekId: `${now.getFullYear()}-W${String(Math.ceil((now.getTime() - new Date(now.getFullYear(), 0, 1).getTime()) / (7 * 24 * 60 * 60 * 1000))).padStart(2, '0')}`,
        scope: "individual",
        userId: ctx.user.id,
        totalActions: userActions.length,
        totalImpactScore: totalPoints,
        avgImpactScore: userActions.length > 0 ? Math.round(totalPoints / userActions.length) : 0,
        impactAnalysis: "あなたの今週のアクション分析",
        retrospective: "振り返り",
        nextWeekSuggestions: "来週の提案",
      };
    }),

    stats: protectedProcedure.query(() => {
      const now = new Date();
      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() - now.getDay());
      weekStart.setHours(0, 0, 0, 0);

      const weekActions = mockStore.actions.filter(a => new Date(a.createdAt) >= weekStart);

      return {
        totalActions: weekActions.length,
        totalUsers: new Set(weekActions.map(a => a.userId)).size,
        avgActionsPerUser: weekActions.length / Math.max(1, new Set(weekActions.map(a => a.userId)).size),
      };
    }),
  }),

  // ============================================
  // Badge
  // ============================================
  badge: router({
    list: publicProcedure.query(() => {
      // Mock badges data
      return [
        { id: 1, name: "初めてのアクション", description: "最初のアクションを作成", icon: "🎯", tier: "bronze", criteriaType: "first_action", criteriaValue: 1 },
        { id: 2, name: "連続投稿者", description: "7日連続でアクションを投稿", icon: "🔥", tier: "silver", criteriaType: "action_streak", criteriaValue: 7 },
        { id: 3, name: "フィードバックマスター", description: "10件のフィードバックを送信", icon: "💬", tier: "gold", criteriaType: "feedback_count", criteriaValue: 10 },
        { id: 4, name: "チームプレイヤー", description: "チーム全員にフィードバック", icon: "🤝", tier: "platinum", criteriaType: "team_player", criteriaValue: 1 },
      ];
    }),

    myBadges: protectedProcedure.query(({ ctx }) => {
      // Mock user badges - return empty array for now
      const userActions = mockStore.getActions({ userId: ctx.user.id });
      const badges = [];

      // First action badge
      if (userActions.length > 0) {
        badges.push({
          id: 1,
          badge: { id: 1, name: "初めてのアクション", description: "最初のアクションを作成", icon: "🎯", tier: "bronze" },
          earnedAt: userActions[0]?.createdAt || new Date(),
        });
      }

      return badges;
    }),

    userBadges: protectedProcedure
      .input(z.object({ userId: z.number() }))
      .query(({ input }) => {
        const userActions = mockStore.getActions({ userId: input.userId });
        const badges = [];

        if (userActions.length > 0) {
          badges.push({
            id: 1,
            badge: { id: 1, name: "初めてのアクション", description: "最初のアクションを作成", icon: "🎯", tier: "bronze" },
            earnedAt: userActions[0]?.createdAt || new Date(),
          });
        }

        return badges;
      }),
  }),

  // ============================================
  // Reminder
  // ============================================
  reminder: router({
    list: protectedProcedure.query(({ ctx }) => {
      // Return empty list for now - reminders feature to be implemented
      return [];
    }),

    create: protectedProcedure
      .input(z.object({
        title: z.string(),
        time: z.string(),
        days: z.array(z.number()),
        enabled: z.boolean().default(true),
      }))
      .mutation(({ ctx, input }) => {
        return {
          id: Date.now(),
          userId: ctx.user.id,
          ...input,
          createdAt: new Date(),
        };
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        title: z.string().optional(),
        time: z.string().optional(),
        days: z.array(z.number()).optional(),
        enabled: z.boolean().optional(),
      }))
      .mutation(({ input }) => {
        return { success: true, id: input.id };
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(({ input }) => {
        return { success: true };
      }),
  }),
});

export type AppRouter = typeof appRouter;
