import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Loader2, UserPlus, Users, Target, Zap, Award } from "lucide-react";

export default function SignupPage() {
  const [, setLocation] = useLocation();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [showDemoUsers, setShowDemoUsers] = useState(false);
  const [selectedUser, setSelectedUser] = useState<number | null>(null);
  
  const { data: users = [], isLoading } = trpc.user.list.useQuery();
  
  const mockLogin = trpc.auth.mockLogin.useMutation({
    onSuccess: () => {
      toast.success("ログインしました！");
      setLocation("/");
    },
    onError: (error: { message: string }) => {
      toast.error("ログインに失敗しました", { description: error.message });
      setIsRegistering(false);
    },
  });
  
  const handleSignup = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name.trim() || !email.trim() || !password.trim()) {
      toast.error("すべての項目を入力してください");
      return;
    }
    
    if (password !== confirmPassword) {
      toast.error("パスワードが一致しません");
      return;
    }
    
    // デモ環境: 新規登録は模擬的に成功させ、デモユーザーで続行
    toast.info("デモ環境のため、既存のユーザーでログインしてください", {
      description: "下のデモユーザーリストから選択できます",
    });
    setShowDemoUsers(true);
  };
  
  const handleDemoLogin = (userId: number) => {
    setSelectedUser(userId);
    setIsRegistering(true);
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
            目標と行動をつなぐチームマネジメントツール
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

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Signup Form */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserPlus className="h-5 w-5" />
                新規アカウント作成
              </CardTitle>
              <CardDescription>
                TASSEIを始めるためにアカウントを作成してください
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSignup} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">お名前</Label>
                  <Input
                    id="name"
                    type="text"
                    placeholder="山田 太郎"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    disabled={isRegistering}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="email">メールアドレス</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="your@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={isRegistering}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="password">パスワード</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isRegistering}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">パスワード（確認）</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={isRegistering}
                  />
                </div>
                
                <Button 
                  type="submit" 
                  className="w-full" 
                  disabled={isRegistering}
                >
                  {isRegistering ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      登録中...
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-4 w-4 mr-2" />
                      アカウントを作成
                    </>
                  )}
                </Button>
              </form>
              
              <div className="mt-6 text-center text-sm text-muted-foreground">
                すでにアカウントをお持ちの方は
                <Button 
                  variant="link" 
                  className="px-1"
                  onClick={() => setLocation("/login")}
                >
                  ログイン
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Demo Users */}
          <Card className={showDemoUsers ? "ring-2 ring-primary" : ""}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                デモユーザーでログイン
              </CardTitle>
              <CardDescription>
                デモ環境では、以下の既存ユーザーでログインできます
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              ) : (
                <div className="space-y-4 max-h-[400px] overflow-y-auto">
                  {["ceo", "manager", "member"].map((position) => {
                    const positionUsers = groupedUsers[position] || [];
                    if (positionUsers.length === 0) return null;
                    
                    return (
                      <div key={position}>
                        <div className="flex items-center gap-2 mb-2">
                          {positionIcons[position]}
                          <h3 className="font-semibold text-sm">
                            {positionLabels[position]}
                          </h3>
                          <span className="text-xs text-muted-foreground">
                            ({positionUsers.length}人)
                          </span>
                        </div>
                        <div className="grid grid-cols-1 gap-2">
                          {positionUsers.slice(0, 4).map((user) => (
                            <Button
                              key={user.id}
                              variant={selectedUser === user.id ? "default" : "outline"}
                              className="h-auto py-2 px-3 flex items-center justify-between"
                              onClick={() => handleDemoLogin(user.id)}
                              disabled={isRegistering}
                            >
                              {isRegistering && selectedUser === user.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <>
                                  <span className="font-medium truncate">
                                    {user.name || user.displayName || `User ${user.id}`}
                                  </span>
                                  <span className="text-[10px] text-muted-foreground">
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
        </div>
        
        {/* Footer */}
        <p className="text-center text-xs text-muted-foreground mt-6">
          © 2026 TASSEI - Polycle Inc. All rights reserved.
        </p>
      </div>
    </div>
  );
}
