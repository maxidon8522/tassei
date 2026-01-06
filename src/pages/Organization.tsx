import { useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
  Building2, 
  Users, 
  User,
  ChevronRight,
  UserPlus,
  Loader2,
  Crown
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation } from "wouter";

export default function OrganizationPage() {
  const { user: currentUser } = useAuth();
  const [, setLocation] = useLocation();
  const utils = trpc.useUtils();
  const [selectedTeamId, setSelectedTeamId] = useState<number | null>(null);
  const [assignUserOpen, setAssignUserOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [targetTeamId, setTargetTeamId] = useState<number | null>(null);

  const { data: orgData, isLoading } = trpc.organization.structure.useQuery();
  const { data: unassignedUsers } = trpc.organization.unassignedUsers.useQuery(undefined, {
    enabled: currentUser?.role === "admin",
  });

  const updateUserTeam = trpc.user.updateTeam.useMutation({
    onSuccess: () => {
      utils.organization.structure.invalidate();
      utils.organization.unassignedUsers.invalidate();
      setAssignUserOpen(false);
      setSelectedUserId(null);
      setTargetTeamId(null);
      toast.success("✅ チーム割り当てを更新しました");
    },
    onError: () => {
      toast.error("更新に失敗しました");
    },
  });

  const getInitials = (name: string | null) => {
    if (!name) return "?";
    return name.slice(0, 2).toUpperCase();
  };

  const getTeamMembers = (teamId: number) => {
    return orgData?.users.filter(u => u.teamId === teamId) || [];
  };

  const getUnassignedMembers = () => {
    return orgData?.users.filter(u => !u.teamId) || [];
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48 rounded-xl" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-48 w-full rounded-xl" />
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
          <span>🏢</span> 組織図
        </h1>
        <p className="text-muted-foreground">
          チーム構成とメンバーを確認できます
        </p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="hover-lift bg-gradient-to-br from-primary/5 to-transparent">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <Building2 className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{orgData?.teams.length || 0}</p>
                <p className="text-sm text-muted-foreground">チーム</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="hover-lift bg-gradient-to-br from-chart-2/5 to-transparent">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-chart-2/10 flex items-center justify-center">
                <Users className="h-5 w-5 text-chart-2" />
              </div>
              <div>
                <p className="text-2xl font-bold">{orgData?.users.length || 0}</p>
                <p className="text-sm text-muted-foreground">総メンバー</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="hover-lift bg-gradient-to-br from-chart-3/5 to-transparent">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-chart-3/10 flex items-center justify-center">
                <User className="h-5 w-5 text-chart-3" />
              </div>
              <div>
                <p className="text-2xl font-bold">{getUnassignedMembers().length}</p>
                <p className="text-sm text-muted-foreground">未割り当て</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Organization Chart */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <span>👥</span> チーム一覧
        </h2>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {orgData?.teams.map((team, index) => {
            const members = getTeamMembers(team.id);
            return (
              <Card 
                key={team.id} 
                className={`hover-lift transition-all cursor-pointer ${selectedTeamId === team.id ? "ring-2 ring-primary" : ""}`}
                onClick={() => setSelectedTeamId(selectedTeamId === team.id ? null : team.id)}
                style={{ animationDelay: `${index * 0.05}s` }}
              >
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <span>🏢</span> {team.name}
                  </CardTitle>
                  {team.description && (
                    <CardDescription>{team.description}</CardDescription>
                  )}
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div className="flex -space-x-2">
                      {members.slice(0, 5).map((member) => (
                        <Avatar key={member.id} className="h-8 w-8 border-2 border-background">
                          <AvatarFallback className="text-xs bg-gradient-to-br from-primary/20 to-chart-3/20">
                            {getInitials(member.name)}
                          </AvatarFallback>
                        </Avatar>
                      ))}
                      {members.length > 5 && (
                        <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-xs border-2 border-background">
                          +{members.length - 5}
                        </div>
                      )}
                    </div>
                    <Badge variant="outline" className="rounded-lg">
                      {members.length}名
                    </Badge>
                  </div>
                  
                  {selectedTeamId === team.id && members.length > 0 && (
                    <div className="mt-4 pt-4 border-t space-y-2">
                      {members.map((member) => (
                        <div 
                          key={member.id} 
                          className="flex items-center gap-2 p-2 rounded-lg hover:bg-muted/50 cursor-pointer"
                          onClick={(e) => {
                            e.stopPropagation();
                            setLocation(`/member/${member.id}`);
                          }}
                        >
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className="text-xs bg-gradient-to-br from-primary/20 to-chart-3/20">
                              {getInitials(member.name)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{member.displayName || member.name || "名前未設定"}</p>
                            <p className="text-xs text-muted-foreground truncate">{member.email}</p>
                          </div>
                          {member.role === "admin" && (
                            <Crown className="h-4 w-4 text-yellow-500" />
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}

          {/* Unassigned Members Card */}
          {getUnassignedMembers().length > 0 && (
            <Card 
              className={`hover-lift transition-all cursor-pointer border-dashed ${selectedTeamId === 0 ? "ring-2 ring-primary" : ""}`}
              onClick={() => setSelectedTeamId(selectedTeamId === 0 ? null : 0)}
            >
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center gap-2 text-muted-foreground">
                  <span>👤</span> 未割り当て
                </CardTitle>
                <CardDescription>チームに所属していないメンバー</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div className="flex -space-x-2">
                    {getUnassignedMembers().slice(0, 5).map((member) => (
                      <Avatar key={member.id} className="h-8 w-8 border-2 border-background">
                        <AvatarFallback className="text-xs bg-muted">
                          {getInitials(member.name)}
                        </AvatarFallback>
                      </Avatar>
                    ))}
                    {getUnassignedMembers().length > 5 && (
                      <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-xs border-2 border-background">
                        +{getUnassignedMembers().length - 5}
                      </div>
                    )}
                  </div>
                  <Badge variant="outline" className="rounded-lg">
                    {getUnassignedMembers().length}名
                  </Badge>
                </div>
                
                {selectedTeamId === 0 && (
                  <div className="mt-4 pt-4 border-t space-y-2">
                    {getUnassignedMembers().map((member) => (
                      <div 
                        key={member.id} 
                        className="flex items-center gap-2 p-2 rounded-lg hover:bg-muted/50 cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          setLocation(`/member/${member.id}`);
                        }}
                      >
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="text-xs bg-muted">
                            {getInitials(member.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{member.displayName || member.name || "名前未設定"}</p>
                          <p className="text-xs text-muted-foreground truncate">{member.email}</p>
                        </div>
                        {member.role === "admin" && (
                          <Crown className="h-4 w-4 text-yellow-500" />
                        )}
                        {currentUser?.role === "admin" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 rounded-lg"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedUserId(member.id);
                              setAssignUserOpen(true);
                            }}
                          >
                            <UserPlus className="h-3 w-3 mr-1" />
                            割り当て
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {orgData?.teams.length === 0 && getUnassignedMembers().length === 0 && (
          <Card className="border-2 border-dashed border-muted-foreground/20">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <div className="text-6xl mb-4 animate-float">🏢</div>
              <h3 className="text-xl font-semibold mb-2">組織情報がありません</h3>
              <p className="text-sm text-muted-foreground mb-4 text-center">
                チームを作成して、<br/>メンバーを割り当てましょう！
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Assign User Dialog */}
      <Dialog open={assignUserOpen} onOpenChange={setAssignUserOpen}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span>👤</span> チームに割り当て
            </DialogTitle>
            <DialogDescription>
              メンバーを所属させるチームを選択してください
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">チーム</label>
              <Select
                value={targetTeamId?.toString() || ""}
                onValueChange={(value) => setTargetTeamId(parseInt(value))}
              >
                <SelectTrigger className="rounded-xl">
                  <SelectValue placeholder="チームを選択" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  {orgData?.teams.map(team => (
                    <SelectItem key={team.id} value={team.id.toString()}>
                      🏢 {team.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignUserOpen(false)} className="rounded-xl">
              キャンセル
            </Button>
            <Button 
              onClick={() => {
                if (selectedUserId && targetTeamId) {
                  updateUserTeam.mutate({ userId: selectedUserId, teamId: targetTeamId });
                }
              }}
              disabled={updateUserTeam.isPending || !targetTeamId}
              className="rounded-xl"
            >
              {updateUserTeam.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : null}
              割り当てる
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    </DashboardLayout>
  );
}
