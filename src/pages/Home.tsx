import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Zap, 
  Trophy, 
  Heart,
  ChevronRight,
  Sparkles,
  Settings,
} from "lucide-react";
import { useLocation } from "wouter";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Progress } from "@/components/ui/progress";
import { formatDistanceToNow } from "date-fns";
import { ja } from "date-fns/locale";

// 時間帯に応じた挨拶を取得
function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) {
    return "おはようございます";
  } else if (hour >= 12 && hour < 17) {
    return "こんにちは";
  } else {
    return "こんばんは";
  }
}

// 過去7日間の日付ラベルを生成
function getWeekDates(): string[] {
  const dates: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    dates.push(`${date.getMonth() + 1}/${date.getDate()}`);
  }
  return dates;
}

export default function Home() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [displayRange, setDisplayRange] = useState<"personal" | "team">("personal");

  const greeting = getGreeting();
  const userName = user?.displayName || user?.name || "ユーザー";
  const weekDates = getWeekDates();

  // tRPC APIから統計データを取得（ログイン時のみ）
  const { data: stats } = trpc.stats.summary.useQuery(undefined, { enabled: !!user });
  const { data: weeklyActionsData } = trpc.stats.weeklyActions.useQuery(undefined, { enabled: !!user });
  const { data: goals } = trpc.goal.list.useQuery(undefined, { enabled: !!user });
  const { data: recentActionsData } = trpc.action.list.useQuery({ limit: 5 }, { enabled: !!user });
  const { data: recentPraisesData } = trpc.feedback.received.useQuery(undefined, { enabled: !!user });

  const weeklyActions = weeklyActionsData || [0, 0, 0, 0, 0, 0, 0];
  const recentActions = recentActionsData?.slice(0, 5) || [];
  const recentPraises = recentPraisesData?.slice(0, 5) || [];
  const goalsProgress = goals?.slice(0, 5) || [];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <span className="text-xl">✨</span>
              {greeting}、{userName}さん！
            </h1>
            <p className="text-muted-foreground mt-1">
              今日も一歩ずつ、目標達成に向かって進みましょう 🚀
            </p>
          </div>
          <Button variant="ghost" size="sm" className="text-muted-foreground">
            <Settings className="h-4 w-4 mr-2" />
            ウィジェット設定
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-3">
          {/* アクション数 */}
          <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-orange-400 via-rose-500 to-pink-500 text-white shadow-lg hover:shadow-xl transition-all hover:scale-[1.02]">
            <div className="absolute inset-0 bg-white/10 backdrop-blur-sm" />
            <CardContent className="pt-6 relative">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-white/80">アクション数</p>
                  <p className="text-5xl font-bold mt-2">{stats?.actionCount || 0}</p>
                  <p className="text-xs text-white/70 mt-1">累計アクション</p>
                </div>
                <div className="p-3 rounded-2xl bg-white/20 backdrop-blur">
                  <Zap className="h-6 w-6 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 貢献度 */}
          <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-amber-400 via-yellow-500 to-orange-400 text-white shadow-lg hover:shadow-xl transition-all hover:scale-[1.02]">
            <div className="absolute inset-0 bg-white/10 backdrop-blur-sm" />
            <CardContent className="pt-6 relative">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-white/80">貢献度</p>
                  <p className="text-5xl font-bold mt-2">{stats?.contributionPoints || 0}</p>
                  <p className="text-xs text-white/70 mt-1">累計ポイント</p>
                </div>
                <div className="p-3 rounded-2xl bg-white/20 backdrop-blur">
                  <Trophy className="h-6 w-6 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 称賛 */}
          <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-pink-400 via-fuchsia-500 to-purple-500 text-white shadow-lg hover:shadow-xl transition-all hover:scale-[1.02]">
            <div className="absolute inset-0 bg-white/10 backdrop-blur-sm" />
            <CardContent className="pt-6 relative">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-white/80">称賛</p>
                  <p className="text-5xl font-bold mt-2">{stats?.praiseCount || 0}</p>
                  <p className="text-xs text-white/70 mt-1">受け取った称賛</p>
                </div>
                <div className="p-3 rounded-2xl bg-white/20 backdrop-blur">
                  <Heart className="h-6 w-6 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Display Range Filter */}
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">表示範囲</span>
          <Select value={displayRange} onValueChange={(v: "personal" | "team") => setDisplayRange(v)}>
            <SelectTrigger className="w-24 h-8">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="personal">👤 個人</SelectItem>
              <SelectItem value="team">👥 チーム</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Main Content Grid */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* 週間アクション数 */}
          <Card className="border-0 shadow-md hover:shadow-lg transition-shadow bg-gradient-to-br from-white to-indigo-50/50">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  📊 週間アクション数
                  <span className="px-2 py-1 text-xs rounded-full bg-indigo-100 text-indigo-600">
                    {displayRange === "personal" ? "個人" : "チーム"}
                  </span>
                </CardTitle>
              </div>
              <p className="text-xs text-muted-foreground">過去7日間のアクション推移</p>
            </CardHeader>
            <CardContent>
              <div className="h-48 flex items-end justify-between gap-2 pt-4">
                {weeklyActions.map((count, index) => (
                  <div key={index} className="flex-1 flex flex-col items-center gap-1">
                    <div 
                      className="w-full rounded-t-lg transition-all hover:opacity-80"
                      style={{ 
                        height: count > 0 ? `${Math.max(count * 30, 20)}px` : '8px',
                        background: count > 0 
                          ? 'linear-gradient(to top, #818cf8, #c084fc)' 
                          : 'hsl(var(--muted))'
                      }}
                    />
                    <span className="text-xs text-muted-foreground">{weekDates[index]}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* 目標達成率 */}
          <Card className="border-0 shadow-md hover:shadow-lg transition-shadow bg-gradient-to-br from-white to-emerald-50/50">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  🎯 目標達成率
                  <span className="px-2 py-1 text-xs rounded-full bg-emerald-100 text-emerald-600">
                    {displayRange === "personal" ? "個人" : "チーム"}
                  </span>
                </CardTitle>
              </div>
              <p className="text-xs text-muted-foreground">関連する目標の進捗状況</p>
            </CardHeader>
            <CardContent className="space-y-4">
              {goalsProgress && goalsProgress.length > 0 ? (
                goalsProgress.map((goal) => (
                  <div key={goal.id} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">💰</span>
                        <span className="text-sm font-medium">{goal.title}</span>
                      </div>
                      <span className="text-sm font-bold text-emerald-600">{goal.progress}%</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div 
                        className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-500 transition-all"
                        style={{ width: `${goal.progress}%` }}
                      />
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-6 text-muted-foreground">
                  <p className="text-sm">まだ目標がありません</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Second Row */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* 最近のアクション */}
          <Card className="border-0 shadow-md hover:shadow-lg transition-shadow bg-gradient-to-br from-white to-orange-50/50">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  ⚡ 最近のアクション
                </CardTitle>
                <Button variant="ghost" size="sm" className="text-xs text-orange-600 hover:text-orange-700 hover:bg-orange-50" onClick={() => navigate("/actions")}>
                  すべて見る
                  <ChevronRight className="h-3 w-3 ml-1" />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">あなたの最近の活動</p>
            </CardHeader>
            <CardContent>
              {recentActions.length > 0 ? (
                <div className="space-y-3">
                  {recentActions.map((action) => (
                    <div key={action.id} className="flex items-center justify-between p-3 rounded-xl bg-white/60 border border-orange-100 hover:border-orange-200 hover:shadow-sm transition-all">
                      <span className="text-sm font-medium">{action.title || action.content.slice(0, 30) + "..."}</span>
                      <span className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(action.createdAt), { addSuffix: true, locale: ja })}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-10 text-center">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-orange-100 to-amber-100 flex items-center justify-center mb-3">
                    <Zap className="h-8 w-8 text-orange-500" />
                  </div>
                  <p className="text-sm font-medium text-foreground">まだアクションがありません</p>
                  <p className="text-xs text-muted-foreground mt-1">最初のアクションを記録してみましょう！</p>
                  <Button 
                    size="sm" 
                    className="mt-4 bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-white shadow-md"
                    onClick={() => navigate("/actions")}
                  >
                    <Sparkles className="h-4 w-4 mr-2" />
                    アクションを記録する
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* 次のアクション提案 */}
          <Card className="border-0 shadow-md hover:shadow-lg transition-shadow bg-gradient-to-br from-white to-violet-50/50">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  💡 次のアクション提案
                  <span className="px-2 py-0.5 text-[10px] rounded-full bg-gradient-to-r from-violet-500 to-purple-500 text-white font-medium">
                    AI
                  </span>
                </CardTitle>
              </div>
              <p className="text-xs text-muted-foreground">AIがおすすめする次の一手</p>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-violet-100 to-purple-100 flex items-center justify-center mb-3">
                  <Sparkles className="h-8 w-8 text-violet-500" />
                </div>
                <p className="text-sm font-medium text-foreground">AIに次のアクションを提案してもらいましょう</p>
                <p className="text-xs text-muted-foreground mt-1">目標達成に向けた最適な一手を見つけます</p>
                <Button 
                  size="sm" 
                  className="mt-4 bg-gradient-to-r from-violet-500 to-purple-500 hover:from-violet-600 hover:to-purple-600 text-white shadow-md"
                >
                  <Sparkles className="h-4 w-4 mr-2" />
                  提案を生成
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 最近の称賛 */}
        <Card className="border-0 shadow-md hover:shadow-lg transition-shadow bg-gradient-to-br from-white to-pink-50/50">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                💝 最近の称賛
              </CardTitle>
              <Button variant="ghost" size="sm" className="text-xs text-pink-600 hover:text-pink-700 hover:bg-pink-50" onClick={() => navigate("/feedback")}>
                すべて見る
                <ChevronRight className="h-3 w-3 ml-1" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">あなたが受け取ったフィードバック</p>
          </CardHeader>
          <CardContent>
            {recentPraises.length > 0 ? (
              <div className="space-y-3">
                {recentPraises.map((praise) => (
                  <div key={praise.id} className="p-4 rounded-xl bg-gradient-to-r from-pink-50 to-rose-50 border border-pink-100">
                    <p className="text-sm font-medium">{praise.content}</p>
                    <p className="text-xs text-pink-600 mt-2">from {praise.fromUser?.displayName || praise.fromUser?.name || "匿名"}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-pink-100 to-rose-100 flex items-center justify-center mb-3">
                  <Heart className="h-8 w-8 text-pink-500" />
                </div>
                <p className="text-sm font-medium text-foreground">まだ称賛を受け取っていません</p>
                <p className="text-xs text-muted-foreground mt-1">アクションを記録して、称賛を受け取りましょう！</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 目標の進捗 */}
        <Card className="border-0 shadow-md hover:shadow-lg transition-shadow bg-gradient-to-br from-white to-cyan-50/50">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                🎯 目標の進捗
              </CardTitle>
              <Button variant="ghost" size="sm" className="text-xs text-cyan-600 hover:text-cyan-700 hover:bg-cyan-50" onClick={() => navigate("/goals")}>
                詳細を見る
                <ChevronRight className="h-3 w-3 ml-1" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">あなたが関わる目標の状況</p>
          </CardHeader>
          <CardContent className="space-y-4">
            {goalsProgress.map((goal, index) => {
              const colors = [
                { from: "from-cyan-400", to: "to-blue-500", text: "text-cyan-600", bg: "bg-cyan-100" },
                { from: "from-purple-400", to: "to-pink-500", text: "text-purple-600", bg: "bg-purple-100" },
              ];
              const color = colors[index % colors.length];
              return (
                <div key={goal.id} className="space-y-2 p-3 rounded-xl bg-white/60 border border-cyan-100 hover:border-cyan-200 transition-all">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">💰</span>
                      <span className="text-sm font-medium">{goal.title}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full ${color.bg} ${color.text} font-medium`}>
                        {goal.status}
                      </span>
                    </div>
                    <span className={`text-sm font-bold ${color.text}`}>{goal.progress}%</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full bg-gradient-to-r ${color.from} ${color.to} transition-all`}
                      style={{ width: `${goal.progress}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
