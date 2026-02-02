import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import GoalsPage from "./pages/Goals";
import ActionsPage from "./pages/Actions";
import FeedbackPage from "./pages/Feedback";
import AdminPage from "./pages/Admin";
import TeamPage from "./pages/Team";
import InvitationsPage from "./pages/Invitations";
import OrganizationPage from "./pages/Organization";
import JoinPage from "./pages/Join";
import FeedPage from "./pages/Feed";
import RankingPage from "./pages/Ranking";
import WeeklySummaryPage from "./pages/WeeklySummary";
import ApprovalsPage from "./pages/Approvals";
import BadgesPage from "./pages/Badges";
import SettingsPage from "./pages/Settings";
import TeamDashboardPage from "./pages/TeamDashboard";
import ActionRequestsPage from "./pages/ActionRequests";
import DeadlineAlertsPage from "./pages/DeadlineAlerts";
import CollaborationsPage from "./pages/Collaborations";
import ConfirmationsPage from "./pages/Confirmations";
import MemberProfilePage from "./pages/MemberProfile";
import TeamDetailPage from "./pages/TeamDetail";
import NotificationSettingsPage from "./pages/NotificationSettings";
import TeamCalendarPage from "./pages/TeamCalendar";
import LoginPage from "./pages/Login";
import SignupPage from "./pages/Signup";

function Router() {
  return (
    <Switch>
      <Route path="/login" component={LoginPage} />
      <Route path="/signup" component={SignupPage} />
      <Route path="/join" component={JoinPage} />
      <Route path="/" component={Home} />
      <Route path="/goals" component={GoalsPage} />
      <Route path="/actions" component={ActionsPage} />
      <Route path="/feedback" component={FeedbackPage} />
      <Route path="/admin" component={AdminPage} />
      <Route path="/team" component={TeamPage} />
      <Route path="/invitations" component={InvitationsPage} />
      <Route path="/organization" component={OrganizationPage} />
      <Route path="/feed" component={FeedPage} />
      <Route path="/ranking" component={RankingPage} />
      <Route path="/weekly-summary" component={WeeklySummaryPage} />
      <Route path="/approvals" component={ApprovalsPage} />
      <Route path="/badges" component={BadgesPage} />
      <Route path="/settings" component={SettingsPage} />
      <Route path="/team-dashboard" component={TeamDashboardPage} />
      <Route path="/action-requests" component={ActionRequestsPage} />
      <Route path="/deadline-alerts" component={DeadlineAlertsPage} />
      <Route path="/collaborations" component={CollaborationsPage} />
      <Route path="/confirmations" component={ConfirmationsPage} />
      <Route path="/member/:id" component={MemberProfilePage} />
      <Route path="/team/:id" component={TeamDetailPage} />
      <Route path="/notification-settings" component={NotificationSettingsPage} />
      <Route path="/team-calendar" component={TeamCalendarPage} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
