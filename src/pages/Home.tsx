import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { 
  Zap, 
  Target, 
  MessageSquareHeart, 
  TrendingUp, 
  Lightbulb,
  ChevronRight,
  Sparkles,
  Clock,
  Trophy,
  Rocket,
  PartyPopper,
  Settings2,
  Eye,
  EyeOff,
  GripVertical,
  X
} from "lucide-react";
import { useLocation } from "wouter";
import { formatDistanceToNow } from "date-fns";
import { ja } from "date-fns/locale";