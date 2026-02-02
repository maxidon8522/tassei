import { useAuth } from "@/_core/hooks/useAuth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  useSidebar,
} from "@/components/ui/sidebar";
import { getLoginUrl } from "@/const";
import { useIsMobile } from "@/hooks/useMobile";
import {
  LayoutDashboard, 
  LogOut, 
  PanelLeft, 
  Target, 
  Zap, 
  MessageSquareHeart, 
  Settings, 
  Users,
  Rocket,
  Trophy,
  Ticket,
  Building2,
  Activity,
  FileText,
  Medal,
  CheckCircle2,
  Award,
  ClipboardList,
  AlertTriangle,
  Calendar
} from "lucide-react";
import NotificationBell from "./NotificationBell";
import { Bell } from "lucide-react";
import { CSSProperties, useEffect, useRef, useState } from "react";
import { BarChart3 } from "lucide-react";
import { useLocation } from "wouter";
import { DashboardLayoutSkeleton } from './DashboardLayoutSkeleton';
import { Button } from "./ui/button";

// All menu items in a single flat list
const menuItems = [
  { icon: LayoutDashboard, label: "ダッシュボード", path: "/", emoji: "🏠" },
  { icon: Target, label: "目標管理", path: "/goals", emoji: "🎯" },
  { icon: Zap, label: "アクション", path: "/actions", emoji: "⚡" },
  { icon: MessageSquareHeart, label: "フィードバック", path: "/feedback", emoji: "💝" },
  { icon: Users, label: "チーム", path: "/team", emoji: "👥" },
  { icon: BarChart3, label: "チーム比較", path: "/team-dashboard", emoji: "📊" },
  { icon: Calendar, label: "チームカレンダー", path: "/team-calendar", emoji: "📅" },
  { icon: Building2, label: "組織図", path: "/organization", emoji: "🏢" },
  { icon: Medal, label: "ランキング", path: "/ranking", emoji: "🏆" },
  { icon: FileText, label: "週次サマリー", path: "/weekly-summary", emoji: "📋" },
  { icon: Award, label: "バッジ", path: "/badges", emoji: "🏅" },
];

// Manager/Executive only menu items
const managerMenuItems = [
  { icon: CheckCircle2, label: "承認管理", path: "/approvals", emoji: "✅" },
  { icon: ClipboardList, label: "アクション依頼", path: "/action-requests", emoji: "📋" },
  { icon: AlertTriangle, label: "期限アラート", path: "/deadline-alerts", emoji: "⚠️" },
];

// All members can access action feed
const feedMenuItems = [
  { icon: Activity, label: "アクションフィード", path: "/feed", emoji: "📊" },
];

const adminMenuItems = [
  { icon: Ticket, label: "メンバー招待", path: "/invitations", emoji: "🎫" },
  { icon: Settings, label: "管理者設定", path: "/admin", emoji: "⚙️" },
];

// Settings menu items (all users)
const settingsMenuItems = [
  { icon: Bell, label: "通知設定", path: "/notification-settings", emoji: "🔔" },
  { icon: Settings, label: "アカウント設定", path: "/settings", emoji: "⚙️" },
];

const SIDEBAR_WIDTH_KEY = "sidebar-width";
const DEFAULT_WIDTH = 280;
const MIN_WIDTH = 200;
const MAX_WIDTH = 480;

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarWidth, setSidebarWidth] = useState(() => {
    const saved = localStorage.getItem(SIDEBAR_WIDTH_KEY);
    return saved ? parseInt(saved, 10) : DEFAULT_WIDTH;
  });
  const { isLoading, user } = useAuth();

  useEffect(() => {
    localStorage.setItem(SIDEBAR_WIDTH_KEY, sidebarWidth.toString());
  }, [sidebarWidth]);

  if (isLoading) {
    return <DashboardLayoutSkeleton />
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-background via-secondary/30 to-accent/20">
        <div className="flex flex-col items-center gap-8 p-8 max-w-md w-full animate-pop-in">
          <div className="flex flex-col items-center gap-6">
            <div className="flex flex-col items-center gap-4">
              <img 
                src="/logo-full-light-transparent.png" 
                alt="TASSEI" 
                className="h-28 object-contain animate-float dark:hidden" 
              />
              <img 
                src="/logo-full-dark-transparent.png" 
                alt="TASSEI" 
                className="h-28 object-contain animate-float hidden dark:block" 
              />
              <p className="text-sm text-muted-foreground tracking-widest">達成</p>
            </div>
            <p className="text-base text-muted-foreground text-center max-w-sm leading-relaxed">
              日々の行動を<span className="text-primary font-medium">目標達成</span>への一歩に変える。<br/>
              あなたの成長を可視化するツールです ✨
            </p>
          </div>
          <Button
            onClick={() => {
              window.location.href = getLoginUrl();
            }}
            size="lg"
            className="w-full shadow-lg hover:shadow-xl transition-all bg-gradient-to-r from-primary to-chart-3 hover:opacity-90 text-lg py-6 rounded-xl"
          >
            <Rocket className="h-5 w-5 mr-2" />
            はじめる
          </Button>
          <p className="text-xs text-muted-foreground">
            🎉 今日から目標達成への旅を始めよう
          </p>
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": `${sidebarWidth}px`,
        } as CSSProperties
      }
    >
      <DashboardLayoutContent setSidebarWidth={setSidebarWidth}>
        {children}
      </DashboardLayoutContent>
    </SidebarProvider>
  );
}

type DashboardLayoutContentProps = {
  children: React.ReactNode;
  setSidebarWidth: (width: number) => void;
};

function DashboardLayoutContent({
  children,
  setSidebarWidth,
}: DashboardLayoutContentProps) {
  const { user, logout } = useAuth();
  const [location, setLocation] = useLocation();
  const { state, toggleSidebar } = useSidebar();
  const isCollapsed = state === "collapsed";
  const [isResizing, setIsResizing] = useState(false);
  const sidebarRef = useRef<HTMLDivElement>(null);
  // Build menu based on user role and position
  const isLeadership = user?.position === 'ceo' || user?.position === 'manager';
  const isAdmin = user?.role === 'admin';
  const allMenuItems = [
    ...menuItems,
    ...feedMenuItems,
    ...(isAdmin ? adminMenuItems : []),
  ];
  const activeMenuItem = allMenuItems.find(item => item.path === location);
  const isMobile = useIsMobile();

  useEffect(() => {
    if (isCollapsed) {
      setIsResizing(false);
    }
  }, [isCollapsed]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing) return;

      const sidebarLeft = sidebarRef.current?.getBoundingClientRect().left ?? 0;
      const newWidth = e.clientX - sidebarLeft;
      if (newWidth >= MIN_WIDTH && newWidth <= MAX_WIDTH) {
        setSidebarWidth(newWidth);
      }
    };

    const handleMouseUp = () => {
      setIsResizing(false);
    };

    if (isResizing) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
    }

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [isResizing, setSidebarWidth]);

  return (
    <>
      <div className="relative" ref={sidebarRef}>
        <Sidebar
          collapsible="icon"
          className="border-r border-border/50"
        >
          <SidebarHeader className="h-16 justify-center">
            <div className="flex items-center gap-3 px-2 transition-all w-full">
              <button
                onClick={toggleSidebar}
                className="h-8 w-8 flex items-center justify-center hover:bg-accent rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring shrink-0"
                aria-label="Toggle navigation"
              >
                <PanelLeft className="h-4 w-4 text-muted-foreground" />
              </button>
              {!isCollapsed ? (
                <button
                  onClick={() => setLocation('/')}
                  className="flex items-center min-w-0 hover:opacity-80 transition-opacity cursor-pointer"
                  aria-label="Go to Dashboard"
                >
                  <img 
                    src="/logo-full-light-transparent.png" 
                    alt="TASSEI" 
                    className="h-20 object-contain dark:hidden" 
                  />
                  <img 
                    src="/logo-full-dark-transparent.png" 
                    alt="TASSEI" 
                    className="h-20 object-contain hidden dark:block" 
                  />
                </button>
              ) : (
                <button
                  onClick={() => setLocation('/')}
                  className="flex items-center justify-center hover:opacity-80 transition-opacity cursor-pointer"
                  aria-label="Go to Dashboard"
                >
                  <img 
                    src="/logo-full-light-transparent.png" 
                    alt="TASSEI" 
                    className="h-12 rounded-lg dark:hidden" 
                  />
                  <img 
                    src="/logo-full-dark-transparent.png" 
                    alt="TASSEI" 
                    className="h-12 rounded-lg hidden dark:block" 
                  />
                </button>
              )}
            </div>
          </SidebarHeader>

          <SidebarContent className="overflow-y-auto flex-1">
            {/* Main Menu - Simple div structure */}
            <nav className="p-2 space-y-1">
              {menuItems.map((item, index) => {
                const isActive = location === item.path;
                const hoverColors = [
                  'hover:bg-gradient-to-r hover:from-rose-50 hover:to-orange-50',
                  'hover:bg-gradient-to-r hover:from-amber-50 hover:to-yellow-50',
                  'hover:bg-gradient-to-r hover:from-emerald-50 hover:to-teal-50',
                  'hover:bg-gradient-to-r hover:from-cyan-50 hover:to-blue-50',
                  'hover:bg-gradient-to-r hover:from-violet-50 hover:to-purple-50',
                  'hover:bg-gradient-to-r hover:from-pink-50 hover:to-rose-50',
                ];
                const activeColors = [
                  'bg-gradient-to-r from-rose-100 to-orange-100 text-rose-700',
                  'bg-gradient-to-r from-amber-100 to-yellow-100 text-amber-700',
                  'bg-gradient-to-r from-emerald-100 to-teal-100 text-emerald-700',
                  'bg-gradient-to-r from-cyan-100 to-blue-100 text-cyan-700',
                  'bg-gradient-to-r from-violet-100 to-purple-100 text-violet-700',
                  'bg-gradient-to-r from-pink-100 to-rose-100 text-pink-700',
                ];
                const colorIndex = index % hoverColors.length;
                return (
                  <button
                    key={item.path}
                    onClick={() => setLocation(item.path)}
                    className={`flex items-center gap-2 h-10 px-3 rounded-xl transition-all text-left w-full ${
                      isActive 
                        ? `${activeColors[colorIndex]} shadow-sm font-medium` 
                        : `${hoverColors[colorIndex]} font-normal`
                    }`}
                  >
                    <span className="text-base shrink-0">{item.emoji}</span>
                    <span className="group-data-[collapsible=icon]:hidden truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
            
            {/* Manager/Executive Menu */}
            {(user?.position === 'manager' || user?.position === 'ceo' || user?.role === 'admin') && (
              <nav className="px-2 pb-2">
                <div className="px-3 py-2 text-xs font-semibold text-amber-600 uppercase tracking-wider border-t border-amber-200/50 mb-1 pt-3 group-data-[collapsible=icon]:hidden bg-gradient-to-r from-amber-50/50 to-orange-50/50 -mx-2 px-5">
                  🛡️ マネジメント
                </div>
                <div className="space-y-1">
                  {managerMenuItems.map(item => {
                    const isActive = location === item.path;
                    return (
                      <button
                        key={item.path}
                        onClick={() => setLocation(item.path)}
                        className={`flex items-center gap-2 h-10 px-3 rounded-xl transition-all text-left w-full ${
                          isActive 
                            ? 'bg-gradient-to-r from-amber-100 to-orange-100 text-amber-700 shadow-sm font-medium' 
                            : 'hover:bg-gradient-to-r hover:from-amber-50 hover:to-orange-50 font-normal'
                        }`}
                      >
                        <span className="text-base shrink-0">{item.emoji}</span>
                        <span className="group-data-[collapsible=icon]:hidden truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </nav>
            )}
            
            {user?.role === 'admin' && (
              <nav className="px-2 pb-2">
                <div className="px-3 py-2 text-xs font-semibold text-purple-600 uppercase tracking-wider border-t border-purple-200/50 mb-1 pt-3 group-data-[collapsible=icon]:hidden bg-gradient-to-r from-purple-50/50 to-pink-50/50 -mx-2 px-5">
                  👑 管理者メニュー
                </div>
                <div className="space-y-1">
                  {adminMenuItems.map(item => {
                    const isActive = location === item.path;
                    return (
                      <button
                        key={item.path}
                        onClick={() => setLocation(item.path)}
                        className={`flex items-center gap-2 h-10 px-3 rounded-xl transition-all text-left w-full ${
                          isActive 
                            ? 'bg-gradient-to-r from-purple-100 to-pink-100 text-purple-700 shadow-sm font-medium' 
                            : 'hover:bg-gradient-to-r hover:from-purple-50 hover:to-pink-50 font-normal'
                        }`}
                      >
                        <span className="text-base shrink-0">{item.emoji}</span>
                        <span className="group-data-[collapsible=icon]:hidden truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </nav>
            )}
            
            {/* Settings Menu - All users */}
            <nav className="px-2 pb-2">
              <div className="px-3 py-2 text-xs font-semibold text-slate-500 uppercase tracking-wider border-t border-slate-200/50 mb-1 pt-3 group-data-[collapsible=icon]:hidden bg-gradient-to-r from-slate-50/50 to-gray-50/50 -mx-2 px-5">
                ⚙️ 設定
              </div>
              <div className="space-y-1">
                {settingsMenuItems.map(item => {
                  const isActive = location === item.path;
                  return (
                    <button
                      key={item.path}
                      onClick={() => setLocation(item.path)}
                      className={`flex items-center gap-2 h-10 px-3 rounded-xl transition-all text-left w-full ${
                        isActive 
                          ? 'bg-gradient-to-r from-slate-100 to-gray-100 text-slate-700 shadow-sm font-medium' 
                          : 'hover:bg-gradient-to-r hover:from-slate-50 hover:to-gray-50 font-normal'
                      }`}
                    >
                      <span className="text-base shrink-0">{item.emoji}</span>
                      <span className="group-data-[collapsible=icon]:hidden truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </nav>
          </SidebarContent>

          <SidebarFooter className="p-3">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-accent/50 transition-colors w-full text-left group-data-[collapsible=icon]:justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  {user?.avatarUrl ? (
                    <img 
                      src={user.avatarUrl} 
                      alt={user?.displayName || user?.name || ''}
                      className="h-9 w-9 rounded-full border-2 border-primary/20 shrink-0 object-cover"
                    />
                  ) : (
                    <Avatar className="h-9 w-9 border-2 border-primary/20 shrink-0">
                      <AvatarFallback className="text-xs font-bold bg-gradient-to-br from-primary/20 to-chart-3/20 text-primary">
                        {(user?.displayName || user?.name)?.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  )}
                  <div className="flex-1 min-w-0 group-data-[collapsible=icon]:hidden">
                    <p className="text-sm font-medium truncate leading-none">
                      {user?.displayName || user?.name || "-"}
                    </p>
                    <p className="text-xs text-muted-foreground truncate mt-1.5 flex items-center gap-1">
                      {user?.position === 'ceo' ? '👑 CEO' : user?.position === 'manager' ? '🛡️ マネージャー' : user?.role === 'admin' ? '👑 管理者' : '🌟 メンバー'}
                    </p>
                  </div>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48 rounded-xl">
                <DropdownMenuItem
                  onClick={() => setLocation("/settings")}
                  className="cursor-pointer rounded-lg"
                >
                  <Settings className="mr-2 h-4 w-4" />
                  <span>アカウント設定</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={logout}
                  className="cursor-pointer text-destructive focus:text-destructive rounded-lg"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>ログアウト</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarFooter>
        </Sidebar>
        <div
          className={`absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-primary/20 transition-colors ${isCollapsed ? "hidden" : ""}`}
          onMouseDown={() => {
            if (isCollapsed) return;
            setIsResizing(true);
          }}
          style={{ zIndex: 50 }}
        />
      </div>

      <SidebarInset className="bg-gradient-to-br from-background via-background to-secondary/20">
        {isMobile && (
          <div className="flex border-b border-border/50 h-14 items-center justify-between bg-background/95 px-2 backdrop-blur supports-[backdrop-filter]:backdrop-blur sticky top-0 z-40">
            <div className="flex items-center gap-2">
              <SidebarTrigger className="h-9 w-9 rounded-lg bg-background" />
              <div className="flex items-center gap-3">
                <div className="flex flex-col gap-1">
                  <span className="tracking-tight text-foreground font-medium">
                    {activeMenuItem?.emoji} {activeMenuItem?.label ?? "メニュー"}
                  </span>
                </div>
              </div>
            </div>
            <NotificationBell />
          </div>
        )}
        {!isMobile && (
          <div className="flex justify-end p-2 border-b border-border/30">
            <NotificationBell />
          </div>
        )}
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </SidebarInset>
    </>
  );
}
