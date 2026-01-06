import { trpc } from "@/lib/trpc";
import DashboardLayout from "@/components/DashboardLayout";
import { useAuth } from "@/_core/hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { 
  Users, 
  Zap,
  Target,
  TrendingUp,
  Clock
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ja } from "date-fns/locale";
import { useLocation } from "wouter";

export default function TeamPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  
  const { data: teams, isLoading: teamsLoading } = trpc.team.list.useQuery();
  const { data: users, isLoading: usersLoading } = trpc.user.list.useQuery();
  const { data: goals } = trpc.goal.list.useQuery();
  const { data: allActions } = trpc.action.all.useQuery({ limit: 500 });

  const isLoading = teamsLoading || usersLoading;

  // Calculate user stats
  const getUserActionCount = (userId: number) => {
    if (!allActions) return 0;
    return allActions.filter(a => a.userId === userId).length;
  };

  const getUserContribution = (userId: number) => {
    if (!allActions) return 0;
    return allActions
      .filter(a => a.userId === userId)
      .reduce((sum, a) => sum + (a.contributionValue || 0), 0);
  };

  const getLastActionTime = (userId: number) => {
    if (!allActions) return null;
    const userActions = allActions.filter(a => a.userId === userId);
    if (userActions.length === 0) return null;
    return new Date(Math.max(...userActions.map(a => new Date(a.createdAt).getTime())));
  };

  // Team stats
  const getTeamStats = (teamId: number) => {
    const teamMembers = users?.filter(u => u.teamId === teamId) || [];
    const totalActions = teamMembers.reduce((sum, u) => sum + getUserActionCount(u.id), 0);
    const totalContribution = teamMembers.reduce((sum, u) => sum + getUserContribution(u.id), 0);
    return { memberCount: teamMembers.length, totalActions, totalContribution };
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4 md:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <DashboardLayout>
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">チーム</h1>
        <p className="text-muted-foreground">
          チームメンバーの活動状況を確認できます
        </p>
      </div>

      {/* Team Overview */}
      {teams && teams.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold">チーム一覧</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {teams.map(team => {
              const stats = getTeamStats(team.id);
              return (
                <Card 
                  key={team.id}
                  className="cursor-pointer hover:border-primary/50 transition-colors"
                  onClick={() => setLocation(`/team/${team.id}`)}
                >
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Users className="h-4 w-4 text-primary" />
                      {team.name}
                    </CardTitle>
                    {team.description && (
                      <CardDescription className="text-xs">{team.description}</CardDescription>
                    )}
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div>
                        <div className="text-2xl font-bold">{stats.memberCount}</div>
                        <div className="text-xs text-muted-foreground">メンバー</div>
                      </div>
                      <div>
                        <div className="text-2xl font-bold text-primary">{stats.totalActions}</div>
                        <div className="text-xs text-muted-foreground">アクション</div>
                      </div>
                      <div>
                        <div className="text-2xl font-bold text-chart-2">{stats.totalContribution}</div>
                        <div className="text-xs text-muted-foreground">貢献度</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* Member List */}
      {users && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold">メンバー一覧</h2>
          <div className="grid gap-4">
            {users.map(member => {
              const actionCount = getUserActionCount(member.id);
              const contribution = getUserContribution(member.id);
              const lastAction = getLastActionTime(member.id);
              const isStagnant = !lastAction || (Date.now() - lastAction.getTime()) > 7 * 24 * 60 * 60 * 1000;
              const memberTeam = teams?.find(t => t.id === member.teamId);
              const displayName = member.displayName || member.name || "名前未設定";
              const positionLabel = member.position === 'ceo' ? '👑 CEO' : member.position === 'manager' ? '🛡️ マネージャー' : '🌟 メンバー';

              return (
                <Card 
                  key={member.id} 
                  className={`cursor-pointer hover:border-primary/50 transition-colors ${isStagnant ? "border-warning/30" : ""}`}
                  onClick={() => setLocation(`/member/${member.id}`)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center gap-4">
                      {member.avatarUrl ? (
                        <img 
                          src={member.avatarUrl} 
                          alt={displayName}
                          className="h-12 w-12 rounded-full object-cover border-2 border-primary/20"
                        />
                      ) : (
                        <Avatar className="h-12 w-12">
                          <AvatarFallback className="bg-primary/10 text-primary">
                            {displayName.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium">{displayName}</span>
                          <Badge variant="outline" className="text-xs">
                            {positionLabel}
                          </Badge>
                          {member.role === "admin" && (
                            <Badge variant="default" className="text-xs">
                              管理者
                            </Badge>
                          )}
                          {isStagnant && (
                            <Badge variant="outline" className="text-xs text-warning border-warning">
                              停滞中
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                          {member.department && (
                            <span className="flex items-center gap-1">
                              <Users className="h-3 w-3" />
                              {member.department}
                            </span>
                          )}
                          {member.jobTitle && (
                            <span>・{member.jobTitle}</span>
                          )}
                          {memberTeam && (
                            <span className="flex items-center gap-1">
                              <span className="text-muted-foreground/50">|</span>
                              {memberTeam.name}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-4 mt-2 text-sm">
                          <div className="flex items-center gap-1">
                            <Zap className="h-3 w-3 text-primary" />
                            <span>{actionCount} アクション</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <TrendingUp className="h-3 w-3 text-chart-2" />
                            <span>{contribution} ポイント</span>
                          </div>
                          {lastAction && (
                            <div className="flex items-center gap-1 text-muted-foreground">
                              <Clock className="h-3 w-3" />
                              <span>最終: {formatDistanceToNow(lastAction, { addSuffix: true, locale: ja })}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* Goal Distribution */}
      {goals && goals.length > 0 && allActions && allActions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">目標別アクション分布</CardTitle>
            <CardDescription>各目標に対するアクション数の割合</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {goals.slice(0, 5).map(goal => {
                const goalActions = allActions.filter(a => a.goalId === goal.id);
                const percentage = allActions.length > 0 
                  ? (goalActions.length / allActions.length) * 100 
                  : 0;
                return (
                  <div key={goal.id} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Target className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-medium">{goal.title}</span>
                      </div>
                      <span className="text-sm text-muted-foreground">
                        {goalActions.length} アクション ({Math.round(percentage)}%)
                      </span>
                    </div>
                    <Progress value={percentage} className="h-2" />
                  </div>
                );
              })}
              {(() => {
                const unlinkedActions = allActions.filter(a => !a.goalId);
                const percentage = allActions.length > 0 
                  ? (unlinkedActions.length / allActions.length) * 100 
                  : 0;
                if (unlinkedActions.length === 0) return null;
                return (
                  <div className="space-y-2 opacity-60">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Target className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-medium">未紐付け</span>
                      </div>
                      <span className="text-sm text-muted-foreground">
                        {unlinkedActions.length} アクション ({Math.round(percentage)}%)
                      </span>
                    </div>
                    <Progress value={percentage} className="h-2" />
                  </div>
                );
              })()}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Empty State */}
      {(!teams || teams.length === 0) && (!users || users.length <= 1) && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Users className="h-12 w-12 text-muted-foreground/30 mb-4" />
            <h3 className="text-lg font-medium mb-2">チームメンバーがいません</h3>
            <p className="text-sm text-muted-foreground">
              管理者設定からチームを作成し、メンバーを招待しましょう
            </p>
          </CardContent>
        </Card>
      )}
    </div>
    </DashboardLayout>
  );
}
