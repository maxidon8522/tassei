import { useState, useMemo } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Target,
  User,
  Users,
  Zap,
  CalendarDays,
  CalendarRange,
  Filter,
  X
} from "lucide-react";
import { 
  format, 
  startOfWeek, 
  endOfWeek, 
  startOfMonth, 
  endOfMonth, 
  addDays, 
  addWeeks, 
  subWeeks, 
  addMonths, 
  subMonths,
  isSameDay, 
  isSameMonth,
  isWithinInterval, 
  differenceInDays, 
  eachDayOfInterval,
  getDay
} from "date-fns";
import { ja } from "date-fns/locale";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

// Action status colors
const statusColors: Record<string, string> = {
  planned: "bg-blue-400",
  in_progress: "bg-yellow-400",
  completed: "bg-purple-400",
  approved: "bg-green-500",
  rejected: "bg-red-400",
  draft: "bg-gray-400",
};

// Helper to get status from action (handles both status and actionStatus)
const getActionStatus = (action: any): string => {
  return action.status || action.actionStatus || 'draft';
};

const statusLabels: Record<string, string> = {
  planned: "予定",
  in_progress: "進行中",
  completed: "達成申請中",
  approved: "TASSEI",
  rejected: "却下",
  draft: "下書き",
};

type ViewMode = "week" | "month";

export default function TeamCalendarPage() {
  const { user } = useAuth();
  const [viewMode, setViewMode] = useState<ViewMode>("week");
  const [currentWeekStart, setCurrentWeekStart] = useState(() => 
    startOfWeek(new Date(), { weekStartsOn: 1 }) // Monday start
  );
  const [currentMonth, setCurrentMonth] = useState(() => new Date());
  
  // Filter states
  const [selectedTeamId, setSelectedTeamId] = useState<string>("all");
  const [selectedUserId, setSelectedUserId] = useState<string>("all");

  // Fetch all actions, users, and teams
  const { data: allActions, isLoading: actionsLoading } = trpc.action.all.useQuery({ limit: 500 });
  const { data: users, isLoading: usersLoading } = trpc.user.list.useQuery();
  const { data: teams } = trpc.team.list.useQuery();
  const { data: goals } = trpc.goal.list.useQuery();

  // Filter actions based on selected filters
  const filteredActions = useMemo(() => {
    if (!allActions) return [];
    
    return allActions.filter(action => {
      // Filter by user
      if (selectedUserId !== "all" && action.userId !== parseInt(selectedUserId)) {
        return false;
      }
      
      // Filter by team (need to check user's team)
      if (selectedTeamId !== "all") {
        const actionUser = users?.find(u => u.id === action.userId);
        if (!actionUser || actionUser.teamId !== parseInt(selectedTeamId)) {
          return false;
        }
      }
      
      return true;
    });
  }, [allActions, selectedUserId, selectedTeamId, users]);

  // Filter users based on selected team
  const filteredUsers = useMemo(() => {
    if (!users) return [];
    
    if (selectedTeamId === "all") {
      return users;
    }
    
    return users.filter(u => u.teamId === parseInt(selectedTeamId));
  }, [users, selectedTeamId]);

  // Generate week days
  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => addDays(currentWeekStart, i));
  }, [currentWeekStart]);

  // Generate month calendar days (6 weeks grid)
  const monthCalendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 });
    const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
    
    return eachDayOfInterval({ start: calendarStart, end: calendarEnd });
  }, [currentMonth]);

  // Group filtered actions by user for week view
  const actionsByUser = useMemo(() => {
    if (!filteredActions || !users) return new Map<number, typeof filteredActions>();
    
    const map = new Map<number, typeof filteredActions>();
    
    // Use filtered users if team is selected
    const usersToShow = selectedTeamId !== "all" ? filteredUsers : users;
    
    usersToShow.forEach(u => {
      const userActions = filteredActions.filter(a => {
        // Only include actions that have a deadline or createdAt within the visible range
        const actionDate = a.deadline ? new Date(a.deadline) : new Date(a.createdAt);
        const weekEnd = endOfWeek(currentWeekStart, { weekStartsOn: 1 });
        
        // Check if action overlaps with current week
        const startDate = new Date(a.createdAt);
        const endDate = a.deadline ? new Date(a.deadline) : startDate;
        
        return a.userId === u.id && (
          isWithinInterval(startDate, { start: currentWeekStart, end: weekEnd }) ||
          isWithinInterval(endDate, { start: currentWeekStart, end: weekEnd }) ||
          (startDate <= currentWeekStart && endDate >= weekEnd)
        );
      });
      
      if (userActions.length > 0) {
        map.set(u.id, userActions);
      }
    });
    
    return map;
  }, [filteredActions, users, filteredUsers, selectedTeamId, currentWeekStart]);

  // Group filtered actions by date for month view
  const actionsByDate = useMemo(() => {
    if (!filteredActions) return new Map<string, typeof filteredActions>();
    
    const map = new Map<string, typeof filteredActions>();
    
    filteredActions.forEach(action => {
      // Use deadline if available, otherwise use createdAt
      const actionDate = action.deadline ? new Date(action.deadline) : new Date(action.createdAt);
      const dateKey = format(actionDate, "yyyy-MM-dd");
      
      if (!map.has(dateKey)) {
        map.set(dateKey, []);
      }
      map.get(dateKey)!.push(action);
    });
    
    return map;
  }, [filteredActions]);

  // Get users with actions
  const usersWithActions = useMemo(() => {
    if (!users) return [];
    const usersToShow = selectedTeamId !== "all" ? filteredUsers : users;
    return usersToShow.filter(u => actionsByUser.has(u.id) || selectedUserId === "all");
  }, [users, filteredUsers, selectedTeamId, actionsByUser, selectedUserId]);

  const navigateWeek = (direction: "prev" | "next") => {
    setCurrentWeekStart(prev => 
      direction === "prev" ? subWeeks(prev, 1) : addWeeks(prev, 1)
    );
  };

  const navigateMonth = (direction: "prev" | "next") => {
    setCurrentMonth(prev => 
      direction === "prev" ? subMonths(prev, 1) : addMonths(prev, 1)
    );
  };

  const goToToday = () => {
    if (viewMode === "week") {
      setCurrentWeekStart(startOfWeek(new Date(), { weekStartsOn: 1 }));
    } else {
      setCurrentMonth(new Date());
    }
  };

  const clearFilters = () => {
    setSelectedTeamId("all");
    setSelectedUserId("all");
  };

  const hasActiveFilters = selectedTeamId !== "all" || selectedUserId !== "all";

  // Calculate action bar position and width
  const getActionBarStyle = (action: any) => {
    const startDate = new Date(action.createdAt);
    const endDate = action.deadline ? new Date(action.deadline) : startDate;
    const weekEnd = endOfWeek(currentWeekStart, { weekStartsOn: 1 });
    
    // Clamp dates to visible week
    const visibleStart = startDate < currentWeekStart ? currentWeekStart : startDate;
    const visibleEnd = endDate > weekEnd ? weekEnd : endDate;
    
    // Calculate position (0-6 for days of week)
    const startDay = differenceInDays(visibleStart, currentWeekStart);
    const endDay = differenceInDays(visibleEnd, currentWeekStart);
    
    // Calculate width and left position as percentages
    const left = Math.max(0, startDay) * (100 / 7);
    const width = Math.max(1, (endDay - Math.max(0, startDay) + 1)) * (100 / 7);
    
    return {
      left: `${left}%`,
      width: `${Math.min(width, 100 - left)}%`,
    };
  };

  const getGoalTitle = (goalId: number | null) => {
    if (!goalId || !goals) return null;
    const goal = goals.find(g => g.id === goalId);
    return goal?.title;
  };

  const getUserById = (userId: number) => {
    return users?.find(u => u.id === userId);
  };

  const isLoading = actionsLoading || usersLoading;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-chart-3 bg-clip-text text-transparent flex items-center gap-2">
              📅 チームカレンダー
            </h1>
            <p className="text-muted-foreground mt-1">
              全メンバーのアクションを一覧で確認
            </p>
          </div>
        </div>

        {/* Filter Section - Mobile Optimized */}
        <Card>
          <CardHeader className="pb-3 px-3 sm:px-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <CardTitle className="text-sm font-medium">フィルター</CardTitle>
              </div>
              {hasActiveFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearFilters}
                  className="h-7 px-2 text-xs"
                >
                  <X className="h-3 w-3 mr-1" />
                  クリア
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="pt-0 px-3 sm:px-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap gap-3 sm:gap-4">
              {/* Team Filter */}
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                <Select
                  value={selectedTeamId}
                  onValueChange={(value) => {
                    setSelectedTeamId(value);
                    // Reset user filter when team changes
                    if (value !== "all") {
                      setSelectedUserId("all");
                    }
                  }}
                >
                  <SelectTrigger className="w-full sm:w-[180px] h-9">
                    <SelectValue placeholder="チームを選択" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">すべてのチーム</SelectItem>
                    {teams?.map((team) => (
                      <SelectItem key={team.id} value={team.id.toString()}>
                        {team.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* User Filter */}
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                <Select
                  value={selectedUserId}
                  onValueChange={setSelectedUserId}
                >
                  <SelectTrigger className="w-full sm:w-[180px] h-9">
                    <SelectValue placeholder="メンバーを選択" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">すべてのメンバー</SelectItem>
                    {filteredUsers?.map((u) => (
                      <SelectItem key={u.id} value={u.id.toString()}>
                        {u.displayName || u.name || "名前未設定"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Filter Summary */}
              {hasActiveFilters && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <span>表示中:</span>
                  {selectedTeamId !== "all" && (
                    <Badge variant="secondary" className="text-xs">
                      {teams?.find(t => t.id === parseInt(selectedTeamId))?.name}
                    </Badge>
                  )}
                  {selectedUserId !== "all" && (
                    <Badge variant="secondary" className="text-xs">
                      {users?.find(u => u.id === parseInt(selectedUserId))?.displayName || 
                       users?.find(u => u.id === parseInt(selectedUserId))?.name}
                    </Badge>
                  )}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Calendar Navigation - Mobile Optimized */}
        <Card>
          <CardHeader className="pb-2 px-3 sm:px-6">
            {/* Mobile: Stack vertically, Desktop: Row */}
            <div className="flex flex-col gap-3 sm:gap-4">
              {/* Row 1: Navigation and Title */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1 sm:gap-2">
                  <Button 
                    variant="outline" 
                    size="icon"
                    className="h-8 w-8 sm:h-9 sm:w-9"
                    onClick={() => viewMode === "week" ? navigateWeek("prev") : navigateMonth("prev")}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button 
                    variant="outline" 
                    size="icon"
                    className="h-8 w-8 sm:h-9 sm:w-9"
                    onClick={() => viewMode === "week" ? navigateWeek("next") : navigateMonth("next")}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="sm" onClick={goToToday} className="h-8 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm">
                    今日
                  </Button>
                </div>
                
                <CardTitle className="text-base sm:text-lg">
                  {viewMode === "week" 
                    ? format(currentWeekStart, "yyyy年M月", { locale: ja })
                    : format(currentMonth, "yyyy年M月", { locale: ja })
                  }
                </CardTitle>
                
                {/* View Mode Toggle */}
                <div className="flex items-center border rounded-lg overflow-hidden">
                  <Button
                    variant={viewMode === "week" ? "default" : "ghost"}
                    size="sm"
                    className="rounded-none h-8 sm:h-9 px-2 sm:px-3"
                    onClick={() => setViewMode("week")}
                  >
                    <CalendarRange className="h-4 w-4 sm:mr-1" />
                    <span className="hidden sm:inline">週</span>
                  </Button>
                  <Button
                    variant={viewMode === "month" ? "default" : "ghost"}
                    size="sm"
                    className="rounded-none h-8 sm:h-9 px-2 sm:px-3"
                    onClick={() => setViewMode("month")}
                  >
                    <CalendarDays className="h-4 w-4 sm:mr-1" />
                    <span className="hidden sm:inline">月</span>
                  </Button>
                </div>
              </div>
            </div>
            
            {/* Status Legend - Scrollable on mobile */}
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs sm:text-sm mt-2 overflow-x-auto pb-1">
              {Object.entries(statusLabels).map(([key, label]) => (
                <div key={key} className="flex items-center gap-1 whitespace-nowrap">
                  <div className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded ${statusColors[key]}`} />
                  <span className="text-muted-foreground">{label}</span>
                </div>
              ))}
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Skeleton key={i} className="h-16 w-full rounded-xl" />
                ))}
              </div>
            ) : viewMode === "week" ? (
              /* Week View */
              <div className="overflow-x-auto">
                <div className="min-w-[800px]">
                  {/* Week Header */}
                  <div className="grid grid-cols-[200px_1fr] gap-2 mb-2">
                    <div className="text-sm font-medium text-muted-foreground">メンバー</div>
                    <div className="grid grid-cols-7 gap-1">
                      {weekDays.map((day, i) => (
                        <div 
                          key={i} 
                          className={`text-center text-sm font-medium p-2 rounded ${
                            isSameDay(day, new Date()) 
                              ? "bg-primary text-primary-foreground" 
                              : "text-muted-foreground"
                          }`}
                        >
                          <div>{format(day, "E", { locale: ja })}</div>
                          <div className="text-lg">{format(day, "d")}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* User Rows */}
                  {usersWithActions.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <CalendarIcon className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>この週にはアクションがありません</p>
                    </div>
                  ) : (
                    usersWithActions.map((u) => {
                      const userActions = actionsByUser.get(u.id) || [];
                      return (
                        <div 
                          key={u.id} 
                          className="grid grid-cols-[200px_1fr] gap-2 py-2 border-t"
                        >
                          {/* User Info */}
                          <div className="flex items-center gap-2">
                            <Avatar className="h-8 w-8">
                              <AvatarImage src={u.avatarUrl || undefined} />
                              <AvatarFallback className="bg-primary/10 text-primary text-xs">
                                {(u.displayName || u.name || "?").slice(0, 2)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <p className="text-sm font-medium truncate">
                                {u.displayName || u.name || "名前未設定"}
                              </p>
                              <p className="text-xs text-muted-foreground truncate">
                                {u.department || u.jobTitle || ""}
                              </p>
                            </div>
                          </div>

                          {/* Actions Timeline */}
                          <div className="relative min-h-[60px]">
                            {/* Grid lines */}
                            <div className="absolute inset-0 grid grid-cols-7 gap-1">
                              {weekDays.map((_, i) => (
                                <div key={i} className="border-l border-dashed border-muted first:border-l-0" />
                              ))}
                            </div>

                            {/* Action bars */}
                            <div className="relative space-y-1 pt-1">
                              {userActions.map((action) => {
                                const style = getActionBarStyle(action);
                                const goalTitle = getGoalTitle(action.goalId);
                                return (
                                  <Tooltip key={action.id}>
                                    <TooltipTrigger asChild>
                                      <div
                                        className={`absolute h-6 rounded-md ${statusColors[getActionStatus(action)]} cursor-pointer hover:opacity-80 transition-opacity flex items-center px-2 overflow-hidden`}
                                        style={style}
                                      >
                                        <span className="text-white text-xs font-medium truncate">
                                          {action.title || action.content.substring(0, 20)}
                                        </span>
                                      </div>
                                    </TooltipTrigger>
                                    <TooltipContent side="top" className="max-w-xs">
                                      <div className="space-y-1">
                                        <p className="font-medium">{action.title || "タイトルなし"}</p>
                                        <p className="text-xs text-muted-foreground line-clamp-2">
                                          {action.content}
                                        </p>
                                        <div className="flex items-center gap-2 text-xs">
                                          <Badge variant="outline" className="text-xs">
                                            {statusLabels[getActionStatus(action)]}
                                          </Badge>
                                          {goalTitle && (
                                            <span className="text-muted-foreground flex items-center gap-1">
                                              <Target className="h-3 w-3" />
                                              {goalTitle}
                                            </span>
                                          )}
                                        </div>
                                        {action.deadline && (
                                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                                            <Clock className="h-3 w-3" />
                                            期限: {format(new Date(action.deadline), "M/d", { locale: ja })}
                                          </p>
                                        )}
                                      </div>
                                    </TooltipContent>
                                  </Tooltip>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            ) : (
              /* Month View - Mobile Optimized */
              <div className="overflow-x-auto -mx-3 sm:mx-0 px-3 sm:px-0">
                <div className="min-w-[320px] sm:min-w-[600px]">
                  {/* Month Header */}
                  <div className="grid grid-cols-7 gap-0.5 sm:gap-1 mb-2">
                    {["月", "火", "水", "木", "金", "土", "日"].map((day, i) => (
                      <div 
                        key={i} 
                        className={`text-center text-xs sm:text-sm font-medium p-1 sm:p-2 ${
                          i === 5 ? "text-blue-500" : i === 6 ? "text-red-500" : "text-muted-foreground"
                        }`}
                      >
                        {day}
                      </div>
                    ))}
                  </div>

                  {/* Calendar Grid */}
                  <div className="grid grid-cols-7 gap-0.5 sm:gap-1">
                    {monthCalendarDays.map((day, i) => {
                      const dateKey = format(day, "yyyy-MM-dd");
                      const dayActions = actionsByDate.get(dateKey) || [];
                      const isCurrentMonth = isSameMonth(day, currentMonth);
                      const isToday = isSameDay(day, new Date());
                      const dayOfWeek = getDay(day);
                      const isSaturday = dayOfWeek === 6;
                      const isSunday = dayOfWeek === 0;
                      // Show fewer actions on mobile
                      const maxActionsToShow = window.innerWidth < 640 ? 2 : 3;

                      return (
                        <div
                          key={i}
                          className={`min-h-[60px] sm:min-h-[100px] p-0.5 sm:p-1 border rounded sm:rounded-lg ${
                            isCurrentMonth ? "bg-background" : "bg-muted/30"
                          } ${isToday ? "ring-2 ring-primary" : ""}`}
                        >
                          <div className={`text-[10px] sm:text-sm font-medium mb-0.5 sm:mb-1 text-center sm:text-left ${
                            !isCurrentMonth ? "text-muted-foreground/50" :
                            isSunday ? "text-red-500" :
                            isSaturday ? "text-blue-500" :
                            "text-foreground"
                          }`}>
                            {format(day, "d")}
                          </div>
                          
                          {/* Actions for this day */}
                          <div className="space-y-0.5">
                            {dayActions.slice(0, maxActionsToShow).map((action) => {
                              const actionUser = getUserById(action.userId);
                              return (
                                <Tooltip key={action.id}>
                                  <TooltipTrigger asChild>
                                    <div
                                      className={`${statusColors[getActionStatus(action)]} rounded px-0.5 sm:px-1 py-0.5 cursor-pointer hover:opacity-80 transition-opacity active:opacity-70`}
                                    >
                                      <span className="text-white text-[8px] sm:text-xs truncate block">
                                        {action.title ? action.title.substring(0, 6) : action.content.substring(0, 6)}
                                      </span>
                                    </div>
                                  </TooltipTrigger>
                                  <TooltipContent side="top" className="max-w-[280px] sm:max-w-xs">
                                    <div className="space-y-1">
                                      <p className="font-medium text-sm">{action.title || "タイトルなし"}</p>
                                      <p className="text-xs text-muted-foreground line-clamp-2">
                                        {action.content}
                                      </p>
                                      <div className="flex flex-wrap items-center gap-2 text-xs">
                                        <Badge variant="outline" className="text-xs">
                                          {statusLabels[getActionStatus(action)]}
                                        </Badge>
                                        {actionUser && (
                                          <span className="text-muted-foreground flex items-center gap-1">
                                            <User className="h-3 w-3" />
                                            {actionUser.displayName || actionUser.name}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </TooltipContent>
                                </Tooltip>
                              );
                            })}
                            {dayActions.length > maxActionsToShow && (
                              <div className="text-[8px] sm:text-xs text-muted-foreground text-center">
                                +{dayActions.length - maxActionsToShow}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Summary Stats - Mobile Optimized */}
        <div className="grid grid-cols-2 gap-2 sm:gap-4 md:grid-cols-4">
          <Card>
            <CardContent className="p-3 sm:pt-6 sm:p-6">
              <div className="flex items-center gap-2">
                <div className="p-1.5 sm:p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                  <Zap className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <p className="text-lg sm:text-2xl font-bold">{filteredActions?.length || 0}</p>
                  <p className="text-[10px] sm:text-xs text-muted-foreground">総アクション数</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3 sm:pt-6 sm:p-6">
              <div className="flex items-center gap-2">
                <div className="p-1.5 sm:p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
                  <Target className="h-4 w-4 sm:h-5 sm:w-5 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <p className="text-lg sm:text-2xl font-bold">
                    {filteredActions?.filter(a => getActionStatus(a) === "approved").length || 0}
                  </p>
                  <p className="text-[10px] sm:text-xs text-muted-foreground">TASSEI</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3 sm:pt-6 sm:p-6">
              <div className="flex items-center gap-2">
                <div className="p-1.5 sm:p-2 bg-yellow-100 dark:bg-yellow-900/30 rounded-lg">
                  <Clock className="h-4 w-4 sm:h-5 sm:w-5 text-yellow-600 dark:text-yellow-400" />
                </div>
                <div>
                  <p className="text-lg sm:text-2xl font-bold">
                    {filteredActions?.filter(a => getActionStatus(a) === "in_progress").length || 0}
                  </p>
                  <p className="text-[10px] sm:text-xs text-muted-foreground">進行中</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3 sm:pt-6 sm:p-6">
              <div className="flex items-center gap-2">
                <div className="p-1.5 sm:p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                  <Users className="h-4 w-4 sm:h-5 sm:w-5 text-purple-600 dark:text-purple-400" />
                </div>
                <div>
                  <p className="text-lg sm:text-2xl font-bold">{usersWithActions.length}</p>
                  <p className="text-[10px] sm:text-xs text-muted-foreground">アクティブ</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
