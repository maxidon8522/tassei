import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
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
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";
import { trpc } from "@/lib/trpc";

type NewGoal = {
  title: string;
  description: string;
  level: "company" | "department" | "individual";
  parentGoalId?: number | null;
};

export default function Goals() {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newGoal, setNewGoal] = useState<NewGoal>({
    title: "",
    description: "",
    level: "individual",
  });

  // tRPC APIから目標を取得
  const { data: goals, isLoading } = trpc.goal.list.useQuery();

  // 目標作成ミューテーション
  const createGoal = trpc.goal.create.useMutation({
    onSuccess: () => {
      toast.success("目標を作成しました！🎯");
      utils.goal.list.invalidate();
      setIsCreateOpen(false);
      setNewGoal({ title: "", description: "", level: "individual" });
    },
    onError: (error) => {
      toast.error(`目標の作成に失敗しました: ${error.message}`);
    },
  });

  // 目標削除ミューテーション
  const deleteGoal = trpc.goal.delete.useMutation({
    onSuccess: () => {
      toast.success("目標を削除しました");
      utils.goal.list.invalidate();
    },
    onError: (error) => {
      toast.error(`目標の削除に失敗しました: ${error.message}`);
    },
  });

  const companyGoals = goals?.filter((g) => g.level === "company") || [];
  const departmentGoals = goals?.filter((g) => g.level === "department") || [];
  const individualGoals = goals?.filter((g) => g.level === "individual") || [];

  const handleCreateGoal = () => {
    if (!newGoal.title.trim()) {
      toast.error("目標タイトルを入力してください");
      return;
    }
    createGoal.mutate({
      title: newGoal.title,
      description: newGoal.description,
      level: newGoal.level,
      parentGoalId: newGoal.parentGoalId || undefined,
    });
  };

  const renderGoalCard = (goal: NonNullable<typeof goals>[number], depth: number = 0, children: NonNullable<typeof goals> = []) => {
    return (
      <Card
        key={goal.id}
        className="hover:shadow-md transition-all"
        style={{ marginLeft: depth * 20 }}
      >
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <h3 className="font-semibold">{goal.title}</h3>
              {goal.description && (
                <p className="text-sm text-muted-foreground">{goal.description}</p>
              )}
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <Progress value={goal.progress} className="w-20" />
                <span className="text-sm font-medium">{goal.progress}%</span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-muted-foreground hover:text-red-500"
                onClick={(e) => {
                  e.stopPropagation();
                  if (confirm(`「${goal.title}」を削除しますか？`)) {
                    deleteGoal.mutate({ id: goal.id });
                  }
                }}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
          {children.map((child) => renderGoalCard(child, depth + 1, []))}
        </CardContent>
      </Card>
    );
  };

  const renderEmptyState = (
    emoji: string,
    label: string,
    level: "company" | "department" | "individual",
    showButton: boolean = true
  ) => (
    <div className="text-center py-8 text-muted-foreground">
      <div className="text-4xl mb-2">{emoji}</div>
      <p className="text-sm">まだ{label}がありません</p>
      {showButton && (
        <Button
          variant="outline"
          size="sm"
          className="mt-3 rounded-xl"
          onClick={() => {
            setNewGoal({ ...newGoal, level });
            setIsCreateOpen(true);
          }}
        >
          <Plus className="h-4 w-4 mr-2" />
          {label}を作成
        </Button>
      )}
    </div>
  );

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-chart-3 bg-clip-text text-transparent">
              🎯 目標管理
            </h1>
            <p className="text-muted-foreground mt-1">
              組織の目標を管理・追跡します
            </p>
          </div>
          <Button onClick={() => setIsCreateOpen(true)} className="rounded-xl">
            <Plus className="h-4 w-4 mr-2" />
            新規目標
          </Button>
        </div>

        {/* Create Goal Dialog */}
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>新規目標を作成</DialogTitle>
              <DialogDescription>
                目標のタイトルと説明を入力してください
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <Input
                placeholder="目標タイトル"
                value={newGoal.title}
                onChange={(e) => setNewGoal({ ...newGoal, title: e.target.value })}
              />
              <Textarea
                placeholder="目標の説明"
                value={newGoal.description}
                onChange={(e) => setNewGoal({ ...newGoal, description: e.target.value })}
              />
              <Select
                value={newGoal.level}
                onValueChange={(value: "company" | "department" | "individual") =>
                  setNewGoal({ ...newGoal, level: value })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="目標レベル" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="company">全社目標</SelectItem>
                  <SelectItem value="department">部署目標</SelectItem>
                  <SelectItem value="individual">個人目標</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreateOpen(false)}>
                キャンセル
              </Button>
              <Button
                onClick={handleCreateGoal}
                disabled={createGoal.isPending}
              >
                {createGoal.isPending ? "作成中..." : "作成"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Goal Tree */}
        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-16 w-full rounded-xl" />
            <Skeleton className="h-16 w-full rounded-xl" />
            <Skeleton className="h-16 w-full rounded-xl" />
          </div>
        ) : goals && goals.length > 0 ? (
          <Accordion
            type="multiple"
            defaultValue={["company", "department", "individual"]}
            className="space-y-2"
          >
            {/* Company Goals */}
            <AccordionItem value="company" className="border-none">
              <AccordionTrigger className="hover:no-underline py-4 px-4 rounded-xl hover:bg-muted/50 transition-all">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">🏢</span>
                  <span className="font-semibold text-lg">全社目標</span>
                  <Badge variant="secondary" className="rounded-full">
                    {companyGoals.length}
                  </Badge>
                </div>
              </AccordionTrigger>
              <AccordionContent className="pt-2 pb-4">
                {companyGoals.length > 0 ? (
                  <div className="space-y-3">
                    {companyGoals
                      .filter((g) => !g.parentGoalId)
                      .map((goal) => {
                        const children =
                          goals?.filter(
                            (cg) => cg.parentGoalId === goal.id && cg.level === "company"
                          ) || [];
                        return renderGoalCard(goal, 0, children);
                      })}
                  </div>
                ) : (
                  renderEmptyState(
                    "🏢",
                    "全社目標",
                    "company",
                    user?.position === "ceo" ||
                      user?.position === "manager" ||
                      user?.role === "admin"
                  )
                )}
              </AccordionContent>
            </AccordionItem>

            {/* Department Goals */}
            <AccordionItem value="department" className="border-none">
              <AccordionTrigger className="hover:no-underline py-4 px-4 rounded-xl hover:bg-muted/50 transition-all">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">👥</span>
                  <span className="font-semibold text-lg">部署目標</span>
                  <Badge variant="secondary" className="rounded-full">
                    {departmentGoals.length}
                  </Badge>
                </div>
              </AccordionTrigger>
              <AccordionContent className="pt-2 pb-4">
                {departmentGoals.length > 0 ? (
                  <div className="space-y-3">
                    {departmentGoals
                      .filter((g) => !g.parentGoalId)
                      .map((goal) => {
                        const children =
                          goals?.filter(
                            (dg) => dg.parentGoalId === goal.id && dg.level === "department"
                          ) || [];
                        return renderGoalCard(goal, 0, children);
                      })}
                  </div>
                ) : (
                  renderEmptyState("👥", "部署目標", "department")
                )}
              </AccordionContent>
            </AccordionItem>

            {/* Individual Goals */}
            <AccordionItem value="individual" className="border-none">
              <AccordionTrigger className="hover:no-underline py-4 px-4 rounded-xl hover:bg-muted/50 transition-all">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">👤</span>
                  <span className="font-semibold text-lg">個人目標</span>
                  <Badge variant="secondary" className="rounded-full">
                    {individualGoals.length}
                  </Badge>
                </div>
              </AccordionTrigger>
              <AccordionContent className="pt-2 pb-4">
                {individualGoals.length > 0 ? (
                  <div className="space-y-3">
                    {individualGoals
                      .filter((g) => !g.parentGoalId)
                      .map((goal) => {
                        const children =
                          goals?.filter(
                            (ig) => ig.parentGoalId === goal.id && ig.level === "individual"
                          ) || [];
                        return renderGoalCard(goal, 0, children);
                      })}
                  </div>
                ) : (
                  renderEmptyState("👤", "個人目標", "individual")
                )}
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        ) : (
          <Card>
            <CardContent className="p-8 text-center">
              <div className="text-6xl mb-4">🎯</div>
              <h3 className="text-xl font-semibold mb-2">目標がありません</h3>
              <p className="text-muted-foreground mb-4">
                最初の目標を作成して、チームの成長を始めましょう
              </p>
              <Button onClick={() => setIsCreateOpen(true)} className="rounded-xl">
                <Plus className="h-4 w-4 mr-2" />
                目標を作成
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
