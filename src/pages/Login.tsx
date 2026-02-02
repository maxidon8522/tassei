import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Loader2, LogIn, Users, Target, Zap, Award } from "lucide-react";

export default function LoginPage() {
  const [, setLocation] = useLocation();
  const [selectedUser, setSelectedUser] = useState<number | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  
  const { data: users = [], isLoading } = trpc.user.list.useQuery();
  
  const mockLogin = trpc.auth.mockLogin.useMutation({
    onSuccess: () => {
      toast.success("ログインしました！");
      setLocation("/");
    },
    onError: (error: { message: string }) => {
      toast.error("ログインに失敗しました", { description: error.message });
      setIsLoggingIn(false);
    },
  });
  
  const handleLogin = (userId: number) => {
    setSelectedUser(userId);
    setIsLoggingIn(true);
    mockLogin.mutate({ userId });
  };
  
  // グループ化されたユーザー
  const groupedUsers = users.reduce((acc, user) => {
    const position = user.position || "member";
    if (!acc[position]) acc[position] = [];
    acc[position].push(user);
    return acc;
  }, {} as Record<string, typeof users>);
  
  const positionLabels: Record<string, string> = {
    ceo: "経営者",
    manager: "マネージャー",
    member: "メンバー",
  };
  
  const positionIcons: Record<string, React.ReactNode> = {
    ceo: <Award className="h-4 w-4" />,
    manager: <Target className="h-4 w-4" />,
    member: <Users className="h-4 w-4" />,
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-primary/10 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <img 
              src="/logo-full-light-transparent.png" 
              alt="TASSEI" 
              className="h-16 dark:hidden"
            />
            <img 
              src="/logo-full-dark-transparent.png" 
              alt="TASSEI" 
              className="h-16 hidden dark:block"
            />
          </div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-chart-3 bg-clip-text text-transparent">
            ようこそ TASSEI へ
          </h1>
          <p className="text-muted-foreground mt-2">
            デモ環境では、以下のユーザーでログインできます
          </p>
        </div>

        {/* Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Card className="bg-gradient-to-br from-yellow-500/10 to-orange-500/10 border-yellow-500/20">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Zap className="h-4 w-4 text-yellow-500" />
                アクション記録
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">
                日々の行動を記録し、目標達成への貢献を可視化
              </p>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border-blue-500/20">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Target className="h-4 w-4 text-blue-500" />
                目標管理
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">
                チームと個人の目標を設定し、進捗を追跡
              </p>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-pink-500/10 to-rose-500/10 border-pink-500/20">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Award className="h-4 w-4 text-pink-500" />
                称賛・フィードバック
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">
                仲間の行動を称賛し、チームの士気を高める
              </p>
            </CardContent>
          </Card>
        </div>

        {/* User Selection */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <LogIn className="h-5 w-5" />
              ユーザーを選択してログイン
            </CardTitle>
            <CardDescription>
              デモ用アカウントを選択してください。実際の環境ではOAuth認証を使用します。
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : (
              <div className="space-y-6">
                {["ceo", "manager", "member"].map((position) => {
                  const positionUsers = groupedUsers[position] || [];
                  if (positionUsers.length === 0) return null;
                  
                  return (
                    <div key={position}>
                      <div className="flex items-center gap-2 mb-3">
                        {positionIcons[position]}
                        <h3 className="font-semibold text-sm">
                          {positionLabels[position]}
                        </h3>
                        <span className="text-xs text-muted-foreground">
                          ({positionUsers.length}人)
                        </span>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                        {positionUsers.slice(0, 8).map((user) => (
                          <Button
                            key={user.id}
                            variant={selectedUser === user.id ? "default" : "outline"}
                            className="h-auto py-3 px-4 flex flex-col items-start gap-1"
                            onClick={() => handleLogin(user.id)}
                            disabled={isLoggingIn}
                          >
                            {isLoggingIn && selectedUser === user.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <>
                                <span className="font-medium truncate w-full text-left">
                                  {user.name || user.displayName || `User ${user.id}`}
                                </span>
                                <span className="text-[10px] text-muted-foreground truncate w-full text-left">
                                  {user.email || `user${user.id}@example.com`}
                                </span>
                              </>
                            )}
                          </Button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
        
        {/* Footer */}
        <p className="text-center text-xs text-muted-foreground mt-6">
          © 2026 TASSEI - Polycle Inc. All rights reserved.
        </p>
      </div>
    </div>
  );
}
