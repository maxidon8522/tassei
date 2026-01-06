import { trpc } from "@/lib/trpc";
import DashboardLayout from "@/components/DashboardLayout";
import { useAuth } from "@/_core/hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { 
  Users, 
  Zap,
  Target,
  TrendingUp,
  Clock,
  Mail,
  Building2,
  Briefcase,
  Crown,
  Shield,
  User,
  ArrowLeft,
  Trophy,
  Award,
  MessageSquareHeart
} from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import { ja } from "date-fns/locale";
import { useRoute, useLocation } from "wouter";

export default function MemberProfilePage() {
  const [, params] = useRoute("/member/:id");
  const [, setLocation] = useLocation();
  const memberId = params?.id ? parseInt(params.id) : null;
  
  const { data: member, isLoading: memberLoading } = trpc.user.byId.useQuery(
    { id: memberId! },
    { enabled: !!memberId }
  );
  const { data: teams } = trpc.team.list.useQuery();
  const { data: allActions } = trpc.action.all.useQuery({ limit: 500 });
  const { data: feedbacks } = trpc.feedback.allWithDetails.useQuery();
  const { data: userBadges } = trpc.badge.userBadges.useQuery(
    { userId: memberId! },
    { enabled: !!memberId }
  );

  // Calculate member stats
  const memberActions = allActions?.filter(a => a.userId === memberId) || [];
  const approvedActions = memberActions.filter(a => a.approvalStatus === "approved");
  const totalContribution = approvedActions.reduce((sum, a) => sum + (a.contributionValue || 0), 0);
  const receivedPraises = feedbacks?.filter((f: any) => f.toUserId === memberId) || [];
  const sentPraises = feedbacks?.filter((f: any) => f.fromUserId === memberId) || [];
  const memberTeam = teams?.find(t => t.id === member?.teamId);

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

  if (memberLoading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-64 w-full" />
        </div>
      </DashboardLayout>
    );
  }

  if (!member) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <Button variant="ghost" onClick={() => setLocation("/team")} className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            チームに戻る
          </Button>
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              <User className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>メンバーが見つかりません</p>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  const displayName = member.displayName || member.name || "名前未設定";

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Back Button */}
        <Button variant="ghost" onClick={() => window.history.back()} className="gap-2">
          <ArrowLeft className="h-4 w-4" />
          戻る
        </Button>

        {/* Profile Header */}
        <Card className="border-2 border-primary/20">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
              {/* Avatar */}
              <Avatar className="h-24 w-24 border-4 border-primary/20">
                <AvatarImage src={member.avatarUrl || undefined} />
                <AvatarFallback className="text-2xl bg-gradient-to-br from-primary/20 to-chart-3/20">
                  {displayName.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>

              {/* Info */}
              <div className="flex-1 text-center md:text-left">
                <div className="flex flex-col md:flex-row items-center md:items-start gap-2 mb-2">
                  <h1 className="text-2xl font-bold">{displayName}</h1>
                  {getPositionBadge(member.position)}
                  {member.role === "admin" && (
                    <Badge variant="default">管理者</Badge>
                  )}
                </div>

                <div className="flex flex-wrap justify-center md:justify-start gap-4 text-sm text-muted-foreground mt-3">
                  {member.department && (
                    <span className="flex items-center gap-1">
                      <Building2 className="h-4 w-4" />
                      {member.department}
                    </span>
                  )}
                  {member.jobTitle && (
                    <span className="flex items-center gap-1">
                      <Briefcase className="h-4 w-4" />
                      {member.jobTitle}
                    </span>
                  )}
                  {memberTeam && (
                    <span className="flex items-center gap-1">
                      <Users className="h-4 w-4" />
                      {memberTeam.name}
                    </span>
                  )}
                </div>

                {member.bio && (
                  <p className="mt-4 text-muted-foreground">{member.bio}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4 text-center">
              <div className="h-10 w-10 mx-auto rounded-xl bg-gradient-to-br from-primary/20 to-chart-3/20 flex items-center justify-center mb-2">
                <Zap className="h-5 w-5 text-primary" />
              </div>
              <div className="text-2xl font-bold">{approvedActions.length}</div>
              <div className="text-xs text-muted-foreground">承認済みアクション</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="h-10 w-10 mx-auto rounded-xl bg-gradient-to-br from-yellow-500/20 to-orange-500/20 flex items-center justify-center mb-2">
                <Trophy className="h-5 w-5 text-yellow-600" />
              </div>
              <div className="text-2xl font-bold">{totalContribution}</div>
              <div className="text-xs text-muted-foreground">貢献ポイント</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="h-10 w-10 mx-auto rounded-xl bg-gradient-to-br from-pink-500/20 to-rose-500/20 flex items-center justify-center mb-2">
                <MessageSquareHeart className="h-5 w-5 text-pink-600" />
              </div>
              <div className="text-2xl font-bold">{receivedPraises.length}</div>
              <div className="text-xs text-muted-foreground">受け取った称賛</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="h-10 w-10 mx-auto rounded-xl bg-gradient-to-br from-green-500/20 to-emerald-500/20 flex items-center justify-center mb-2">
                <Award className="h-5 w-5 text-green-600" />
              </div>
              <div className="text-2xl font-bold">{userBadges?.length || 0}</div>
              <div className="text-xs text-muted-foreground">獲得バッジ</div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5" />
              アクション履歴
            </CardTitle>
            <CardDescription>
              {displayName}さんの承認済みアクション（最新10件）
            </CardDescription>
          </CardHeader>
          <CardContent>
            {approvedActions.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Zap className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>まだアクションがありません</p>
              </div>
            ) : (
              <div className="space-y-4">
                {approvedActions.slice(0, 10).map(action => (
                  <div key={action.id} className="flex items-start gap-3 p-4 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors">
                    <div className="h-10 w-10 rounded-full bg-gradient-to-br from-primary/20 to-chart-3/20 flex items-center justify-center flex-shrink-0">
                      <Zap className="h-5 w-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="font-semibold">{action.title || "タイトルなし"}</h4>
                          <p className="text-sm text-muted-foreground mt-1">{action.content}</p>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <div className="text-lg font-bold text-primary">+{action.contributionValue || 0}</div>
                          <div className="text-xs text-muted-foreground">ポイント</div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-3">
                        <Badge variant="outline" className="text-xs">
                          <Clock className="h-3 w-3 mr-1" />
                          {format(new Date(action.createdAt), "yyyy/MM/dd HH:mm", { locale: ja })}
                        </Badge>
                        {action.goalId && (
                          <Badge variant="secondary" className="text-xs">
                            <Target className="h-3 w-3 mr-1" />
                            目標関連
                          </Badge>
                        )}
                        {action.priority && (
                          <Badge 
                            variant="outline" 
                            className={`text-xs ${
                              action.priority === 'urgent' ? 'bg-red-500/10 text-red-600 border-red-500/30' :
                              action.priority === 'high' ? 'bg-orange-500/10 text-orange-600 border-orange-500/30' :
                              action.priority === 'medium' ? 'bg-yellow-500/10 text-yellow-600 border-yellow-500/30' :
                              'bg-green-500/10 text-green-600 border-green-500/30'
                            }`}
                          >
                            優先:{action.priority === 'urgent' ? '緊急' : action.priority === 'high' ? '高' : action.priority === 'medium' ? '中' : '低'}
                          </Badge>
                        )}
                        {action.importance && (
                          <Badge 
                            variant="outline" 
                            className={`text-xs ${
                              action.importance === 'critical' ? 'bg-purple-500/10 text-purple-600 border-purple-500/30' :
                              action.importance === 'high' ? 'bg-blue-500/10 text-blue-600 border-blue-500/30' :
                              action.importance === 'medium' ? 'bg-cyan-500/10 text-cyan-600 border-cyan-500/30' :
                              'bg-gray-500/10 text-gray-600 border-gray-500/30'
                            }`}
                          >
                            重要:{action.importance === 'critical' ? '最重要' : action.importance === 'high' ? '高' : action.importance === 'medium' ? '中' : '低'}
                          </Badge>
                        )}
                        {action.aiImpactScore && (
                          <Badge className="bg-violet-100 text-violet-700">
                            評価: {action.aiImpactScore}/10
                          </Badge>
                        )}
                      </div>
                      {action.aiMeaning && (
                        <div className="mt-3 p-3 rounded-lg bg-gradient-to-r from-primary/5 to-chart-3/5 border border-primary/10">
                          <div className="text-xs text-muted-foreground mb-1">💡 経営インパクト</div>
                          <p className="text-sm">{action.aiMeaning}</p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                {approvedActions.length > 10 && (
                  <div className="text-center text-sm text-muted-foreground">
                    他 {approvedActions.length - 10} 件のアクションがあります
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Badges */}
        {userBadges && userBadges.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="h-5 w-5" />
                獲得バッジ
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-3">
                {userBadges.map((ub: any) => (
                  <div key={ub.userBadge?.id || ub.id} className="flex items-center gap-2 p-2 rounded-lg bg-muted/30">
                    <span className="text-2xl">{ub.badge?.icon || "🏅"}</span>
                    <div>
                      <div className="font-medium text-sm">{ub.badge?.name}</div>
                      <div className="text-xs text-muted-foreground">{ub.badge?.description}</div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Praise History - Two Columns */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Received Praises */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquareHeart className="h-5 w-5 text-pink-500" />
                受け取った称賛
                <Badge variant="secondary" className="ml-auto">{receivedPraises.length}件</Badge>
              </CardTitle>
              <CardDescription>
                {displayName}さんが受け取った称賛
              </CardDescription>
            </CardHeader>
            <CardContent>
              {receivedPraises.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <MessageSquareHeart className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>まだ称賛を受け取っていません</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {receivedPraises.slice(0, 10).map((praise: any) => (
                    <div key={praise.id} className="p-4 rounded-xl bg-gradient-to-r from-pink-50 to-rose-50 border border-pink-100">
                      <p className="text-sm">{praise.content}</p>
                      <div className="flex items-center justify-between mt-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          {praise.fromUser?.displayName || praise.fromUser?.name || "メンバー"}さんから
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {format(new Date(praise.createdAt), "yyyy/MM/dd", { locale: ja })}
                        </span>
                      </div>
                    </div>
                  ))}
                  {receivedPraises.length > 10 && (
                    <div className="text-center text-sm text-muted-foreground">
                      他 {receivedPraises.length - 10} 件の称賛があります
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Sent Praises */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquareHeart className="h-5 w-5 text-blue-500" />
                送った称賛
                <Badge variant="secondary" className="ml-auto">{sentPraises.length}件</Badge>
              </CardTitle>
              <CardDescription>
                {displayName}さんが送った称賛
              </CardDescription>
            </CardHeader>
            <CardContent>
              {sentPraises.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <MessageSquareHeart className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>まだ称賛を送っていません</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {sentPraises.slice(0, 10).map((praise: any) => (
                    <div key={praise.id} className="p-4 rounded-xl bg-gradient-to-r from-blue-50 to-cyan-50 border border-blue-100">
                      <p className="text-sm">{praise.content}</p>
                      <div className="flex items-center justify-between mt-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          {praise.toUser?.displayName || praise.toUser?.name || "メンバー"}さんへ
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {format(new Date(praise.createdAt), "yyyy/MM/dd", { locale: ja })}
                        </span>
                      </div>
                    </div>
                  ))}
                  {sentPraises.length > 10 && (
                    <div className="text-center text-sm text-muted-foreground">
                      他 {sentPraises.length - 10} 件の称賛があります
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
