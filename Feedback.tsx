import { useState, useMemo } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  MessageSquareHeart, 
  Send,
  Sparkles,
  Clock,
  User,
  Loader2,
  Heart,
  ArrowRight,
  Users,
  Trophy,
  MessageCircle,
  ThumbsUp,
  Smile,
  Filter,
  Target,
  Zap,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import { toast } from "sonner";
import { formatDistanceToNow, format } from "date-fns";
import { ja } from "date-fns/locale";

const FEEDBACK_REACTIONS = ["👍", "❤️", "🎉", "👏", "🙏"];

export default function FeedbackPage() {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedActionId, setSelectedActionId] = useState<number | undefined>();
  const [selectedUserId, setSelectedUserId] = useState<number | undefined>();
  const [feedbackContent, setFeedbackContent] = useState("");
  const [isAiGenerated, setIsAiGenerated] = useState(false);
  const [replyingTo, setReplyingTo] = useState<number | null>(null);
  const [replyContent, setReplyContent] = useState("");
  const [expandedFeedback, setExpandedFeedback] = useState<number | null>(null);
  
  // Filter states for praise dialog
  const [filterTeamId, setFilterTeamId] = useState<string>("all");
  const [showUserActions, setShowUserActions] = useState(false);

  const { data: receivedFeedbacks, isLoading: receivedLoading } = trpc.feedback.received.useQuery();
  const { data: sentFeedbacks, isLoading: sentLoading } = trpc.feedback.sent.useQuery();
  const { data: allFeedbacksWithDetails, isLoading: allLoading } = trpc.feedback.allWithDetails.useQuery();
  const { data: praiseRanking, isLoading: praiseRankingLoading } = trpc.feedback.praiseRanking.useQuery();
  const { data: praiseGivenRanking, isLoading: praiseGivenRankingLoading } = trpc.feedback.praiseGivenRanking.useQuery();
  const { data: users } = trpc.user.list.useQuery();
  const { data: teams } = trpc.team.list.useQuery();
  const { data: allActions } = trpc.action.all.useQuery({ limit: 50 });
  
  // Get filtered actions for selected user
  const { data: userActions = [] } = trpc.actionFilter.filtered.useQuery(
    { userId: selectedUserId, limit: 20 },
    { enabled: !!selectedUserId }
  );
  
  // Filter users by team
  const filteredUsers = useMemo(() => {
    if (!users) return [];
    if (filterTeamId === "all") {
      return users.filter(u => u.id !== user?.id);
    }
    return users.filter(u => u.id !== user?.id && u.teamId === parseInt(filterTeamId));
  }, [users, filterTeamId, user?.id]);

  const createFeedback = trpc.feedback.create.useMutation({
    onSuccess: () => {
      utils.feedback.received.invalidate();
      utils.feedback.sent.invalidate();
      utils.feedback.allWithDetails.invalidate();
      setIsCreateOpen(false);
      setFeedbackContent("");
      setSelectedActionId(undefined);
      setSelectedUserId(undefined);
      setIsAiGenerated(false);
      setFilterTeamId("all");
      setShowUserActions(false);
      toast.success("💖 称賛を送信しました！");
    },
    onError: () => {
      toast.error("称賛の送信に失敗しました");
    },
  });

  const generatePraise = trpc.feedback.generatePraise.useMutation({
    onSuccess: (data) => {
      setFeedbackContent(data.praise);
      setIsAiGenerated(true);
      toast.success("✨ 称賛文を生成しました");
    },
    onError: () => {
      toast.error("称賛文の生成に失敗しました");
    },
  });

  const addReply = trpc.feedback.reply.useMutation({
    onSuccess: () => {
      utils.feedback.allWithDetails.invalidate();
      setReplyingTo(null);
      setReplyContent("");
      toast.success("返信を送信しました！");
    },
    onError: () => {
      toast.error("返信の送信に失敗しました");
    },
  });

  const addReaction = trpc.feedback.addReaction.useMutation({
    onSuccess: () => {
      utils.feedback.allWithDetails.invalidate();
    },
  });

  const removeReaction = trpc.feedback.removeReaction.useMutation({
    onSuccess: () => {
      utils.feedback.allWithDetails.invalidate();
    },
  });

  const handleSendFeedback = () => {
    if (!feedbackContent.trim()) {
      toast.error("内容を入力してください");
      return;
    }
    if (!selectedUserId) {
      toast.error("送信先を選択してください");
      return;
    }
    createFeedback.mutate({
      toUserId: selectedUserId,
      actionId: selectedActionId,
      content: feedbackContent,
      isAiGenerated,
    });
  };

  const handleGeneratePraise = () => {
    if (!selectedActionId) {
      toast.error("アクションを選択してください");
      return;
    }
    generatePraise.mutate({ actionId: selectedActionId });
  };

  const handleSendReply = (feedbackId: number) => {
    if (!replyContent.trim()) return;
    addReply.mutate({ feedbackId, content: replyContent });
  };

  const handleToggleReaction = (feedbackId: number, emoji: string, hasReacted: boolean) => {
    if (hasReacted) {
      removeReaction.mutate({ feedbackId, emoji });
    } else {
      addReaction.mutate({ feedbackId, emoji });
    }
  };
  
  const handleUserSelect = (userId: string) => {
    setSelectedUserId(parseInt(userId));
    setSelectedActionId(undefined);
    setShowUserActions(true);
  };
  
  const handleDialogClose = (open: boolean) => {
    if (!open) {
      setIsCreateOpen(false);
      setSelectedUserId(undefined);
      setSelectedActionId(undefined);
      setFeedbackContent("");
      setFilterTeamId("all");
      setShowUserActions(false);
      setIsAiGenerated(false);
    }
  };

  const getUserName = (userId: number) => {
    const foundUser = users?.find(u => u.id === userId);
    return foundUser?.displayName || foundUser?.name || "不明なユーザー";
  };
  
  const getTeamName = (teamId: number | null) => {
    if (!teamId || !teams) return null;
    const team = teams.find(t => t.id === teamId);
    return team?.name;
  };

  const getActionContent = (actionId: number | null) => {
    if (!actionId || !allActions) return null;
    const action = allActions.find(a => a.id === actionId);
    return action?.content;
  };

  const renderFeedbackCardWithDetails = (feedback: NonNullable<typeof allFeedbacksWithDetails>[0]) => {
    const isExpanded = expandedFeedback === feedback.id;
    
    return (
      <Card key={feedback.id} className="hover-lift hover:border-chart-3/30 transition-all bg-gradient-to-r from-background to-chart-3/5">
        <CardContent className="p-4">
          <div className="flex items-start gap-4">
            <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-chart-3/20 to-pink-500/10 flex items-center justify-center shrink-0">
              <Heart className="h-6 w-6 text-chart-3" />
            </div>
            <div className="flex-1 min-w-0">
              {/* Header */}
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <span className="text-sm font-medium">
                  <span className="text-primary">{feedback.fromUser?.displayName || feedback.fromUser?.name || "不明"}</span>
                  <ArrowRight className="h-3 w-3 inline mx-1 text-muted-foreground" />
                  <span className="text-chart-3">{feedback.toUser?.displayName || feedback.toUser?.name || "不明"}</span>
                </span>
                {feedback.isAiGenerated === "yes" && (
                  <Badge variant="secondary" className="text-xs rounded-lg">
                    <Sparkles className="h-3 w-3 mr-1" />
                    AI生成
                  </Badge>
                )}
              </div>
              
              {/* Content */}
              <p className="text-sm leading-relaxed">{feedback.content}</p>
              
              {feedback.actionId && (
                <div className="mt-3 p-2 rounded-lg bg-muted/50 text-xs text-muted-foreground border border-muted">
                  ⚡ 関連アクション: {getActionContent(feedback.actionId) || `ID: ${feedback.actionId}`}
                </div>
              )}
              
              {/* Reactions */}
              <div className="flex items-center gap-2 mt-3 flex-wrap">
                {FEEDBACK_REACTIONS.map(emoji => {
                  const count = feedback.reactionCounts?.find(r => r.emoji === emoji)?.count || 0;
                  const hasReacted = false; // Would need to check user's reactions
                  
                  return (
                    <button
                      key={emoji}
                      onClick={() => handleToggleReaction(feedback.id, emoji, hasReacted)}
                      className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs transition-all ${
                        count > 0
                          ? "bg-primary/10 border border-primary/20"
                          : "bg-muted/50 hover:bg-muted"
                      }`}
                    >
                      <span>{emoji}</span>
                      {count > 0 && <span className="font-medium">{count}</span>}
                    </button>
                  );
                })}
              </div>
              
              {/* Footer */}
              <div className="flex items-center justify-between mt-3 pt-2 border-t">
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setExpandedFeedback(isExpanded ? null : feedback.id);
                      setReplyingTo(isExpanded ? null : feedback.id);
                    }}
                    className="text-xs"
                  >
                    <MessageCircle className="h-3 w-3 mr-1" />
                    返信 {feedback.replyCount > 0 && `(${feedback.replyCount})`}
                  </Button>
                </div>
                <span className="text-xs text-muted-foreground">
                  {formatDistanceToNow(new Date(feedback.createdAt), { addSuffix: true, locale: ja })}
                </span>
              </div>
              
              {/* Replies Section */}
              {isExpanded && (
                <div className="mt-4 space-y-3 pl-4 border-l-2 border-muted">
                  {/* Existing Replies */}
                  {feedback.replies && feedback.replies.length > 0 && (
                    <div className="space-y-2">
                      {feedback.replies.map((reply) => (
                        <div key={reply.id} className="p-2 rounded-lg bg-muted/30">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs font-medium">{reply.user?.displayName || reply.user?.name || "不明"}</span>
                            <span className="text-xs text-muted-foreground">
                              {formatDistanceToNow(new Date(reply.createdAt), { addSuffix: true, locale: ja })}
                            </span>
                          </div>
                          <p className="text-sm">{reply.content}</p>
                        </div>
                      ))}
                    </div>
                  )}
                  
                  {/* Reply Input */}
                  {replyingTo === feedback.id && (
                    <div className="flex gap-2">
                      <Input
                        value={replyContent}
                        onChange={(e) => setReplyContent(e.target.value)}
                        placeholder="返信を入力..."
                        className="flex-1 text-sm"
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            handleSendReply(feedback.id);
                          }
                        }}
                      />
                      <Button
                        size="sm"
                        onClick={() => handleSendReply(feedback.id)}
                        disabled={!replyContent.trim() || addReply.isPending}
                      >
                        <Send className="h-3 w-3" />
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  const renderSimpleFeedbackCard = (feedback: NonNullable<typeof receivedFeedbacks>[0], type: "received" | "sent") => (
    <Card key={feedback.id} className="hover-lift hover:border-chart-3/30 transition-all bg-gradient-to-r from-background to-chart-3/5">
      <CardContent className="p-4">
        <div className="flex items-start gap-4">
          <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-chart-3/20 to-pink-500/10 flex items-center justify-center shrink-0">
            <Heart className="h-6 w-6 text-chart-3" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              {type === "received" ? (
                <span className="text-sm text-muted-foreground">
                  <User className="h-3 w-3 inline mr-1" />
                  {getUserName(feedback.fromUserId)}より
                </span>
              ) : (
                <span className="text-sm text-muted-foreground">
                  <ArrowRight className="h-3 w-3 inline mr-1" />
                  {getUserName(feedback.toUserId)}へ
                </span>
              )}
              {feedback.isAiGenerated === "yes" && (
                <Badge variant="secondary" className="text-xs rounded-lg">
                  <Sparkles className="h-3 w-3 mr-1" />
                  AI生成
                </Badge>
              )}
            </div>
            <p className="text-sm leading-relaxed">{feedback.content}</p>
            {feedback.actionId && (
              <div className="mt-3 p-2 rounded-lg bg-muted/50 text-xs text-muted-foreground border border-muted">
                ⚡ 関連アクション: {getActionContent(feedback.actionId) || `ID: ${feedback.actionId}`}
              </div>
            )}
            <div className="flex items-center gap-1 mt-2 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" />
              {formatDistanceToNow(new Date(feedback.createdAt), { addSuffix: true, locale: ja })}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <DashboardLayout>
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 animate-pop-in">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <span>💖</span> フィードバック
          </h1>
          <p className="text-muted-foreground">
            称賛を送り合い、チームのモチベーションを高めましょう
          </p>
        </div>
        <Button 
          onClick={() => setIsCreateOpen(true)}
          className="rounded-xl bg-gradient-to-r from-chart-3 to-pink-500 hover:opacity-90 shadow-lg"
        >
          <Send className="h-4 w-4 mr-2" />
          称賛を送る
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="hover-lift bg-gradient-to-br from-chart-3/10 to-pink-500/5">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-chart-3/20 flex items-center justify-center">
                <Heart className="h-5 w-5 text-chart-3" />
              </div>
              <div>
                <div className="text-2xl font-bold">{receivedFeedbacks?.length || 0}</div>
                <div className="text-xs text-muted-foreground">受け取った称賛</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="hover-lift bg-gradient-to-br from-primary/10 to-chart-2/5">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-primary/20 flex items-center justify-center">
                <Send className="h-5 w-5 text-primary" />
              </div>
              <div>
                <div className="text-2xl font-bold">{sentFeedbacks?.length || 0}</div>
                <div className="text-xs text-muted-foreground">送った称賛</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="hover-lift bg-gradient-to-br from-chart-2/10 to-chart-3/5">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-chart-2/20 flex items-center justify-center">
                <Users className="h-5 w-5 text-chart-2" />
              </div>
              <div>
                <div className="text-2xl font-bold">{allFeedbacksWithDetails?.length || 0}</div>
                <div className="text-xs text-muted-foreground">全体の称賛</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="all" className="space-y-4">
        <TabsList className="rounded-xl flex-wrap">
          <TabsTrigger value="all" className="rounded-lg">
            <Users className="h-4 w-4 mr-2" />
            全体
          </TabsTrigger>
          <TabsTrigger value="received" className="rounded-lg">
            <Heart className="h-4 w-4 mr-2" />
            受け取った
          </TabsTrigger>
          <TabsTrigger value="sent" className="rounded-lg">
            <Send className="h-4 w-4 mr-2" />
            送った
          </TabsTrigger>
          <TabsTrigger value="ranking" className="rounded-lg">
            <Trophy className="h-4 w-4 mr-2" />
            称賛ランキング
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="mt-4">
          {allLoading ? (
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-32 w-full rounded-xl" />
              ))}
            </div>
          ) : allFeedbacksWithDetails && allFeedbacksWithDetails.length > 0 ? (
            <div className="space-y-4">
              {allFeedbacksWithDetails.map(feedback => renderFeedbackCardWithDetails(feedback))}
            </div>
          ) : (
            <Card className="border-2 border-dashed border-muted-foreground/20">
              <CardContent className="flex flex-col items-center justify-center py-12">
                <div className="text-6xl mb-4">💬</div>
                <h3 className="text-lg font-semibold mb-2">まだ称賛がありません</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  最初の称賛を送ってみましょう！
                </p>
                <Button 
                  onClick={() => setIsCreateOpen(true)}
                  className="rounded-xl"
                >
                  <Send className="h-4 w-4 mr-2" />
                  称賛を送る
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="received" className="mt-4">
          {receivedLoading ? (
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-24 w-full rounded-xl" />
              ))}
            </div>
          ) : receivedFeedbacks && receivedFeedbacks.length > 0 ? (
            <div className="space-y-4">
              {receivedFeedbacks.map(feedback => renderSimpleFeedbackCard(feedback, "received"))}
            </div>
          ) : (
            <Card className="border-2 border-dashed border-muted-foreground/20">
              <CardContent className="flex flex-col items-center justify-center py-12">
                <div className="text-6xl mb-4">💝</div>
                <h3 className="text-lg font-semibold mb-2">受け取った称賛はまだありません</h3>
                <p className="text-sm text-muted-foreground">
                  アクションを続けていると、称賛が届くかも！
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="sent" className="mt-4">
          {sentLoading ? (
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-24 w-full rounded-xl" />
              ))}
            </div>
          ) : sentFeedbacks && sentFeedbacks.length > 0 ? (
            <div className="space-y-4">
              {sentFeedbacks.map(feedback => renderSimpleFeedbackCard(feedback, "sent"))}
            </div>
          ) : (
            <Card className="border-2 border-dashed border-muted-foreground/20">
              <CardContent className="flex flex-col items-center justify-center py-12">
                <div className="text-6xl mb-4">✉️</div>
                <h3 className="text-lg font-semibold mb-2">送った称賛はまだありません</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  仲間の頑張りを称えてみましょう！
                </p>
                <Button 
                  onClick={() => setIsCreateOpen(true)}
                  className="rounded-xl"
                >
                  <Send className="h-4 w-4 mr-2" />
                  称賛を送る
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="ranking" className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Received Praise Ranking */}
            <Card className="hover-lift">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <span className="text-2xl">🏆</span>
                  称賛を受けたランキング
                </CardTitle>
                <CardDescription>
                  最も多く称賛を受けたメンバー
                </CardDescription>
              </CardHeader>
              <CardContent>
                {praiseRankingLoading ? (
                  <div className="space-y-3">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <Skeleton key={i} className="h-12 w-full rounded-xl" />
                    ))}
                  </div>
                ) : praiseRanking && praiseRanking.length > 0 ? (
                  <div className="space-y-2">
                    {praiseRanking.slice(0, 10).map((item, index) => (
                      <div
                        key={item.userId}
                        className={`flex items-center gap-3 p-3 rounded-xl transition-all ${
                          index === 0
                            ? "bg-gradient-to-r from-yellow-500/20 to-orange-500/10 border border-yellow-500/30"
                            : index === 1
                            ? "bg-gradient-to-r from-slate-300/20 to-slate-400/10 border border-slate-400/30"
                            : index === 2
                            ? "bg-gradient-to-r from-amber-600/20 to-amber-700/10 border border-amber-600/30"
                            : "bg-muted/30 hover:bg-muted/50"
                        }`}
                      >
                        <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm">
                          {index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : `${index + 1}`}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">
                            {item.user?.displayName || item.user?.name || "不明"}
                          </p>
                          {item.user?.department && (
                            <p className="text-xs text-muted-foreground">{item.user.department}</p>
                          )}
                        </div>
                        <Badge className="bg-chart-3/20 text-chart-3 border-chart-3/30">
                          <Heart className="h-3 w-3 mr-1" />
                          {item.praiseCount}
                        </Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Trophy className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>まだデータがありません</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Given Praise Ranking */}
            <Card className="hover-lift">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <span className="text-2xl">🌟</span>
                  称賛を送ったランキング
                </CardTitle>
                <CardDescription>
                  最も多く称賛を送ったメンバー
                </CardDescription>
              </CardHeader>
              <CardContent>
                {praiseGivenRankingLoading ? (
                  <div className="space-y-3">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <Skeleton key={i} className="h-12 w-full rounded-xl" />
                    ))}
                  </div>
                ) : praiseGivenRanking && praiseGivenRanking.length > 0 ? (
                  <div className="space-y-2">
                    {praiseGivenRanking.slice(0, 10).map((item, index) => (
                      <div
                        key={item.userId}
                        className={`flex items-center gap-3 p-3 rounded-xl transition-all ${
                          index === 0
                            ? "bg-gradient-to-r from-yellow-500/20 to-orange-500/10 border border-yellow-500/30"
                            : index === 1
                            ? "bg-gradient-to-r from-slate-300/20 to-slate-400/10 border border-slate-400/30"
                            : index === 2
                            ? "bg-gradient-to-r from-amber-600/20 to-amber-700/10 border border-amber-600/30"
                            : "bg-muted/30 hover:bg-muted/50"
                        }`}
                      >
                        <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm">
                          {index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : `${index + 1}`}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">
                            {item.user?.displayName || item.user?.name || "不明"}
                          </p>
                          {item.user?.department && (
                            <p className="text-xs text-muted-foreground">{item.user.department}</p>
                          )}
                        </div>
                        <Badge className="bg-primary/20 text-primary border-primary/30">
                          <Send className="h-3 w-3 mr-1" />
                          {item.praiseCount}
                        </Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Trophy className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>まだデータがありません</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Create Feedback Dialog - Enhanced with filters */}
      <Dialog open={isCreateOpen} onOpenChange={handleDialogClose}>
        <DialogContent className="rounded-2xl max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span>💖</span> 称賛を送る
            </DialogTitle>
            <DialogDescription>
              チームやメンバーを絞り込んで、アクションを選んで称賛を送りましょう
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {/* Step 1: Filter by Team */}
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <Target className="h-4 w-4 text-primary" />
                チームで絞り込み
              </label>
              <Select value={filterTeamId} onValueChange={(value) => {
                setFilterTeamId(value);
                setSelectedUserId(undefined);
                setSelectedActionId(undefined);
                setShowUserActions(false);
              }}>
                <SelectTrigger className="rounded-xl">
                  <SelectValue placeholder="チームを選択" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="all">全チーム</SelectItem>
                  {teams?.map(team => (
                    <SelectItem key={team.id} value={team.id.toString()}>
                      {team.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            {/* Step 2: Select Member */}
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" />
                送信先 *
              </label>
              <Select
                value={selectedUserId?.toString()}
                onValueChange={handleUserSelect}
              >
                <SelectTrigger className="rounded-xl">
                  <SelectValue placeholder="メンバーを選択" />
                </SelectTrigger>
                <SelectContent className="rounded-xl max-h-60">
                  {filteredUsers.length === 0 ? (
                    <div className="p-2 text-sm text-muted-foreground text-center">
                      該当するメンバーがいません
                    </div>
                  ) : (
                    filteredUsers.map(u => (
                      <SelectItem key={u.id} value={u.id.toString()}>
                        <div className="flex items-center gap-2">
                          <span>{u.displayName || u.name || u.email || `ユーザー ${u.id}`}</span>
                          {u.teamId && getTeamName(u.teamId) && (
                            <span className="text-xs text-muted-foreground">
                              ({getTeamName(u.teamId)})
                            </span>
                          )}
                        </div>
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
            
            {/* Step 3: Show User's Actions */}
            {selectedUserId && showUserActions && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium flex items-center gap-2">
                    <Zap className="h-4 w-4 text-primary" />
                    {getUserName(selectedUserId)}さんのアクション
                  </label>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowUserActions(!showUserActions)}
                  >
                    {showUserActions ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </Button>
                </div>
                
                {userActions.length > 0 ? (
                  <div className="space-y-2 max-h-48 overflow-y-auto border rounded-xl p-2">
                    {userActions.map((action: any) => (
                      <div
                        key={action.id}
                        onClick={() => setSelectedActionId(action.id)}
                        className={`p-3 rounded-lg cursor-pointer transition-all ${
                          selectedActionId === action.id
                            ? "bg-primary/10 border-2 border-primary"
                            : "bg-muted/50 hover:bg-muted border border-transparent"
                        }`}
                      >
                        <p className="text-sm font-medium">{action.content}</p>
                        <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {formatDistanceToNow(new Date(action.createdAt), { addSuffix: true, locale: ja })}
                          <span className="text-yellow-600">+{action.contributionValue}pt</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 text-center text-sm text-muted-foreground bg-muted/30 rounded-xl">
                    このメンバーのアクションはまだありません
                  </div>
                )}
              </div>
            )}
            
            {/* Alternative: Select from all actions */}
            {selectedUserId && !showUserActions && (
              <div className="space-y-2">
                <label className="text-sm font-medium">関連アクション（任意）</label>
                <Select
                  value={selectedActionId?.toString() || "none"}
                  onValueChange={(value) => setSelectedActionId(value === "none" ? undefined : parseInt(value))}
                >
                  <SelectTrigger className="rounded-xl">
                    <SelectValue placeholder="アクションを選択" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl max-h-60">
                    <SelectItem value="none">なし</SelectItem>
                    {allActions?.map(action => (
                      <SelectItem key={action.id} value={action.id.toString()}>
                        ⚡ {action.content.slice(0, 40)}{action.content.length > 40 ? "..." : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            
            {/* Selected Action Preview */}
            {selectedActionId && (
              <div className="p-3 rounded-xl bg-primary/5 border border-primary/20">
                <div className="text-xs text-muted-foreground mb-1">選択中のアクション</div>
                <p className="text-sm font-medium">
                  ⚡ {userActions.find((a: any) => a.id === selectedActionId)?.content || 
                      allActions?.find(a => a.id === selectedActionId)?.content}
                </p>
              </div>
            )}
            
            {/* Message Input */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">メッセージ *</label>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleGeneratePraise}
                  disabled={!selectedActionId || generatePraise.isPending}
                  className="rounded-lg"
                >
                  {generatePraise.isPending ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4 mr-2" />
                  )}
                  AIで生成
                </Button>
              </div>
              <Textarea
                value={feedbackContent}
                onChange={(e) => {
                  setFeedbackContent(e.target.value);
                  setIsAiGenerated(false);
                }}
                placeholder="素晴らしい成果ですね！..."
                className="min-h-[100px] rounded-xl"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => handleDialogClose(false)} className="rounded-xl">
              キャンセル
            </Button>
            <Button
              onClick={handleSendFeedback}
              disabled={!feedbackContent.trim() || !selectedUserId || createFeedback.isPending}
              className="rounded-xl bg-gradient-to-r from-chart-3 to-pink-500 hover:opacity-90"
            >
              {createFeedback.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Send className="h-4 w-4 mr-2" />
              )}
              送信
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    </DashboardLayout>
  );
}
