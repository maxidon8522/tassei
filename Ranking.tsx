import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { Trophy, Medal, Award, Crown, Users, TrendingUp, Star, Zap, Calendar } from "lucide-react";

export default function Ranking() {
  const { user } = useAuth();
  
  const { data: weeklyRanking = [], isLoading: weeklyLoading } = trpc.ranking.weekly.useQuery();
  const { data: monthlyRanking = [], isLoading: monthlyLoading } = trpc.ranking.monthly.useQuery();
  const { data: teamRanking = [], isLoading: teamLoading } = trpc.ranking.team.useQuery();
  
  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Crown className="h-6 w-6 text-yellow-500" />;
      case 2:
        return <Medal className="h-6 w-6 text-gray-400" />;
      case 3:
        return <Medal className="h-6 w-6 text-amber-600" />;
      default:
        return <span className="text-lg font-bold text-muted-foreground">{rank}</span>;
    }
  };
  
  const getRankBgClass = (rank: number) => {
    switch (rank) {
      case 1:
        return "bg-gradient-to-r from-yellow-50 to-amber-50 border-yellow-200";
      case 2:
        return "bg-gradient-to-r from-gray-50 to-slate-50 border-gray-200";
      case 3:
        return "bg-gradient-to-r from-amber-50 to-orange-50 border-amber-200";
      default:
        return "bg-card";
    }
  };
  
  const IndividualRankingList = ({ data, isLoading }: { data: any[]; isLoading: boolean }) => {
    if (isLoading) {
      return (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="animate-pulse h-16 bg-muted rounded-xl" />
          ))}
        </div>
      );
    }
    
    if (data.length === 0) {
      return (
        <div className="text-center py-12 text-muted-foreground">
          <Trophy className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>まだランキングデータがありません</p>
          <p className="text-sm mt-2">アクションを登録してランキングに参加しましょう！</p>
        </div>
      );
    }
    
    return (
      <div className="space-y-3">
        {data.map((item: any, index: number) => {
          const rank = index + 1;
          const isCurrentUser = item.userId === user?.id;
          
          return (
            <div
              key={item.userId}
              className={`flex items-center gap-4 p-4 rounded-xl border transition-all hover:shadow-md ${getRankBgClass(rank)} ${isCurrentUser ? "ring-2 ring-primary" : ""}`}
            >
              <div className="w-10 h-10 flex items-center justify-center">
                {getRankIcon(rank)}
              </div>
              
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-lg">{item.userName || "メンバー"}</span>
                  {isCurrentUser && (
                    <span className="text-xs bg-primary text-primary-foreground px-2 py-0.5 rounded-full">
                      あなた
                    </span>
                  )}
                  {item.teamName && (
                    <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">
                      {item.teamName}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                  <span className="flex items-center gap-1">
                    <Zap className="h-3 w-3" />
                    {item.actionCount}件のアクション
                  </span>
                  <span className="flex items-center gap-1">
                    <TrendingUp className="h-3 w-3" />
                    平均スコア: {item.avgScore?.toFixed(1) || 0}
                  </span>
                </div>
              </div>
              
              <div className="text-right">
                <div className="text-2xl font-bold text-primary">{item.totalScore || 0}</div>
                <div className="text-xs text-muted-foreground">ポイント</div>
              </div>
            </div>
          );
        })}
      </div>
    );
  };
  
  const TeamRankingList = ({ data, isLoading }: { data: any[]; isLoading: boolean }) => {
    if (isLoading) {
      return (
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="animate-pulse h-20 bg-muted rounded-xl" />
          ))}
        </div>
      );
    }
    
    if (data.length === 0) {
      return (
        <div className="text-center py-12 text-muted-foreground">
          <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>まだチームランキングデータがありません</p>
        </div>
      );
    }
    
    return (
      <div className="space-y-3">
        {data.map((item: any, index: number) => {
          const rank = index + 1;
          
          return (
            <div
              key={item.teamId}
              className={`flex items-center gap-4 p-4 rounded-xl border transition-all hover:shadow-md ${getRankBgClass(rank)}`}
            >
              <div className="w-10 h-10 flex items-center justify-center">
                {getRankIcon(rank)}
              </div>
              
              <div className="flex-1">
                <div className="font-medium text-lg">{item.teamName}</div>
                <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                  <span className="flex items-center gap-1">
                    <Users className="h-3 w-3" />
                    {item.memberCount}人
                  </span>
                  <span className="flex items-center gap-1">
                    <Zap className="h-3 w-3" />
                    {item.actionCount}件のアクション
                  </span>
                  <span className="flex items-center gap-1">
                    <TrendingUp className="h-3 w-3" />
                    平均: {item.avgScore?.toFixed(1) || 0}
                  </span>
                </div>
              </div>
              
              <div className="text-right">
                <div className="text-2xl font-bold text-primary">{item.totalScore || 0}</div>
                <div className="text-xs text-muted-foreground">合計ポイント</div>
              </div>
            </div>
          );
        })}
      </div>
    );
  };
  
  // Find current user's rank
  const myWeeklyRank = weeklyRanking.findIndex((r: any) => r.userId === user?.id) + 1;
  const myMonthlyRank = monthlyRanking.findIndex((r: any) => r.userId === user?.id) + 1;
  
  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center">
            <Trophy className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">🏆 ランキング</h1>
            <p className="text-sm text-muted-foreground">
              貢献ポイントに基づくランキングを確認しましょう
            </p>
          </div>
        </div>
        
        {/* My Rank Summary */}
        {user && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="h-4 w-4" />
                      今週のあなたの順位
                    </div>
                    <div className="text-3xl font-bold mt-2">
                      {myWeeklyRank > 0 ? (
                        <>
                          {myWeeklyRank}<span className="text-lg font-normal text-muted-foreground">位</span>
                        </>
                      ) : (
                        <span className="text-lg text-muted-foreground">未参加</span>
                      )}
                    </div>
                  </div>
                  {myWeeklyRank > 0 && myWeeklyRank <= 3 && (
                    <div className="h-16 w-16 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center">
                      {getRankIcon(myWeeklyRank)}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-gradient-to-br from-chart-2/10 to-chart-2/5 border-chart-2/20">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Star className="h-4 w-4" />
                      今月のあなたの順位
                    </div>
                    <div className="text-3xl font-bold mt-2">
                      {myMonthlyRank > 0 ? (
                        <>
                          {myMonthlyRank}<span className="text-lg font-normal text-muted-foreground">位</span>
                        </>
                      ) : (
                        <span className="text-lg text-muted-foreground">未参加</span>
                      )}
                    </div>
                  </div>
                  {myMonthlyRank > 0 && myMonthlyRank <= 3 && (
                    <div className="h-16 w-16 rounded-full bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center">
                      {getRankIcon(myMonthlyRank)}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
        
        {/* Ranking Tabs */}
        <Tabs defaultValue="weekly" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="weekly" className="gap-2">
              <Calendar className="h-4 w-4" />
              週間
            </TabsTrigger>
            <TabsTrigger value="monthly" className="gap-2">
              <Star className="h-4 w-4" />
              月間
            </TabsTrigger>
            <TabsTrigger value="team" className="gap-2">
              <Users className="h-4 w-4" />
              チーム
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="weekly" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-yellow-500" />
                  週間個人ランキング
                </CardTitle>
              </CardHeader>
              <CardContent>
                <IndividualRankingList data={weeklyRanking} isLoading={weeklyLoading} />
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="monthly" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Star className="h-5 w-5 text-blue-500" />
                  月間個人ランキング
                </CardTitle>
              </CardHeader>
              <CardContent>
                <IndividualRankingList data={monthlyRanking} isLoading={monthlyLoading} />
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="team" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-purple-500" />
                  チームランキング
                </CardTitle>
              </CardHeader>
              <CardContent>
                <TeamRankingList data={teamRanking} isLoading={teamLoading} />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
