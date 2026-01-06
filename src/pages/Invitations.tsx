import { useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Ticket, 
  Mail, 
  Plus, 
  Copy, 
  Trash2, 
  Check,
  Clock,
  Users,
  Loader2,
  Link,
  Ban
} from "lucide-react";
import { toast } from "sonner";
import { formatDistanceToNow, format } from "date-fns";
import { ja } from "date-fns/locale";

export default function InvitationsPage() {
  const utils = trpc.useUtils();
  const [isCreateCodeOpen, setIsCreateCodeOpen] = useState(false);
  const [isCreateEmailOpen, setIsCreateEmailOpen] = useState(false);
  const [deleteCodeId, setDeleteCodeId] = useState<number | null>(null);
  const [deleteEmailId, setDeleteEmailId] = useState<number | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  
  const [newCode, setNewCode] = useState({
    teamId: undefined as number | undefined,
    maxUses: undefined as number | undefined,
    expiresInDays: 30,
  });
  
  const [newEmail, setNewEmail] = useState({
    email: "",
    teamId: undefined as number | undefined,
    expiresInDays: 7,
  });

  const { data: codes, isLoading: codesLoading } = trpc.invitation.codes.list.useQuery();
  const { data: emailInvitations, isLoading: emailsLoading } = trpc.invitation.email.list.useQuery();
  const { data: teams } = trpc.team.list.useQuery();

  const createCode = trpc.invitation.codes.create.useMutation({
    onSuccess: (data) => {
      utils.invitation.codes.list.invalidate();
      setIsCreateCodeOpen(false);
      setNewCode({ teamId: undefined, maxUses: undefined, expiresInDays: 30 });
      toast.success("🎫 招待コードを作成しました", {
        description: `コード: ${data.code}`,
      });
    },
    onError: () => {
      toast.error("招待コードの作成に失敗しました");
    },
  });

  const deactivateCode = trpc.invitation.codes.deactivate.useMutation({
    onSuccess: () => {
      utils.invitation.codes.list.invalidate();
      toast.success("招待コードを無効化しました");
    },
  });

  const deleteCode = trpc.invitation.codes.delete.useMutation({
    onSuccess: () => {
      utils.invitation.codes.list.invalidate();
      setDeleteCodeId(null);
      toast.success("招待コードを削除しました");
    },
  });

  const sendEmailInvitation = trpc.invitation.email.send.useMutation({
    onSuccess: (data) => {
      utils.invitation.email.list.invalidate();
      setIsCreateEmailOpen(false);
      setNewEmail({ email: "", teamId: undefined, expiresInDays: 7 });
      toast.success("📧 招待を送信しました", {
        description: `招待リンク: ${data.inviteUrl}`,
      });
    },
    onError: () => {
      toast.error("招待の送信に失敗しました");
    },
  });

  const deleteEmailInvitation = trpc.invitation.email.delete.useMutation({
    onSuccess: () => {
      utils.invitation.email.list.invalidate();
      setDeleteEmailId(null);
      toast.success("招待を削除しました");
    },
  });

  const copyToClipboard = async (text: string, type: "code" | "url") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCode(text);
      setTimeout(() => setCopiedCode(null), 2000);
      toast.success(type === "code" ? "コードをコピーしました" : "リンクをコピーしました");
    } catch {
      toast.error("コピーに失敗しました");
    }
  };

  const getTeamName = (teamId: number | null) => {
    if (!teamId || !teams) return "全体";
    const team = teams.find(t => t.id === teamId);
    return team?.name ?? "不明";
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <Badge variant="outline" className="rounded-lg bg-yellow-50 text-yellow-700 border-yellow-200">⏳ 保留中</Badge>;
      case "accepted":
        return <Badge variant="outline" className="rounded-lg bg-green-50 text-green-700 border-green-200">✅ 承認済み</Badge>;
      case "expired":
        return <Badge variant="outline" className="rounded-lg bg-gray-50 text-gray-500 border-gray-200">⌛ 期限切れ</Badge>;
      default:
        return null;
    }
  };

  if (codesLoading || emailsLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48 rounded-xl" />
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <DashboardLayout>
    <div className="space-y-6">
      {/* Header */}
      <div className="animate-pop-in">
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <span>🎫</span> メンバー招待
        </h1>
        <p className="text-muted-foreground">
          招待コードやメールでチームメンバーを招待しましょう
        </p>
      </div>

      <Tabs defaultValue="codes" className="space-y-4">
        <TabsList className="rounded-xl">
          <TabsTrigger value="codes" className="rounded-lg">
            <Ticket className="h-4 w-4 mr-2" />
            招待コード
          </TabsTrigger>
          <TabsTrigger value="email" className="rounded-lg">
            <Mail className="h-4 w-4 mr-2" />
            メール招待
          </TabsTrigger>
        </TabsList>

        {/* Invitation Codes Tab */}
        <TabsContent value="codes" className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">
              招待コードを共有して、メンバーを招待できます
            </p>
            <Button 
              onClick={() => setIsCreateCodeOpen(true)}
              className="rounded-xl bg-gradient-to-r from-primary to-chart-3 hover:opacity-90"
            >
              <Plus className="h-4 w-4 mr-2" />
              コードを作成
            </Button>
          </div>

          {codes && codes.length > 0 ? (
            <div className="space-y-3">
              {codes.map((code, index) => (
                <Card 
                  key={code.id} 
                  className={`hover-lift transition-all ${code.isActive === "no" ? "opacity-60" : ""}`}
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-primary/20 to-chart-3/10 flex items-center justify-center text-xl">
                          🎫
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <code className="text-lg font-mono font-bold tracking-wider">
                              {code.code}
                            </code>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 rounded-lg"
                              onClick={() => copyToClipboard(code.code, "code")}
                            >
                              {copiedCode === code.code ? (
                                <Check className="h-4 w-4 text-green-500" />
                              ) : (
                                <Copy className="h-4 w-4" />
                              )}
                            </Button>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 mt-1 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Users className="h-3 w-3" />
                              {getTeamName(code.teamId)}
                            </span>
                            <span>•</span>
                            <span>
                              使用: {code.usedCount || 0}{code.maxUses ? `/${code.maxUses}` : "回"}
                            </span>
                            {code.expiresAt && (
                              <>
                                <span>•</span>
                                <span className="flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {format(new Date(code.expiresAt), "M/d")}まで
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {code.isActive === "yes" ? (
                          <Badge variant="outline" className="rounded-lg bg-green-50 text-green-700 border-green-200">
                            有効
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="rounded-lg bg-gray-50 text-gray-500 border-gray-200">
                            無効
                          </Badge>
                        )}
                        {code.isActive === "yes" && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-lg text-muted-foreground hover:text-orange-500"
                            onClick={() => deactivateCode.mutate({ id: code.id })}
                          >
                            <Ban className="h-4 w-4" />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 rounded-lg text-muted-foreground hover:text-destructive"
                          onClick={() => setDeleteCodeId(code.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="border-2 border-dashed border-muted-foreground/20">
              <CardContent className="flex flex-col items-center justify-center py-12">
                <div className="text-6xl mb-4 animate-float">🎫</div>
                <h3 className="text-xl font-semibold mb-2">招待コードがありません</h3>
                <p className="text-sm text-muted-foreground mb-4 text-center">
                  招待コードを作成して、<br/>メンバーを招待しましょう！
                </p>
                <Button 
                  onClick={() => setIsCreateCodeOpen(true)}
                  className="rounded-xl bg-gradient-to-r from-primary to-chart-3 hover:opacity-90"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  最初のコードを作成
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Email Invitations Tab */}
        <TabsContent value="email" className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">
              メールアドレスを入力して、招待リンクを生成できます
            </p>
            <Button 
              onClick={() => setIsCreateEmailOpen(true)}
              className="rounded-xl bg-gradient-to-r from-primary to-chart-3 hover:opacity-90"
            >
              <Plus className="h-4 w-4 mr-2" />
              招待を作成
            </Button>
          </div>

          {emailInvitations && emailInvitations.length > 0 ? (
            <div className="space-y-3">
              {emailInvitations.map((invitation, index) => (
                <Card 
                  key={invitation.id} 
                  className="hover-lift transition-all"
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-chart-2/20 to-primary/10 flex items-center justify-center text-xl">
                          📧
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{invitation.email}</span>
                            {getStatusBadge(invitation.status)}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 mt-1 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Users className="h-3 w-3" />
                              {getTeamName(invitation.teamId)}
                            </span>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {formatDistanceToNow(new Date(invitation.createdAt), { addSuffix: true, locale: ja })}
                            </span>
                            {invitation.status === "pending" && (
                              <>
                                <span>•</span>
                                <span>
                                  期限: {format(new Date(invitation.expiresAt), "M/d")}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {invitation.status === "pending" && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-lg"
                            onClick={() => copyToClipboard(`${window.location.origin}/join?token=${invitation.token}`, "url")}
                          >
                            <Link className="h-4 w-4" />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 rounded-lg text-muted-foreground hover:text-destructive"
                          onClick={() => setDeleteEmailId(invitation.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="border-2 border-dashed border-muted-foreground/20">
              <CardContent className="flex flex-col items-center justify-center py-12">
                <div className="text-6xl mb-4 animate-float">📧</div>
                <h3 className="text-xl font-semibold mb-2">メール招待がありません</h3>
                <p className="text-sm text-muted-foreground mb-4 text-center">
                  メールアドレスを入力して、<br/>招待リンクを生成しましょう！
                </p>
                <Button 
                  onClick={() => setIsCreateEmailOpen(true)}
                  className="rounded-xl bg-gradient-to-r from-primary to-chart-3 hover:opacity-90"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  最初の招待を作成
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Create Code Dialog */}
      <Dialog open={isCreateCodeOpen} onOpenChange={setIsCreateCodeOpen}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span>🎫</span> 招待コードを作成
            </DialogTitle>
            <DialogDescription>
              新しい招待コードを作成します
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">チーム（任意）</label>
              <Select
                value={newCode.teamId?.toString() || "none"}
                onValueChange={(value) => 
                  setNewCode({ 
                    ...newCode, 
                    teamId: value === "none" ? undefined : parseInt(value) 
                  })
                }
              >
                <SelectTrigger className="rounded-xl">
                  <SelectValue placeholder="チームを選択" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="none">👥 全体（チーム指定なし）</SelectItem>
                  {teams?.map(team => (
                    <SelectItem key={team.id} value={team.id.toString()}>
                      🏢 {team.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                チームを選択すると、このコードで参加したユーザーは自動的にそのチームに所属します
              </p>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">使用回数上限（任意）</label>
              <Input
                type="number"
                min={0}
                placeholder="無制限"
                value={newCode.maxUses || ""}
                onChange={(e) => setNewCode({ ...newCode, maxUses: e.target.value ? parseInt(e.target.value) : undefined })}
                className="rounded-xl"
              />
              <p className="text-xs text-muted-foreground">
                0または空欄で無制限
              </p>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">有効期限（日数）</label>
              <Input
                type="number"
                min={1}
                value={newCode.expiresInDays}
                onChange={(e) => setNewCode({ ...newCode, expiresInDays: parseInt(e.target.value) || 30 })}
                className="rounded-xl"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateCodeOpen(false)} className="rounded-xl">
              キャンセル
            </Button>
            <Button 
              onClick={() => createCode.mutate(newCode)}
              disabled={createCode.isPending}
              className="rounded-xl"
            >
              {createCode.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : null}
              作成する
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Email Invitation Dialog */}
      <Dialog open={isCreateEmailOpen} onOpenChange={setIsCreateEmailOpen}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span>📧</span> メール招待を作成
            </DialogTitle>
            <DialogDescription>
              招待リンクを生成します（メールは自動送信されません）
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">メールアドレス *</label>
              <Input
                type="email"
                placeholder="example@company.com"
                value={newEmail.email}
                onChange={(e) => setNewEmail({ ...newEmail, email: e.target.value })}
                className="rounded-xl"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">チーム（任意）</label>
              <Select
                value={newEmail.teamId?.toString() || "none"}
                onValueChange={(value) => 
                  setNewEmail({ 
                    ...newEmail, 
                    teamId: value === "none" ? undefined : parseInt(value) 
                  })
                }
              >
                <SelectTrigger className="rounded-xl">
                  <SelectValue placeholder="チームを選択" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="none">👥 全体（チーム指定なし）</SelectItem>
                  {teams?.map(team => (
                    <SelectItem key={team.id} value={team.id.toString()}>
                      🏢 {team.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">有効期限（日数）</label>
              <Input
                type="number"
                min={1}
                value={newEmail.expiresInDays}
                onChange={(e) => setNewEmail({ ...newEmail, expiresInDays: parseInt(e.target.value) || 7 })}
                className="rounded-xl"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateEmailOpen(false)} className="rounded-xl">
              キャンセル
            </Button>
            <Button 
              onClick={() => sendEmailInvitation.mutate(newEmail)}
              disabled={sendEmailInvitation.isPending || !newEmail.email}
              className="rounded-xl"
            >
              {sendEmailInvitation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : null}
              招待リンクを生成
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Code Confirmation */}
      <AlertDialog open={!!deleteCodeId} onOpenChange={(open) => !open && setDeleteCodeId(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>招待コードを削除しますか？</AlertDialogTitle>
            <AlertDialogDescription>
              この操作は取り消せません。このコードは使用できなくなります。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">キャンセル</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteCodeId && deleteCode.mutate({ id: deleteCodeId })}
              className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              削除する
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Email Invitation Confirmation */}
      <AlertDialog open={!!deleteEmailId} onOpenChange={(open) => !open && setDeleteEmailId(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>招待を削除しますか？</AlertDialogTitle>
            <AlertDialogDescription>
              この操作は取り消せません。招待リンクは無効になります。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">キャンセル</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteEmailId && deleteEmailInvitation.mutate({ id: deleteEmailId })}
              className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              削除する
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
    </DashboardLayout>
  );
}
