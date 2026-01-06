    .input(z.object({
      title: z.string().min(1).max(255), // 定量的な成果を含む一言要約
      content: z.string().min(1), // 背景、行動内容、関係者、成果などの詳約
      goalId: z.number().optional(),
      durationMinutes: z.number().min(1).max(480).optional(), // 1min to 8h
      deadline: z.string().optional(), // ISO date string
      priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(), // 優先度
      importance: z.enum(['low', 'medium', 'high', 'critical']).optional(), // 重要度
      mentionUserIds: z.array(z.number()).optional(), // 確認してほしい人
      collaboratorUserIds: z.array(z.number()).optional(), // 共同アクションメンバー
      actionStatus: z.enum(['in_progress', 'completed']).optional(), // 実行中 or 完了
      skipApproval: z.boolean().optional(), // 承認不要（自分のタスクとして管理）
    }))
    .mutation(async ({ ctx, input }) => {
      // Base points from duration (1 point per 15 minutes)
      const durationMinutes = input.durationMinutes ?? 30;
      const basePoints = Math.ceil(durationMinutes / 15);
      
      // Determine action status and approval status based on input
      const actionStatus = input.actionStatus ?? 'completed';
      // 承認不要の場合は直接 'none' ステータスに、それ以外は 'pending'
      const approvalStatus = input.skipApproval ? 'none' : 'pending';
      
      const action = await db.createAction({
        userId: ctx.user.id,
        title: input.title,
        content: input.content,
        goalId: input.goalId ?? null,
        durationMinutes,
        difficulty: "medium", // Default, will be updated by AI
        impact: "medium", // Default, will be updated by AI
        contributionValue: basePoints, // Initial points, will be updated by AI evaluation
        deadline: input.deadline ? new Date(input.deadline) : null,
        priority: input.priority ?? "medium",
        importance: input.importance ?? "medium",
        actionStatus,
        approvalStatus,
      });
      
      // Update goal progress if linked
      if (input.goalId) {
        await db.incrementGoalProgress(input.goalId, basePoints);
      }
      