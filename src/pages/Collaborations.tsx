import DashboardLayout from "@/components/DashboardLayout";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  Users, 
  Clock, 
  Target,
  Crown,
  Shield,
  User,
  Zap,
  CheckCircle2
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ja } from "date-fns/locale";

export default function CollaborationsPage() {
  const { user } = useAuth();
  
  // Get actions where current user is a collaborator (now includes action and owner details)
  const { data: collaborations, isLoading: collaborationsLoading } = trpc.collaborator.myCollaborations.useQuery();

  // Filter out collaborations without action data
  const collaboratedActions = collaborations?.filter(c => c.action) || [];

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

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-chart-3 bg-clip-text text-transparent flex items-center gap-2">
            🤝 共同アクション一覧
          </h1>
          <p className="text-muted-foreground mt-1">
            あなたが共同メンバーとして参加しているアクション
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-primary/20 to-chart-3/20 flex items-center justify-center">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{collaboratedActions.length}</p>
                <p className="text-sm text-muted-foreground">共同アクション数</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-green-500/20 to-emerald-500/20 flex items-center justify-center">
                <CheckCircle2 className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {collaboratedActions.filter(c => c.action?.approvalStatus === "approved").length}
                </p>
                <p className="text-sm text-muted-foreground">承認済み</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-yellow-500/20 to-orange-500/20 flex items-center justify-center">
                <Clock className="h-6 w-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {collaboratedActions.filter(c => c.action?.approvalStatus === "pending").length}
                </p>
                <p className="text-sm text-muted-foreground">承認待ち</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Collaboration List */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              共同アクション
            </CardTitle>
            <CardDescription>
              他のメンバーがあなたを共同メンバーとして追加したアクション
            </CardDescription>
          </CardHeader>
          <CardContent>
            {collaborationsLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-24 w-full rounded-xl" />
                ))}
              </div>
            ) : collaboratedActions.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>共同アクションはまだありません</p>
                <p className="text-sm mt-2">他のメンバーがあなたを共同メンバーに追加すると、ここに表示されます</p>
              </div>
            ) : (
              <div className="space-y-4">
                {collaboratedActions.map((collab) => (
                  <Card key={collab.id} className="hover:shadow-md transition-all">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-4">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={collab.owner?.avatarUrl || undefined} />
                          <AvatarFallback>
                            {(collab.owner?.displayName || collab.owner?.name || "?")[0]}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <span className="font-medium">
                              {collab.owner?.displayName || collab.owner?.name || "不明"}
                            </span>
                            {collab.owner?.position && getPositionBadge(collab.owner.position)}
                            {getStatusBadge(collab.action?.approvalStatus || "pending")}
                          </div>
                          
                          <h3 className="font-semibold text-lg mb-1">
                            {collab.action?.title || "タイトルなし"}
                          </h3>
                          
                          <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
                            {collab.action?.content}
                          </p>
                          
                          <div className="flex items-center gap-4 text-xs text-muted-foreground">
                            {collab.action?.goalId && (
                              <span className="flex items-center gap-1">
                                <Target className="h-3 w-3" />
                                目標に紐付け
                              </span>
                            )}
                            <span className="flex items-center gap-1">
                              <Zap className="h-3 w-3" />
                              {collab.action?.contributionValue || 0}ポイント
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {collab.action?.createdAt && formatDistanceToNow(new Date(collab.action.createdAt), { addSuffix: true, locale: ja })}
                            </span>
                            <Badge variant="outline" className="text-xs">
                              貢献度: {collab.contributionPercent}%
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
