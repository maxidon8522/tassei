import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { 
  FileText, Building2, Users, User, TrendingUp, 
  RefreshCw, Calendar, Sparkles, Target, ArrowRight,
  CheckCircle2, AlertCircle, Lightbulb, BarChart3, Send
} from "lucide-react";
import { toast } from "sonner";
import { Streamdown } from "streamdown";

export default function WeeklySummary() {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  
  const { data: currentWeekId } = trpc.weeklySummary.currentWeekId.useQuery();
  const { data: companySummary, isLoading: companyLoading } = trpc.weeklySummary.company.useQuery();
  const { data: myTeamSummary, isLoading: teamLoading } = trpc.weeklySummary.team.useQuery(
    { teamId: user?.teamId ?? 0 },
    { enabled: !!user?.teamId }
  );
  const { data: mySummary, isLoading: myLoading } = trpc.weeklySummary.individual.useQuery();
  const { data: weekStats } = trpc.weeklySummary.stats.useQuery();
  
  const generateSummary = trpc.weeklySummary.generate.useMutation({
    onSuccess: () => {
      utils.weeklySummary.invalidate();
      toast.success("週次サマリーを生成しました！");
    },
    onError: (error) => {
      toast.error(error.message || "生成に失敗しました");
    },
  });
  
  const sendWeeklyNotification = trpc.weeklySummary.sendWeeklyNotification.useMutation({
    onSuccess: (data) => {
      toast.success(data.message || "週次レポートを配信しました");
    },
    onError: (error) => {
      toast.error(error.message || "配信に失敗しました");
    },
  });
  
  const isAdmin = user?.role === "admin";
  const isExecutive = user?.position === "ceo";
  const canGenerate = isAdmin || isExecutive;
  
  const SummaryCard = ({ 
    summary, 
    isLoading, 
    title, 
    icon: Icon, 
    color,
    scope,
    teamId,
    userId,
  }: { 
    summary: any; 
    isLoading: boolean; 
    title: string; 
    icon: any;
    color: string;
    scope: "company" | "team" | "individual";
    teamId?: number;
    userId?: number;
  }) => {
    if (isLoading) {
      return (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Icon className={`h-5 w-5 ${color}`} />
              {title}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4 animate-pulse">
              <div className="h-24 bg-muted rounded-lg" />
              <div className="h-24 bg-muted rounded-lg" />
              <div className="h-24 bg-muted rounded-lg" />
            </div>
          </CardContent>
        </Card>
      );
    }
    
    if (!summary) {
      return (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Icon className={`h-5 w-5 ${color}`} />
              {title}
            </CardTitle>
            <CardDescription>
              まだ週次サマリーが生成されていません
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8">
              <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
              <p className="text-muted-foreground mb-4">
                AIによる週次サマリーを生成できます
              </p>
              {canGenerate && (
                <Button
                  onClick={() => generateSummary.mutate({ scope, teamId, userId })}
                  disabled={generateSummary.isPending}
                  className="gap-2"
                >
                  {generateSummary.isPending ? (
                    <RefreshCw className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  サマリーを生成
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      );
    }
    
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Icon className={`h-5 w-5 ${color}`} />
              {title}
            </CardTitle>
            {canGenerate && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => generateSummary.mutate({ scope, teamId, userId })}
                disabled={generateSummary.isPending}
                className="gap-2"
              >
                {generateSummary.isPending ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
                再生成
              </Button>
            )}
          </div>
          <CardDescription>
            週ID: {summary.weekId} | アクション数: {summary.totalActions} | 
            平均スコア: {(summary.avgImpactScore / 10).toFixed(1)}/10
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Impact Analysis */}
          <div className="p-4 rounded-xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200">
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp className="h-5 w-5 text-amber-600" />
              <h3 className="font-semibold text-amber-800">経営インパクト分析</h3>
            </div>
            <div className="text-sm text-amber-900 prose prose-sm max-w-none">
              <Streamdown>{summary.impactAnalysis}</Streamdown>
            </div>
          </div>
          
          {/* Retrospective */}
          <div className="p-4 rounded-xl bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200">
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle2 className="h-5 w-5 text-blue-600" />
              <h3 className="font-semibold text-blue-800">今週の振り返り</h3>
            </div>
            <div className="text-sm text-blue-900 prose prose-sm max-w-none">
              <Streamdown>{summary.retrospective}</Streamdown>
            </div>
          </div>
          
          {/* Next Week Suggestions */}
          <div className="p-4 rounded-xl bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200">
            <div className="flex items-center gap-2 mb-3">
              <Lightbulb className="h-5 w-5 text-green-600" />
              <h3 className="font-semibold text-green-800">来週の提案</h3>
            </div>
            <div className="text-sm text-green-900 prose prose-sm max-w-none">
              <Streamdown>{summary.nextWeekSuggestions}</Streamdown>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };
  
  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
              <FileText className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">📋 週次サマリー</h1>
              <p className="text-sm text-muted-foreground">
                今週の振り返りと来週の提案をAIが分析します
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            {currentWeekId && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted px-3 py-1.5 rounded-full">
                <Calendar className="h-4 w-4" />
                週ID: {currentWeekId}
              </div>
            )}
            {canGenerate && (
              <Button
                onClick={() => sendWeeklyNotification.mutate()}
                disabled={sendWeeklyNotification.isPending}
                variant="outline"
                className="gap-2"
              >
                {sendWeeklyNotification.isPending ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                全員に配信
              </Button>
            )}
          </div>
        </div>
        
        {/* Week Stats */}
        {weekStats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <BarChart3 className="h-4 w-4" />
                  今週のアクション
                </div>
                <p className="text-2xl font-bold mt-2">{weekStats.totalActions || 0}</p>
              </CardContent>
            </Card>
            
            <Card className="bg-gradient-to-br from-chart-2/10 to-chart-2/5 border-chart-2/20">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <TrendingUp className="h-4 w-4" />
                  平均インパクト
                </div>
                <p className="text-2xl font-bold mt-2">
                  {weekStats.avgImpactScore?.toFixed(1) || 0}
                  <span className="text-sm font-normal text-muted-foreground">/10</span>
                </p>
              </CardContent>
            </Card>
            
            <Card className="bg-gradient-to-br from-chart-3/10 to-chart-3/5 border-chart-3/20">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Users className="h-4 w-4" />
                  アクティブメンバー
                </div>
                <p className="text-2xl font-bold mt-2">-</p>
              </CardContent>
            </Card>
            
            <Card className="bg-gradient-to-br from-chart-4/10 to-chart-4/5 border-chart-4/20">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Target className="h-4 w-4" />
                  合計ポイント
                </div>
                <p className="text-2xl font-bold mt-2">{weekStats.totalImpactScore || 0}</p>
              </CardContent>
            </Card>
          </div>
        )}
        
        {/* Summary Tabs */}
        <Tabs defaultValue="individual" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="individual" className="gap-2">
              <User className="h-4 w-4" />
              個人
            </TabsTrigger>
            <TabsTrigger value="team" className="gap-2" disabled={!user?.teamId}>
              <Users className="h-4 w-4" />
              チーム
            </TabsTrigger>
            <TabsTrigger value="company" className="gap-2">
              <Building2 className="h-4 w-4" />
              全社
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="individual" className="mt-6">
            <SummaryCard
              summary={mySummary}
              isLoading={myLoading}
              title="あなたの週次サマリー"
              icon={User}
              color="text-primary"
              scope="individual"
              userId={user?.id}
            />
          </TabsContent>
          
          <TabsContent value="team" className="mt-6">
            {user?.teamId ? (
              <SummaryCard
                summary={myTeamSummary}
                isLoading={teamLoading}
                title="チームの週次サマリー"
                icon={Users}
                color="text-purple-500"
                scope="team"
                teamId={user.teamId}
              />
            ) : (
              <Card>
                <CardContent className="py-12 text-center">
                  <Users className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                  <p className="text-muted-foreground">チームに所属していません</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    管理者に連絡してチームに参加してください
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
          
          <TabsContent value="company" className="mt-6">
            <SummaryCard
              summary={companySummary}
              isLoading={companyLoading}
              title="全社の週次サマリー"
              icon={Building2}
              color="text-amber-500"
              scope="company"
            />
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
