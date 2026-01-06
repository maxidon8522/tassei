import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import ReactionButtons from "@/components/ReactionButtons";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { formatDistanceToNow } from "date-fns";
import { ja } from "date-fns/locale";
import { Activity, MessageSquareHeart, Sparkles, Users, Zap, Crown, Shield, User, Send, Clock, Trophy, Target, Filter, Calendar, TrendingUp, Award } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export default function Feed() {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const [praiseDialogOpen, setPraiseDialogOpen] = useState(false);
  const [selectedAction, setSelectedAction] = useState<{ id: number; userId: number; userName: string; content: string } | null>(null);
  const [praiseContent, setPraiseContent] = useState("");
  
  // Filter states
  const [selectedUserId, setSelectedUserId] = useState<string>("all");
  const [selectedTeamId, setSelectedTeamId] = useState<string>("all");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [showFilters, setShowFilters] = useState(false);
  
  const { data: users } = trpc.user.list.useQuery();
  const { data: teams } = trpc.team.list.useQuery();
  
  const { data: actionsWithDetails = [], isLoading, refetch } = trpc.actionFilter.filtered.useQuery({
    userId: selectedUserId !== "all" ? parseInt(selectedUserId) : undefined,
    teamId: selectedTeamId !== "all" ? parseInt(selectedTeamId) : undefined,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    limit: 100,
  });
  
  const generateMeaning = trpc.action.generateMeaning.useMutation({
    onSuccess: () => {
      refetch();
      toast.success("経営インパクトを生成しました！");
    },
  });
  
  const evaluateImpact = trpc.action.evaluateImpact.useMutation({
    onSuccess: (data) => {
      refetch();
      toast.success(`AIインパクトスコア: ${data.score}/10`);
    },
    onError: () => {
      toast.error("評価に失敗しました");
    },
  });
  
  const generatePraise = trpc.feedback.generatePraise.useMutation({
    onSuccess: (data) => {
      setPraiseContent(data.praise);
      toast.success("称賛文を生成しました！");
    },
  });
  
  const sendPraise = trpc.feedback.create.useMutation({
    onSuccess: () => {
      toast.success("称賛を送信しました！🎉");
      setPraiseDialogOpen(false);
      setPraiseContent("");
      setSelectedAction(null);
    },
    onError: () => {
      toast.error("称賛の送信に失敗しました");
    },
  });
  
  const getPositionBadge = (position: string | undefined) => {
    switch (position) {
      case "ceo":
        return <span className="inline-flex items-center gap-1 text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full"><Crown className="h-3 w-3" />CEO</span>;
      case "manager":
        return <span className="inline-flex items-center gap-1 text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full"><Shield className="h-3 w-3" />マネージャー</span>;
      default:
        return <span className="inline-flex items-center gap-1 text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full"><User className="h-3 w-3" />メンバー</span>;
    }
  };
  
  const getDifficultyBadge = (difficulty: string) => {
    const badges: Record<string, { label: string; className: string }> = {
      easy: { label: "簡単", className: "bg-green-100 text-green-700" },
      medium: { label: "普通", className: "bg-blue-100 text-blue-700" },
      hard: { label: "難しい", className: "bg-orange-100 text-orange-700" },
      critical: { label: "緊急", className: "bg-red-100 text-red-700" },
    };
    const badge = badges[difficulty] || badges.medium;
    return <span className={`text-xs px-2 py-0.5 rounded-full ${badge.className}`}>{badge.label}</span>;
  };
  
  const getScoreBadge = (score: number | null) => {
    if (!score) return null;
    let className = "bg-gray-100 text-gray-700";
    if (score >= 8) className = "bg-gradient-to-r from-yellow-400 to-orange-500 text-white";
    else if (score >= 6) className = "bg-gradient-to-r from-green-400 to-emerald-500 text-white";
    else if (score >= 4) className = "bg-gradient-to-r from-blue-400 to-indigo-500 text-white";
    
    return (
      <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-bold ${className}`}>
        <TrendingUp className="h-3 w-3" />
        {score}/10
      </span>
    );
  };
  
  const handleOpenPraiseDialog = (action: any) => {
    setSelectedAction({
      id: action.id,
      userId: action.userId,
      userName: action.user?.displayName || action.userName || action.user?.name || "メンバー",
      content: action.content,
    });
    setPraiseContent("");
    setPraiseDialogOpen(true);
  };
  
  const handleSendPraise = () => {
    if (!selectedAction || !praiseContent.trim()) return;
    
    sendPraise.mutate({
      toUserId: selectedAction.userId,
      actionId: selectedAction.id,
      content: praiseContent,
    });
  };
  
  const clearFilters = () => {
    setSelectedUserId("all");
    setSelectedTeamId("all");
    setStartDate("");
    setEndDate("");
  };
  
  const hasActiveFilters = selectedUserId !== "all" || selectedTeamId !== "all" || startDate || endDate;
  
  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary to-chart-3 flex items-center justify-center">
                <Activity className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">📊 アクションフィード</h1>
                <p className="text-sm text-muted-foreground">
                  全メンバーのアクションを確認し、リアクションや称賛を送りましょう
                </p>
              </div>
            </div>
            <Button
              variant={showFilters ? "default" : "outline"}
              onClick={() => setShowFilters(!showFilters)}
              className="gap-2"
            >
              <Filter className="h-4 w-4" />
              フィルター
              {hasActiveFilters && (
                <span className="h-2 w-2 rounded-full bg-red-500" />
              )}
            </Button>
          </div>
        </div>
        
        {/* Filters */}
        {showFilters && (
          <Card className="border-2 border-primary/20">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Filter className="h-5 w-5 text-primary" />
                フィルター設定
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground mb-1 block">
                    <Users className="h-4 w-4 inline mr-1" />
                    メンバー
                  </label>
                  <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                    <SelectTrigger>
                      <SelectValue placeholder="全員" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">全員</SelectItem>
                      {users?.map((u) => (
                        <SelectItem key={u.id} value={u.id.toString()}>
                          {u.displayName || u.name || "名前未設定"}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-muted-foreground mb-1 block">
                    <Target className="h-4 w-4 inline mr-1" />
                    チーム
                  </label>
                  <Select value={selectedTeamId} onValueChange={setSelectedTeamId}>
                    <SelectTrigger>
                      <SelectValue placeholder="全チーム" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">全チーム</SelectItem>
                      {teams?.map((t) => (
                        <SelectItem key={t.id} value={t.id.toString()}>
                          {t.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-muted-foreground mb-1 block">
                    <Calendar className="h-4 w-4 inline mr-1" />
                    開始日
                  </label>
                  <Input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>
                
                <div>
                  <label className="text-sm font-medium text-muted-foreground mb-1 block">
                    <Calendar className="h-4 w-4 inline mr-1" />
                    終了日
                  </label>
                  <Input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
                
                <div className="flex items-end">
                  <Button
                    variant="outline"
                    onClick={clearFilters}
                    className="w-full"
                    disabled={!hasActiveFilters}
                  >
                    クリア
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
        
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-primary" />
                <span className="text-sm text-muted-foreground">今日のアクション</span>
              </div>
              <p className="text-2xl font-bold mt-2">
                {actionsWithDetails.filter((a: any) => {
                  const today = new Date();
                  const actionDate = new Date(a.createdAt);
                  return actionDate.toDateString() === today.toDateString();
                }).length}
              </p>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-chart-2/10 to-chart-2/5 border-chart-2/20">
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-chart-2" />
                <span className="text-sm text-muted-foreground">アクティブメンバー</span>
              </div>
              <p className="text-2xl font-bold mt-2">
                {new Set(actionsWithDetails.map((a: any) => a.userId)).size}
              </p>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-chart-3/10 to-chart-3/5 border-chart-3/20">
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-chart-3" />
                <span className="text-sm text-muted-foreground">平均インパクト</span>
              </div>
              <p className="text-2xl font-bold mt-2">
                {actionsWithDetails.length > 0
                  ? (actionsWithDetails.reduce((sum: number, a: any) => sum + (a.aiImpactScore || 0), 0) / actionsWithDetails.filter((a: any) => a.aiImpactScore).length || 0).toFixed(1)
                  : 0}
                <span className="text-sm font-normal text-muted-foreground">/10</span>
              </p>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-chart-4/10 to-chart-4/5 border-chart-4/20">
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-chart-4" />
                <span className="text-sm text-muted-foreground">合計ポイント</span>
              </div>
              <p className="text-2xl font-bold mt-2">
                {actionsWithDetails.reduce((sum: number, a: any) => sum + (a.contributionValue || 0), 0)}
              </p>
            </CardContent>
          </Card>
        </div>
        
        {/* Action Feed */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              {hasActiveFilters ? "フィルター結果" : "全メンバーのアクション"}
              <span className="text-sm font-normal text-muted-foreground">
                ({actionsWithDetails.length}件)
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map(i => (
                  <div key={i} className="animate-pulse">
                    <div className="h-32 bg-muted rounded-xl" />
                  </div>
                ))}
              </div>
            ) : actionsWithDetails.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>アクションがありません</p>
                {hasActiveFilters && (
                  <p className="text-sm mt-2">フィルターを変更してみてください</p>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {actionsWithDetails.map((action: any) => (
                  <div
                    key={action.id}
                    className="p-4 rounded-xl border bg-card hover:shadow-md transition-all"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        {/* User Info */}
                        <div className="flex items-center flex-wrap gap-2 mb-2">
                          <span className="font-medium text-lg">{action.user?.displayName || action.userName || action.user?.name || "メンバー"}</span>
                          {getPositionBadge(action.position || action.user?.position)}
                          {(action.teamName || action.team?.name) && (
                            <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">
                              {action.teamName || action.team?.name}
                            </span>
                          )}
                          {/* AI Impact Score Badge */}
                          {action.aiImpactScore && getScoreBadge(action.aiImpactScore)}
                        </div>
                        
                        {/* Action Content */}
                        <p className="text-base mb-3">{action.content}</p>
                        
                        {/* Action Details */}
                        <div className="flex flex-wrap items-center gap-3 mb-3">
                          {(action.goalTitle || action.goal?.title) && (
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Target className="h-3 w-3" />
                              <span>{action.goalTitle || action.goal?.title}</span>
                            </div>
                          )}
                          
                          {action.durationMinutes && (
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Clock className="h-3 w-3" />
                              <span>{action.durationMinutes}分</span>
                            </div>
                          )}
                          
                          {getDifficultyBadge(action.difficulty || "medium")}
                          
                          <div className="flex items-center gap-1 text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full">
                            <Trophy className="h-3 w-3" />
                            <span>+{action.contributionValue || 0}pt</span>
                          </div>
                        </div>
                        
                        {/* AI Impact Reason */}
                        {action.aiImpactReason && (
                          <div className="mt-2 p-3 rounded-lg bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200">
                            <div className="flex items-center gap-1 text-xs text-amber-700 mb-1">
                              <TrendingUp className="h-3 w-3" />
                              <span>AIインパクト評価</span>
                            </div>
                            <p className="text-sm text-amber-800">{action.aiImpactReason}</p>
                          </div>
                        )}
                        
                        {/* AI Meaning */}
                        {action.aiMeaning && (
                          <div className="mt-2 p-3 rounded-lg bg-gradient-to-r from-primary/5 to-chart-3/5 border border-primary/10">
                            <div className="flex items-center gap-1 text-xs text-primary mb-1">
                              <Sparkles className="h-3 w-3" />
                              <span>経営インパクト</span>
                            </div>
                            <p className="text-sm text-muted-foreground">{action.aiMeaning}</p>
                          </div>
                        )}
                        
                        {/* Actions */}
                        <div className="flex items-center justify-between mt-4 pt-3 border-t">
                          <div className="flex items-center gap-2 flex-wrap">
                            <ReactionButtons actionId={action.id} />
                            
                            {/* Quick Praise Button */}
                            {action.userId !== user?.id && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleOpenPraiseDialog(action)}
                                className="text-xs bg-pink-50 border-pink-200 text-pink-700 hover:bg-pink-100"
                              >
                                <Award className="h-3 w-3 mr-1" />
                                称賛を送る
                              </Button>
                            )}
                            
                            {!action.aiImpactScore && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => evaluateImpact.mutate({ actionId: action.id })}
                                disabled={evaluateImpact.isPending}
                                className="text-xs text-amber-600 hover:text-amber-700 hover:bg-amber-50"
                              >
                                <TrendingUp className="h-3 w-3 mr-1" />
                                AI評価
                              </Button>
                            )}
                            
                            {!action.aiMeaning && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => generateMeaning.mutate({ actionId: action.id })}
                                disabled={generateMeaning.isPending}
                                className="text-xs"
                              >
                                <Sparkles className="h-3 w-3 mr-1" />
                                AI分析
                              </Button>
                            )}
                          </div>
                          
                          <span className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(action.createdAt), {
                              addSuffix: true,
                              locale: ja,
                            })}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      
      {/* Praise Dialog */}
      <Dialog open={praiseDialogOpen} onOpenChange={setPraiseDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Award className="h-5 w-5 text-pink-500" />
              称賛を送る
            </DialogTitle>
          </DialogHeader>
          
          {selectedAction && (
            <div className="space-y-4">
              <div className="p-3 rounded-lg bg-muted/50">
                <p className="text-sm font-medium mb-1">{selectedAction.userName}さんのアクション:</p>
                <p className="text-sm text-muted-foreground">{selectedAction.content}</p>
              </div>
              
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-sm font-medium">称賛メッセージ</label>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => generatePraise.mutate({ actionId: selectedAction.id })}
                    disabled={generatePraise.isPending}
                    className="text-xs"
                  >
                    <Sparkles className="h-3 w-3 mr-1" />
                    AIで生成
                  </Button>
                </div>
                <Textarea
                  value={praiseContent}
                  onChange={(e) => setPraiseContent(e.target.value)}
                  placeholder="素晴らしい成果ですね！..."
                  rows={4}
                />
              </div>
            </div>
          )}
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setPraiseDialogOpen(false)}>
              キャンセル
            </Button>
            <Button
              onClick={handleSendPraise}
              disabled={!praiseContent.trim() || sendPraise.isPending}
              className="bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600"
            >
              <Send className="h-4 w-4 mr-2" />
              送信
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
