import { trpc } from "@/lib/trpc";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Users, 
  Zap,
  Target,
  TrendingUp,
  Trophy,
  Medal,
  Crown,
  BarChart3,
  ArrowUp,
  ArrowDown,
  Minus
} from "lucide-react";

export default function TeamDashboardPage() {
  const { data: teams, isLoading: teamsLoading } = trpc.team.list.useQuery();
  const { data: users, isLoading: usersLoading } = trpc.user.list.useQuery();
  const { data: goals } = trpc.goal.list.useQuery();
  const { data: allActions } = trpc.action.all.useQuery({ limit: 1000 });
  const { data: allFeedbacks } = trpc.feedback.allWithDetails.useQuery({ limit: 1000 });

  const isLoading = teamsLoading || usersLoading;

  // Calculate team praise stats
  const getTeamPraiseStats = (teamId: number) => {
    const teamMembers = users?.filter(u => u.teamId === teamId) || [];
    const memberIds = teamMembers.map(m => m.id);
    
    // Praise received by team members
    const praiseReceived = allFeedbacks?.filter(f => memberIds.includes(f.toUserId)) || [];
    // Praise sent by team members
    const praiseSent = allFeedbacks?.filter(f => memberIds.includes(f.fromUserId)) || [];
    
    // Calculate praise quality score (content length)
    const calculateQualityScore = (feedbacks: typeof praiseReceived) => {
      if (feedbacks.length === 0) return 0;
      const totalQuality = feedbacks.reduce((sum, f) => {
        const contentLength = f.content?.length || 0;
        return sum + Math.min(contentLength / 50, 1); // Max 1 point per feedback
      }, 0);
      return Math.round(totalQuality * 10) / 10;
    };
    
    return {
      praiseReceivedCount: praiseReceived.length,
      praiseSentCount: praiseSent.length,
      praiseReceivedQuality: calculateQualityScore(praiseReceived),
      praiseSentQuality: calculateQualityScore(praiseSent),
      // Combined score: 30% count + 70% quality
      totalPraiseScore: Math.round((praiseReceived.length * 0.3 + calculateQualityScore(praiseReceived) * 0.7) * 10) / 10
    };
  };

  // Calculate team stats
  const getTeamStats = (teamId: number) => {
    const teamMembers = users?.filter(u => u.teamId === teamId) || [];
    const memberIds = teamMembers.map(m => m.id);
    const teamActions = allActions?.filter(a => memberIds.includes(a.userId)) || [];
    
    const totalActions = teamActions.length;
    const totalContribution = teamActions.reduce((sum, a) => sum + (a.contributionValue || 0), 0);
    const avgContribution = teamMembers.length > 0 ? totalContribution / teamMembers.length : 0;
    
    // Calculate goal progress
    const teamGoals = goals?.filter(g => g.level === 'department') || [];
    const completedGoals = teamGoals.filter(g => g.status === 'completed').length;
    const goalProgress = teamGoals.length > 0 ? (completedGoals / teamGoals.length) * 100 : 0;
    
    // Calculate recent activity (last 7 days)
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const recentActions = teamActions.filter(a => new Date(a.createdAt).getTime() > weekAgo);
    
    return { 
      memberCount: teamMembers.length, 
      totalActions, 
      totalContribution,
      avgContribution: Math.round(avgContribution),
      goalProgress: Math.round(goalProgress),
      recentActions: recentActions.length,
      members: teamMembers
    };
  };

  // Sort teams by contribution (including praise score)
  const sortedTeams = teams?.map(team => ({
    ...team,
    stats: getTeamStats(team.id),
    praiseStats: getTeamPraiseStats(team.id)
  })).sort((a, b) => {
    // Combined score: contribution + praise score
    const aScore = b.stats.totalContribution + b.praiseStats.totalPraiseScore * 10;
    const bScore = a.stats.totalContribution + a.praiseStats.totalPraiseScore * 10;
    return aScore - bScore;
  }) || [];

  // Get top performer in each team
  const getTopPerformer = (teamId: number) => {
    const teamMembers = users?.filter(u => u.teamId === teamId) || [];
    if (teamMembers.length === 0) return null;
    
    const memberStats = teamMembers.map(member => {
      const memberActions = allActions?.filter(a => a.userId === member.id) || [];
      const contribution = memberActions.reduce((sum, a) => sum + (a.contributionValue || 0), 0);
      return { member, contribution };
    });
    
    return memberStats.sort((a, b) => b.contribution - a.contribution)[0];
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <Skeleton className="h-8 w-64" />
          <div className="grid gap-4 md:grid-cols-3">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-48" />
            ))}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-primary" />
            チーム別ダッシュボード
          </h1>
          <p className="text-muted-foreground">
            チームごとの貢献度と目標達成状況を比較できます
          </p>
        </div>

        {/* Team Rankings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-yellow-500" />
              チームランキング
            </CardTitle>
            <CardDescription>総貢献ポイントによるチームランキング</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {sortedTeams.map((team, index) => {
                const topPerformer = getTopPerformer(team.id);
                const rankIcon = index === 0 ? <Crown className="h-5 w-5 text-yellow-500" /> :
                                index === 1 ? <Medal className="h-5 w-5 text-gray-400" /> :
                                index === 2 ? <Medal className="h-5 w-5 text-amber-600" /> :
                                <span className="text-muted-foreground font-bold">{index + 1}</span>;
                
                return (
                  <div 
                    key={team.id} 
                    className={`p-4 rounded-xl border ${index === 0 ? 'bg-gradient-to-r from-yellow-500/10 to-amber-500/10 border-yellow-500/30' : 'bg-muted/30'}`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-8 h-8 flex items-center justify-center">
                        {rankIcon}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="font-semibold text-lg">{team.name}</h3>
                            <p className="text-sm text-muted-foreground">
                              {team.stats.memberCount}名 · {team.stats.totalActions}アクション
                            </p>
                          </div>
                          <div className="text-right">
                            <div className="text-2xl font-bold bg-gradient-to-r from-primary to-chart-3 bg-clip-text text-transparent">
                              {team.stats.totalContribution.toLocaleString()}
                            </div>
                            <div className="text-xs text-muted-foreground">ポイント</div>
                          </div>
                        </div>
                        
                        <div className="mt-3 flex items-center gap-4 text-sm flex-wrap">
                          <div className="flex items-center gap-1">
                            <TrendingUp className="h-4 w-4 text-chart-2" />
                            <span>平均 {team.stats.avgContribution}pt/人</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Target className="h-4 w-4 text-chart-3" />
                            <span>目標達成 {team.stats.goalProgress}%</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Zap className="h-4 w-4 text-primary" />
                            <span>今週 {team.stats.recentActions}件</span>
                          </div>
                        </div>
                        
                        {/* 称賛活動 */}
                        <div className="mt-2 flex items-center gap-4 text-sm flex-wrap">
                          <div className="flex items-center gap-1">
                            <span className="text-pink-500">💝</span>
                            <span>受けた称賛 {team.praiseStats.praiseReceivedCount}件</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <span className="text-blue-500">💌</span>
                            <span>送った称賛 {team.praiseStats.praiseSentCount}件</span>
                          </div>
                          <Badge variant="outline" className="text-xs bg-gradient-to-r from-pink-500/10 to-purple-500/10">
                            称賛スコア {team.praiseStats.totalPraiseScore}
                          </Badge>
                        </div>
                        
                        {topPerformer && (
                          <div className="mt-2 flex items-center gap-2 text-sm">
                            <Badge variant="outline" className="text-xs">
                              🏆 MVP: {topPerformer.member.displayName || topPerformer.member.name} ({topPerformer.contribution}pt)
                            </Badge>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Detailed Team Comparison */}
        <Tabs defaultValue="contribution" className="space-y-4">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="contribution">貢献度比較</TabsTrigger>
            <TabsTrigger value="praise">称賛活動</TabsTrigger>
            <TabsTrigger value="goals">目標達成状況</TabsTrigger>
            <TabsTrigger value="activity">活動量</TabsTrigger>
          </TabsList>

          <TabsContent value="contribution" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {sortedTeams.map(team => (
                <Card key={team.id}>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">{team.name}</CardTitle>
                    <CardDescription>{team.stats.memberCount}名</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span>総貢献ポイント</span>
                          <span className="font-bold">{team.stats.totalContribution.toLocaleString()}</span>
                        </div>
                        <Progress 
                          value={sortedTeams[0] ? (team.stats.totalContribution / sortedTeams[0].stats.totalContribution) * 100 : 0} 
                          className="h-2"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div className="p-2 rounded-lg bg-muted/50">
                          <div className="text-muted-foreground text-xs">平均/人</div>
                          <div className="font-semibold">{team.stats.avgContribution}pt</div>
                        </div>
                        <div className="p-2 rounded-lg bg-muted/50">
                          <div className="text-muted-foreground text-xs">アクション数</div>
                          <div className="font-semibold">{team.stats.totalActions}</div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="praise" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {sortedTeams.sort((a, b) => b.praiseStats.totalPraiseScore - a.praiseStats.totalPraiseScore).map((team, index) => (
                <Card key={team.id} className={index === 0 ? 'border-pink-500/30 bg-gradient-to-br from-pink-500/5 to-purple-500/5' : ''}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base flex items-center gap-2">
                        {index === 0 && <span>🏆</span>}
                        {team.name}
                      </CardTitle>
                      <Badge variant="outline" className="bg-gradient-to-r from-pink-500/10 to-purple-500/10">
                        スコア {team.praiseStats.totalPraiseScore}
                      </Badge>
                    </div>
                    <CardDescription>称賛活動状況</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-2">
                        <div className="p-3 rounded-lg bg-pink-500/10 text-center">
                          <div className="text-2xl font-bold text-pink-600">{team.praiseStats.praiseReceivedCount}</div>
                          <div className="text-xs text-muted-foreground">受けた称賛</div>
                        </div>
                        <div className="p-3 rounded-lg bg-blue-500/10 text-center">
                          <div className="text-2xl font-bold text-blue-600">{team.praiseStats.praiseSentCount}</div>
                          <div className="text-xs text-muted-foreground">送った称賛</div>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div>
                          <div className="flex justify-between text-sm mb-1">
                            <span>受けた称賛の質</span>
                            <span className="font-semibold">{team.praiseStats.praiseReceivedQuality}</span>
                          </div>
                          <Progress 
                            value={sortedTeams[0] ? (team.praiseStats.praiseReceivedQuality / Math.max(...sortedTeams.map(t => t.praiseStats.praiseReceivedQuality), 1)) * 100 : 0} 
                            className="h-2 bg-pink-100"
                          />
                        </div>
                        <div>
                          <div className="flex justify-between text-sm mb-1">
                            <span>送った称賛の質</span>
                            <span className="font-semibold">{team.praiseStats.praiseSentQuality}</span>
                          </div>
                          <Progress 
                            value={sortedTeams[0] ? (team.praiseStats.praiseSentQuality / Math.max(...sortedTeams.map(t => t.praiseStats.praiseSentQuality), 1)) * 100 : 0} 
                            className="h-2 bg-blue-100"
                          />
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="goals" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {sortedTeams.map(team => {
                const teamGoals = goals?.filter(g => g.level === 'department') || [];
                const completedGoals = teamGoals.filter(g => g.status === 'completed').length;
                const inProgressGoals = teamGoals.filter(g => g.status === 'active').length;
                
                return (
                  <Card key={team.id}>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base">{team.name}</CardTitle>
                      <CardDescription>目標達成状況</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="flex items-center justify-center">
                          <div className="relative w-24 h-24">
                            <svg className="w-full h-full transform -rotate-90">
                              <circle
                                cx="48"
                                cy="48"
                                r="40"
                                stroke="currentColor"
                                strokeWidth="8"
                                fill="none"
                                className="text-muted"
                              />
                              <circle
                                cx="48"
                                cy="48"
                                r="40"
                                stroke="currentColor"
                                strokeWidth="8"
                                fill="none"
                                strokeDasharray={`${team.stats.goalProgress * 2.51} 251`}
                                className="text-primary"
                              />
                            </svg>
                            <div className="absolute inset-0 flex items-center justify-center">
                              <span className="text-xl font-bold">{team.stats.goalProgress}%</span>
                            </div>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <div className="p-2 rounded-lg bg-green-500/10 text-center">
                            <div className="text-green-600 text-xs">完了</div>
                            <div className="font-semibold text-green-600">{completedGoals}</div>
                          </div>
                          <div className="p-2 rounded-lg bg-blue-500/10 text-center">
                            <div className="text-blue-600 text-xs">進行中</div>
                            <div className="font-semibold text-blue-600">{inProgressGoals}</div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </TabsContent>

          <TabsContent value="activity" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {sortedTeams.map(team => {
                const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
                const twoWeeksAgo = Date.now() - 14 * 24 * 60 * 60 * 1000;
                const memberIds = team.stats.members.map(m => m.id);
                const teamActions = allActions?.filter(a => memberIds.includes(a.userId)) || [];
                
                const thisWeekActions = teamActions.filter(a => new Date(a.createdAt).getTime() > weekAgo).length;
                const lastWeekActions = teamActions.filter(a => {
                  const time = new Date(a.createdAt).getTime();
                  return time > twoWeeksAgo && time <= weekAgo;
                }).length;
                
                const trend = thisWeekActions - lastWeekActions;
                const trendIcon = trend > 0 ? <ArrowUp className="h-4 w-4 text-green-500" /> :
                                 trend < 0 ? <ArrowDown className="h-4 w-4 text-red-500" /> :
                                 <Minus className="h-4 w-4 text-muted-foreground" />;
                
                return (
                  <Card key={team.id}>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base">{team.name}</CardTitle>
                      <CardDescription>週間活動量</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="text-center">
                          <div className="text-4xl font-bold text-primary">{thisWeekActions}</div>
                          <div className="text-sm text-muted-foreground">今週のアクション</div>
                        </div>
                        <div className="flex items-center justify-center gap-2">
                          {trendIcon}
                          <span className={trend > 0 ? 'text-green-500' : trend < 0 ? 'text-red-500' : 'text-muted-foreground'}>
                            {trend > 0 ? '+' : ''}{trend} 先週比
                          </span>
                        </div>
                        <div className="p-2 rounded-lg bg-muted/50 text-center text-sm">
                          <span className="text-muted-foreground">先週: </span>
                          <span className="font-semibold">{lastWeekActions}件</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
