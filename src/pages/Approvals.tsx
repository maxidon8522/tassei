import { useState, useEffect } from "react";
import { useLocation } from "wouter";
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
  CheckCircle2, 
  XCircle,
  Clock,
  User,
  Loader2,
  Calendar,
  AlertTriangle,
  Send,
  MessageSquare,
  Zap,
  Target,
  Users,
  Shield,
  Crown,
  Award
} from "lucide-react";
import TasseiCelebration from "@/components/TasseiCelebration";
import { toast } from "sonner";
import { formatDistanceToNow, format, isPast, isFuture, addDays } from "date-fns";
import { ja } from "date-fns/locale";

export default function ApprovalsPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  const utils = trpc.useUtils();
  const [selectedAction, setSelectedAction] = useState<any>(null);
  const [approvalComment, setApprovalComment] = useState("");
  const [rejectComment, setRejectComment] = useState("");
  const [communicationFeedback, setCommunicationFeedback] = useState("");
  const [isRejectDialogOpen, setIsRejectDialogOpen] = useState(false);
  const [editDeadline, setEditDeadline] = useState<string>("");
  const [isEditDeadlineOpen, setIsEditDeadlineOpen] = useState(false);
  const [showTassei, setShowTassei] = useState(false);
  const [tasseiActionTitle, setTasseiActionTitle] = useState<string>("");

  const { data: pendingActions, isLoading } = trpc.approval.pending.useQuery();
  const { data: upcomingDeadlines } = trpc.approval.upcomingDeadlines.useQuery({ daysAhead: 7 });

  // Slackからのリンク処理: ?action=123&do=approve または ?action=123&do=reject
  useEffect(() => {
    if (authLoading) return;
    
    const params = new URLSearchParams(window.location.search);
    const actionId = params.get("action");
    const doAction = params.get("do");
    
    // 未ログインの場合はログインページにリダイレクト（戻りURLを保持）
    if (!user && actionId) {
      const returnUrl = encodeURIComponent(window.location.pathname + window.location.search);
      setLocation(`/login?return=${returnUrl}`);
      return;
    }
    
    // アクションIDがあり、データがロードされたら対象のアクションを選択
    if (actionId && pendingActions && !selectedAction) {
      const targetAction = pendingActions.find(a => a.action.id === parseInt(actionId));
      if (targetAction) {
        setSelectedAction(targetAction);
        
        // do=approve なら承認ダイアログ表示
        if (doAction === "approve") {
          toast.info("承認するアクションを選択しました", { description: "内容を確認して承認してください" });
        }
        // do=reject なら却下ダイアログを開く
        if (doAction === "reject") {
          setIsRejectDialogOpen(true);
        }
        
        // URLからパラメータを削除（履歴を汚さない）
        window.history.replaceState({}, "", "/approvals");
      }
    }
  }, [user, authLoading, pendingActions, selectedAction, setLocation]);

  const approveMutation = trpc.approval.approve.useMutation({
    onSuccess: () => {
      utils.approval.pending.invalidate();
      // Show TASSEI celebration
      setTasseiActionTitle(selectedAction?.title || selectedAction?.content?.substring(0, 30) || "");
      setShowTassei(true);
      setSelectedAction(null);
      setApprovalComment("");
      toast.success("✅ アクションを承認しました！");
    },
    onError: (error) => {
      toast.error("承認に失敗しました", { description: error.message });
    },
  });

  const rejectMutation = trpc.approval.reject.useMutation({
    onSuccess: () => {
      utils.approval.pending.invalidate();
      setSelectedAction(null);
      setRejectComment("");
      setIsRejectDialogOpen(false);
      toast.success("アクションを差し戻しました");
    },
    onError: (error) => {
      toast.error("差し戻しに失敗しました", { description: error.message });
    },
  });

  const updateDeadlineMutation = trpc.approval.updateDeadline.useMutation({
    onSuccess: () => {
      utils.approval.pending.invalidate();
      utils.approval.upcomingDeadlines.invalidate();
      setIsEditDeadlineOpen(false);
      setEditDeadline("");
      toast.success("期限を更新しました");
    },
    onError: (error) => {
      toast.error("期限の更新に失敗しました", { description: error.message });
    },
  });

  // Send praise along with approval
  const createFeedback = trpc.feedback.create.useMutation({
    onSuccess: () => {
      toast.success("💖 称賛も送信しました！");
    },
  });

  const handleApprove = (actionId: number, userId: number) => {
    approveMutation.mutate({ 
      actionId, 
      comment: approvalComment || undefined 
    });
    
    // If comment is provided, also send as praise
    if (approvalComment.trim()) {
      createFeedback.mutate({
        toUserId: userId,
        actionId,
        content: approvalComment,
        isAiGenerated: false,
      });
    }
  };

  const handleReject = () => {
    if (!selectedAction || !rejectComment.trim()) {
      toast.error("差し戻し理由を入力してください");
      return;
    }
    rejectMutation.mutate({
      actionId: selectedAction.action.id,
      comment: rejectComment,
      communicationFeedback: communicationFeedback.trim() || undefined,
    });
  };

  const handleUpdateDeadline = (actionId: number) => {
    updateDeadlineMutation.mutate({
      actionId,
      deadline: editDeadline || null,
    });
  };

  const getDeadlineStatus = (deadline: Date | null) => {
    if (!deadline) return null;
    const deadlineDate = new Date(deadline);
    if (isPast(deadlineDate)) {
      return { status: "overdue", label: "期限超過", color: "text-red-500 bg-red-500/10" };
    }
    if (isFuture(addDays(new Date(), 3)) && deadlineDate <= addDays(new Date(), 3)) {
      return { status: "soon", label: "期限間近", color: "text-yellow-500 bg-yellow-500/10" };
    }
    return { status: "ok", label: "期限内", color: "text-green-500 bg-green-500/10" };
  };

  // Check if user can approve (manager or executive)
  const canApprove = user?.position === "manager" || user?.position === "ceo" || user?.role === "admin";

  if (!canApprove) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
          <Shield className="h-16 w-16 text-muted-foreground" />
          <h2 className="text-xl font-semibold">アクセス権限がありません</h2>
          <p className="text-muted-foreground text-center max-w-md">
            この機能はマネージャーまたはCEOのみが利用できます。
          </p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="animate-pop-in">
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <span>✅</span> 承認管理
          </h1>
          <p className="text-muted-foreground">
            メンバーのアクションを確認し、承認・フィードバックを行います
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="hover-lift bg-gradient-to-br from-yellow-500/10 to-orange-500/5">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-yellow-500/20 flex items-center justify-center">
                  <Clock className="h-5 w-5 text-yellow-600" />
                </div>
                <div>
                  <div className="text-2xl font-bold">{pendingActions?.length || 0}</div>
                  <div className="text-xs text-muted-foreground">承認待ち</div>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="hover-lift bg-gradient-to-br from-red-500/10 to-pink-500/5">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-red-500/20 flex items-center justify-center">
                  <AlertTriangle className="h-5 w-5 text-red-500" />
                </div>
                <div>
                  <div className="text-2xl font-bold">
                    {upcomingDeadlines?.filter(d => d.action.deadline && isPast(new Date(d.action.deadline))).length || 0}
                  </div>
                  <div className="text-xs text-muted-foreground">期限超過</div>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="hover-lift bg-gradient-to-br from-primary/10 to-chart-2/5">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-primary/20 flex items-center justify-center">
                  <Calendar className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <div className="text-2xl font-bold">{upcomingDeadlines?.length || 0}</div>
                  <div className="text-xs text-muted-foreground">今週期限</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="pending" className="space-y-4">
          <TabsList className="rounded-xl">
            <TabsTrigger value="pending" className="rounded-lg">
              <Clock className="h-4 w-4 mr-2" />
              承認待ち
              {pendingActions && pendingActions.length > 0 && (
                <Badge variant="secondary" className="ml-2">{pendingActions.length}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="deadlines" className="rounded-lg">
              <Calendar className="h-4 w-4 mr-2" />
              期限管理
            </TabsTrigger>
          </TabsList>

          {/* Pending Actions Tab */}
          <TabsContent value="pending" className="mt-4">
            {isLoading ? (
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <Skeleton key={i} className="h-32 w-full rounded-xl" />
                ))}
              </div>
            ) : pendingActions && pendingActions.length > 0 ? (
              <div className="space-y-4">
                {pendingActions.map((item: any) => {
                  const deadlineStatus = getDeadlineStatus(item.action.deadline);
                  return (
                    <Card key={item.action.id} className="hover-lift hover:border-primary/30 transition-all">
                      <CardContent className="p-4">
                        <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                          <div className="flex-1">
                            {/* User Info */}
                            <div className="flex items-center gap-2 mb-2">
                              <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                                <User className="h-4 w-4 text-primary" />
                              </div>
                              <div>
                                <span className="font-medium">{item.user?.displayName || item.user?.name || "不明"}</span>
                                {item.team && (
                                  <span className="text-xs text-muted-foreground ml-2">
                                    ({item.team.name})
                                  </span>
                                )}
                              </div>
                              {deadlineStatus && (
                                <Badge className={`${deadlineStatus.color} text-xs`}>
                                  {deadlineStatus.label}
                                </Badge>
                              )}
                            </div>
                            
                            {/* Action Content */}
                            <p className="text-sm mb-2">{item.action.content}</p>
                            
                            {/* Meta Info */}
                            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {formatDistanceToNow(new Date(item.action.createdAt), { addSuffix: true, locale: ja })}
                              </span>
                              <span className="flex items-center gap-1">
                                <Zap className="h-3 w-3" />
                                +{item.action.contributionValue}pt
                              </span>
                              {item.action.deadline && (
                                <span className="flex items-center gap-1">
                                  <Calendar className="h-3 w-3" />
                                  期限: {format(new Date(item.action.deadline), "M/d HH:mm", { locale: ja })}
                                </span>
                              )}
                            </div>
                          </div>
                          
                          {/* Actions */}
                          <div className="flex flex-col gap-2">
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                onClick={() => {
                                  setSelectedAction(item);
                                  handleApprove(item.action.id, item.action.userId);
                                }}
                                disabled={approveMutation.isPending}
                                className="rounded-lg bg-green-600 hover:bg-green-700"
                              >
                                {approveMutation.isPending ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="h-4 w-4 mr-1" />
                                )}
                                承認
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setSelectedAction(item);
                                  setIsRejectDialogOpen(true);
                                }}
                                className="rounded-lg border-red-500/50 text-red-500 hover:bg-red-500/10"
                              >
                                <XCircle className="h-4 w-4 mr-1" />
                                差し戻し
                              </Button>
                            </div>
                            <Textarea
                              placeholder="コメント（称賛として送信されます）"
                              value={selectedAction?.action.id === item.action.id ? approvalComment : ""}
                              onChange={(e) => {
                                setSelectedAction(item);
                                setApprovalComment(e.target.value);
                              }}
                              className="text-xs min-h-[60px] rounded-lg"
                            />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <Card className="border-2 border-dashed border-muted-foreground/20">
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <div className="text-6xl mb-4">✨</div>
                  <h3 className="text-lg font-semibold mb-2">承認待ちのアクションはありません</h3>
                  <p className="text-sm text-muted-foreground">
                    メンバーが新しいアクションを登録すると、ここに表示されます
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Deadlines Tab */}
          <TabsContent value="deadlines" className="mt-4">
            {upcomingDeadlines && upcomingDeadlines.length > 0 ? (
              <div className="space-y-4">
                {upcomingDeadlines.map((item: any) => {
                  const deadlineStatus = getDeadlineStatus(item.action.deadline);
                  return (
                    <Card key={item.action.id} className={`hover-lift transition-all ${
                      deadlineStatus?.status === "overdue" ? "border-red-500/50" :
                      deadlineStatus?.status === "soon" ? "border-yellow-500/50" : ""
                    }`}>
                      <CardContent className="p-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <span className="font-medium">{item.user?.displayName || item.user?.name || "不明"}</span>
                              {deadlineStatus && (
                                <Badge className={`${deadlineStatus.color} text-xs`}>
                                  {deadlineStatus.label}
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground mb-2">{item.action.content}</p>
                            <div className="flex items-center gap-2 text-xs">
                              <Calendar className="h-3 w-3" />
                              <span>期限: {format(new Date(item.action.deadline), "yyyy/M/d HH:mm", { locale: ja })}</span>
                            </div>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedAction(item);
                              setEditDeadline(item.action.deadline ? format(new Date(item.action.deadline), "yyyy-MM-dd'T'HH:mm") : "");
                              setIsEditDeadlineOpen(true);
                            }}
                            className="rounded-lg"
                          >
                            <Calendar className="h-4 w-4 mr-1" />
                            期限変更
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <Card className="border-2 border-dashed border-muted-foreground/20">
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <div className="text-6xl mb-4">📅</div>
                  <h3 className="text-lg font-semibold mb-2">期限が設定されたアクションはありません</h3>
                  <p className="text-sm text-muted-foreground">
                    期限付きのアクションがあると、ここで管理できます
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>

        {/* Reject Dialog */}
        <Dialog open={isRejectDialogOpen} onOpenChange={(open) => {
          setIsRejectDialogOpen(open);
          if (!open) {
            setRejectComment("");
            setCommunicationFeedback("");
          }
        }}>
          <DialogContent className="rounded-2xl max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <XCircle className="h-5 w-5 text-red-500" />
                アクションを差し戻す
              </DialogTitle>
              <DialogDescription>
                差し戻し理由を入力してください。メンバーに通知されます。
              </DialogDescription>
            </DialogHeader>
            <div className="py-4 space-y-4">
              <div>
                <label className="text-sm font-medium mb-2 block">差し戻し理由 *</label>
                <Textarea
                  placeholder="例: 具体的な数値が不足しています。何件のメールを送信したか、どのような反応があったかを追記してください。"
                  value={rejectComment}
                  onChange={(e) => setRejectComment(e.target.value)}
                  className="min-h-[100px] rounded-xl"
                />
              </div>
              
              <div className="border-t pt-4">
                <label className="text-sm font-medium mb-2 block flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-blue-500" />
                  コミュニケーションへのフィードバック（任意）
                </label>
                <p className="text-xs text-muted-foreground mb-2">
                  報告・連絡・相談の改善点を具体的にアドバイスします。メンバーの成長に役立ちます。
                </p>
                <Textarea
                  placeholder="例: 次回からは、行動の背景や目的を最初に書くと、読み手が理解しやすくなります。また、関係者の名前を具体的に書くと、チームへの貢献が明確になります。"
                  value={communicationFeedback}
                  onChange={(e) => setCommunicationFeedback(e.target.value)}
                  className="min-h-[80px] rounded-xl"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsRejectDialogOpen(false)} className="rounded-xl">
                キャンセル
              </Button>
              <Button
                onClick={handleReject}
                disabled={!rejectComment.trim() || rejectMutation.isPending}
                className="rounded-xl bg-red-600 hover:bg-red-700"
              >
                {rejectMutation.isPending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <XCircle className="h-4 w-4 mr-2" />
                )}
                差し戻す
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* TASSEI Celebration */}
        <TasseiCelebration
          isOpen={showTassei}
          onClose={() => setShowTassei(false)}
          actionTitle={tasseiActionTitle}
        />

        {/* Edit Deadline Dialog */}
        <Dialog open={isEditDeadlineOpen} onOpenChange={setIsEditDeadlineOpen}>
          <DialogContent className="rounded-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-primary" />
                期限を変更
              </DialogTitle>
              <DialogDescription>
                アクションの期限を変更します
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <Input
                type="datetime-local"
                value={editDeadline}
                onChange={(e) => setEditDeadline(e.target.value)}
                className="rounded-xl"
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsEditDeadlineOpen(false)} className="rounded-xl">
                キャンセル
              </Button>
              <Button
                onClick={() => selectedAction && handleUpdateDeadline(selectedAction.action.id)}
                disabled={updateDeadlineMutation.isPending}
                className="rounded-xl"
              >
                {updateDeadlineMutation.isPending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                )}
                更新
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
