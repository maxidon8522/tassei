    const targetUser = isSent ? request.assignee : request.requester;
    const isPending = request.status === "pending";

    return (
      <Card key={request.id} className="hover:shadow-md transition-all">
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                {getPriorityBadge(request.priority)}
                {getStatusBadge(request.status)}
                {request.deadline && (
                  <Badge variant="outline" className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {format(new Date(request.deadline), "M/d HH:mm", { locale: ja })}
                  </Badge>
                )}
              </div>
              
              <h3 className="font-semibold text-lg mb-1">{request.title}</h3>
              
              {request.description && (
                <p className="text-sm text-muted-foreground mb-2 line-clamp-2">
                  {request.description}
                </p>
              )}

              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <User className="h-4 w-4" />
                  {isSent ? "TO:" : "FROM:"} {targetUser?.displayName || targetUser?.name || "不明"}
                </div>
                {(request as any).goal && (
                  <div className="flex items-center gap-1">
                    <Target className="h-4 w-4" />
                    {(request as any).goal.title}
                  </div>
                )}
                <div className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  {formatDistanceToNow(new Date(request.createdAt), { addSuffix: true, locale: ja })}
                </div>
              </div>
            </div>

            {!isSent && isPending && (
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => declineRequest.mutate({ requestId: request.id })}
                  disabled={declineRequest.isPending}
                  className="rounded-xl"
                >
                  <XCircle className="h-4 w-4 mr-1" />
                  辞退
                </Button>
                <Button
                  size="sm"
                  onClick={() => acceptRequest.mutate({ requestId: request.id })}
                  disabled={acceptRequest.isPending}
                  className="rounded-xl bg-gradient-to-r from-primary to-chart-3"
                >
                  {acceptRequest.isPending ? (
                    <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 mr-1" />
                  )}
                  受諾
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-chart-3 bg-clip-text text-transparent">
              📋 アクション依頼
            </h1>
            <p className="text-muted-foreground mt-1">