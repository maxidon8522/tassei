import { useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { 
  Settings, 
  Users,
  Building2,
  Plus,
  Edit,
  Trash2,
  AlertTriangle,
  UserCog,
  Zap,
  TrendingUp,
  Crown,
  Shield,
  User
} from "lucide-react";
import { toast } from "sonner";
import { useLocation } from "wouter";

export default function AdminPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const utils = trpc.useUtils();
  
  const [isTeamDialogOpen, setIsTeamDialogOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<{ id: number; name: string; description: string } | null>(null);
  const [newTeam, setNewTeam] = useState({ name: "", description: "" });

  // Redirect non-admins
  if (user && user.role !== "admin") {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <AlertTriangle className="h-12 w-12 text-destructive mb-4" />
          <h3 className="text-lg font-medium mb-2">アクセス権限がありません</h3>
          <p className="text-sm text-muted-foreground mb-4">
            このページは管理者のみアクセスできます
          </p>
          <Button onClick={() => setLocation("/")}>ダッシュボードに戻る</Button>
        </CardContent>
      </Card>
    );
  }

  const { data: teams, isLoading: teamsLoading } = trpc.team.list.useQuery();
  const { data: users, isLoading: usersLoading } = trpc.user.list.useQuery();
  const { data: stagnantUsers, isLoading: stagnantLoading } = trpc.suggestion.stagnantUsers.useQuery({ days: 7 });
  const { data: allActions } = trpc.action.all.useQuery({ limit: 1000 });

  const createTeam = trpc.team.create.useMutation({
    onSuccess: () => {
      utils.team.list.invalidate();
      setIsTeamDialogOpen(false);
      setNewTeam({ name: "", description: "" });
      toast.success("チームを作成しました");
    },
  });

  const updateTeam = trpc.team.update.useMutation({
    onSuccess: () => {
      utils.team.list.invalidate();
      setEditingTeam(null);
      toast.success("チームを更新しました");
    },
  });

  const deleteTeam = trpc.team.delete.useMutation({
    onSuccess: () => {
      utils.team.list.invalidate();
      toast.success("チームを削除しました");
    },
  });

  const updateUserTeam = trpc.user.updateTeam.useMutation({
    onSuccess: () => {
      utils.user.list.invalidate();
      toast.success("チーム割り当てを更新しました");
    },
  });

  const updateUserRole = trpc.user.updateRole.useMutation({
    onSuccess: () => {
      utils.user.list.invalidate();
      toast.success("ユーザー権限を更新しました");
    },
  });

  const updateUserPosition = trpc.position.update.useMutation({
    onSuccess: () => {
      utils.user.list.invalidate();
      toast.success("役職を更新しました");
    },
  });

  const handleCreateTeam = () => {
    if (!newTeam.name.trim()) {
      toast.error("チーム名を入力してください");
      return;
    }
    createTeam.mutate(newTeam);
  };

  const handleUpdateTeam = () => {
    if (!editingTeam) return;
    updateTeam.mutate({
      id: editingTeam.id,
      name: editingTeam.name,
      description: editingTeam.description,
    });
  };

  // Stats
  const totalActions = allActions?.length || 0;
  const totalContribution = allActions?.reduce((sum, a) => sum + (a.contributionValue || 0), 0) || 0;
  const activeUsers = users?.filter(u => {
    const userActions = allActions?.filter(a => a.userId === u.id) || [];
    const lastAction = userActions.length > 0 
      ? Math.max(...userActions.map(a => new Date(a.createdAt).getTime()))
      : 0;
    return Date.now() - lastAction < 7 * 24 * 60 * 60 * 1000;
  }).length || 0;

  const isLoading = teamsLoading || usersLoading;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4 md:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <DashboardLayout>
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">管理者設定</h1>
        <p className="text-muted-foreground">
          チームとユーザーの管理、システム全体の状況を確認できます
        </p>
      </div>

      {/* Overview Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">総ユーザー数</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{users?.length || 0}</div>
            <p className="text-xs text-muted-foreground">
              アクティブ: {activeUsers}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">チーム数</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{teams?.length || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">総アクション数</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{totalActions}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">総貢献度</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-chart-2">{totalContribution}</div>
          </CardContent>
        </Card>
      </div>

      {/* Stagnant Users Alert */}
      {stagnantUsers && stagnantUsers.length > 0 && (
        <Card className="border-warning/30 bg-warning/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2 text-warning">
              <AlertTriangle className="h-5 w-5" />
              停滞中のユーザー
            </CardTitle>
            <CardDescription>
              過去7日間アクションがないユーザーです
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {stagnantUsers.map(u => (
                <Badge key={u.id} variant="outline" className="text-warning border-warning">
                  {u.displayName || u.name || u.email || `ユーザー ${u.id}`}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tabs */}
      <Tabs defaultValue="teams" className="space-y-4">
        <TabsList>
          <TabsTrigger value="teams" className="gap-2">
            <Building2 className="h-4 w-4" />
            チーム管理
          </TabsTrigger>
          <TabsTrigger value="users" className="gap-2">
            <UserCog className="h-4 w-4" />
            ユーザー管理
          </TabsTrigger>
        </TabsList>

        {/* Teams Tab */}
        <TabsContent value="teams" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">チーム一覧</h2>
            <Button onClick={() => setIsTeamDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              チームを追加
            </Button>
          </div>
          
          {teams && teams.length > 0 ? (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>チーム名</TableHead>
                    <TableHead>説明</TableHead>
                    <TableHead>メンバー数</TableHead>
                    <TableHead className="w-[100px]">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {teams.map(team => {
                    const memberCount = users?.filter(u => u.teamId === team.id).length || 0;
                    return (
                      <TableRow key={team.id}>
                        <TableCell className="font-medium">{team.name}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {team.description || "-"}
                        </TableCell>
                        <TableCell>{memberCount}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => setEditingTeam({
                                id: team.id,
                                name: team.name,
                                description: team.description || "",
                              })}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive hover:text-destructive"
                              onClick={() => {
                                if (confirm("このチームを削除しますか？")) {
                                  deleteTeam.mutate({ id: team.id });
                                }
                              }}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Building2 className="h-12 w-12 text-muted-foreground/30 mb-4" />
                <h3 className="text-lg font-medium mb-2">チームがありません</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  最初のチームを作成しましょう
                </p>
                <Button onClick={() => setIsTeamDialogOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  チームを作成
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Users Tab */}
        <TabsContent value="users" className="space-y-4">
          <h2 className="text-lg font-semibold">ユーザー一覧</h2>
          
          {users && users.length > 0 ? (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>名前</TableHead>
                    <TableHead>メール</TableHead>
                    <TableHead>チーム</TableHead>
                    <TableHead>役職</TableHead>
                    <TableHead>権限</TableHead>
                    <TableHead>アクション数</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map(u => {
                    const userActionCount = allActions?.filter(a => a.userId === u.id).length || 0;
                    return (
                      <TableRow key={u.id}>
                        <TableCell className="font-medium">{u.displayName || u.name || "-"}</TableCell>
                        <TableCell className="text-muted-foreground">{u.email || "-"}</TableCell>
                        <TableCell>
                          <Select
                            value={u.teamId?.toString() || "none"}
                            onValueChange={(value) => {
                              updateUserTeam.mutate({
                                userId: u.id,
                                teamId: value === "none" ? null : parseInt(value),
                              });
                            }}
                          >
                            <SelectTrigger className="w-[150px]">
                              <SelectValue placeholder="チームを選択" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">未所属</SelectItem>
                              {teams?.map(team => (
                                <SelectItem key={team.id} value={team.id.toString()}>
                                  {team.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell>
                          <Select
                            value={u.position || "member"}
                            onValueChange={(value: "ceo" | "manager" | "member") => {
                              updateUserPosition.mutate({ userId: u.id, position: value });
                            }}
                          >
                            <SelectTrigger className="w-[140px]">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="ceo">
                                <span className="flex items-center gap-2">
                                  <Crown className="h-3 w-3 text-amber-500" />
                                  CEO
                                </span>
                              </SelectItem>
                              <SelectItem value="manager">
                                <span className="flex items-center gap-2">
                                  <Shield className="h-3 w-3 text-blue-500" />
                                  マネージャー
                                </span>
                              </SelectItem>
                              <SelectItem value="member">
                                <span className="flex items-center gap-2">
                                  <User className="h-3 w-3 text-gray-500" />
                                  メンバー
                                </span>
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell>
                          <Select
                            value={u.role}
                            onValueChange={(value: "user" | "admin") => {
                              if (u.id === user?.id) {
                                toast.error("自分の権限は変更できません");
                                return;
                              }
                              updateUserRole.mutate({ userId: u.id, role: value });
                            }}
                            disabled={u.id === user?.id}
                          >
                            <SelectTrigger className="w-[120px]">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="user">メンバー</SelectItem>
                              <SelectItem value="admin">管理者</SelectItem>
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Zap className="h-3 w-3 text-primary" />
                            {userActionCount}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Users className="h-12 w-12 text-muted-foreground/30 mb-4" />
                <h3 className="text-lg font-medium mb-2">ユーザーがいません</h3>
                <p className="text-sm text-muted-foreground">
                  ユーザーがログインすると自動的に追加されます
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Create Team Dialog */}
      <Dialog open={isTeamDialogOpen} onOpenChange={setIsTeamDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>チームを作成</DialogTitle>
            <DialogDescription>
              新しいチームの情報を入力してください
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">チーム名</label>
              <Input
                placeholder="例: 営業チーム"
                value={newTeam.name}
                onChange={(e) => setNewTeam({ ...newTeam, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">説明（任意）</label>
              <Textarea
                placeholder="チームの説明"
                value={newTeam.description}
                onChange={(e) => setNewTeam({ ...newTeam, description: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsTeamDialogOpen(false)}>
              キャンセル
            </Button>
            <Button onClick={handleCreateTeam} disabled={createTeam.isPending}>
              {createTeam.isPending ? "作成中..." : "作成"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Team Dialog */}
      <Dialog open={!!editingTeam} onOpenChange={() => setEditingTeam(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>チームを編集</DialogTitle>
          </DialogHeader>
          {editingTeam && (
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">チーム名</label>
                <Input
                  value={editingTeam.name}
                  onChange={(e) => setEditingTeam({ ...editingTeam, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">説明</label>
                <Textarea
                  value={editingTeam.description}
                  onChange={(e) => setEditingTeam({ ...editingTeam, description: e.target.value })}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingTeam(null)}>
              キャンセル
            </Button>
            <Button onClick={handleUpdateTeam} disabled={updateTeam.isPending}>
              {updateTeam.isPending ? "更新中..." : "更新"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    </DashboardLayout>
  );
}
