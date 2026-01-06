import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  User,
  Building2,
  Briefcase,
  FileText,
  Save,
  Loader2,
  Camera,
  Crown,
  Shield,
  Users,
  Mail,
  Calendar,
  Trophy,
  Zap,
  Award,
  Bell,
  Clock,
  Plus,
  Trash2,
  Upload
} from "lucide-react";
import { toast } from "sonner";
import { useState, useEffect, useRef } from "react";
import ImageCropper from "@/components/ImageCropper";
import { format } from "date-fns";
import { ja } from "date-fns/locale";

// Day of week labels
const DAYS_OF_WEEK = [
  { value: '0', label: '日' },
  { value: '1', label: '月' },
  { value: '2', label: '火' },
  { value: '3', label: '水' },
  { value: '4', label: '木' },
  { value: '5', label: '金' },
  { value: '6', label: '土' },
];

// Reminder Settings Component
function ReminderSettings() {
  const utils = trpc.useUtils();
  const { data: reminders, isLoading } = trpc.reminder.list.useQuery();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newReminder, setNewReminder] = useState({
    type: 'daily' as 'daily' | 'weekly' | 'custom',
    reminderTime: '09:00',
    daysOfWeek: '1,2,3,4,5', // Weekdays by default
    customMessage: '',
  });

  const createReminder = trpc.reminder.create.useMutation({
    onSuccess: () => {
      utils.reminder.list.invalidate();
      setDialogOpen(false);
      setNewReminder({
        type: 'daily',
        reminderTime: '09:00',
        daysOfWeek: '1,2,3,4,5',
        customMessage: '',
      });
      toast.success('✅ リマインダーを作成しました');
    },
    onError: (error) => {
      toast.error('作成に失敗しました', { description: error.message });
    },
  });

  const toggleReminder = trpc.reminder.toggle.useMutation({
    onSuccess: (data) => {
      utils.reminder.list.invalidate();
      toast.success(data.isActive === 'yes' ? 'リマインダーを有効にしました' : 'リマインダーを無効にしました');
    },
    onError: (error) => {
      toast.error('変更に失敗しました', { description: error.message });
    },
  });

  const deleteReminder = trpc.reminder.delete.useMutation({
    onSuccess: () => {
      utils.reminder.list.invalidate();
      toast.success('リマインダーを削除しました');
    },
    onError: (error) => {
      toast.error('削除に失敗しました', { description: error.message });
    },
  });

  const handleDayToggle = (day: string) => {
    const days = newReminder.daysOfWeek.split(',').filter(d => d);
    if (days.includes(day)) {
      setNewReminder({ ...newReminder, daysOfWeek: days.filter(d => d !== day).join(',') });
    } else {
      setNewReminder({ ...newReminder, daysOfWeek: [...days, day].sort().join(',') });
    }
  };

  const formatDaysOfWeek = (daysStr: string | null) => {
    if (!daysStr) return '毎日';
    const days = daysStr.split(',');
    if (days.length === 7) return '毎日';
    if (days.length === 5 && days.join(',') === '1,2,3,4,5') return '平日';
    return days.map(d => DAYS_OF_WEEK.find(dw => dw.value === d)?.label || d).join(', ');
  };

  const handleCreate = () => {
    createReminder.mutate({
      type: newReminder.type,
      reminderTime: newReminder.reminderTime,
      daysOfWeek: newReminder.type === 'daily' ? undefined : newReminder.daysOfWeek,
      customMessage: newReminder.customMessage || undefined,
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-primary" />
          アクションリマインダー
        </CardTitle>
        <CardDescription>
          定期的にアクション記録のリマインダーを受け取れます
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-16 w-full rounded-xl" />
            <Skeleton className="h-16 w-full rounded-xl" />
          </div>
        ) : (
          <>
            {/* Existing Reminders */}
            {reminders && reminders.length > 0 ? (
              <div className="space-y-3">
                {reminders.map((reminder) => (
                  <div
                    key={reminder.id}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      reminder.isActive === 'yes'
                        ? 'border-primary/30 bg-primary/5'
                        : 'border-muted bg-muted/30 opacity-60'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                          <Clock className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <div className="font-medium flex items-center gap-2">
                            {reminder.reminderTime}
                            <Badge variant="outline" className="text-xs">
                              {reminder.type === 'daily' ? '毎日' : reminder.type === 'weekly' ? '週次' : 'カスタム'}
                            </Badge>
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {formatDaysOfWeek(reminder.daysOfWeek)}
                          </div>
                          {reminder.customMessage && (
                            <div className="text-xs text-muted-foreground mt-1 italic">
                              "{reminder.customMessage}"
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={reminder.isActive === 'yes'}
                          onCheckedChange={() => toggleReminder.mutate({ reminderId: reminder.id })}
                          disabled={toggleReminder.isPending}
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => deleteReminder.mutate({ reminderId: reminder.id })}
                          disabled={deleteReminder.isPending}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Bell className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p>リマインダーが設定されていません</p>
                <p className="text-sm">定期的なリマインダーでアクション記録を習慣化しましょう</p>
              </div>
            )}

            {/* Add Reminder Button */}
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="w-full rounded-xl">
                  <Plus className="h-4 w-4 mr-2" />
                  リマインダーを追加
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>新しいリマインダー</DialogTitle>
                  <DialogDescription>
                    アクション記録のリマインダーを設定します
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  {/* Type Selection */}
                  <div className="space-y-2">
                    <Label>タイプ</Label>
                    <Select
                      value={newReminder.type}
                      onValueChange={(v) => setNewReminder({ ...newReminder, type: v as 'daily' | 'weekly' | 'custom' })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="daily">毎日</SelectItem>
                        <SelectItem value="weekly">週次（曜日指定）</SelectItem>
                        <SelectItem value="custom">カスタム</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Time Selection */}
                  <div className="space-y-2">
                    <Label>時刻</Label>
                    <Input
                      type="time"
                      value={newReminder.reminderTime}
                      onChange={(e) => setNewReminder({ ...newReminder, reminderTime: e.target.value })}
                    />
                  </div>

                  {/* Day Selection (for weekly/custom) */}
                  {newReminder.type !== 'daily' && (
                    <div className="space-y-2">
                      <Label>曜日</Label>
                      <div className="flex flex-wrap gap-2">
                        {DAYS_OF_WEEK.map((day) => {
                          const isSelected = newReminder.daysOfWeek.split(',').includes(day.value);
                          return (
                            <Button
                              key={day.value}
                              type="button"
                              variant={isSelected ? 'default' : 'outline'}
                              size="sm"
                              className="w-10 h-10 rounded-full"
                              onClick={() => handleDayToggle(day.value)}
                            >
                              {day.label}
                            </Button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Custom Message */}
                  <div className="space-y-2">
                    <Label>カスタムメッセージ（任意）</Label>
                    <Textarea
                      placeholder="例: 今日のアクションを記録しましょう！"
                      value={newReminder.customMessage}
                      onChange={(e) => setNewReminder({ ...newReminder, customMessage: e.target.value })}
                      rows={2}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setDialogOpen(false)}>
                    キャンセル
                  </Button>
                  <Button
                    onClick={handleCreate}
                    disabled={createReminder.isPending}
                    className="bg-gradient-to-r from-primary to-chart-3"
                  >
                    {createReminder.isPending ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Plus className="h-4 w-4 mr-2" />
                    )}
                    作成
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default function SettingsPage() {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  
  const { data: profile, isLoading: profileLoading } = trpc.user.profile.useQuery();
  const { data: stats } = trpc.user.stats.useQuery();
  
  const [formData, setFormData] = useState({
    displayName: "",
    avatarUrl: "",
    department: "",
    jobTitle: "",
    bio: "",
  });
  
  // Initialize form data when profile loads
  useEffect(() => {
    if (profile) {
      setFormData({
        displayName: profile.displayName || "",
        avatarUrl: profile.avatarUrl || "",
        department: profile.department || "",
        jobTitle: profile.jobTitle || "",
        bio: profile.bio || "",
      });
    }
  }, [profile]);
  
  const updateProfile = trpc.user.updateProfile.useMutation({
    onSuccess: () => {
      utils.user.profile.invalidate();
      utils.auth.me.invalidate();
      toast.success("✅ プロフィールを更新しました");
    },
    onError: (error) => {
      toast.error("更新に失敗しました", { description: error.message });
    },
  });

  const uploadAvatar = trpc.user.uploadAvatar.useMutation({
    onSuccess: (data) => {
      setFormData({ ...formData, avatarUrl: data.url });
      utils.user.profile.invalidate();
      utils.auth.me.invalidate();
      toast.success("✅ プロフィール画像をアップロードしました");
    },
    onError: (error) => {
      toast.error("アップロードに失敗しました", { description: error.message });
    },
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [cropperOpen, setCropperOpen] = useState(false);
  const [selectedImageSrc, setSelectedImageSrc] = useState<string>("");
  const [selectedMimeType, setSelectedMimeType] = useState<string>("image/png");

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('画像ファイルを選択してください');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('ファイルサイズは5MB以下にしてください');
      return;
    }

    // Convert to base64 and open cropper
    const reader = new FileReader();
    reader.onload = () => {
      setSelectedImageSrc(reader.result as string);
      setSelectedMimeType(file.type);
      setCropperOpen(true);
    };
    reader.readAsDataURL(file);
    
    // Reset input so same file can be selected again
    e.target.value = '';
  };

  const handleCropComplete = (croppedBase64: string) => {
    uploadAvatar.mutate({
      base64Data: croppedBase64,
      mimeType: "image/png",
    });
  };
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile.mutate({
      displayName: formData.displayName || undefined,
      avatarUrl: formData.avatarUrl || null,
      department: formData.department || undefined,
      jobTitle: formData.jobTitle || undefined,
      bio: formData.bio || undefined,
    });
  };
  
  const getPositionLabel = (position: string | null | undefined) => {
    switch (position) {
      case "ceo": return { label: "CEO", icon: Crown, color: "bg-amber-100 text-amber-700" };
      case "manager": return { label: "マネージャー", icon: Shield, color: "bg-blue-100 text-blue-700" };
      default: return { label: "メンバー", icon: Users, color: "bg-gray-100 text-gray-700" };
    }
  };
  
  if (!user) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">ログインしてください</p>
        </div>
      </DashboardLayout>
    );
  }
  
  if (profileLoading) {
    return (
      <DashboardLayout>
        <div className="max-w-4xl mx-auto space-y-6">
          <Skeleton className="h-12 w-48" />
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-96 w-full rounded-xl" />
        </div>
      </DashboardLayout>
    );
  }
  
  const positionInfo = getPositionLabel(profile?.position);
  const PositionIcon = positionInfo.icon;
  
  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <User className="h-6 w-6 text-primary" />
            アカウント設定
          </h1>
          <p className="text-muted-foreground mt-1">
            プロフィール情報を編集して、チームメンバーに自己紹介しましょう
          </p>
        </div>
        
        {/* Profile Overview Card */}
        <Card className="border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-chart-3/5">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
              {/* Avatar */}
              <div className="relative group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                <Avatar className="h-24 w-24 border-4 border-white shadow-lg transition-opacity group-hover:opacity-80">
                  <AvatarImage src={formData.avatarUrl || profile?.avatarUrl || undefined} />
                  <AvatarFallback className="text-2xl bg-gradient-to-br from-primary to-chart-3 text-white">
                    {(formData.displayName || profile?.name || "U").charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                  {uploadAvatar.isPending ? (
                    <Loader2 className="h-6 w-6 text-white animate-spin" />
                  ) : (
                    <Upload className="h-6 w-6 text-white" />
                  )}
                </div>
                <div className="absolute -bottom-1 -right-1 h-8 w-8 rounded-full bg-primary flex items-center justify-center shadow-md">
                  <Camera className="h-4 w-4 text-white" />
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </div>
              
              {/* User Info */}
              <div className="flex-1">
                <div className="flex items-center flex-wrap gap-2 mb-2">
                  <h2 className="text-xl font-bold">
                    {formData.displayName || profile?.name || "名前未設定"}
                  </h2>
                  <Badge className={`${positionInfo.color} rounded-full`}>
                    <PositionIcon className="h-3 w-3 mr-1" />
                    {positionInfo.label}
                  </Badge>
                  {profile?.role === "admin" && (
                    <Badge className="bg-red-100 text-red-700 rounded-full">
                      管理者
                    </Badge>
                  )}
                </div>
                
                <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                  {formData.department && (
                    <span className="flex items-center gap-1">
                      <Building2 className="h-4 w-4" />
                      {formData.department}
                    </span>
                  )}
                  {formData.jobTitle && (
                    <span className="flex items-center gap-1">
                      <Briefcase className="h-4 w-4" />
                      {formData.jobTitle}
                    </span>
                  )}
                  {profile?.team && (
                    <span className="flex items-center gap-1">
                      <Users className="h-4 w-4" />
                      {profile.team.name}
                    </span>
                  )}
                </div>
                
                {formData.bio && (
                  <p className="mt-3 text-sm text-muted-foreground">
                    {formData.bio}
                  </p>
                )}
              </div>
              
              {/* Stats */}
              <div className="flex gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary">{stats?.totalActions || 0}</div>
                  <div className="text-xs text-muted-foreground">アクション</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-chart-3">{stats?.totalPoints || 0}</div>
                  <div className="text-xs text-muted-foreground">ポイント</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
        
        {/* Edit Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              プロフィール編集
            </CardTitle>
            <CardDescription>
              表示名や所属情報を設定して、チームメンバーにあなたを紹介しましょう
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Display Name */}
              <div className="space-y-2">
                <Label htmlFor="displayName" className="flex items-center gap-2">
                  <User className="h-4 w-4 text-muted-foreground" />
                  表示名（実名）
                </Label>
                <Input
                  id="displayName"
                  placeholder="例: 山田 太郎"
                  value={formData.displayName}
                  onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                  className="rounded-xl"
                />
                <p className="text-xs text-muted-foreground">
                  チームメンバーに表示される名前です。実名を推奨します。
                </p>
              </div>
              
              {/* Avatar Upload */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Camera className="h-4 w-4 text-muted-foreground" />
                  プロフィール画像
                </Label>
                <div className="flex gap-2">
                  <Input
                    id="avatarUrl"
                    type="url"
                    placeholder="https://example.com/avatar.jpg または画像をアップロード"
                    value={formData.avatarUrl}
                    onChange={(e) => setFormData({ ...formData, avatarUrl: e.target.value })}
                    className="rounded-xl flex-1"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadAvatar.isPending}
                    className="rounded-xl"
                  >
                    {uploadAvatar.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                    <span className="ml-2 hidden sm:inline">アップロード</span>
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  上のアバターをクリックするか、アップロードボタンで画像を選択できます。URLを直接入力することも可能です。
                </p>
              </div>
              
              <Separator />
              
              {/* Department */}
              <div className="space-y-2">
                <Label htmlFor="department" className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-muted-foreground" />
                  部署名
                </Label>
                <Input
                  id="department"
                  placeholder="例: 営業部、開発部、マーケティング部"
                  value={formData.department}
                  onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  className="rounded-xl"
                />
              </div>
              
              {/* Job Title */}
              <div className="space-y-2">
                <Label htmlFor="jobTitle" className="flex items-center gap-2">
                  <Briefcase className="h-4 w-4 text-muted-foreground" />
                  役職名
                </Label>
                <Input
                  id="jobTitle"
                  placeholder="例: シニアエンジニア、営業マネージャー、デザイナー"
                  value={formData.jobTitle}
                  onChange={(e) => setFormData({ ...formData, jobTitle: e.target.value })}
                  className="rounded-xl"
                />
              </div>
              
              <Separator />
              
              {/* Bio */}
              <div className="space-y-2">
                <Label htmlFor="bio" className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  自己紹介
                </Label>
                <Textarea
                  id="bio"
                  placeholder="例: 入社3年目のエンジニアです。バックエンド開発を担当しています。趣味は読書とランニングです。"
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                  className="rounded-xl min-h-[100px]"
                  maxLength={1000}
                />
                <p className="text-xs text-muted-foreground text-right">
                  {formData.bio.length}/1000文字
                </p>
              </div>
              
              {/* Submit Button */}
              <div className="flex justify-end">
                <Button
                  type="submit"
                  disabled={updateProfile.isPending}
                  className="rounded-xl bg-gradient-to-r from-primary to-chart-3 hover:opacity-90"
                >
                  {updateProfile.isPending ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4 mr-2" />
                  )}
                  保存する
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
        
        {/* Account Info Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-primary" />
              アカウント情報
            </CardTitle>
            <CardDescription>
              システムに登録されている基本情報です（変更不可）
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-muted/50">
                <div className="text-xs text-muted-foreground mb-1">ユーザーID</div>
                <div className="font-mono text-sm">{profile?.id}</div>
              </div>
              <div className="p-4 rounded-xl bg-muted/50">
                <div className="text-xs text-muted-foreground mb-1">OAuth名</div>
                <div className="text-sm">{profile?.name || "未設定"}</div>
              </div>
              <div className="p-4 rounded-xl bg-muted/50">
                <div className="text-xs text-muted-foreground mb-1">役職レベル</div>
                <div className="text-sm flex items-center gap-2">
                  <Badge className={`${positionInfo.color} rounded-full`}>
                    <PositionIcon className="h-3 w-3 mr-1" />
                    {positionInfo.label}
                  </Badge>
                </div>
              </div>
              <div className="p-4 rounded-xl bg-muted/50">
                <div className="text-xs text-muted-foreground mb-1">所属チーム</div>
                <div className="text-sm">{profile?.team?.name || "未所属"}</div>
              </div>
              {profile?.createdAt && (
                <div className="p-4 rounded-xl bg-muted/50">
                  <div className="text-xs text-muted-foreground mb-1">登録日</div>
                  <div className="text-sm flex items-center gap-1">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    {format(new Date(profile.createdAt), "yyyy年M月d日", { locale: ja })}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
        
        {/* Action Reminder Card */}
        <ReminderSettings />
        
        {/* Stats Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-primary" />
              活動統計
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 text-center">
                <Zap className="h-6 w-6 mx-auto mb-2 text-primary" />
                <div className="text-2xl font-bold">{stats?.totalActions || 0}</div>
                <div className="text-xs text-muted-foreground">総アクション数</div>
              </div>
              <div className="p-4 rounded-xl bg-gradient-to-br from-chart-3/10 to-chart-3/5 text-center">
                <Trophy className="h-6 w-6 mx-auto mb-2 text-chart-3" />
                <div className="text-2xl font-bold">{stats?.totalPoints || 0}</div>
                <div className="text-xs text-muted-foreground">総ポイント</div>
              </div>
              <div className="p-4 rounded-xl bg-gradient-to-br from-amber-100 to-amber-50 text-center">
                <Award className="h-6 w-6 mx-auto mb-2 text-amber-600" />
                <div className="text-2xl font-bold">{stats?.feedbacksReceived || 0}</div>
                <div className="text-xs text-muted-foreground">受けた称賛</div>
              </div>
              <div className="p-4 rounded-xl bg-gradient-to-br from-pink-100 to-pink-50 text-center">
                <Award className="h-6 w-6 mx-auto mb-2 text-pink-600" />
                <div className="text-2xl font-bold">{stats?.feedbacksSent || 0}</div>
                <div className="text-xs text-muted-foreground">送った称賛</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Image Cropper Dialog */}
      <ImageCropper
        open={cropperOpen}
        onClose={() => setCropperOpen(false)}
        imageSrc={selectedImageSrc}
        onCropComplete={handleCropComplete}
        aspectRatio={1}
        circularCrop={true}
      />
    </DashboardLayout>
  );
}
