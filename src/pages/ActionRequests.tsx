import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Calendar,
  Clock,
  Target,
  User,
  CheckCircle2,
  XCircle,
  Loader2,
  Send,
  Inbox,
} from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";
import { formatDistanceToNow, format } from "date-fns";
import { ja } from "date-fns/locale";

type ActionRequest = {
  id: number;
  title: string;
  description?: string | null;
  priority: "low" | "medium" | "high" | "urgent";
  status: "pending" | "accepted" | "declined" | "completed";
  deadline?: string | null;
  createdAt: string;
  requester?: { id: number; name: string; displayName?: string };
  assignee?: { id: number; name: string; displayName?: string };
};

export default function ActionRequests() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("received");

  // Mock data
  const receivedRequests: ActionRequest[] = [];
  const sentRequests: ActionRequest[] = [];

  const getPriorityBadge = (priority: ActionRequest["priority"]) => {
    const variants: Record<ActionRequest["priority"], { label: string; className: string }> = {
      low: { label: "低", className: "bg-gray-100 text-gray-800" },
      medium: { label: "中", className: "bg-blue-100 text-blue-800" },
      high: { label: "高", className: "bg-orange-100 text-orange-800" },
      urgent: { label: "緊急", className: "bg-red-100 text-red-800" },
    };
    const variant = variants[priority];
    return <Badge className={variant.className}>{variant.label}</Badge>;
  };

  const getStatusBadge = (status: ActionRequest["status"]) => {
    const variants: Record<ActionRequest["status"], { label: string; className: string }> = {
      pending: { label: "保留中", className: "bg-yellow-100 text-yellow-800" },
      accepted: { label: "受諾済", className: "bg-green-100 text-green-800" },
      declined: { label: "辞退済", className: "bg-red-100 text-red-800" },
      completed: { label: "完了", className: "bg-blue-100 text-blue-800" },
    };
    const variant = variants[status];
    return <Badge className={variant.className}>{variant.label}</Badge>;
  };

  const handleAccept = (requestId: number) => {
    toast.success("リクエストを受諾しました");
  };

  const handleDecline = (requestId: number) => {
    toast.info("リクエストを辞退しました");
  };

  const renderRequestCard = (request: ActionRequest, isSent: boolean = false) => {
    const targetUser = isSent ? request.assignee : request.requester;
    const isPending = request.status === "pending";

    return (
      <Card key={request.id} className="hover:shadow-md transition-all">
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                {getPriorityBadge(request.priority)}
                {getStatusBadge(request.status)}
                {request.deadline && (
                  <Badge variant="outline" className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {format(new Date(request.deadline), "M/d HH:mm", { locale: ja })}
                  </Badge>
                )}
              </div>

              <h3 className="font-semibold text-lg mb-1">{request.title}</h3>

              {request.description && (
                <p className="text-sm text-muted-foreground mb-2 line-clamp-2">
                  {request.description}
                </p>
              )}

              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <User className="h-4 w-4" />
                  {isSent ? "TO:" : "FROM:"}{" "}
                  {targetUser?.displayName || targetUser?.name || "不明"}
                </div>
                <div className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  {formatDistanceToNow(new Date(request.createdAt), {
                    addSuffix: true,
                    locale: ja,
                  })}
                </div>
              </div>
            </div>

            {!isSent && isPending && (
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleDecline(request.id)}
                  className="rounded-xl"
                >
                  <XCircle className="h-4 w-4 mr-1" />
                  辞退
                </Button>
                <Button
                  size="sm"
                  onClick={() => handleAccept(request.id)}
                  className="rounded-xl bg-gradient-to-r from-primary to-chart-3"
                >
                  <CheckCircle2 className="h-4 w-4 mr-1" />
                  受諾
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    );
  };

  const renderEmptyState = (isSent: boolean) => (
    <Card>
      <CardContent className="p-8 text-center">
        <div className="text-6xl mb-4">{isSent ? "📤" : "📥"}</div>
        <h3 className="text-xl font-semibold mb-2">
          {isSent ? "送信したリクエストがありません" : "受信したリクエストがありません"}
        </h3>
        <p className="text-muted-foreground">
          {isSent
            ? "チームメンバーにアクションを依頼してみましょう"
            : "新しいリクエストが届くとここに表示されます"}
        </p>
      </CardContent>
    </Card>
  );

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-chart-3 bg-clip-text text-transparent">
              📋 アクション依頼
            </h1>
            <p className="text-muted-foreground mt-1">
              アクション依頼の送受信を管理します
            </p>
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="received" className="flex items-center gap-2">
              <Inbox className="h-4 w-4" />
              受信 ({receivedRequests.length})
            </TabsTrigger>
            <TabsTrigger value="sent" className="flex items-center gap-2">
              <Send className="h-4 w-4" />
              送信 ({sentRequests.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="received" className="space-y-4">
            {receivedRequests.length > 0 ? (
              receivedRequests.map((request) => renderRequestCard(request, false))
            ) : (
              renderEmptyState(false)
            )}
          </TabsContent>

          <TabsContent value="sent" className="space-y-4">
            {sentRequests.length > 0 ? (
              sentRequests.map((request) => renderRequestCard(request, true))
            ) : (
              renderEmptyState(true)
            )}
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
