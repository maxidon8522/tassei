import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Loader2, LogIn, Users } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function LoginPage() {
  const [, setLocation] = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [returnUrl, setReturnUrl] = useState<string | null>(null);
  
  const utils = trpc.useUtils();
  
  // URLからreturnパラメータを取得
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ret = params.get("return");
    if (ret) {
      setReturnUrl(decodeURIComponent(ret));
    }
  }, []);
  
  // デモユーザー一覧を取得（public API）
  const { data: demoUsers = [] } = trpc.auth.demoUsers.useQuery();
  
  const mockLogin = trpc.auth.mockLogin.useMutation({
    onSuccess: () => {
      toast.success("ログインしました！");
      // returnUrlがあればそこにリダイレクト、なければホームへ
      setLocation(returnUrl || "/");
    },
    onError: (error: { message: string }) => {
      toast.error("ログインに失敗しました", { description: error.message });
      setIsLoggingIn(false);
    },
  });
  
  // デモユーザーでログイン
  const handleDemoLogin = (userId: number) => {
    setSelectedUserId(userId);
    setIsLoggingIn(true);
    mockLogin.mutate({ userId });
  };
  
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email.trim()) {
      toast.error("メールアドレスを入力してください");
      return;
    }
    
    setIsSearching(true);
    
    try {
      // メールアドレスで既存ユーザーを検索（public API）
      const existingUser = await utils.user.findByEmail.fetch({ email: email.trim() });
      
      if (!existingUser) {
        toast.error("アカウントが見つかりません", { 
          description: "新規登録はサインアップページから行ってください" 
        });
        setIsSearching(false);
        return;
      }
      
      setIsLoggingIn(true);
      setIsSearching(false);
      mockLogin.mutate({ userId: existingUser.id });
    } catch {
      toast.error("ユーザーの検索に失敗しました");
      setIsSearching(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-primary/10 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <img 
              src="/logo-full-light-transparent.png" 
              alt="TASSEI" 
              className="h-12 dark:hidden"
            />
            <img 
              src="/logo-full-dark-transparent.png" 
              alt="TASSEI" 
              className="h-12 hidden dark:block"
            />
          </div>
          <CardTitle>ログイン</CardTitle>
          <CardDescription>
            アカウントにログインしてください
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">メールアドレス</Label>
              <Input
                id="email"
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoggingIn || isSearching}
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
                disabled={isLoggingIn || isSearching}
              />
            </div>
            
            <Button 
              type="submit" 
              className="w-full" 
              disabled={isLoggingIn || isSearching}
            >
              {isLoggingIn || isSearching ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  {isSearching ? "確認中..." : "ログイン中..."}
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4 mr-2" />
                  ログイン
                </>
              )}
            </Button>
          </form>
          
          {/* デモユーザー選択セクション */}
          <div className="mt-8 pt-6 border-t">
            <div className="flex items-center gap-2 mb-4">
              <Users className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium text-muted-foreground">
                デモ環境なので、既存アカウントを選択できます
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 max-h-[300px] overflow-y-auto">
              {demoUsers.map((user) => (
                <Button
                  key={user.id}
                  variant={selectedUserId === user.id ? "default" : "outline"}
                  size="sm"
                  className="h-auto py-2 px-3 justify-start"
                  onClick={() => handleDemoLogin(user.id)}
                  disabled={isLoggingIn}
                >
                  <Avatar className="h-6 w-6 mr-2">
                    <AvatarImage src={user.avatarUrl || undefined} />
                    <AvatarFallback className="text-xs">
                      {(user.displayName || user.name || "?").charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="text-left truncate">
                    <div className="text-xs font-medium truncate">
                      {user.displayName || user.name || "ユーザー"}
                    </div>
                    <div className="text-[10px] text-muted-foreground truncate">
                      {user.position || "メンバー"}
                    </div>
                  </div>
                  {selectedUserId === user.id && isLoggingIn && (
                    <Loader2 className="h-3 w-3 ml-auto animate-spin" />
                  )}
                </Button>
              ))}
            </div>
          </div>
          
          <div className="mt-6 text-center text-sm text-muted-foreground">
            アカウントをお持ちでない方は
            <Button 
              variant="link" 
              className="px-1"
              onClick={() => setLocation("/signup")}
            >
              サインアップ
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
