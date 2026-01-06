import DashboardLayout from "@/components/DashboardLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Bell, MessageSquare, Clock, AtSign, ClipboardList, Calendar, Award, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { useState, useEffect } from "react";

export default function NotificationSettings() {
  const { data: settings, isLoading } = trpc.notification.getSettings.useQuery();
  const { data: pushSubscriptions } = trpc.notification.getPushSubscriptions.useQuery();
  const { data: vapidKeyData } = trpc.notification.getVapidPublicKey.useQuery();
  const updateSettings = trpc.notification.updateSettings.useMutation();
  const registerPush = trpc.notification.registerPush.useMutation();
  const unregisterPush = trpc.notification.unregisterPush.useMutation();
  const utils = trpc.useUtils();
  
  const [isPushSupported, setIsPushSupported] = useState(false);
  const [isPushEnabled, setIsPushEnabled] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);

  useEffect(() => {
    // Check if push notifications are supported
    if ('serviceWorker' in navigator && 'PushManager' in window) {
      setIsPushSupported(true);
      // Check current permission status
      if (Notification.permission === 'granted') {
        setIsPushEnabled(pushSubscriptions && pushSubscriptions.length > 0 || false);
      }
    }
  }, [pushSubscriptions]);

  const handleToggle = async (key: string, value: boolean) => {
    try {
      await updateSettings.mutateAsync({ [key]: value ? "yes" : "no" });
      utils.notification.getSettings.invalidate();
      toast.success("通知設定を更新しました");
    } catch (error) {
      toast.error("設定の更新に失敗しました");
    }
  };

  const handlePushToggle = async (enabled: boolean) => {
    if (!isPushSupported) {
      toast.error("このブラウザはプッシュ通知に対応していません");
      return;
    }

    setIsRegistering(true);
    try {
      if (enabled) {
        // Request permission
        const permission = await Notification.requestPermission();
        if (permission !== 'granted') {
          toast.error("通知の許可が必要です");
          setIsRegistering(false);
          return;
        }

        // Register service worker if not already registered
        const registration = await navigator.serviceWorker.register('/sw.js');
        await navigator.serviceWorker.ready;

        // Subscribe to push using VAPID public key from server
        const vapidPublicKey = vapidKeyData?.publicKey;
        if (!vapidPublicKey) {
          toast.error("プッシュ通知の設定に失敗しました");
          setIsRegistering(false);
          return;
        }
        const subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: vapidPublicKey,
        });

        const subscriptionJson = subscription.toJSON();
        await registerPush.mutateAsync({
          endpoint: subscription.endpoint,
          p256dh: subscriptionJson.keys?.p256dh || '',
          auth: subscriptionJson.keys?.auth || '',
          deviceInfo: getDeviceInfo(),
          userAgent: navigator.userAgent,
        });

        setIsPushEnabled(true);
        toast.success("プッシュ通知を有効にしました");
      } else {
        // Unsubscribe
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();
        if (subscription) {
          await subscription.unsubscribe();
          await unregisterPush.mutateAsync({ endpoint: subscription.endpoint });
        }
        setIsPushEnabled(false);
        toast.success("プッシュ通知を無効にしました");
      }
      utils.notification.getPushSubscriptions.invalidate();
      utils.notification.getSettings.invalidate();
    } catch (error) {
      console.error("Push notification error:", error);
      toast.error("プッシュ通知の設定に失敗しました");
    } finally {
      setIsRegistering(false);
    }
  };

  const notificationTypes = [
    { key: "approvalNotification", label: "承認通知", description: "アクションの承認・差し戻しの通知", icon: Bell },
    { key: "feedbackNotification", label: "称賛通知", description: "称賛を受け取った時の通知", icon: MessageSquare },
    { key: "deadlineNotification", label: "期限通知", description: "アクションの期限が近づいた時の通知", icon: Clock },
    { key: "mentionNotification", label: "メンション通知", description: "アクションでメンションされた時の通知", icon: AtSign },
    { key: "actionRequestNotification", label: "アクション依頼通知", description: "新しいアクション依頼を受け取った時の通知", icon: ClipboardList },
    { key: "weeklySummaryNotification", label: "週次サマリー通知", description: "週次サマリーが生成された時の通知", icon: Calendar },
    { key: "badgeNotification", label: "バッジ通知", description: "新しいバッジを獲得した時の通知", icon: Award },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">通知設定</h1>
          <p className="text-muted-foreground">
            受け取る通知の種類をカスタマイズできます
          </p>
        </div>

        {/* Push Notification Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Smartphone className="h-5 w-5" />
              プッシュ通知
            </CardTitle>
            <CardDescription>
              PC・タブレット・スマートフォンでプッシュ通知を受け取ります
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!isPushSupported ? (
              <p className="text-sm text-muted-foreground">
                このブラウザはプッシュ通知に対応していません
              </p>
            ) : (
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label>プッシュ通知を有効にする</Label>
                  <p className="text-sm text-muted-foreground">
                    ブラウザを閉じていても通知を受け取れます
                  </p>
                </div>
                <Switch
                  checked={isPushEnabled}
                  onCheckedChange={handlePushToggle}
                  disabled={isRegistering}
                />
              </div>
            )}
            {pushSubscriptions && pushSubscriptions.length > 0 && (
              <div className="mt-4 pt-4 border-t">
                <p className="text-sm font-medium mb-2">登録済みデバイス</p>
                <div className="space-y-2">
                  {pushSubscriptions.map((sub, index) => (
                    <div key={sub.id} className="text-sm text-muted-foreground flex items-center gap-2">
                      <Smartphone className="h-4 w-4" />
                      {sub.deviceInfo || `デバイス ${index + 1}`}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Notification Types Card */}
        <Card>
          <CardHeader>
            <CardTitle>通知の種類</CardTitle>
            <CardDescription>
              各種通知のオン・オフを設定できます
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {isLoading ? (
              Array.from({ length: 7 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-48" />
                  </div>
                  <Skeleton className="h-6 w-11 rounded-full" />
                </div>
              ))
            ) : (
              notificationTypes.map(({ key, label, description, icon: Icon }) => (
                <div key={key} className="flex items-center justify-between">
                  <div className="flex items-start gap-3">
                    <Icon className="h-5 w-5 text-muted-foreground mt-0.5" />
                    <div className="space-y-1">
                      <Label>{label}</Label>
                      <p className="text-sm text-muted-foreground">{description}</p>
                    </div>
                  </div>
                  <Switch
                    checked={settings?.[key as keyof typeof settings] === "yes"}
                    onCheckedChange={(checked) => handleToggle(key, checked)}
                    disabled={updateSettings.isPending}
                  />
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}

// Helper function to get device info
function getDeviceInfo(): string {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua)) return 'iOS';
  if (/Android/.test(ua)) return 'Android';
  if (/Windows/.test(ua)) return 'Windows';
  if (/Mac/.test(ua)) return 'Mac';
  if (/Linux/.test(ua)) return 'Linux';
  return 'Unknown';
}
