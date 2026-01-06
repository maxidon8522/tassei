import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { 
  AlertTriangle, 
  Clock, 
  Target, 
  User, 
  Bell,
  CheckCircle2,
  XCircle,
  Loader2,
  RefreshCw
} from "lucide-react";
import { formatDistanceToNow, format, differenceInHours } from "date-fns";
import { ja } from "date-fns/locale";
import { toast } from "sonner";

export default function DeadlineAlertsPage() {
  const { user } = useAuth();
  const isManager = user?.position === "manager" || user?.position === "ceo";

  const { data: upcomingDeadlines, isLoading: loadingUpcoming } = trpc.deadlineAlert.myUpcoming.useQuery();
  const { data: overdueActions, isLoading: loadingOverdue, refetch: refetchOverdue } = trpc.deadlineAlert.allOverdue.useQuery(
    undefined,
    { enabled: isManager }
  );

  const checkAlerts = trpc.deadlineAlert.checkAlerts.useMutation({
    onSuccess: (data) => {
      toast.success(`${data.alertsSent}件のアラートを送信しました`);
      refetchOverdue();
    },
    onError: (error) => {
      toast.error("アラート送信に失敗しました", { description: error.message });
    },
  });

  const getUrgencyColor = (deadline: Date | string) => {
    const hours = differenceInHours(new Date(deadline), new Date());
    if (hours < 0) return "bg-red-500 text-white";
    if (hours <= 1) return "bg-red-400 text-white";
    if (hours <= 3) return "bg-orange-500 text-white";
    if (hours <= 12) return "bg-yellow-500 text-black";
    if (hours <= 24) return "bg-yellow-400 text-black";
    return "bg-blue-400 text-white";
  };

  const getUrgencyLabel = (deadline: Date | string) => {
    const hours = differenceInHours(new Date(deadline), new Date());
    if (hours < 0) return "期限超過";
    if (hours <= 1) return "残り1時間以内";
    if (hours <= 3) return "残り3時間以内";
    if (hours <= 12) return "残り12時間以内";
    if (hours <= 24) return "残り1日以内";
    if (hours <= 72) return "残り3日以内";
    return "期限あり";
  };

  const renderDeadlineCard = (item: any, showUser: boolean = false) => {
    const action = item.action || item;
    const actionUser = item.user;
    const deadline = action.deadline;

    return (
      <Card key={action.id} className="hover:shadow-md transition-all">
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                <Badge className={getUrgencyColor(deadline)}>
                  {getUrgencyLabel(deadline)}
                </Badge>
                {action.actionStatus === "planned" && (
                  <Badge variant="outline" className="bg-blue-50 text-blue-700">
                    予定
                  </Badge>
                )}
              </div>
              <h3 className="font-semibold text-lg truncate">{action.title}</h3>
              {action.content && (
                <p className="text-muted-foreground text-sm mt-1 line-clamp-2">
                  {action.content}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-3 mt-3 text-sm text-muted-foreground">
                {showUser && actionUser && (
                  <div className="flex items-center gap-1">
                    <Avatar className="h-5 w-5">
                      <AvatarImage src={actionUser.avatarUrl || undefined} />
                      <AvatarFallback className="text-xs">
                        {(actionUser.displayName || actionUser.name || "?").charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <span>{actionUser.displayName || actionUser.name}</span>
                  </div>
                )}
                <div className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  <span>
                    期限: {format(new Date(deadline), "M/d HH:mm", { locale: ja })}
                    {" "}({formatDistanceToNow(new Date(deadline), { addSuffix: true, locale: ja })})
                  </span>
                </div>
              </div>
            </div>
            <div className="flex flex-col items-end gap-2">
              {differenceInHours(new Date(deadline), new Date()) < 0 ? (
                <XCircle className="h-8 w-8 text-red-500" />
              ) : (
                <AlertTriangle className="h-8 w-8 text-yellow-500" />
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <DashboardLayout>
      <div className="container py-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Bell className="h-8 w-8 text-primary" />
              期限アラート
            </h1>
            <p className="text-muted-foreground mt-1">
              期限が近づいているアクションを確認しましょう
            </p>
          </div>
          {isManager && (
            <Button
              onClick={() => checkAlerts.mutate()}
              disabled={checkAlerts.isPending}
              className="rounded-xl"
            >
              {checkAlerts.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4 mr-2" />
              )}
              アラートを送信
            </Button>
          )}
        </div>

        <Tabs defaultValue="my-deadlines" className="space-y-4">
          <TabsList className="rounded-xl">
            <TabsTrigger value="my-deadlines" className="rounded-lg">
              <Clock className="h-4 w-4 mr-2" />
              自分の期限
              {upcomingDeadlines && upcomingDeadlines.length > 0 && (
                <Badge className="ml-2 bg-yellow-500 text-black">
                  {upcomingDeadlines.length}
                </Badge>
              )}
            </TabsTrigger>
            {isManager && (
              <TabsTrigger value="team-overdue" className="rounded-lg">
                <AlertTriangle className="h-4 w-4 mr-2" />
                未達成一覧
                {overdueActions && overdueActions.length > 0 && (
                  <Badge className="ml-2 bg-red-500 text-white">
                    {overdueActions.length}
                  </Badge>
                )}
              </TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="my-deadlines">
            {loadingUpcoming ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : upcomingDeadlines && upcomingDeadlines.length > 0 ? (
              <div className="space-y-4">
                {upcomingDeadlines.map((item: any) => renderDeadlineCard(item, false))}
              </div>
            ) : (
              <Card>
                <CardContent className="p-8 text-center">
                  <CheckCircle2 className="h-12 w-12 mx-auto text-green-500 mb-4" />
                  <h3 className="text-lg font-semibold">期限が近いアクションはありません</h3>
                  <p className="text-muted-foreground mt-2">
                    すべてのアクションが順調に進んでいます
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {isManager && (
            <TabsContent value="team-overdue">
              {loadingOverdue ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : overdueActions && overdueActions.length > 0 ? (
                <div className="space-y-4">
                  <Card className="bg-red-50 border-red-200">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-2 text-red-700">
                        <AlertTriangle className="h-5 w-5" />
                        <span className="font-semibold">
                          {overdueActions.length}件のアクションが期限を超過しています
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                  {overdueActions.map((item: any) => renderDeadlineCard(item, true))}
                </div>
              ) : (
                <Card>
                  <CardContent className="p-8 text-center">
                    <CheckCircle2 className="h-12 w-12 mx-auto text-green-500 mb-4" />
                    <h3 className="text-lg font-semibold">未達成のアクションはありません</h3>
                    <p className="text-muted-foreground mt-2">
                      チーム全員が期限を守っています
                    </p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          )}
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
