    action: actions,
    user: users,
  })
  .from(actions)
  .leftJoin(users, eq(actions.userId, users.id))
  .where(
    and(
      sql`${actions.deadline} IS NOT NULL`,
      sql`${actions.actionStatus} NOT IN ('approved', 'rejected')`,
    )
  );

  for (const { action, user } of actionsWithDeadlines) {
    if (!action.deadline || !user) continue;

    const deadline = new Date(action.deadline);
    const hoursUntilDeadline = (deadline.getTime() - now.getTime()) / (1000 * 60 * 60);