import { trpc } from "@/lib/trpc";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { 
  Users, 
  Zap,
  TrendingUp,
  Clock,
  ArrowLeft,
  Trophy,
  Crown,
  Shield,
  User
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ja } from "date-fns/locale";
import { useRoute, useLocation } from "wouter";

export default function TeamDetailPage() {
  const [, params] = useRoute("/team/:id");
  const [, setLocation] = useLocation();
  const teamId = params?.id ? parseInt(params.id) : null;
  
  const { data: teams, isLoading: teamsLoading } = trpc.team.list.useQuery();
  const { data: users, isLoading: usersLoading } = trpc.user.list.useQuery();
  const { data: allActions } = trpc.action.all.useQuery({ limit: 500 });

  const team = teams?.find(t => t.id === teamId);
  const teamMembers = users?.filter(u => u.teamId === teamId) || [];

  // Calculate member stats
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

  const getPositionBadge = (position: string | null) => {
    switch (position) {
      case "ceo":
        return <Badge className="bg-yellow-100 text-yellow-700 flex items-center gap-1"><Crown className="h-3 w-3" /> CEO</Badge>;
      case "manager":
        return <Badge className="bg-blue-100 text-blue-700 flex items-center gap-1"><Shield className="h-3 w-3" /> マネージャー</Badge>;
      default:
        return <Badge className="bg-slate-100 text-slate-700 flex items-center gap-1"><User className="h-3 w-3" /> メンバー</Badge>;
    }
  };

  // Team stats
  const totalActions = teamMembers.reduce((sum, u) => sum + getUserActionCount(u.id), 0);
  const totalContribution = teamMembers.reduce((sum, u) => sum + getUserContribution(u.id), 0);

  if (teamsLoading || usersLoading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-64 w-full" />
        </div>
      </DashboardLayout>
    );
  }

  if (!team) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <Button variant="ghost" onClick={() => setLocation("/team")} className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            チームに戻る
          </Button>
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>チームが見つかりません</p>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Back Button */}
        <Button variant="ghost" onClick={() => setLocation("/team")} className="gap-2">
          <ArrowLeft className="h-4 w-4" />
          チーム一覧に戻る
        </Button>

        {/* Team Header */}
        <Card className="border-2 border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              {team.name}
            </CardTitle>
            {team.description && (
              <CardDescription>{team.description}</CardDescription>
            )}
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="p-4 rounded-lg bg-muted/30">
                <div className="text-3xl font-bold">{teamMembers.length}</div>
                <div className="text-sm text-muted-foreground">メンバー</div>
              </div>
              <div className="p-4 rounded-lg bg-primary/10">
                <div className="text-3xl font-bold text-primary">{totalActions}</div>
                <div className="text-sm text-muted-foreground">アクション</div>
              </div>
              <div className="p-4 rounded-lg bg-chart-2/10">
                <div className="text-3xl font-bold text-chart-2">{totalContribution}</div>
                <div className="text-sm text-muted-foreground">貢献ポイント</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Team Members */}
        <Card>
          <CardHeader>
            <CardTitle>チームメンバー</CardTitle>
            <CardDescription>
              {team.name}に所属するメンバー一覧
            </CardDescription>
          </CardHeader>
          <CardContent>
            {teamMembers.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>このチームにはまだメンバーがいません</p>
              </div>
            ) : (
              <div className="space-y-4">
                {teamMembers.map(member => {
                  const actionCount = getUserActionCount(member.id);
                  const contribution = getUserContribution(member.id);
                  const lastAction = getLastActionTime(member.id);
                  const isStagnant = !lastAction || (Date.now() - lastAction.getTime()) > 7 * 24 * 60 * 60 * 1000;
                  const displayName = member.displayName || member.name || "名前未設定";

                  return (
                    <div 
                      key={member.id} 
                      className={`flex items-center gap-4 p-4 rounded-lg cursor-pointer hover:bg-muted/50 transition-colors ${isStagnant ? "border border-warning/30" : "border border-transparent"}`}
                      onClick={() => setLocation(`/member/${member.id}`)}
                    >
                      <Avatar className="h-12 w-12">
                        <AvatarImage src={member.avatarUrl || undefined} />
                        <AvatarFallback className="bg-primary/10 text-primary">
                          {displayName.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium">{displayName}</span>
                          {getPositionBadge(member.position)}
                          {member.role === "admin" && (
                            <Badge variant="default" className="text-xs">管理者</Badge>
                          )}
                          {isStagnant && (
                            <Badge variant="outline" className="text-xs text-warning border-warning">停滞中</Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                          {member.department && <span>{member.department}</span>}
                          {member.jobTitle && <span>・{member.jobTitle}</span>}
                        </div>
                        <div className="flex items-center gap-4 mt-2 text-sm">
                          <div className="flex items-center gap-1">
                            <Zap className="h-3 w-3 text-primary" />
                            <span>{actionCount} アクション</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Trophy className="h-3 w-3 text-yellow-600" />
                            <span>{contribution} pt</span>
                          </div>
                          {lastAction && (
                            <div className="flex items-center gap-1 text-muted-foreground">
                              <Clock className="h-3 w-3" />
                              <span>{formatDistanceToNow(lastAction, { addSuffix: true, locale: ja })}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
