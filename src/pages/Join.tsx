import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  Ticket, 
  Check, 
  X,
  Loader2,
  Users,
  ArrowRight
} from "lucide-react";
import { toast } from "sonner";
import { useLocation, useSearch } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";

export default function JoinPage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  const search = useSearch();
  const params = new URLSearchParams(search);
  const tokenFromUrl = params.get("token");
  
  const [inviteCode, setInviteCode] = useState("");
  const [isValidating, setIsValidating] = useState(false);

  // Validate invitation code
  const { data: codeValidation, refetch: validateCode } = trpc.invitation.codes.validate.useQuery(
    { code: inviteCode },
    { enabled: false }
  );

  // Validate email token
  const { data: tokenValidation } = trpc.invitation.email.validateToken.useQuery(
    { token: tokenFromUrl || "" },
    { enabled: !!tokenFromUrl }
  );

  const useInvitationCode = trpc.invitation.codes.use.useMutation({
    onSuccess: () => {
      toast.success("🎉 チームに参加しました！", {
        description: "ダッシュボードに移動します",
      });
      setTimeout(() => setLocation("/"), 1500);
    },
    onError: (error) => {
      toast.error("参加に失敗しました", {
        description: error.message,
      });
    },
  });

  const acceptEmailInvitation = trpc.invitation.email.accept.useMutation({
    onSuccess: () => {
      toast.success("🎉 招待を承認しました！", {
        description: "ダッシュボードに移動します",
      });
      setTimeout(() => setLocation("/"), 1500);
    },
    onError: (error) => {
      toast.error("承認に失敗しました", {
        description: error.message,
      });
    },
  });

  const handleValidateCode = async () => {
    if (!inviteCode.trim()) {
      toast.error("招待コードを入力してください");
      return;
    }
    setIsValidating(true);
    await validateCode();
    setIsValidating(false);
  };

  const handleJoinWithCode = () => {
    if (!inviteCode.trim()) return;
    useInvitationCode.mutate({ code: inviteCode });
  };

  const handleAcceptEmailInvitation = () => {
    if (!tokenFromUrl) return;
    acceptEmailInvitation.mutate({ token: tokenFromUrl });
  };

  // Show loading while checking auth
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-background to-chart-3/5">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // If there's a token from URL and user is authenticated, show email invitation flow
  if (tokenFromUrl && isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-background to-chart-3/5 p-4">
        <Card className="w-full max-w-md rounded-2xl shadow-xl">
          <CardHeader className="text-center">
            <div className="text-6xl mb-4">📧</div>
            <CardTitle className="text-2xl">メール招待</CardTitle>
            <CardDescription>
              招待リンクからの参加
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {tokenValidation?.valid ? (
              <>
                <div className="p-4 rounded-xl bg-green-50 border border-green-200">
                  <div className="flex items-center gap-2 text-green-700">
                    <Check className="h-5 w-5" />
                    <span className="font-medium">有効な招待です</span>
                  </div>
                  {tokenValidation.teamName && (
                    <div className="flex items-center gap-2 mt-2 text-sm text-green-600">
                      <Users className="h-4 w-4" />
                      <span>チーム: {tokenValidation.teamName}</span>
                    </div>
                  )}
                </div>
                <Button 
                  onClick={handleAcceptEmailInvitation}
                  disabled={acceptEmailInvitation.isPending}
                  className="w-full rounded-xl bg-gradient-to-r from-primary to-chart-3 hover:opacity-90"
                >
                  {acceptEmailInvitation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <ArrowRight className="h-4 w-4 mr-2" />
                  )}
                  参加する
                </Button>
              </>
            ) : (
              <div className="p-4 rounded-xl bg-red-50 border border-red-200">
                <div className="flex items-center gap-2 text-red-700">
                  <X className="h-5 w-5" />
                  <span className="font-medium">{tokenValidation?.reason || "無効な招待です"}</span>
                </div>
              </div>
            )}
            <Button 
              variant="outline"
              onClick={() => setLocation("/")}
              className="w-full rounded-xl"
            >
              ダッシュボードに戻る
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // If not authenticated, show login prompt
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-background to-chart-3/5 p-4">
        <Card className="w-full max-w-md rounded-2xl shadow-xl">
          <CardHeader className="text-center">
            <div className="text-6xl mb-4">🎫</div>
            <CardTitle className="text-2xl">TASSEIに参加</CardTitle>
            <CardDescription>
              ログインして招待を受け入れましょう
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button 
              onClick={() => window.location.href = getLoginUrl()}
              className="w-full rounded-xl bg-gradient-to-r from-primary to-chart-3 hover:opacity-90"
            >
              ログインして続ける
            </Button>
            {tokenFromUrl && (
              <p className="text-sm text-muted-foreground text-center">
                ログイン後、自動的に招待が処理されます
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  // Default: Show invitation code input
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-background to-chart-3/5 p-4">
      <Card className="w-full max-w-md rounded-2xl shadow-xl">
        <CardHeader className="text-center">
          <div className="text-6xl mb-4">🎫</div>
          <CardTitle className="text-2xl">招待コードで参加</CardTitle>
          <CardDescription>
            招待コードを入力してチームに参加しましょう
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex gap-2">
              <Input
                placeholder="招待コードを入力"
                value={inviteCode}
                onChange={(e) => {
                  setInviteCode(e.target.value.toUpperCase());
                }}
                className="rounded-xl font-mono text-center text-lg tracking-wider"
                maxLength={8}
              />
              <Button 
                variant="outline"
                onClick={handleValidateCode}
                disabled={isValidating || !inviteCode.trim()}
                className="rounded-xl"
              >
                {isValidating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "確認"
                )}
              </Button>
            </div>
          </div>

          {codeValidation && (
            <div className={`p-4 rounded-xl ${codeValidation.valid ? "bg-green-50 border border-green-200" : "bg-red-50 border border-red-200"}`}>
              {codeValidation.valid ? (
                <>
                  <div className="flex items-center gap-2 text-green-700">
                    <Check className="h-5 w-5" />
                    <span className="font-medium">有効な招待コードです</span>
                  </div>
                  {codeValidation.teamName && (
                    <div className="flex items-center gap-2 mt-2 text-sm text-green-600">
                      <Users className="h-4 w-4" />
                      <span>チーム: {codeValidation.teamName}</span>
                    </div>
                  )}
                </>
              ) : (
                <div className="flex items-center gap-2 text-red-700">
                  <X className="h-5 w-5" />
                  <span className="font-medium">{codeValidation.reason}</span>
                </div>
              )}
            </div>
          )}

          {codeValidation?.valid && (
            <Button 
              onClick={handleJoinWithCode}
              disabled={useInvitationCode.isPending}
              className="w-full rounded-xl bg-gradient-to-r from-primary to-chart-3 hover:opacity-90"
            >
              {useInvitationCode.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <ArrowRight className="h-4 w-4 mr-2" />
              )}
              参加する
            </Button>
          )}

          <div className="pt-4 border-t">
            <Button 
              variant="ghost"
              onClick={() => setLocation("/")}
              className="w-full rounded-xl"
            >
              ダッシュボードに戻る
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
