import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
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
  Zap, 
  Plus, 
  Target,
  Sparkles,
  Clock,
  HelpCircle,
  Loader2,
  Rocket,
  Trash2,
  Timer,
  Gauge,
  TrendingUp,
  Users,
  Filter,
  Calendar,
  ChevronDown,
  ChevronUp,
  Send,
  Award,
  Crown,
  Shield,
  User,
  Trophy,
  Pencil,
  Download,
  FileText,
  CheckCircle,
  Edit
} from "lucide-react";
import { toast } from "sonner";
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { formatDistanceToNow, format } from "date-fns";
import { ja } from "date-fns/locale";
import ReactionButtons from "@/components/ReactionButtons";

// Duration options in minutes
const DURATION_OPTIONS = [
  { value: 15, label: "15分" },
  { value: 30, label: "30分" },
  { value: 60, label: "1時間" },
  { value: 120, label: "2時間" },
  { value: 240, label: "4時間" },
  { value: 480, label: "8時間" },
];

// Difficulty options
const DIFFICULTY_OPTIONS = [
  { value: "easy", label: "簡単", emoji: "🟢", description: "ルーティン作業" },
  { value: "medium", label: "普通", emoji: "🟡", description: "通常の業務" },
  { value: "hard", label: "難しい", emoji: "🟠", description: "複雑な課題" },
  { value: "critical", label: "重要", emoji: "🔴", description: "重要プロジェクト" },
] as const;

// Impact options
const IMPACT_OPTIONS = [
  { value: "low", label: "低", emoji: "📊", description: "チーム内の改善" },
  { value: "medium", label: "中", emoji: "📈", description: "部署への貢献" },
  { value: "high", label: "高", emoji: "🚀", description: "全社への影響" },
  { value: "critical", label: "重大", emoji: "⭐", description: "経営インパクト" },
] as const;

// Priority options (優先度)
const PRIORITY_OPTIONS = [
  { value: "low", label: "低", emoji: "🟢", description: "時間があるときに" },
  { value: "medium", label: "中", emoji: "🟡", description: "通常の優先度" },
  { value: "high", label: "高", emoji: "🟠", description: "早めに対応" },
  { value: "urgent", label: "緊急", emoji: "🔴", description: "すぐに対応が必要" },
] as const;

// Importance options (重要度)
const IMPORTANCE_OPTIONS = [
  { value: "low", label: "低", emoji: "⭕", description: "影響が小さい" },
  { value: "medium", label: "中", emoji: "△", description: "通常の重要度" },
  { value: "high", label: "高", emoji: "◆", description: "影響が大きい" },
  { value: "critical", label: "最重要", emoji: "⭐", description: "経営に直結" },
] as const;

export default function ActionsPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  const utils = trpc.useUtils();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedAction, setSelectedAction] = useState<number | null>(null);
  const [highlightedActionId, setHighlightedActionId] = useState<number | null>(null);
  const [deleteActionId, setDeleteActionId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState("in-progress");
  
  // Other members filter states
  const [showOtherMembersFilters, setShowOtherMembersFilters] = useState(false);
  const [filterUserId, setFilterUserId] = useState<string>("all");
  const [filterTeamId, setFilterTeamId] = useState<string>("all");
  const [filterStartDate, setFilterStartDate] = useState<string>("");
  const [filterEndDate, setFilterEndDate] = useState<string>("");
  
  // Rejected action edit states
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingAction, setEditingAction] = useState<{
    id: number;
    title: string;
    content: string;
    goalId: number | null;
    durationMinutes: number;
    deadline: string | null;
    rejectionReason: string | null;
  } | null>(null);
  
  // Praise dialog states
  const [praiseDialogOpen, setPraiseDialogOpen] = useState(false);
  const [praiseTargetAction, setPraiseTargetAction] = useState<{
    id: number;
    userId: number;
    userName: string;
    content: string;
  } | null>(null);
  const [praiseContent, setPraiseContent] = useState("");
  
  // 承認者選択ダイアログ
  const [approverSelectOpen, setApproverSelectOpen] = useState(false);
  const [completingActionId, setCompletingActionId] = useState<number | null>(null);
  const [selectedApproverId, setSelectedApproverId] = useState<number | null>(null);
  
  const [newAction, setNewAction] = useState({
    title: "", // 定量的な成果を含む一言要約
    content: "", // 背景、行動内容、関係者、成果などの詳細
    goalId: undefined as number | undefined,
    durationMinutes: 30,
    deadline: "" as string,
    priority: "medium" as "low" | "medium" | "high" | "urgent",
    importance: "medium" as "low" | "medium" | "high" | "critical",
    mentionUserIds: [] as number[],
    collaboratorUserIds: [] as number[],
    actionStatus: "completed" as "in_progress" | "completed", // 実行中 or 完了
    skipApproval: false, // 承認不要（自分のタスクとして管理）
  });

  const { data: actions, isLoading } = trpc.action.list.useQuery({ limit: 100 });
  const { data: rejectedActions, isLoading: rejectedLoading } = trpc.action.rejected.useQuery();
  const { data: approvedActions, isLoading: approvedLoading } = trpc.action.approved.useQuery();
  const { data: pendingActions, isLoading: pendingLoading } = trpc.action.pending.useQuery();
  const { data: inProgressActions, isLoading: inProgressLoading } = trpc.action.inProgress.useQuery();
  const { data: goals } = trpc.goal.list.useQuery();
  const { data: users } = trpc.user.list.useQuery();
  const { data: teams } = trpc.team.list.useQuery();
  
  // Slackからのリンク処理: ?highlight=123 でアクションをハイライト
  useEffect(() => {
    if (authLoading) return;
    
    const params = new URLSearchParams(window.location.search);
    const highlightId = params.get("highlight");
    
    // 未ログインの場合はログインページにリダイレクト（戻りURLを保持）
    if (!user && highlightId) {
      const returnUrl = encodeURIComponent(window.location.pathname + window.location.search);
      setLocation(`/login?return=${returnUrl}`);
      return;
    }
    
    // ハイライト対象のアクションIDを設定
    if (highlightId) {
      const actionId = parseInt(highlightId);
      setHighlightedActionId(actionId);
      setSelectedAction(actionId);
      
      // URLからパラメータを削除（履歴を汚さない）
      window.history.replaceState({}, "", "/actions");
      
      toast.info("アクションを表示しています");
    }
  }, [user, authLoading, setLocation]);
  
  // Collaboration and confirmation data
  const { data: collaborations, isLoading: collaborationsLoading } = trpc.collaborator.myCollaborations.useQuery();
  const { data: pendingMentions, isLoading: pendingMentionsLoading } = trpc.mention.pending.useQuery();
  const { data: allMentions, isLoading: allMentionsLoading } = trpc.mention.list.useQuery();
  
  // Confirm mention mutation
  const confirmMention = trpc.mention.confirm.useMutation({
    onSuccess: () => {
      utils.mention.pending.invalidate();
      utils.mention.list.invalidate();
      toast.success("✅ 確認しました！");
    },
    onError: () => {
      toast.error("確認に失敗しました");
    },
  });
  const { data: selectedActionData } = trpc.action.byId.useQuery(
    { id: selectedAction! },
    { enabled: !!selectedAction }
  );
  
  // Filtered actions for other members
  const { data: filteredActions = [], isLoading: filteredLoading, refetch: refetchFiltered } = trpc.actionFilter.filtered.useQuery({
    userId: filterUserId !== "all" ? parseInt(filterUserId) : undefined,
    teamId: filterTeamId !== "all" ? parseInt(filterTeamId) : undefined,
    startDate: filterStartDate || undefined,
    endDate: filterEndDate || undefined,
    limit: 100,
  });

  const createAction = trpc.action.create.useMutation({
    onSuccess: (data) => {
      utils.action.list.invalidate();
      utils.user.stats.invalidate();
      utils.goal.list.invalidate();
      utils.actionFilter.filtered.invalidate();
      setIsCreateOpen(false);
      setNewAction({ 
        title: "",
        content: "", 
        goalId: undefined, 
        durationMinutes: 30,
        deadline: "",
        priority: "medium",
        importance: "medium",
        mentionUserIds: [],
        collaboratorUserIds: [],
        actionStatus: "completed",
        skipApproval: false,
      });
      toast.success("⚡ アクションを記録しました！", {
        description: `+${data.contributionValue}ポイント獲得 🎉`,
      });
      generateMeaning.mutate({ actionId: data.id });
    },
    onError: () => {
      toast.error("アクションの記録に失敗しました");
    },
  });

  const completeAction = trpc.action.complete.useMutation({
    onSuccess: () => {
      utils.action.inProgress.invalidate();
      utils.action.pending.invalidate();
      utils.action.list.invalidate();
      setApproverSelectOpen(false);
      setCompletingActionId(null);
      setSelectedApproverId(null);
      toast.success("✅ アクションを完了しました", {
        description: "承認待ちに移動しました",
      });
    },
    onError: (error) => {
      toast.error("完了に失敗しました", {
        description: error.message,
      });
    },
  });

  const deleteAction = trpc.action.delete.useMutation({
    onSuccess: () => {
      utils.action.list.invalidate();
      utils.user.stats.invalidate();
      utils.goal.list.invalidate();
      utils.actionFilter.filtered.invalidate();
      setDeleteActionId(null);
      setSelectedAction(null);
      toast.success("🗑️ アクションを削除しました", {
        description: "統計も更新されました",
      });
    },
    onError: (error) => {
      toast.error("削除に失敗しました", {
        description: error.message,
      });
    },
  });

  const generateMeaning = trpc.action.generateMeaning.useMutation({
    onSuccess: () => {
      utils.action.list.invalidate();
      utils.actionFilter.filtered.invalidate();
      if (selectedAction) {
        utils.action.byId.invalidate({ id: selectedAction });
      }
    },
  });

  const generateWhyImportant = trpc.action.generateWhyImportant.useMutation({
    onSuccess: () => {
      utils.action.list.invalidate();
      utils.actionFilter.filtered.invalidate();
      if (selectedAction) {
        utils.action.byId.invalidate({ id: selectedAction });
      }
      toast.success("✨ 説明を生成しました");
    },
  });
  
  const generatePraise = trpc.feedback.generatePraise.useMutation({
    onSuccess: (data) => {
      setPraiseContent(data.praise);
      toast.success("✨ 称賛文を生成しました");
    },
    onError: () => {
      toast.error("称賛文の生成に失敗しました");
    },
  });
  
  const sendPraise = trpc.feedback.create.useMutation({
    onSuccess: () => {
      toast.success("💖 称賛を送信しました！");
      setPraiseDialogOpen(false);
      setPraiseContent("");
      setPraiseTargetAction(null);
    },
    onError: () => {
      toast.error("称賛の送信に失敗しました");
    },
  });
  
  const evaluateImpact = trpc.action.evaluateImpact.useMutation({
    onSuccess: (data) => {
      utils.actionFilter.filtered.invalidate();
      toast.success(`AIインパクトスコア: ${data.score}/10`);
    },
    onError: () => {
      toast.error("評価に失敗しました");
    },
  });
  
  // Edit rejected action mutation
  const editAction = trpc.action.edit.useMutation({
    onSuccess: () => {
      utils.action.rejected.invalidate();
      toast.success("✏️ アクションを修正しました");
    },
    onError: (error) => {
      toast.error("修正に失敗しました", { description: error.message });
    },
  });

  // Edit own action mutation (for any status) - will reset to pending for re-approval
  const editOwnAction = trpc.action.editOwn.useMutation({
    onSuccess: () => {
      utils.action.list.invalidate();
      utils.action.approved.invalidate();
      utils.action.pending.invalidate();
      utils.action.rejected.invalidate();
      utils.actionFilter.filtered.invalidate();
      setEditDialogOpen(false);
      setEditingAction(null);
      toast.success("✏️ アクションを更新しました", {
        description: "承認待ち状態になりました。マネージャーの承認をお待ちください。",
      });
    },
    onError: (error) => {
      toast.error("更新に失敗しました", { description: error.message });
    },
  });
  
  // Resubmit rejected action mutation
  const resubmitAction = trpc.action.resubmit.useMutation({
    onSuccess: () => {
      utils.action.rejected.invalidate();
      utils.action.list.invalidate();
      setEditDialogOpen(false);
      setEditingAction(null);
      toast.success("🚀 再申請しました！", {
        description: "マネージャーの承認をお待ちください",
      });
    },
    onError: (error) => {
      toast.error("再申請に失敗しました", { description: error.message });
    },
  });

  const handleCreateAction = () => {
    if (!newAction.title.trim()) {
      toast.error("タイトルを入力してください");
      return;
    }
    if (!newAction.content.trim()) {
      toast.error("内容を入力してください");
      return;
    }
    createAction.mutate({
      title: newAction.title,
      content: newAction.content,
      goalId: newAction.goalId,
      durationMinutes: newAction.durationMinutes,
      deadline: newAction.deadline || undefined,
      priority: newAction.priority,
      importance: newAction.importance,
      mentionUserIds: newAction.mentionUserIds.length > 0 ? newAction.mentionUserIds : undefined,
      collaboratorUserIds: newAction.collaboratorUserIds.length > 0 ? newAction.collaboratorUserIds : undefined,
      actionStatus: newAction.actionStatus,
      skipApproval: newAction.skipApproval,
    });
  };

  const handleDeleteAction = () => {
    if (deleteActionId) {
      deleteAction.mutate({ id: deleteActionId });
    }
  };
  
  const handleOpenPraiseDialog = (action: any) => {
    setPraiseTargetAction({
      id: action.id,
      userId: action.userId,
      userName: action.user?.displayName || action.userName || action.user?.name || "メンバー",
      content: action.content,
    });
    setPraiseContent("");
    setPraiseDialogOpen(true);
  };
  
  const handleSendPraise = () => {
    if (!praiseTargetAction || !praiseContent.trim()) return;
    sendPraise.mutate({
      toUserId: praiseTargetAction.userId,
      actionId: praiseTargetAction.id,
      content: praiseContent,
    });
  };

  // Handle edit action (for any action)
  const handleEditAction = (action: any) => {
    setEditingAction({
      id: action.id,
      title: action.title || "",
      content: action.content,
      goalId: action.goalId || null,
      durationMinutes: action.durationMinutes || 30,
      deadline: action.deadline ? format(new Date(action.deadline), "yyyy-MM-dd") : null,
      rejectionReason: action.rejectionReason || null,
    });
    setEditDialogOpen(true);
  };
  
  // Open edit dialog for rejected action
  const handleOpenEditDialog = (action: any) => {
    setEditingAction({
      id: action.id,
      title: action.title || "",
      content: action.content,
      goalId: action.goalId,
      durationMinutes: action.durationMinutes || 30,
      deadline: action.deadline ? format(new Date(action.deadline), "yyyy-MM-dd") : null,
      rejectionReason: action.rejectionReason || action.approvalComment,
    });
    setEditDialogOpen(true);
  };
  
  // Save edited action and resubmit (for rejected actions)
  const handleSaveAndResubmit = () => {
    if (!editingAction) return;
    if (!editingAction.title.trim()) {
      toast.error("タイトルを入力してください");
      return;
    }
    if (!editingAction.content.trim()) {
      toast.error("内容を入力してください");
      return;
    }
    
    // First edit, then resubmit
    editAction.mutate({
      id: editingAction.id,
      title: editingAction.title,
      content: editingAction.content,
      goalId: editingAction.goalId,
      durationMinutes: editingAction.durationMinutes,
      deadline: editingAction.deadline,
    }, {
      onSuccess: () => {
        // After successful edit, resubmit
        resubmitAction.mutate({ id: editingAction.id });
      },
    });
  };

  // Save edited action (for non-rejected actions)
  // After editing, the action will be reset to pending status for re-approval
  const handleSaveEdit = () => {
    if (!editingAction) return;
    if (!editingAction.title.trim()) {
      toast.error("タイトルを入力してください");
      return;
    }
    if (!editingAction.content.trim()) {
      toast.error("内容を入力してください");
      return;
    }
    
    editOwnAction.mutate({
      id: editingAction.id,
      title: editingAction.title,
      content: editingAction.content,
      goalId: editingAction.goalId,
      durationMinutes: editingAction.durationMinutes,
      deadline: editingAction.deadline,
    });
  };
  
  const clearFilters = () => {
    setFilterUserId("all");
    setFilterTeamId("all");
    setFilterStartDate("");
    setFilterEndDate("");
  };
  
  // Export to CSV
  const exportToCSV = (actionsToExport: any[]) => {
    const headers = ["日付", "タイトル", "内容", "目標", "所要時間", "ポイント", "ステータス", "総合貢献度"];
    const rows = actionsToExport.map(action => [
      format(new Date(action.createdAt), "yyyy-MM-dd HH:mm"),
      action.title || "",
      action.content.replace(/[\n\r,]/g, " "),
      getGoalTitle(action.goalId) || "未設定",
      formatDuration(action.durationMinutes),
      action.contributionValue || 0,
      action.approvalStatus === "approved" ? "承認済み" : action.approvalStatus === "rejected" ? "却下" : "承認待ち",
      action.overallImpactScore ? `${action.overallImpactScore}/10` : "未評価"
    ]);
    
    const csvContent = [
      headers.join(","),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(","))
    ].join("\n");
    
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `actions_${format(new Date(), "yyyyMMdd_HHmmss")}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("📄 CSVをダウンロードしました");
  };
  
  // Export to PDF (HTML-based)
  const exportToPDF = (actionsToExport: any[]) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast.error("ポップアップがブロックされました");
      return;
    }
    
    const totalPoints = actionsToExport.reduce((sum, a) => sum + (a.contributionValue || 0), 0);
    const approvedCount = actionsToExport.filter(a => a.approvalStatus === "approved").length;
    const avgScore = actionsToExport.filter(a => a.overallImpactScore).reduce((sum, a, _, arr) => 
      sum + (a.overallImpactScore || 0) / arr.length, 0
    ).toFixed(1);
    
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>アクション履歴レポート</title>
        <style>
          body { font-family: 'Hiragino Sans', 'Meiryo', sans-serif; padding: 20px; max-width: 800px; margin: 0 auto; }
          h1 { color: #333; border-bottom: 2px solid #4f46e5; padding-bottom: 10px; }
          .summary { display: flex; gap: 20px; margin: 20px 0; padding: 15px; background: #f8fafc; border-radius: 8px; }
          .summary-item { text-align: center; }
          .summary-value { font-size: 24px; font-weight: bold; color: #4f46e5; }
          .summary-label { font-size: 12px; color: #666; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th, td { border: 1px solid #e2e8f0; padding: 10px; text-align: left; font-size: 12px; }
          th { background: #f1f5f9; font-weight: 600; }
          tr:nth-child(even) { background: #f8fafc; }
          .status-approved { color: #16a34a; font-weight: 600; }
          .status-rejected { color: #dc2626; }
          .status-pending { color: #ca8a04; }
          .score { display: inline-block; padding: 2px 8px; border-radius: 4px; font-weight: 600; }
          .score-high { background: #dcfce7; color: #16a34a; }
          .score-mid { background: #fef3c7; color: #ca8a04; }
          .score-low { background: #fee2e2; color: #dc2626; }
          .footer { margin-top: 30px; text-align: center; color: #999; font-size: 11px; }
          @media print { body { padding: 0; } }
        </style>
      </head>
      <body>
        <h1>✨ アクション履歴レポート</h1>
        <p>出力日: ${format(new Date(), "yyyy年M月d日 HH:mm")}</p>
        
        <div class="summary">
          <div class="summary-item">
            <div class="summary-value">${actionsToExport.length}</div>
            <div class="summary-label">総アクション数</div>
          </div>
          <div class="summary-item">
            <div class="summary-value">${totalPoints}</div>
            <div class="summary-label">総ポイント</div>
          </div>
          <div class="summary-item">
            <div class="summary-value">${approvedCount}</div>
            <div class="summary-label">承認済み</div>
          </div>
          <div class="summary-item">
            <div class="summary-value">${avgScore}</div>
            <div class="summary-label">平均貢献度</div>
          </div>
        </div>
        
        <table>
          <thead>
            <tr>
              <th>日付</th>
              <th>タイトル</th>
              <th>目標</th>
              <th>時間</th>
              <th>PT</th>
              <th>ステータス</th>
              <th>貢献度</th>
            </tr>
          </thead>
          <tbody>
            ${actionsToExport.map(action => {
              const score = action.overallImpactScore;
              const scoreClass = score >= 7 ? "score-high" : score >= 4 ? "score-mid" : "score-low";
              const statusClass = action.approvalStatus === "approved" ? "status-approved" : 
                action.approvalStatus === "rejected" ? "status-rejected" : "status-pending";
              return `
                <tr>
                  <td>${format(new Date(action.createdAt), "M/d HH:mm")}</td>
                  <td>${action.title || action.content.substring(0, 30)}...</td>
                  <td>${getGoalTitle(action.goalId) || "-"}</td>
                  <td>${formatDuration(action.durationMinutes)}</td>
                  <td>${action.contributionValue || 0}</td>
                  <td class="${statusClass}">${action.approvalStatus === "approved" ? "✓ 承認" : action.approvalStatus === "rejected" ? "× 却下" : "○ 待ち"}</td>
                  <td>${score ? `<span class="score ${scoreClass}">${score}/10</span>` : "-"}</td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
        
        <div class="footer">
          Sensemaking - 目標と行動をつなぐツール
        </div>
        
        <script>
          window.onload = () => window.print();
        </script>
      </body>
      </html>
    `;
    
    printWindow.document.write(htmlContent);
    printWindow.document.close();
    toast.success("📄 PDF出力用のページを開きました");
  };
  
  const hasActiveFilters = filterUserId !== "all" || filterTeamId !== "all" || filterStartDate || filterEndDate;

  const getGoalTitle = (goalId: number | null) => {
    if (!goalId || !goals) return null;
    const goal = goals.find(g => g.id === goalId);
    return goal?.title;
  };

  const getLevelEmoji = (goalId: number | null) => {
    if (!goalId || !goals) return "🎯";
    const goal = goals.find(g => g.id === goalId);
    if (!goal) return "🎯";
    return goal.level === "company" ? "🏢" : goal.level === "department" ? "👥" : "👤";
  };

  const getDifficultyInfo = (difficulty: string) => {
    return DIFFICULTY_OPTIONS.find(d => d.value === difficulty) || DIFFICULTY_OPTIONS[1];
  };

  const getImpactInfo = (impact: string) => {
    return IMPACT_OPTIONS.find(i => i.value === impact) || IMPACT_OPTIONS[1];
  };

  const formatDuration = (minutes: number | null) => {
    if (!minutes) return "30分";
    if (minutes >= 60) {
      const hours = Math.floor(minutes / 60);
      const mins = minutes % 60;
      return mins > 0 ? `${hours}時間${mins}分` : `${hours}時間`;
    }
    return `${minutes}分`;
  };
  
  const getPositionBadge = (position: string | undefined) => {
    switch (position) {
      case "ceo":
        return <span className="inline-flex items-center gap-1 text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full"><Crown className="h-3 w-3" />CEO</span>;
      case "manager":
        return <span className="inline-flex items-center gap-1 text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full"><Shield className="h-3 w-3" />マネージャー</span>;
      default:
        return <span className="inline-flex items-center gap-1 text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full"><User className="h-3 w-3" />メンバー</span>;
    }
  };
  
  const getScoreBadge = (score: number | null) => {
    if (!score) return null;
    let className = "bg-gray-100 text-gray-700";
    if (score >= 8) className = "bg-gradient-to-r from-yellow-400 to-orange-500 text-white";
    else if (score >= 6) className = "bg-gradient-to-r from-green-400 to-emerald-500 text-white";
    else if (score >= 4) className = "bg-gradient-to-r from-blue-400 to-indigo-500 text-white";
    
    return (
      <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-bold ${className}`}>
        <TrendingUp className="h-3 w-3" />
        {score}/10
      </span>
    );
  };

  if (isLoading) {
    return (
      <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-48 rounded-xl" />
          <Skeleton className="h-10 w-40 rounded-xl" />
        </div>
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      </div>
      </DashboardLayout>
    );
  }

  // Render my action card
  const renderMyActionCard = (action: NonNullable<typeof actions>[0], index: number) => {
    const difficultyInfo = getDifficultyInfo(action.difficulty || "medium");
    const impactInfo = getImpactInfo(action.impact || "medium");
    
    return (
      <Card 
        key={action.id} 
        className="hover-lift hover:border-primary/30 transition-all bg-gradient-to-r from-background to-muted/20 group"
        style={{ animationDelay: `${index * 0.05}s` }}
      >
        <CardContent className="p-3 sm:p-4">
          <div className="flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-4">
            <div 
              className="h-10 w-10 sm:h-12 sm:w-12 rounded-xl bg-gradient-to-br from-primary/20 to-chart-3/10 flex items-center justify-center shrink-0 text-lg sm:text-xl cursor-pointer"
              onClick={() => setSelectedAction(action.id)}
            >
              ⚡
            </div>
            <div className="flex-1 min-w-0 cursor-pointer" onClick={() => setSelectedAction(action.id)}>
              <p className="font-medium text-sm sm:text-base break-words">{action.content}</p>
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mt-2">
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  {formatDistanceToNow(new Date(action.createdAt), { addSuffix: true, locale: ja })}
                </div>
                <Badge variant="outline" className="text-xs rounded-lg px-1.5 sm:px-2">
                  <Timer className="h-3 w-3 mr-0.5 sm:mr-1" />
                  {formatDuration(action.durationMinutes)}
                </Badge>
                <Badge variant="outline" className="text-xs rounded-lg px-1.5 sm:px-2">
                  {difficultyInfo.emoji} <span className="hidden sm:inline">{difficultyInfo.label}</span>
                </Badge>
                <Badge variant="outline" className="text-xs rounded-lg px-1.5 sm:px-2">
                  {impactInfo.emoji} <span className="hidden sm:inline">{impactInfo.label}</span>
                </Badge>
                {action.priority && (
                  <Badge 
                    variant="outline" 
                    className={`text-xs rounded-lg ${
                      action.priority === 'urgent' ? 'bg-red-500/10 text-red-600 border-red-500/30' :
                      action.priority === 'high' ? 'bg-orange-500/10 text-orange-600 border-orange-500/30' :
                      action.priority === 'medium' ? 'bg-yellow-500/10 text-yellow-600 border-yellow-500/30' :
                      'bg-green-500/10 text-green-600 border-green-500/30'
                    }`}
                  >
                    {PRIORITY_OPTIONS.find(p => p.value === action.priority)?.emoji} 優先:{PRIORITY_OPTIONS.find(p => p.value === action.priority)?.label}
                  </Badge>
                )}
                {action.importance && (
                  <Badge 
                    variant="outline" 
                    className={`text-xs rounded-lg ${
                      action.importance === 'critical' ? 'bg-purple-500/10 text-purple-600 border-purple-500/30' :
                      action.importance === 'high' ? 'bg-blue-500/10 text-blue-600 border-blue-500/30' :
                      action.importance === 'medium' ? 'bg-cyan-500/10 text-cyan-600 border-cyan-500/30' :
                      'bg-gray-500/10 text-gray-600 border-gray-500/30'
                    }`}
                  >
                    {IMPORTANCE_OPTIONS.find(i => i.value === action.importance)?.emoji} 重要:{IMPORTANCE_OPTIONS.find(i => i.value === action.importance)?.label}
                  </Badge>
                )}
                {action.goalId && (
                  <Badge variant="secondary" className="text-xs rounded-lg">
                    {getLevelEmoji(action.goalId)} {getGoalTitle(action.goalId)}
                  </Badge>
                )}
              </div>
              {action.aiMeaning && (
                <div className="mt-3 p-3 rounded-xl bg-gradient-to-r from-primary/5 to-chart-3/5 border border-primary/10 text-sm">
                  <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1">
                    <Sparkles className="h-3 w-3" />
                    経営インパクト
                  </div>
                  {action.aiMeaning}
                </div>
              )}
            </div>
            <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0 mt-2 sm:mt-0">
              <div className="text-center sm:text-right">
                <div className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-primary to-chart-3 bg-clip-text text-transparent">
                  +{action.contributionValue}
                </div>
                <div className="text-xs text-muted-foreground">pt</div>
              </div>
              <ReactionButtons actionId={action.id} compact />
              <div className="flex items-center gap-1 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleEditAction(action);
                  }}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteActionId(action.id);
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };
  
  // Render other member action card
  const renderOtherMemberActionCard = (action: any) => {
    const difficultyInfo = getDifficultyInfo(action.difficulty || "medium");
    const impactInfo = getImpactInfo(action.impact || "medium");
    const isOwnAction = action.userId === user?.id;
    
    // Get user display info
    const userName = action.user?.displayName || action.user?.name || action.userName || "メンバー";
    const userDepartment = action.user?.department;
    const userJobTitle = action.user?.jobTitle;
    const userPosition = action.user?.position || action.position;
    const teamName = action.team?.name || action.teamName;
    const userAvatar = action.user?.avatarUrl;
    
    return (
      <Card 
        key={action.id} 
        className="hover:shadow-md transition-all border"
      >
        <CardContent className="p-4">
          <div className="flex items-start gap-4">
            {/* User Avatar */}
            <div className="shrink-0">
              {userAvatar ? (
                <img 
                  src={userAvatar} 
                  alt={userName}
                  className="h-12 w-12 rounded-full object-cover border-2 border-primary/20"
                />
              ) : (
                <div className="h-12 w-12 rounded-full bg-gradient-to-br from-primary/20 to-chart-3/20 flex items-center justify-center text-lg font-bold text-primary">
                  {userName.charAt(0)}
                </div>
              )}
            </div>
            
            <div className="flex-1">
              {/* User Info */}
              <div className="flex items-center flex-wrap gap-2 mb-2">
                <span className="font-semibold text-lg">{userName}</span>
                {getPositionBadge(userPosition)}
                {teamName && (
                  <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">
                    {teamName}
                  </span>
                )}
                {userDepartment && (
                  <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                    {userDepartment}
                  </span>
                )}
                {userJobTitle && (
                  <span className="text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full">
                    {userJobTitle}
                  </span>
                )}
                {action.aiImpactScore && getScoreBadge(action.aiImpactScore)}
              </div>
              
              {/* Action Content */}
              <p className="text-base mb-3">{action.content}</p>
              
              {/* Action Details */}
              <div className="flex flex-wrap items-center gap-3 mb-3">
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  {formatDistanceToNow(new Date(action.createdAt), { addSuffix: true, locale: ja })}
                </div>
                
                {action.goalTitle && (
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Target className="h-3 w-3" />
                    <span>{action.goalTitle}</span>
                  </div>
                )}
                
                {action.durationMinutes && (
                  <Badge variant="outline" className="text-xs rounded-lg">
                    <Timer className="h-3 w-3 mr-1" />
                    {formatDuration(action.durationMinutes)}
                  </Badge>
                )}
                
                <Badge variant="outline" className="text-xs rounded-lg">
                  {difficultyInfo.emoji} {difficultyInfo.label}
                </Badge>
                
                {action.priority && (
                  <Badge 
                    variant="outline" 
                    className={`text-xs rounded-lg ${
                      action.priority === 'urgent' ? 'bg-red-500/10 text-red-600 border-red-500/30' :
                      action.priority === 'high' ? 'bg-orange-500/10 text-orange-600 border-orange-500/30' :
                      action.priority === 'medium' ? 'bg-yellow-500/10 text-yellow-600 border-yellow-500/30' :
                      'bg-green-500/10 text-green-600 border-green-500/30'
                    }`}
                  >
                    {PRIORITY_OPTIONS.find(p => p.value === action.priority)?.emoji} 優先:{PRIORITY_OPTIONS.find(p => p.value === action.priority)?.label}
                  </Badge>
                )}
                {action.importance && (
                  <Badge 
                    variant="outline" 
                    className={`text-xs rounded-lg ${
                      action.importance === 'critical' ? 'bg-purple-500/10 text-purple-600 border-purple-500/30' :
                      action.importance === 'high' ? 'bg-blue-500/10 text-blue-600 border-blue-500/30' :
                      action.importance === 'medium' ? 'bg-cyan-500/10 text-cyan-600 border-cyan-500/30' :
                      'bg-gray-500/10 text-gray-600 border-gray-500/30'
                    }`}
                  >
                    {IMPORTANCE_OPTIONS.find(i => i.value === action.importance)?.emoji} 重要:{IMPORTANCE_OPTIONS.find(i => i.value === action.importance)?.label}
                  </Badge>
                )}
                
                <div className="flex items-center gap-1 text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full">
                  <Trophy className="h-3 w-3" />
                  <span>+{action.contributionValue || 0}pt</span>
                </div>
              </div>
              
              {/* Overall Impact Score */}
              {action.overallImpactScore && (
                <div className="mt-2 p-3 rounded-lg bg-gradient-to-r from-violet-50 to-purple-50 border border-violet-200">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-1 text-xs text-violet-700">
                      <Trophy className="h-3 w-3" />
                      <span>総合貢献度評価</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-2xl font-bold text-violet-700">{action.overallImpactScore}</span>
                      <span className="text-xs text-violet-500">/10</span>
                    </div>
                  </div>
                  {action.overallImpactReason && (
                    <p className="text-sm text-violet-800">{action.overallImpactReason}</p>
                  )}
                </div>
              )}

              {/* AI Impact Reason */}
              {action.aiImpactReason && (
                <div className="mt-2 p-3 rounded-lg bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200">
                  <div className="flex items-center gap-1 text-xs text-amber-700 mb-1">
                    <TrendingUp className="h-3 w-3" />
                    <span>AIインパクト評価</span>
                  </div>
                  <p className="text-sm text-amber-800">{action.aiImpactReason}</p>
                </div>
              )}
              
              {/* AI Meaning */}
              {action.aiMeaning && (
                <div className="mt-2 p-3 rounded-lg bg-gradient-to-r from-primary/5 to-chart-3/5 border border-primary/10">
                  <div className="flex items-center gap-1 text-xs text-primary mb-1">
                    <Sparkles className="h-3 w-3" />
                    <span>経営インパクト</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{action.aiMeaning}</p>
                </div>
              )}
              
              {/* Actions */}
              <div className="flex items-center justify-between mt-4 pt-3 border-t">
                <div className="flex items-center gap-2 flex-wrap">
                  <ReactionButtons actionId={action.id} />
                  
                  {/* Quick Praise Button */}
                  {!isOwnAction && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenPraiseDialog(action)}
                      className="text-xs bg-pink-50 border-pink-200 text-pink-700 hover:bg-pink-100"
                    >
                      <Award className="h-3 w-3 mr-1" />
                      称賛を送る
                    </Button>
                  )}
                  
                  {!action.aiImpactScore && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => evaluateImpact.mutate({ actionId: action.id })}
                      disabled={evaluateImpact.isPending}
                      className="text-xs text-amber-600 hover:text-amber-700 hover:bg-amber-50"
                    >
                      <TrendingUp className="h-3 w-3 mr-1" />
                      AI評価
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <DashboardLayout>
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 animate-pop-in">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <span>⚡</span> アクション
          </h1>
          <p className="text-muted-foreground">
            日々の行動を記録して、目標への貢献を可視化しましょう
          </p>
        </div>
        <Button 
          onClick={() => setIsCreateOpen(true)}
          className="rounded-xl bg-gradient-to-r from-primary to-chart-3 hover:opacity-90 shadow-lg"
        >
          <Plus className="h-4 w-4 mr-2" />
          アクションを記録
        </Button>
      </div>

      {/* Quick Input Card */}
      <Card className="border-2 border-dashed border-primary/30 bg-gradient-to-br from-primary/5 via-background to-chart-3/5 hover-lift">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <span>🚀</span> クイック入力
          </CardTitle>
          <CardDescription>
            今やったことをすぐに記録！
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3">
            <Input
              placeholder="例: 顧客ミーティングの議事録を作成した"
              value={newAction.content}
              onChange={(e) => setNewAction({ ...newAction, content: e.target.value })}
              className="flex-1 rounded-xl"
              onKeyDown={(e) => {
                if (e.key === "Enter" && newAction.content.trim()) {
                  handleCreateAction();
                }
              }}
            />
            <Button 
              onClick={handleCreateAction}
              disabled={!newAction.title.trim() || !newAction.content.trim() || createAction.isPending}
              className="rounded-xl bg-gradient-to-r from-primary to-chart-3 hover:opacity-90"
            >
              {createAction.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Zap className="h-4 w-4" />
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Tabs for My Actions / Other Members Actions */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="rounded-xl flex flex-wrap gap-1 h-auto p-1">
          <TabsTrigger value="in-progress" className="rounded-lg text-blue-600 text-xs sm:text-sm px-2 sm:px-3">
            💪 <span className="hidden sm:inline">実行中</span> ({inProgressActions?.length || 0})
          </TabsTrigger>
          <TabsTrigger value="pending" className="rounded-lg text-amber-600 text-xs sm:text-sm px-2 sm:px-3">
            ⏳ <span className="hidden sm:inline">承認待ち</span> ({pendingActions?.length || 0})
          </TabsTrigger>
          <TabsTrigger value="approved" className="rounded-lg text-green-600 text-xs sm:text-sm px-2 sm:px-3">
            ✅ <span className="hidden sm:inline">承認済み</span> ({approvedActions?.length || 0})
          </TabsTrigger>
          <TabsTrigger value="rejected" className="rounded-lg text-red-600 text-xs sm:text-sm px-2 sm:px-3">
            ⚠️ <span className="hidden sm:inline">却下</span> ({rejectedActions?.length || 0})
          </TabsTrigger>
          <TabsTrigger value="collaborations" className="rounded-lg text-blue-600 text-xs sm:text-sm px-2 sm:px-3">
            🤝 <span className="hidden sm:inline">共同</span> ({collaborations?.length || 0})
          </TabsTrigger>
          <TabsTrigger value="confirmations" className="rounded-lg text-purple-600 text-xs sm:text-sm px-2 sm:px-3">
            📢 <span className="hidden sm:inline">確認</span> ({pendingMentions?.length || 0})
          </TabsTrigger>
          <TabsTrigger value="all-actions" className="rounded-lg text-xs sm:text-sm px-2 sm:px-3">
            <Users className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
            他メンバー
          </TabsTrigger>
        </TabsList>
        
        {/* In Progress Tab */}
        <TabsContent value="in-progress" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <span>💪</span> 実行中のアクション
            </h2>
          </div>
          {inProgressLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : inProgressActions && inProgressActions.length > 0 ? (
            <div className="space-y-3">
              {inProgressActions.map((action: any, index: number) => (
                <Card key={action.id} className="border-2 border-blue-200 bg-white hover:shadow-md transition-all">
                  <CardContent className="p-3 sm:p-4">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center flex-wrap gap-1 sm:gap-2 mb-2">
                          <Badge className="bg-blue-100 text-blue-700 text-xs">
                            💪 実行中
                          </Badge>
                          {action.goalId && (
                            <Badge variant="outline" className="text-xs">
                              <Target className="h-3 w-3 mr-1" />
                              {goals?.find(g => g.id === action.goalId)?.title || '目標'}
                            </Badge>
                          )}
                        </div>
                        {action.title && (
                          <h4 className="font-semibold text-base mb-1">{action.title}</h4>
                        )}
                        <p className="text-sm text-muted-foreground line-clamp-2">{action.content}</p>
                        <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {new Date(action.createdAt).toLocaleDateString('ja-JP')}
                          {action.deadline && (
                            <span className="text-amber-600">
                              期限: {new Date(action.deadline).toLocaleDateString('ja-JP')}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-row sm:flex-col gap-2">
                        <Button
                          size="sm"
                          className="rounded-xl bg-green-600 hover:bg-green-700"
                          onClick={() => {
                            // 承認者選択ダイアログを開く
                            setCompletingActionId(action.id);
                            setSelectedApproverId(null);
                            setApproverSelectOpen(true);
                          }}
                        >
                          <CheckCircle className="h-4 w-4 mr-1" />
                          完了
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="rounded-xl"
                          onClick={() => {
                            setEditingAction({
                              id: action.id,
                              title: action.title || '',
                              content: action.content,
                              goalId: action.goalId,
                              durationMinutes: action.durationMinutes || 30,
                              deadline: action.deadline,
                              rejectionReason: null,
                            });
                          }}
                        >
                          <Edit className="h-4 w-4" />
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
                <div className="text-6xl mb-4 animate-float">💪</div>
                <h3 className="text-xl font-semibold mb-2">実行中のアクションはありません</h3>
                <p className="text-sm text-muted-foreground mb-4 text-center">
                  新しいアクションを「実行する」で開始すると、<br/>ここに表示されます。
                </p>
                <Button 
                  onClick={() => setIsCreateOpen(true)}
                  className="rounded-xl bg-gradient-to-r from-primary to-chart-3 hover:opacity-90"
                >
                  <Rocket className="h-4 w-4 mr-2" />
                  アクションを開始
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>
        
        {/* My Actions Tab */}
        <TabsContent value="my-actions" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <span>📋</span> アクション履歴
            </h2>
            {actions && actions.length > 0 && (
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => exportToCSV(actions)}
                  className="rounded-xl"
                >
                  <Download className="h-4 w-4 mr-1" />
                  CSV
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => exportToPDF(actions)}
                  className="rounded-xl"
                >
                  <FileText className="h-4 w-4 mr-1" />
                  PDF
                </Button>
              </div>
            )}
          </div>
          {actions && actions.length > 0 ? (
            <div className="space-y-3">
              {actions.map((action, index) => renderMyActionCard(action, index))}
            </div>
          ) : (
            <Card className="border-2 border-dashed border-muted-foreground/20">
              <CardContent className="flex flex-col items-center justify-center py-12">
                <div className="text-6xl mb-4 animate-float">⚡</div>
                <h3 className="text-xl font-semibold mb-2">アクションがまだありません</h3>
                <p className="text-sm text-muted-foreground mb-4 text-center">
                  最初のアクションを記録して、<br/>貢献を可視化しましょう！
                </p>
                <Button 
                  onClick={() => setIsCreateOpen(true)}
                  className="rounded-xl bg-gradient-to-r from-primary to-chart-3 hover:opacity-90"
                >
                  <Rocket className="h-4 w-4 mr-2" />
                  最初のアクションを記録
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>
        
        {/* All Actions Tab (Other Members) */}
        <TabsContent value="all-actions" className="space-y-4">
          {/* Filter Section */}
          <Card className="border-2 border-primary/20">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Filter className="h-5 w-5 text-primary" />
                  フィルター設定
                </CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowOtherMembersFilters(!showOtherMembersFilters)}
                >
                  {showOtherMembersFilters ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </Button>
              </div>
            </CardHeader>
            {showOtherMembersFilters && (
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground mb-1 block">
                      <Users className="h-4 w-4 inline mr-1" />
                      メンバー
                    </label>
                    <Select value={filterUserId} onValueChange={setFilterUserId}>
                      <SelectTrigger className="rounded-xl">
                        <SelectValue placeholder="全員" />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl">
                        <SelectItem value="all">全員</SelectItem>
                        {users?.map((u) => (
                          <SelectItem key={u.id} value={u.id.toString()}>
                            {u.displayName || u.name || "名前未設定"}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium text-muted-foreground mb-1 block">
                      <Target className="h-4 w-4 inline mr-1" />
                      チーム
                    </label>
                    <Select value={filterTeamId} onValueChange={setFilterTeamId}>
                      <SelectTrigger className="rounded-xl">
                        <SelectValue placeholder="全チーム" />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl">
                        <SelectItem value="all">全チーム</SelectItem>
                        {teams?.map((t) => (
                          <SelectItem key={t.id} value={t.id.toString()}>
                            {t.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium text-muted-foreground mb-1 block">
                      <Calendar className="h-4 w-4 inline mr-1" />
                      開始日
                    </label>
                    <Input
                      type="date"
                      value={filterStartDate}
                      onChange={(e) => setFilterStartDate(e.target.value)}
                      className="rounded-xl"
                    />
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium text-muted-foreground mb-1 block">
                      <Calendar className="h-4 w-4 inline mr-1" />
                      終了日
                    </label>
                    <Input
                      type="date"
                      value={filterEndDate}
                      onChange={(e) => setFilterEndDate(e.target.value)}
                      className="rounded-xl"
                    />
                  </div>
                  
                  <div className="flex items-end">
                    <Button
                      variant="outline"
                      onClick={clearFilters}
                      className="w-full rounded-xl"
                      disabled={!hasActiveFilters}
                    >
                      クリア
                    </Button>
                  </div>
                </div>
              </CardContent>
            )}
          </Card>
          
          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <Zap className="h-5 w-5 text-primary" />
                  <span className="text-sm text-muted-foreground">今日のアクション</span>
                </div>
                <p className="text-2xl font-bold mt-2">
                  {filteredActions.filter((a: any) => {
                    const today = new Date();
                    const actionDate = new Date(a.createdAt);
                    return actionDate.toDateString() === today.toDateString();
                  }).length}
                </p>
              </CardContent>
            </Card>
            
            <Card className="bg-gradient-to-br from-chart-2/10 to-chart-2/5 border-chart-2/20">
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-chart-2" />
                  <span className="text-sm text-muted-foreground">アクティブメンバー</span>
                </div>
                <p className="text-2xl font-bold mt-2">
                  {new Set(filteredActions.map((a: any) => a.userId)).size}
                </p>
              </CardContent>
            </Card>
            
            <Card className="bg-gradient-to-br from-chart-3/10 to-chart-3/5 border-chart-3/20">
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-chart-3" />
                  <span className="text-sm text-muted-foreground">平均インパクト</span>
                </div>
                <p className="text-2xl font-bold mt-2">
                  {filteredActions.length > 0
                    ? (filteredActions.reduce((sum: number, a: any) => sum + (a.aiImpactScore || 0), 0) / filteredActions.filter((a: any) => a.aiImpactScore).length || 0).toFixed(1)
                    : 0}
                  <span className="text-sm font-normal text-muted-foreground">/10</span>
                </p>
              </CardContent>
            </Card>
            
            <Card className="bg-gradient-to-br from-chart-4/10 to-chart-4/5 border-chart-4/20">
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-chart-4" />
                  <span className="text-sm text-muted-foreground">合計ポイント</span>
                </div>
                <p className="text-2xl font-bold mt-2">
                  {filteredActions.reduce((sum: number, a: any) => sum + (a.contributionValue || 0), 0)}
                </p>
              </CardContent>
            </Card>
          </div>
          
          {/* Action List */}
          <div className="space-y-4">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <span>👥</span> {hasActiveFilters ? "フィルター結果" : "全メンバーのアクション"}
              <span className="text-sm font-normal text-muted-foreground">
                ({filteredActions.length}件)
              </span>
            </h2>
            
            {filteredLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map(i => (
                  <Skeleton key={i} className="h-32 w-full rounded-xl" />
                ))}
              </div>
            ) : filteredActions.length === 0 ? (
              <Card className="border-2 border-dashed border-muted-foreground/20">
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Users className="h-12 w-12 text-muted-foreground/30 mb-4" />
                  <h3 className="text-lg font-semibold mb-2">アクションがありません</h3>
                  {hasActiveFilters && (
                    <p className="text-sm text-muted-foreground">フィルターを変更してみてください</p>
                  )}
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {filteredActions.map((action: any) => renderOtherMemberActionCard(action))}
              </div>
            )}
          </div>
        </TabsContent>
        
        {/* Approved Actions Tab */}
        <TabsContent value="approved" className="space-y-4">
          <Card className="border-2 border-green-200 bg-green-50/50">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2 text-green-700">
                ✅ 承認済みアクション
              </CardTitle>
              <CardDescription>
                マネージャーから承認されたアクションです。+2ポイントのボーナスが付与されています。
              </CardDescription>
            </CardHeader>
          </Card>
          
          {approvedLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <Skeleton key={i} className="h-32 w-full rounded-xl" />
              ))}
            </div>
          ) : approvedActions && approvedActions.length > 0 ? (
            <div className="space-y-4">
              {approvedActions.map((action: any, index: number) => (
                <Card key={action.id} className="border-2 border-green-200 bg-white hover:shadow-md transition-all">
                  <CardContent className="p-3 sm:p-4">
                    <div className="flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-4">
                      <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-xl bg-green-100 flex items-center justify-center shrink-0 text-lg sm:text-xl">
                        ✅
                      </div>
                      <div className="flex-1 min-w-0 cursor-pointer" onClick={() => setSelectedAction(action.id)}>
                        {action.title && (
                          <h3 className="font-semibold text-base sm:text-lg mb-1 break-words">{action.title}</h3>
                        )}
                        <p className="text-sm sm:text-base text-muted-foreground break-words">{action.content}</p>
                        
                        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mt-2">
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            <span className="hidden xs:inline">{formatDistanceToNow(new Date(action.createdAt), { addSuffix: true, locale: ja })}</span>
                            <span className="xs:hidden">{formatDistanceToNow(new Date(action.createdAt), { addSuffix: false, locale: ja })}</span>
                          </div>
                          <Badge variant="outline" className="text-xs rounded-lg px-1.5 sm:px-2">
                            <Timer className="h-3 w-3 mr-0.5 sm:mr-1" />
                            {formatDuration(action.durationMinutes)}
                          </Badge>
                          {action.goalId && (
                            <Badge variant="secondary" className="text-xs rounded-lg px-1.5 sm:px-2 max-w-[120px] sm:max-w-none truncate">
                              {getLevelEmoji(action.goalId)} {getGoalTitle(action.goalId)}
                            </Badge>
                          )}
                          <Badge className="text-xs rounded-lg bg-green-100 text-green-700 border-green-200 px-1.5 sm:px-2">
                            +2pt
                          </Badge>
                        </div>
                        
                        {/* Approval Comment */}
                        {action.approvalComment && (
                          <div className="mt-3 p-3 rounded-lg bg-green-50 border border-green-200">
                            <div className="flex items-center gap-1 text-xs text-green-700 mb-1 font-semibold">
                              💬 承認コメント
                            </div>
                            <p className="text-sm text-green-800">
                              {action.approvalComment}
                            </p>
                          </div>
                        )}
                      </div>
                      <div className="flex sm:flex-col items-center sm:items-end gap-2 sm:gap-2 shrink-0 mt-2 sm:mt-0">
                        <div className="text-center sm:text-right">
                          <div className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-green-500 to-emerald-500 bg-clip-text text-transparent">
                            +{action.contributionValue}
                          </div>
                          <div className="text-xs text-muted-foreground">pt</div>
                        </div>
                        <ReactionButtons actionId={action.id} compact />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="border-2 border-dashed border-muted-foreground/20">
              <CardContent className="flex flex-col items-center justify-center py-12">
                <div className="text-6xl mb-4">📝</div>
                <h3 className="text-xl font-semibold mb-2">承認済みアクションはまだありません</h3>
                <p className="text-sm text-muted-foreground">
                  アクションを記録して承認を待ちましょう
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
        
        {/* Pending Actions Tab */}
        <TabsContent value="pending" className="space-y-4">
          <Card className="border-2 border-amber-200 bg-amber-50/50">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2 text-amber-700">
                ⏳ 承認待ちアクション
              </CardTitle>
              <CardDescription>
                マネージャーの承認を待っているアクションです。承認されると+2ポイントのボーナスが付与されます。
              </CardDescription>
            </CardHeader>
          </Card>
          
          {pendingLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <Skeleton key={i} className="h-32 w-full rounded-xl" />
              ))}
            </div>
          ) : pendingActions && pendingActions.length > 0 ? (
            <div className="space-y-4">
              {pendingActions.map((action: any, index: number) => (
                <Card key={action.id} className="border-2 border-amber-200 bg-white hover:shadow-md transition-all">
                  <CardContent className="p-3 sm:p-4">
                    <div className="flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-4">
                      <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-xl bg-amber-100 flex items-center justify-center shrink-0 text-lg sm:text-xl">
                        ⏳
                      </div>
                      <div className="flex-1 min-w-0 cursor-pointer" onClick={() => setSelectedAction(action.id)}>
                        {action.title && (
                          <h3 className="font-semibold text-base sm:text-lg mb-1 break-words">{action.title}</h3>
                        )}
                        <p className="text-sm sm:text-base text-muted-foreground break-words">{action.content}</p>
                        
                        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mt-2">
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            {formatDistanceToNow(new Date(action.createdAt), { addSuffix: true, locale: ja })}
                          </div>
                          <Badge variant="outline" className="text-xs rounded-lg px-1.5 sm:px-2">
                            <Timer className="h-3 w-3 mr-0.5 sm:mr-1" />
                            {formatDuration(action.durationMinutes)}
                          </Badge>
                          {action.goalId && (
                            <Badge variant="secondary" className="text-xs rounded-lg px-1.5 sm:px-2 max-w-[120px] sm:max-w-none truncate">
                              {getLevelEmoji(action.goalId)} {getGoalTitle(action.goalId)}
                            </Badge>
                          )}
                          <Badge className="text-xs rounded-lg bg-amber-100 text-amber-700 border-amber-200 px-1.5 sm:px-2">
                            承認待ち
                          </Badge>
                        </div>
                        
                        {action.aiMeaning && (
                          <div className="mt-3 p-2 sm:p-3 rounded-xl bg-gradient-to-r from-primary/5 to-chart-3/5 border border-primary/10 text-xs sm:text-sm">
                            <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1">
                              <Sparkles className="h-3 w-3" />
                              経営インパクト
                            </div>
                            {action.aiMeaning}
                          </div>
                        )}
                      </div>
                      <div className="flex sm:flex-col items-center sm:items-end gap-2 sm:gap-2 shrink-0 mt-2 sm:mt-0">
                        <div className="text-center sm:text-right">
                          <div className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-amber-500 to-orange-500 bg-clip-text text-transparent">
                            +{action.contributionValue}
                          </div>
                          <div className="text-xs text-muted-foreground">pt</div>
                        </div>
                        <ReactionButtons actionId={action.id} compact />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="border-2 border-dashed border-muted-foreground/20">
              <CardContent className="flex flex-col items-center justify-center py-12">
                <div className="text-6xl mb-4">✅</div>
                <h3 className="text-xl font-semibold mb-2">承認待ちアクションはありません</h3>
                <p className="text-sm text-muted-foreground">
                  すべてのアクションが処理されています
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
        
        {/* Rejected Actions Tab */}
        <TabsContent value="rejected" className="space-y-4">
          <Card className="border-2 border-red-200 bg-red-50/50">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2 text-red-700">
                ⚠️ 差し戻されたアクション
              </CardTitle>
              <CardDescription>
                マネージャーから差し戻されたアクションです。内容を修正して再申請できます。
              </CardDescription>
            </CardHeader>
          </Card>
          
          {rejectedLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <Skeleton key={i} className="h-32 w-full rounded-xl" />
              ))}
            </div>
          ) : rejectedActions && rejectedActions.length > 0 ? (
            <div className="space-y-4">
              {rejectedActions.map((action: any) => (
                <Card key={action.id} className="border-2 border-red-200 bg-white">
                  <CardContent className="p-3 sm:p-4">
                    <div className="flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-4">
                      <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-xl bg-red-100 flex items-center justify-center shrink-0 text-lg sm:text-xl">
                        ⚠️
                      </div>
                      <div className="flex-1 min-w-0">
                        {action.title && (
                          <h3 className="font-semibold text-base sm:text-lg mb-1 break-words">{action.title}</h3>
                        )}
                        <p className="text-sm sm:text-base text-muted-foreground break-words">{action.content}</p>
                        
                        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mt-2">
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            {formatDistanceToNow(new Date(action.createdAt), { addSuffix: true, locale: ja })}
                          </div>
                          <Badge variant="outline" className="text-xs rounded-lg px-1.5 sm:px-2">
                            <Timer className="h-3 w-3 mr-0.5 sm:mr-1" />
                            {formatDuration(action.durationMinutes)}
                          </Badge>
                          {action.goalId && (
                            <Badge variant="secondary" className="text-xs rounded-lg px-1.5 sm:px-2 max-w-[120px] sm:max-w-none truncate">
                              {getLevelEmoji(action.goalId)} {getGoalTitle(action.goalId)}
                            </Badge>
                          )}
                        </div>
                        
                        {/* Rejection Reason */}
                        {(action.rejectionReason || action.approvalComment) && (
                          <div className="mt-3 p-2 sm:p-3 rounded-lg bg-red-50 border border-red-200">
                            <div className="flex items-center gap-1 text-xs text-red-700 mb-1 font-semibold">
                              📝 差し戻し理由
                            </div>
                            <p className="text-xs sm:text-sm text-red-800">
                              {action.rejectionReason || action.approvalComment}
                            </p>
                          </div>
                        )}
                        
                        {/* Action Buttons */}
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 mt-4 pt-3 border-t">
                          <Button
                            onClick={() => handleOpenEditDialog(action)}
                            className="rounded-xl bg-gradient-to-r from-primary to-chart-3 hover:opacity-90 text-sm"
                          >
                            <Zap className="h-4 w-4 mr-2" />
                            修正して再申請
                          </Button>
                          <Button
                            variant="outline"
                            onClick={() => {
                              setDeleteActionId(action.id);
                            }}
                            className="rounded-xl text-red-600 border-red-200 hover:bg-red-50 text-sm"
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            削除
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="border-2 border-dashed border-muted-foreground/20">
              <CardContent className="flex flex-col items-center justify-center py-12">
                <div className="text-6xl mb-4">✅</div>
                <h3 className="text-xl font-semibold mb-2">差し戻されたアクションはありません</h3>
                <p className="text-sm text-muted-foreground">
                  すべてのアクションが承認されています
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
        
        {/* Collaborations Tab */}
        <TabsContent value="collaborations" className="space-y-4">
          <Card className="border-2 border-blue-200 bg-blue-50/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span>🤝</span> 共同アクション
              </CardTitle>
              <CardDescription>
                他のメンバーがあなたを共同メンバーとして追加したアクション
              </CardDescription>
            </CardHeader>
            <CardContent>
              {collaborationsLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-24 w-full rounded-xl" />
                  ))}
                </div>
              ) : !collaborations || collaborations.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>共同アクションはまだありません</p>
                  <p className="text-sm mt-2">他のメンバーがあなたを共同メンバーに追加すると、ここに表示されます</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {collaborations.map((collab) => {
                    const action = actions?.find(a => a.id === collab.actionId);
                    const owner = users?.find(u => u.id === action?.userId);
                    if (!action) return null;
                    return (
                      <Card key={collab.id} className="hover:shadow-md transition-all">
                        <CardContent className="p-4">
                          <div className="flex items-start gap-4">
                            <div className="h-10 w-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center text-white font-semibold">
                              {(owner?.displayName || owner?.name || "?")[0]}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1 flex-wrap">
                                <span className="font-medium">
                                  {owner?.displayName || owner?.name || "不明"}
                                </span>
                                <Badge className={action.approvalStatus === "approved" ? "bg-green-100 text-green-700" : action.approvalStatus === "rejected" ? "bg-red-100 text-red-700" : "bg-yellow-100 text-yellow-700"}>
                                  {action.approvalStatus === "approved" ? "✅ 承認済み" : action.approvalStatus === "rejected" ? "❌ 却下" : "⏳ 承認待ち"}
                                </Badge>
                                <Badge variant="outline" className="text-xs">
                                  貢献度: {collab.contributionPercent}%
                                </Badge>
                              </div>
                              <h3 className="font-semibold text-lg mb-1">{action.title || "タイトルなし"}</h3>
                              <p className="text-sm text-muted-foreground line-clamp-2 mb-2">{action.content}</p>
                              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1">
                                  <Zap className="h-3 w-3" />
                                  {action.contributionValue || 0}ポイント
                                </span>
                                <span className="flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {action.createdAt && formatDistanceToNow(new Date(action.createdAt), { addSuffix: true, locale: ja })}
                                </span>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Confirmations Tab */}
        <TabsContent value="confirmations" className="space-y-4">
          <Card className="border-2 border-purple-200 bg-purple-50/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span>📢</span> 確認アクション
              </CardTitle>
              <CardDescription>
                あなたに確認が依頼されているアクション
              </CardDescription>
            </CardHeader>
            <CardContent>
              {pendingMentionsLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-24 w-full rounded-xl" />
                  ))}
                </div>
              ) : !pendingMentions || pendingMentions.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Send className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>未確認のアクションはありません</p>
                  <p className="text-sm mt-2">すべてのアクションを確認済みです！</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {pendingMentions.map((mention) => {
                    const action = actions?.find(a => a.id === mention.actionId);
                    const owner = users?.find(u => u.id === action?.userId);
                    if (!action) return null;
                    return (
                      <Card key={mention.id} className="hover:shadow-md transition-all">
                        <CardContent className="p-4">
                          <div className="flex items-start gap-4">
                            <div className="h-10 w-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-semibold">
                              {(owner?.displayName || owner?.name || "?")[0]}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1 flex-wrap">
                                <span className="font-medium">
                                  {owner?.displayName || owner?.name || "不明"}
                                </span>
                                <Badge className={action.approvalStatus === "approved" ? "bg-green-100 text-green-700" : action.approvalStatus === "rejected" ? "bg-red-100 text-red-700" : "bg-yellow-100 text-yellow-700"}>
                                  {action.approvalStatus === "approved" ? "✅ 承認済み" : action.approvalStatus === "rejected" ? "❌ 却下" : "⏳ 承認待ち"}
                                </Badge>
                              </div>
                              <h3 className="font-semibold text-lg mb-1">{action.title || "タイトルなし"}</h3>
                              <p className="text-sm text-muted-foreground line-clamp-2 mb-2">{action.content}</p>
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                  <span className="flex items-center gap-1">
                                    <Zap className="h-3 w-3" />
                                    {action.contributionValue || 0}ポイント
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <Clock className="h-3 w-3" />
                                    {action.createdAt && formatDistanceToNow(new Date(action.createdAt), { addSuffix: true, locale: ja })}
                                  </span>
                                </div>
                                <Button
                                  size="sm"
                                  onClick={() => confirmMention.mutate({ actionId: mention.actionId })}
                                  disabled={confirmMention.isPending}
                                  className="rounded-xl bg-gradient-to-r from-purple-500 to-pink-500"
                                >
                                  {confirmMention.isPending ? (
                                    <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                                  ) : (
                                    <>✅ 確認しました</>
                                  )}
                                </Button>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Create Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="rounded-2xl max-w-lg max-h-[85vh] flex flex-col">
          <DialogHeader className="flex-shrink-0">
            <DialogTitle className="flex items-center gap-2">
              <span>⚡</span> アクションを記録
            </DialogTitle>
            <DialogDescription>
              今日やったことを記録しましょう！
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4 overflow-y-auto flex-1">
            {/* タイトル（定量的な成果を含む一言要約） */}
            <div className="space-y-2">
              <label className="text-sm font-medium">タイトル *</label>
              <Input
                placeholder="例: 大学4校に営業メール送信、新規顧客アポイント獲得3件"
                value={newAction.title}
                onChange={(e) => setNewAction({ ...newAction, title: e.target.value })}
                className="rounded-xl"
              />
              <p className="text-xs text-muted-foreground">
                定量的な成果を含めると、AIがより正確に評価できます
              </p>
            </div>
            {/* 内容（背景、行動内容、関係者、成果などの詳細） */}
            <div className="space-y-2">
              <label className="text-sm font-medium">内容 *</label>
              <Textarea
                placeholder="例: 新規顧客開拓のため、ターゲット大学の担当者に向けてサービス紹介メールを送信。各大学の課題に合わせたカスタマイズ提案を作成し、フォローアップの日程調整まで完了。上司の田中さんにメール文面をレビューしてもらいました。"
                value={newAction.content}
                onChange={(e) => setNewAction({ ...newAction, content: e.target.value })}
                className="min-h-[100px] rounded-xl"
              />
              <p className="text-xs text-muted-foreground">
                背景、行動内容、巻き込んだ人、成果などを詳しく書くと、AIが経営インパクトを評価しやすくなります
              </p>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">関連する目標</label>
              <Select
                value={newAction.goalId?.toString() || "none"}
                onValueChange={(value) => setNewAction({ 
                  ...newAction, 
                  goalId: value === "none" ? undefined : parseInt(value) 
                })}
              >
                <SelectTrigger className="rounded-xl">
                  <SelectValue placeholder="目標を選択（任意）" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="none">なし</SelectItem>
                  {goals?.map(goal => (
                    <SelectItem key={goal.id} value={goal.id.toString()}>
                      {goal.level === "company" ? "🏢" : goal.level === "department" ? "👥" : "👤"} {goal.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {/* 作業時間のみ（難易度・インパクトはAIが後から評価） */}
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-1">
                <Timer className="h-4 w-4" />
                作業時間
              </label>
              <Select
                value={newAction.durationMinutes.toString()}
                onValueChange={(value) => setNewAction({ ...newAction, durationMinutes: parseInt(value) })}
              >
                <SelectTrigger className="rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  {DURATION_OPTIONS.map(opt => (
                    <SelectItem key={opt.value} value={opt.value.toString()}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                難易度とインパクトはAIが自動で評価します
              </p>
            </div>
            {/* Priority & Importance */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium flex items-center gap-1">
                  🚨 優先度
                </label>
                <Select
                  value={newAction.priority}
                  onValueChange={(value: "low" | "medium" | "high" | "urgent") => 
                    setNewAction({ ...newAction, priority: value })
                  }
                >
                  <SelectTrigger className="rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl">
                    {PRIORITY_OPTIONS.map(opt => (
                      <SelectItem key={opt.value} value={opt.value}>
                        <span className="flex items-center gap-2">
                          <span>{opt.emoji}</span>
                          <span>{opt.label}</span>
                          <span className="text-xs text-muted-foreground">({opt.description})</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium flex items-center gap-1">
                  ⭐ 重要度
                </label>
                <Select
                  value={newAction.importance}
                  onValueChange={(value: "low" | "medium" | "high" | "critical") => 
                    setNewAction({ ...newAction, importance: value })
                  }
                >
                  <SelectTrigger className="rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl">
                    {IMPORTANCE_OPTIONS.map(opt => (
                      <SelectItem key={opt.value} value={opt.value}>
                        <span className="flex items-center gap-2">
                          <span>{opt.emoji}</span>
                          <span>{opt.label}</span>
                          <span className="text-xs text-muted-foreground">({opt.description})</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {/* Deadline */}
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-1">
                <Calendar className="h-4 w-4" />
                期限（任意）
              </label>
              <Input
                type="datetime-local"
                value={newAction.deadline}
                onChange={(e) => setNewAction({ ...newAction, deadline: e.target.value })}
                className="rounded-xl"
              />
            </div>
            {/* Mention Users - 確認してほしい人 */}
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-1">
                <Send className="h-4 w-4" />
                確認してほしい人（任意）
              </label>
              <p className="text-xs text-muted-foreground">選択したメンバーに通知が届きます。報連相やレビュー依頼にご利用ください。</p>
              <div className="flex flex-wrap gap-2 p-2 border rounded-xl min-h-[40px]">
                {newAction.mentionUserIds.map(userId => {
                  const u = users?.find(u => u.id === userId);
                  return u ? (
                    <Badge key={userId} variant="secondary" className="flex items-center gap-1">
                      {u.name}
                      <button
                        type="button"
                        onClick={() => setNewAction({
                          ...newAction,
                          mentionUserIds: newAction.mentionUserIds.filter(id => id !== userId)
                        })}
                        className="ml-1 hover:text-destructive"
                      >
                        ×
                      </button>
                    </Badge>
                  ) : null;
                })}
                <Select
                  value=""
                  onValueChange={(value) => {
                    const userId = parseInt(value);
                    if (!newAction.mentionUserIds.includes(userId)) {
                      setNewAction({
                        ...newAction,
                        mentionUserIds: [...newAction.mentionUserIds, userId]
                      });
                    }
                  }}
                >
                  <SelectTrigger className="w-[140px] h-8 rounded-lg text-xs">
                    <SelectValue placeholder="+ 追加" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl">
                    {users?.filter(u => u.id !== user?.id && !newAction.mentionUserIds.includes(u.id)).map(u => (
                      <SelectItem key={u.id} value={u.id.toString()}>
                        {u.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            {/* Collaborators - 共同アクションメンバー */}
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-1">
                <Users className="h-4 w-4" />
                共同アクションメンバー（任意）
              </label>
              <p className="text-xs text-muted-foreground">一緒に取り組んだメンバーを記録できます。</p>
              <div className="flex flex-wrap gap-2 p-2 border rounded-xl min-h-[40px]">
                {newAction.collaboratorUserIds.map(userId => {
                  const u = users?.find(u => u.id === userId);
                  return u ? (
                    <Badge key={userId} variant="outline" className="flex items-center gap-1 bg-chart-2/10">
                      🤝 {u.name}
                      <button
                        type="button"
                        onClick={() => setNewAction({
                          ...newAction,
                          collaboratorUserIds: newAction.collaboratorUserIds.filter(id => id !== userId)
                        })}
                        className="ml-1 hover:text-destructive"
                      >
                        ×
                      </button>
                    </Badge>
                  ) : null;
                })}
                <Select
                  value=""
                  onValueChange={(value) => {
                    const userId = parseInt(value);
                    if (!newAction.collaboratorUserIds.includes(userId)) {
                      setNewAction({
                        ...newAction,
                        collaboratorUserIds: [...newAction.collaboratorUserIds, userId]
                      });
                    }
                  }}
                >
                  <SelectTrigger className="w-[140px] h-8 rounded-lg text-xs">
                    <SelectValue placeholder="+ 追加" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl">
                    {users?.filter(u => u.id !== user?.id && !newAction.collaboratorUserIds.includes(u.id)).map(u => (
                      <SelectItem key={u.id} value={u.id.toString()}>
                        {u.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            {/* Preview Points */}
            <div className="p-3 rounded-xl bg-gradient-to-r from-primary/10 to-chart-3/10 border border-primary/20">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-muted-foreground">基本ポイント（AI評価で追加されます）</span>
                <span className="text-2xl font-bold bg-gradient-to-r from-primary to-chart-3 bg-clip-text text-transparent">
                  +{Math.ceil(newAction.durationMinutes / 15)}
                </span>
              </div>
              <div className="text-xs text-muted-foreground space-y-1 pt-2 border-t border-primary/10">
                <p className="font-medium text-foreground/80">📊 ポイント評価基準（10点満点）:</p>
                <ul className="list-disc list-inside space-y-0.5 pl-1">
                  <li><strong>目標貢献度（AI評価）:</strong> 1-4ポイント</li>
                  <li><strong>難易度ボーナス:</strong> 簡単(0) / 普通(+1) / 難しい(+2) / 重要(+3)</li>
                  <li><strong>称賛ボーナス:</strong> 称賛数(30%) + 内容の濃さ(70%) = 最大3ポイント</li>
                  <li className="text-amber-600">※ 承認済みアクションのみポイントがカウントされます</li>
                </ul>
              </div>
            </div>
          </div>
          <DialogFooter className="flex-shrink-0 border-t pt-4">
            <div className="flex flex-col sm:flex-row gap-2 w-full">
              <Button variant="outline" onClick={() => setIsCreateOpen(false)} className="rounded-xl sm:flex-1">
                キャンセル
              </Button>
              <Button 
                onClick={() => {
                  if (!newAction.title.trim() || !newAction.content.trim()) return;
                  createAction.mutate({
                    title: newAction.title,
                    content: newAction.content,
                    goalId: newAction.goalId,
                    durationMinutes: newAction.durationMinutes,
                    deadline: newAction.deadline || undefined,
                    priority: newAction.priority,
                    importance: newAction.importance,
                    mentionUserIds: newAction.mentionUserIds.length > 0 ? newAction.mentionUserIds : undefined,
                    collaboratorUserIds: newAction.collaboratorUserIds.length > 0 ? newAction.collaboratorUserIds : undefined,
                    actionStatus: "in_progress",
                    skipApproval: true,
                  });
                }}
                disabled={!newAction.title.trim() || !newAction.content.trim() || createAction.isPending}
                className="rounded-xl bg-blue-600 hover:bg-blue-700 sm:flex-1"
              >
                {createAction.isPending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <span className="mr-2">💪</span>
                )}
                実行する
              </Button>
              <Button 
                onClick={() => {
                  if (!newAction.title.trim() || !newAction.content.trim()) return;
                  createAction.mutate({
                    title: newAction.title,
                    content: newAction.content,
                    goalId: newAction.goalId,
                    durationMinutes: newAction.durationMinutes,
                    deadline: newAction.deadline || undefined,
                    priority: newAction.priority,
                    importance: newAction.importance,
                    mentionUserIds: newAction.mentionUserIds.length > 0 ? newAction.mentionUserIds : undefined,
                    collaboratorUserIds: newAction.collaboratorUserIds.length > 0 ? newAction.collaboratorUserIds : undefined,
                    actionStatus: "completed",
                    skipApproval: false,
                  });
                }}
                disabled={!newAction.title.trim() || !newAction.content.trim() || createAction.isPending}
                className="rounded-xl bg-gradient-to-r from-primary to-chart-3 hover:opacity-90 sm:flex-1"
              >
                {createAction.isPending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Zap className="h-4 w-4 mr-2" />
                )}
                完了する
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Action Detail Dialog */}
      <Dialog open={!!selectedAction} onOpenChange={(open) => !open && setSelectedAction(null)}>
        <DialogContent className="rounded-2xl max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span>⚡</span> アクション詳細
            </DialogTitle>
          </DialogHeader>
          {selectedActionData && (
            <div className="space-y-4 py-4">
              <div className="p-4 rounded-xl bg-muted/50">
                <p className="font-medium">{selectedActionData.content}</p>
                <div className="flex items-center gap-2 mt-2 text-sm text-muted-foreground">
                  <Clock className="h-4 w-4" />
                  {format(new Date(selectedActionData.createdAt), "yyyy年M月d日 HH:mm", { locale: ja })}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-gradient-to-br from-primary/10 to-transparent text-center">
                  <div className="text-sm font-medium">{formatDuration(selectedActionData.durationMinutes)}</div>
                  <div className="text-xs text-muted-foreground">作業時間</div>
                </div>
                <div className="p-3 rounded-xl bg-gradient-to-br from-chart-2/10 to-transparent text-center">
                  <div className="text-sm font-medium">
                    {getDifficultyInfo(selectedActionData.difficulty || "medium").emoji} {getDifficultyInfo(selectedActionData.difficulty || "medium").label}
                  </div>
                  <div className="text-xs text-muted-foreground">難易度</div>
                </div>
                <div className="p-3 rounded-xl bg-gradient-to-br from-chart-3/10 to-transparent text-center">
                  <div className="text-sm font-medium">
                    {getImpactInfo(selectedActionData.impact || "medium").emoji} {getImpactInfo(selectedActionData.impact || "medium").label}
                  </div>
                  <div className="text-xs text-muted-foreground">インパクト</div>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 rounded-xl bg-gradient-to-r from-primary/10 to-chart-3/10 border border-primary/20">
                <span className="font-medium">獲得ポイント</span>
                <div className="text-right">
                  <div className="text-3xl font-bold bg-gradient-to-r from-primary to-chart-3 bg-clip-text text-transparent">
                    +{selectedActionData.contributionValue}
                  </div>
                </div>
              </div>

              {selectedActionData.goalId && (
                <div className="p-4 rounded-xl bg-muted/30 border">
                  <div className="flex items-center gap-2 text-sm font-medium mb-1">
                    <Target className="h-4 w-4 text-primary" />
                    関連目標
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {getLevelEmoji(selectedActionData.goalId)} {getGoalTitle(selectedActionData.goalId)}
                  </p>
                </div>
              )}

              {selectedActionData.aiMeaning && (
                <div className="p-4 rounded-xl bg-gradient-to-r from-primary/5 to-chart-3/5 border border-primary/10">
                  <div className="flex items-center gap-2 text-sm font-medium mb-2">
                    <Sparkles className="h-4 w-4 text-primary" />
                    経営インパクト
                  </div>
                  <p className="text-sm">{selectedActionData.aiMeaning}</p>
                </div>
              )}

              {selectedActionData.aiWhyImportant && (
                <div className="p-4 rounded-xl bg-gradient-to-r from-chart-2/5 to-success/5 border border-chart-2/10">
                  <div className="flex items-center gap-2 text-sm font-medium mb-2">
                    <HelpCircle className="h-4 w-4 text-chart-2" />
                    なぜ重要か
                  </div>
                  <p className="text-sm">{selectedActionData.aiWhyImportant}</p>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {!selectedActionData.aiMeaning && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => generateMeaning.mutate({ actionId: selectedActionData.id })}
                    disabled={generateMeaning.isPending}
                    className="rounded-lg"
                  >
                    {generateMeaning.isPending ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4 mr-2" />
                    )}
                    経営インパクトを分析
                  </Button>
                )}
                {!selectedActionData.aiWhyImportant && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => generateWhyImportant.mutate({ actionId: selectedActionData.id })}
                    disabled={generateWhyImportant.isPending}
                    className="rounded-lg"
                  >
                    {generateWhyImportant.isPending ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <HelpCircle className="h-4 w-4 mr-2" />
                    )}
                    なぜ重要かを説明
                  </Button>
                )}
              </div>
              
              <div className="pt-2">
                <ReactionButtons actionId={selectedActionData.id} />
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteActionId} onOpenChange={(open) => !open && setDeleteActionId(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>アクションを削除しますか？</AlertDialogTitle>
            <AlertDialogDescription>
              この操作は取り消せません。関連する貢献ポイントも削除されます。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">キャンセル</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDeleteAction}
              className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              削除する
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      
      {/* Praise Dialog */}
      <Dialog open={praiseDialogOpen} onOpenChange={setPraiseDialogOpen}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span>💖</span> 称賛を送る
            </DialogTitle>
          </DialogHeader>
          {praiseTargetAction && (
            <div className="space-y-4 py-4">
              <div className="p-4 rounded-xl bg-muted/50 border">
                <div className="text-sm text-muted-foreground mb-1">対象アクション</div>
                <p className="font-medium">{praiseTargetAction.content}</p>
                <div className="text-sm text-muted-foreground mt-2">
                  by {praiseTargetAction.userName}
                </div>
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium">メッセージ</label>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => generatePraise.mutate({ actionId: praiseTargetAction.id })}
                    disabled={generatePraise.isPending}
                    className="rounded-lg"
                  >
                    {generatePraise.isPending ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4 mr-2" />
                    )}
                    AIで生成
                  </Button>
                </div>
                <Textarea
                  value={praiseContent}
                  onChange={(e) => setPraiseContent(e.target.value)}
                  placeholder="素晴らしい成果ですね！..."
                  rows={4}
                  className="rounded-xl"
                />
              </div>
            </div>
          )}
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setPraiseDialogOpen(false)} className="rounded-xl">
              キャンセル
            </Button>
            <Button
              onClick={handleSendPraise}
              disabled={!praiseContent.trim() || sendPraise.isPending}
              className="rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600"
            >
              {sendPraise.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Send className="h-4 w-4 mr-2" />
              )}
              送信
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Edit & Resubmit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="rounded-2xl max-w-lg max-h-[85vh] flex flex-col">
          <DialogHeader className="shrink-0">
            <DialogTitle className="flex items-center gap-2">
              ✏️ アクションを修正して再申請
            </DialogTitle>
            <DialogDescription>
              差し戻し理由を確認して、内容を修正してください
            </DialogDescription>
          </DialogHeader>
          
          {editingAction && (
            <>
              {/* Rejection Reason */}
              {editingAction.rejectionReason && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 shrink-0">
                  <div className="flex items-center gap-1 text-xs text-red-700 mb-1 font-semibold">
                    📝 差し戻し理由
                  </div>
                  <p className="text-sm text-red-800">{editingAction.rejectionReason}</p>
                </div>
              )}
              
              <div className="flex-1 overflow-y-auto space-y-4 py-2">
                {/* Title */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">タイトル</label>
                  <Input
                    value={editingAction.title}
                    onChange={(e) => setEditingAction({ ...editingAction, title: e.target.value })}
                    placeholder="例: 大学4校に営業メール送信"
                    className="rounded-xl"
                  />
                </div>
                
                {/* Content */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">内容</label>
                  <Textarea
                    value={editingAction.content}
                    onChange={(e) => setEditingAction({ ...editingAction, content: e.target.value })}
                    placeholder="背景、行動内容、関係者、成果などの詳細..."
                    rows={4}
                    className="rounded-xl"
                  />
                </div>
                
                {/* Goal */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">関連する目標</label>
                  <Select
                    value={editingAction.goalId?.toString() || "none"}
                    onValueChange={(v) => setEditingAction({ 
                      ...editingAction, 
                      goalId: v === "none" ? null : parseInt(v) 
                    })}
                  >
                    <SelectTrigger className="rounded-xl">
                      <SelectValue placeholder="目標を選択" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">目標なし</SelectItem>
                      {goals?.map((goal) => (
                        <SelectItem key={goal.id} value={goal.id.toString()}>
                          {goal.level === "company" ? "🏢" : goal.level === "department" ? "👥" : "👤"} {goal.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                {/* Duration */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">作業時間</label>
                  <Select
                    value={editingAction.durationMinutes.toString()}
                    onValueChange={(v) => setEditingAction({ ...editingAction, durationMinutes: parseInt(v) })}
                  >
                    <SelectTrigger className="rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DURATION_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value.toString()}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                {/* Deadline */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">期限（任意）</label>
                  <Input
                    type="date"
                    value={editingAction.deadline || ""}
                    onChange={(e) => setEditingAction({ ...editingAction, deadline: e.target.value || null })}
                    className="rounded-xl"
                  />
                </div>
              </div>
              
              <DialogFooter className="shrink-0 pt-4 border-t">
                <Button variant="outline" onClick={() => setEditDialogOpen(false)} className="rounded-xl">
                  キャンセル
                </Button>
                {editingAction.rejectionReason ? (
                  <Button
                    onClick={handleSaveAndResubmit}
                    disabled={!editingAction.title.trim() || !editingAction.content.trim() || editAction.isPending || resubmitAction.isPending}
                    className="rounded-xl bg-gradient-to-r from-primary to-chart-3 hover:opacity-90"
                  >
                    {(editAction.isPending || resubmitAction.isPending) ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Rocket className="h-4 w-4 mr-2" />
                    )}
                    修正して再申請
                  </Button>
                ) : (
                  <Button
                    onClick={handleSaveEdit}
                    disabled={!editingAction.title.trim() || !editingAction.content.trim() || editOwnAction.isPending}
                    className="rounded-xl bg-gradient-to-r from-primary to-chart-3 hover:opacity-90"
                  >
                    {editOwnAction.isPending ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Pencil className="h-4 w-4 mr-2" />
                    )}
                    保存
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* 承認者選択ダイアログ */}
      <Dialog open={approverSelectOpen} onOpenChange={setApproverSelectOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Send className="h-5 w-5 text-primary" />
              承認者を選択
            </DialogTitle>
            <DialogDescription>
              このアクションの承認を依頼するマネージャーを選択してください。
              選択したマネージャーのみが承認・却下を行えます。
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-4">
            <Select
              value={selectedApproverId?.toString() || ""}
              onValueChange={(value) => setSelectedApproverId(value ? parseInt(value) : null)}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="承認者を選択..." />
              </SelectTrigger>
              <SelectContent>
                {users?.filter(u => u.position === "manager" || u.position === "ceo").map((manager) => (
                  <SelectItem key={manager.id} value={manager.id.toString()}>
                    <div className="flex items-center gap-2">
                      {manager.position === "ceo" ? (
                        <Crown className="h-4 w-4 text-amber-500" />
                      ) : (
                        <Shield className="h-4 w-4 text-blue-500" />
                      )}
                      <span>{manager.displayName || manager.name}</span>
                      <span className="text-muted-foreground text-xs">
                        ({manager.position === "ceo" ? "CEO" : "マネージャー"})
                      </span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            {!selectedApproverId && (
              <p className="text-xs text-muted-foreground mt-2">
                ※ 承認者を選択しない場合、すべてのマネージャーが承認可能になります
              </p>
            )}
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setApproverSelectOpen(false);
                setCompletingActionId(null);
                setSelectedApproverId(null);
              }}
            >
              キャンセル
            </Button>
            <Button
              onClick={() => {
                if (completingActionId) {
                  completeAction.mutate({
                    id: completingActionId,
                    approvalRequestedToId: selectedApproverId || undefined,
                  });
                }
              }}
              disabled={completeAction.isPending}
              className="bg-green-600 hover:bg-green-700"
            >
              {completeAction.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <CheckCircle className="h-4 w-4 mr-2" />
              )}
              完了して承認依頼
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    </DashboardLayout>
  );
}

// Helper function to calculate preview points
function calculatePreviewPoints(
  difficulty: "easy" | "medium" | "hard" | "critical",
  durationMinutes: number,
  impact: "low" | "medium" | "high" | "critical"
): number {
  const difficultyPoints: Record<string, number> = {
    easy: 1,
    medium: 3,
    hard: 5,
    critical: 10
  };
  
  let timeMultiplier = 1;
  if (durationMinutes >= 240) timeMultiplier = 3;
  else if (durationMinutes >= 120) timeMultiplier = 2;
  else if (durationMinutes >= 60) timeMultiplier = 1.5;
  else if (durationMinutes >= 30) timeMultiplier = 1.2;
  
  const impactBonus: Record<string, number> = {
    low: 0,
    medium: 2,
    high: 5,
    critical: 10
  };
  
  return Math.round(difficultyPoints[difficulty] * timeMultiplier + impactBonus[impact]);
}
