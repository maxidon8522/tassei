import { useState, useEffect } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { 
  Trophy,
  Award,
  Star,
  Crown,
  Medal,
  Sparkles,
  Target,
  Zap,
  Heart,
  Users,
  TrendingUp,
  Loader2,
  Lock,
  CheckCircle2
} from "lucide-react";
import { toast } from "sonner";
import { formatDistanceToNow, format } from "date-fns";
import { ja } from "date-fns/locale";

const TIER_COLORS = {
  bronze: "from-amber-600/20 to-orange-600/10 border-amber-600/30",
  silver: "from-gray-400/20 to-slate-400/10 border-gray-400/30",
  gold: "from-yellow-500/20 to-amber-500/10 border-yellow-500/30",
  platinum: "from-purple-500/20 to-indigo-500/10 border-purple-500/30",
};

const TIER_LABELS = {
  bronze: "ブロンズ",
  silver: "シルバー",
  gold: "ゴールド",
  platinum: "プラチナ",
};

const CRITERIA_LABELS: Record<string, string> = {
  total_points: "累計ポイント",
  action_streak: "連続アクション日数",
  feedback_count: "送った称賛数",
  feedback_received: "受け取った称賛数",
  goal_completion: "達成した目標数",
  high_impact: "高インパクトアクション数",
  team_player: "チーム貢献",
  first_action: "初アクション",
  weekly_top: "週間トップ",
};

export default function BadgesPage() {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const [selectedBadge, setSelectedBadge] = useState<any>(null);

  const { data: allBadges, isLoading: badgesLoading } = trpc.badge.list.useQuery();
  const { data: myBadges, isLoading: myBadgesLoading } = trpc.badge.myBadges.useQuery();
  const { data: userStats } = trpc.user.stats.useQuery();

  const checkBadges = trpc.badge.checkMyBadges.useMutation({
    onSuccess: (data) => {
      if (data.awarded && data.awarded.length > 0) {
        utils.badge.myBadges.invalidate();
        toast.success(`🏆 ${data.awarded.length}個の新しいバッジを獲得しました！`);
      } else {
        toast.info("新しいバッジはありませんでした");
      }
    },
    onError: () => {
      toast.error("バッジの確認に失敗しました");
    },
  });

  // Get earned badge IDs for easy lookup
  const earnedBadgeIds = new Set(myBadges?.map((b: any) => b.badge?.id) || []);

  // Calculate progress for each badge type
  const getProgress = (badge: any) => {
    if (!userStats) return 0;
    
    let current = 0;
    switch (badge.criteriaType) {
      case "total_points":
        current = userStats.totalPoints || 0;
        break;
      case "feedback_count":
        current = userStats.feedbacksSent || 0;
        break;
      case "feedback_received":
        current = userStats.feedbacksReceived || 0;
        break;
      case "goal_completion":
        current = userStats.goalsCompleted || 0;
        break;
      case "high_impact":
        current = userStats.highImpactActions || 0;
        break;
      case "first_action":
        current = userStats.totalActions > 0 ? 1 : 0;
        break;
      default:
        current = 0;
    }
    
    return Math.min(100, (current / badge.criteriaValue) * 100);
  };

  const renderBadgeCard = (badge: any, isEarned: boolean, earnedAt?: Date) => {
    const progress = getProgress(badge);
    const tierColor = TIER_COLORS[badge.tier as keyof typeof TIER_COLORS] || TIER_COLORS.bronze;
    
    return (
      <Card 
        key={badge.id}
        className={`hover-lift cursor-pointer transition-all ${
          isEarned 
            ? `bg-gradient-to-br ${tierColor} border-2` 
            : "opacity-60 hover:opacity-80"
        }`}
        onClick={() => setSelectedBadge({ ...badge, isEarned, earnedAt })}
      >
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className={`h-14 w-14 rounded-xl flex items-center justify-center text-3xl ${
              isEarned ? "bg-background/50" : "bg-muted"
            }`}>
              {isEarned ? badge.icon : <Lock className="h-6 w-6 text-muted-foreground" />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h3 className={`font-semibold truncate ${isEarned ? "" : "text-muted-foreground"}`}>
                  {badge.name}
                </h3>
                <Badge variant="outline" className="text-xs shrink-0">
                  {TIER_LABELS[badge.tier as keyof typeof TIER_LABELS]}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground line-clamp-2">{badge.description}</p>
              
              {!isEarned && (
                <div className="mt-2">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-muted-foreground">{CRITERIA_LABELS[badge.criteriaType]}</span>
                    <span className="font-medium">{Math.round(progress)}%</span>
                  </div>
                  <Progress value={progress} className="h-1.5" />
                </div>
              )}
              
              {isEarned && earnedAt && (
                <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                  <CheckCircle2 className="h-3 w-3 text-green-500" />
                  {formatDistanceToNow(new Date(earnedAt), { addSuffix: true, locale: ja })}に獲得
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 animate-pop-in">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <span>🏆</span> バッジコレクション
            </h1>
            <p className="text-muted-foreground">
              アクションを続けてバッジを集めましょう！
            </p>
          </div>
          <Button 
            onClick={() => checkBadges.mutate()}
            disabled={checkBadges.isPending}
            className="rounded-xl"
          >
            {checkBadges.isPending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4 mr-2" />
            )}
            バッジを確認
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Card className="hover-lift bg-gradient-to-br from-yellow-500/10 to-amber-500/5">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-yellow-500/20 flex items-center justify-center">
                  <Trophy className="h-5 w-5 text-yellow-600" />
                </div>
                <div>
                  <div className="text-2xl font-bold">{myBadges?.length || 0}</div>
                  <div className="text-xs text-muted-foreground">獲得バッジ</div>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="hover-lift bg-gradient-to-br from-primary/10 to-chart-2/5">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-primary/20 flex items-center justify-center">
                  <Target className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <div className="text-2xl font-bold">{allBadges?.length || 0}</div>
                  <div className="text-xs text-muted-foreground">全バッジ</div>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="hover-lift bg-gradient-to-br from-chart-3/10 to-pink-500/5">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-chart-3/20 flex items-center justify-center">
                  <Zap className="h-5 w-5 text-chart-3" />
                </div>
                <div>
                  <div className="text-2xl font-bold">{userStats?.totalPoints || 0}</div>
                  <div className="text-xs text-muted-foreground">累計ポイント</div>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="hover-lift bg-gradient-to-br from-green-500/10 to-emerald-500/5">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-green-500/20 flex items-center justify-center">
                  <TrendingUp className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <div className="text-2xl font-bold">
                    {allBadges ? Math.round((myBadges?.length || 0) / allBadges.length * 100) : 0}%
                  </div>
                  <div className="text-xs text-muted-foreground">達成率</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="earned" className="space-y-4">
          <TabsList className="rounded-xl">
            <TabsTrigger value="earned" className="rounded-lg">
              <Trophy className="h-4 w-4 mr-2" />
              獲得済み
              {myBadges && myBadges.length > 0 && (
                <Badge variant="secondary" className="ml-2">{myBadges.length}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="all" className="rounded-lg">
              <Star className="h-4 w-4 mr-2" />
              全バッジ
            </TabsTrigger>
          </TabsList>

          {/* Earned Badges */}
          <TabsContent value="earned" className="mt-4">
            {myBadgesLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[...Array(6)].map((_, i) => (
                  <Skeleton key={i} className="h-32 w-full rounded-xl" />
                ))}
              </div>
            ) : myBadges && myBadges.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {myBadges.map((item: any) => 
                  item.badge && renderBadgeCard(item.badge, true, item.userBadge?.earnedAt)
                )}
              </div>
            ) : (
              <Card className="border-2 border-dashed border-muted-foreground/20">
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <div className="text-6xl mb-4">🎯</div>
                  <h3 className="text-lg font-semibold mb-2">まだバッジを獲得していません</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    アクションを記録してバッジを集めましょう！
                  </p>
                  <Button 
                    onClick={() => checkBadges.mutate()}
                    disabled={checkBadges.isPending}
                    className="rounded-xl"
                  >
                    <Sparkles className="h-4 w-4 mr-2" />
                    バッジを確認
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* All Badges */}
          <TabsContent value="all" className="mt-4">
            {badgesLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[...Array(6)].map((_, i) => (
                  <Skeleton key={i} className="h-32 w-full rounded-xl" />
                ))}
              </div>
            ) : allBadges && allBadges.length > 0 ? (
              <div className="space-y-6">
                {/* Group by tier */}
                {(["platinum", "gold", "silver", "bronze"] as const).map(tier => {
                  const tierBadges = allBadges.filter((b: any) => b.tier === tier);
                  if (tierBadges.length === 0) return null;
                  
                  return (
                    <div key={tier}>
                      <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                        {tier === "platinum" && <Crown className="h-5 w-5 text-purple-500" />}
                        {tier === "gold" && <Medal className="h-5 w-5 text-yellow-500" />}
                        {tier === "silver" && <Award className="h-5 w-5 text-gray-400" />}
                        {tier === "bronze" && <Star className="h-5 w-5 text-amber-600" />}
                        {TIER_LABELS[tier]}
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {tierBadges.map((badge: any) => {
                          const earned = myBadges?.find((b: any) => b.badge?.id === badge.id);
                          return renderBadgeCard(
                            badge, 
                            !!earned, 
                            earned?.userBadge?.earnedAt
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <Card className="border-2 border-dashed border-muted-foreground/20">
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <div className="text-6xl mb-4">🏅</div>
                  <h3 className="text-lg font-semibold mb-2">バッジがまだ設定されていません</h3>
                  <p className="text-sm text-muted-foreground">
                    管理者がバッジを設定すると、ここに表示されます
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>

        {/* Badge Detail Dialog */}
        <Dialog open={!!selectedBadge} onOpenChange={(open) => !open && setSelectedBadge(null)}>
          <DialogContent className="rounded-2xl">
            {selectedBadge && (
              <>
                <DialogHeader>
                  <div className="flex items-center gap-4">
                    <div className={`h-16 w-16 rounded-xl flex items-center justify-center text-4xl ${
                      selectedBadge.isEarned 
                        ? `bg-gradient-to-br ${TIER_COLORS[selectedBadge.tier as keyof typeof TIER_COLORS]}`
                        : "bg-muted"
                    }`}>
                      {selectedBadge.isEarned ? selectedBadge.icon : <Lock className="h-8 w-8 text-muted-foreground" />}
                    </div>
                    <div>
                      <DialogTitle className="text-xl">{selectedBadge.name}</DialogTitle>
                      <Badge variant="outline" className="mt-1">
                        {TIER_LABELS[selectedBadge.tier as keyof typeof TIER_LABELS]}
                      </Badge>
                    </div>
                  </div>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <p className="text-muted-foreground">{selectedBadge.description}</p>
                  
                  <div className="p-4 rounded-xl bg-muted/50">
                    <div className="text-sm font-medium mb-2">獲得条件</div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">
                        {CRITERIA_LABELS[selectedBadge.criteriaType]}
                      </span>
                      <span className="font-bold">{selectedBadge.criteriaValue}</span>
                    </div>
                    {!selectedBadge.isEarned && (
                      <div className="mt-3">
                        <Progress value={getProgress(selectedBadge)} className="h-2" />
                        <div className="text-xs text-muted-foreground mt-1 text-right">
                          {Math.round(getProgress(selectedBadge))}% 達成
                        </div>
                      </div>
                    )}
                  </div>
                  
                  {selectedBadge.isEarned && selectedBadge.earnedAt && (
                    <div className="flex items-center gap-2 text-sm text-green-600">
                      <CheckCircle2 className="h-4 w-4" />
                      {format(new Date(selectedBadge.earnedAt), "yyyy年M月d日", { locale: ja })}に獲得
                    </div>
                  )}
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
