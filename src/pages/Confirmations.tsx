import { useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Send, 
  Clock, 
  Target,
  Crown,
  Shield,
  User,
  Zap,
  CheckCircle2,
  Eye,
  Loader2
} from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import { ja } from "date-fns/locale";
import { toast } from "sonner";

export default function ConfirmationsPage() {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  
  // Get mentions for current user
  const { data: pendingMentions, isLoading: pendingLoading } = trpc.mention.pending.useQuery();
  const { data: allMentions, isLoading: allLoading } = trpc.mention.list.useQuery();
  const { data: allActions } = trpc.action.list.useQuery({ limit: 500 });
  const { data: users } = trpc.user.list.useQuery();

  // Confirm mention mutation
  const confirmMention = trpc.mention.confirm.useMutation({
    onSuccess: () => {
      utils.mention.pending.invalidate();
      utils.mention.list.invalidate();
      toast.success("✅ 確認しました！");
    },
    onError: () => {
      toast.error("確認に失敗しました");
    },
  });

  // Get full action details for mentions
  const getMentionDetails = (mentions: any[]) => {
    return mentions?.map(mention => {
      const action = allActions?.find(a => a.id === mention.actionId);
      const owner = users?.find(u => u.id === action?.userId);
      return {
        ...mention,
        action,
        owner,
      };
    }).filter(m => m.action) || [];
  };

  const pendingDetails = getMentionDetails(pendingMentions || []);
  const allDetails = getMentionDetails(allMentions || []);
  const confirmedDetails = allDetails.filter(m => m.isConfirmed === "yes");

  const getPositionBadge = (position: string) => {
    switch (position) {
      case "ceo":
        return <Badge className="bg-yellow-100 text-yellow-700 flex items-center gap-1"><Crown className="h-3 w-3" /> CEO</Badge>;
      case "manager":
        return <Badge className="bg-blue-100 text-blue-700 flex items-center gap-1"><Shield className="h-3 w-3" /> マネージャー</Badge>;
      default:
        return <Badge className="bg-slate-100 text-slate-700 flex items-center gap-1"><User className="h-3 w-3" /> メンバー</Badge>;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "approved":
        return <Badge className="bg-green-100 text-green-700">✅ 承認済み</Badge>;
      case "pending":
        return <Badge className="bg-yellow-100 text-yellow-700">⏳ 承認待ち</Badge>;
      case "rejected":
        return <Badge className="bg-red-100 text-red-700">❌ 却下</Badge>;
      default:
        return <Badge className="bg-slate-100 text-slate-700">{status}</Badge>;
    }
  };

  const renderMentionCard = (mention: any, showConfirmButton: boolean) => (
    <Card key={mention.id} className="hover:shadow-md transition-all">
      <CardContent className="p-4">
        <div className="flex items-start gap-4">
          <Avatar className="h-10 w-10">
            <AvatarImage src={mention.owner?.avatarUrl || undefined} />
            <AvatarFallback>
              {(mention.owner?.displayName || mention.owner?.name || "?")[0]}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className="font-medium">
                {mention.owner?.displayName || mention.owner?.name || "不明"}
              </span>
              {mention.owner?.position && getPositionBadge(mention.owner.position)}
              {getStatusBadge(mention.action?.approvalStatus || "pending")}
              {mention.isConfirmed === "yes" && (
                <Badge className="bg-green-100 text-green-700 flex items-center gap-1">
                  <Eye className="h-3 w-3" /> 確認済み
                </Badge>
              )}
            </div>
            
            <h3 className="font-semibold text-lg mb-1">
              {mention.action?.title || "タイトルなし"}
            </h3>
            
            <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
              {mention.action?.content}
            </p>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                {mention.action?.goalId && (
                  <span className="flex items-center gap-1">
                    <Target className="h-3 w-3" />
                    目標に紐付け
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <Zap className="h-3 w-3" />
                  {mention.action?.contributionValue || 0}ポイント
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {mention.action?.createdAt && formatDistanceToNow(new Date(mention.action.createdAt), { addSuffix: true, locale: ja })}
                </span>
              </div>
              
              {showConfirmButton && mention.isConfirmed !== "yes" && (
                <Button
                  size="sm"
                  onClick={() => confirmMention.mutate({ actionId: mention.actionId })}
                  disabled={confirmMention.isPending}
                  className="rounded-xl bg-gradient-to-r from-primary to-chart-3"
                >
                  {confirmMention.isPending ? (
                    <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 mr-1" />
                  )}
                  確認しました
                </Button>
              )}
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
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-chart-3 bg-clip-text text-transparent flex items-center gap-2">
            📢 確認アクション一覧
          </h1>
          <p className="text-muted-foreground mt-1">
            あなたに確認が依頼されているアクション
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-yellow-500/20 to-orange-500/20 flex items-center justify-center">
                <Send className="h-6 w-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{pendingDetails.length}</p>
                <p className="text-sm text-muted-foreground">未確認</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-green-500/20 to-emerald-500/20 flex items-center justify-center">
                <CheckCircle2 className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{confirmedDetails.length}</p>
                <p className="text-sm text-muted-foreground">確認済み</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-primary/20 to-chart-3/20 flex items-center justify-center">
                <Eye className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{allDetails.length}</p>
                <p className="text-sm text-muted-foreground">合計</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="pending" className="space-y-4">
          <TabsList className="rounded-xl">
            <TabsTrigger value="pending" className="rounded-lg">
              <Clock className="h-4 w-4 mr-2" />
              未確認
              {pendingDetails.length > 0 && (
                <Badge className="ml-2 bg-primary text-primary-foreground">
                  {pendingDetails.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="confirmed" className="rounded-lg">
              <CheckCircle2 className="h-4 w-4 mr-2" />
              確認済み
            </TabsTrigger>
            <TabsTrigger value="all" className="rounded-lg">
              <Eye className="h-4 w-4 mr-2" />
              すべて
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pending" className="space-y-4">
            {pendingLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-24 w-full rounded-xl" />
                ))}
              </div>
            ) : pendingDetails.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center text-muted-foreground">
                  <CheckCircle2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>未確認のアクションはありません</p>
                  <p className="text-sm mt-2">すべてのアクションを確認済みです！</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {pendingDetails.map((mention) => renderMentionCard(mention, true))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="confirmed" className="space-y-4">
            {allLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-24 w-full rounded-xl" />
                ))}
              </div>
            ) : confirmedDetails.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center text-muted-foreground">
                  <Eye className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>確認済みのアクションはありません</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {confirmedDetails.map((mention) => renderMentionCard(mention, false))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="all" className="space-y-4">
            {allLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-24 w-full rounded-xl" />
                ))}
              </div>
            ) : allDetails.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center text-muted-foreground">
                  <Send className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>確認依頼はまだありません</p>
                  <p className="text-sm mt-2">他のメンバーがあなたに確認を依頼すると、ここに表示されます</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {allDetails.map((mention) => renderMentionCard(mention, true))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
