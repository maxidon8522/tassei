import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useAuth } from "@/_core/hooks/useAuth";
import { toast } from "sonner";

const REACTION_EMOJIS = ["👏", "🎉", "🔥", "❤️", "💪", "⭐"];

interface ReactionButtonsProps {
  actionId: number;
  compact?: boolean;
}

export default function ReactionButtons({ actionId, compact = false }: ReactionButtonsProps) {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();
  const utils = trpc.useUtils();
  
  // Use the enhanced query with user info
  const { data: reactionsWithUsers = {} } = trpc.reaction.byActionWithUsers.useQuery({ actionId });
  
  const addReaction = trpc.reaction.add.useMutation({
    onSuccess: () => {
      utils.reaction.byActionWithUsers.invalidate({ actionId });
      toast.success("リアクションを送信しました！", {
        description: "あなたの応援が届きました 🎉",
      });
    },
    onError: () => {
      toast.error("リアクションの送信に失敗しました");
    },
  });
  
  const removeReaction = trpc.reaction.remove.useMutation({
    onSuccess: () => {
      utils.reaction.byActionWithUsers.invalidate({ actionId });
    },
  });
  
  const handleReaction = (emoji: string) => {
    if (!user) return;
    
    const reactionData = reactionsWithUsers[emoji];
    const hasReacted = reactionData?.users?.some((u: any) => u.id === user.id);
    
    if (hasReacted) {
      removeReaction.mutate({ actionId, emoji });
    } else {
      addReaction.mutate({ actionId, emoji });
    }
    setOpen(false);
  };
  
  // Get total reaction count
  const totalReactions = Object.values(reactionsWithUsers).reduce(
    (sum: number, r: any) => sum + (r?.count || 0),
    0
  );
  
  // Get existing reactions to display
  const existingReactions = Object.entries(reactionsWithUsers)
    .filter(([, data]: [string, any]) => data && data.count > 0)
    .sort((a: any, b: any) => (b[1]?.count || 0) - (a[1]?.count || 0));
  
  // Format user names for tooltip (Slack-style)
  const formatUserNames = (users: { id: number; name: string | null; displayName?: string | null }[]) => {
    if (!users || users.length === 0) return "";
    
    const names = users.map(u => u.displayName || u.name || "ユーザー");
    
    if (names.length === 1) {
      return names[0];
    } else if (names.length === 2) {
      return `${names[0]} と ${names[1]}`;
    } else if (names.length <= 5) {
      const lastPerson = names.pop();
      return `${names.join("、")} と ${lastPerson}`;
    } else {
      const displayNames = names.slice(0, 3);
      const remaining = names.length - 3;
      return `${displayNames.join("、")} と他${remaining}人`;
    }
  };
  
  if (compact) {
    return (
      <TooltipProvider>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 px-2 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg"
            >
              {existingReactions.length > 0 ? (
                <span className="flex items-center gap-1">
                  {existingReactions.slice(0, 3).map(([emoji]) => (
                    <span key={emoji} className="text-sm">{emoji}</span>
                  ))}
                  {totalReactions > 0 && (
                    <span className="text-xs ml-1">{totalReactions}</span>
                  )}
                </span>
              ) : (
                <span className="text-sm">👏</span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-2 rounded-xl" align="start">
            <div className="flex gap-1">
              {REACTION_EMOJIS.map((emoji) => {
                const reactionData = reactionsWithUsers[emoji];
                const hasReacted = user && reactionData?.users?.some((u: any) => u.id === user.id);
                return (
                  <Button
                    key={emoji}
                    variant="ghost"
                    size="sm"
                    className={`h-9 w-9 p-0 rounded-lg hover:scale-125 transition-transform ${
                      hasReacted ? "bg-primary/20" : ""
                    }`}
                    onClick={() => handleReaction(emoji)}
                  >
                    <span className="text-lg">{emoji}</span>
                  </Button>
                );
              })}
            </div>
          </PopoverContent>
        </Popover>
      </TooltipProvider>
    );
  }
  
  return (
    <TooltipProvider>
      <div className="flex flex-wrap gap-1.5">
        {existingReactions.map(([emoji, data]: [string, any]) => {
          const hasReacted = user && data?.users?.some((u: any) => u.id === user.id);
          const userNames = formatUserNames(data?.users || []);
          
          return (
            <Tooltip key={emoji}>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className={`h-7 px-2 rounded-full text-xs ${
                    hasReacted
                      ? "bg-primary/20 border border-primary/30"
                      : "bg-muted/50 hover:bg-muted"
                  }`}
                  onClick={() => handleReaction(emoji)}
                >
                  <span className="mr-1">{emoji}</span>
                  <span>{data?.count || 0}</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent 
                side="top" 
                className="max-w-xs bg-popover text-popover-foreground border shadow-lg rounded-lg p-2"
              >
                <div className="flex items-center gap-2">
                  <span className="text-lg">{emoji}</span>
                  <span className="text-sm">{userNames}</span>
                </div>
              </TooltipContent>
            </Tooltip>
          );
        })}
        
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0 rounded-full bg-muted/50 hover:bg-muted"
            >
              <span className="text-sm">+</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-2 rounded-xl" align="start">
            <div className="flex gap-1">
              {REACTION_EMOJIS.map((emoji) => {
                const reactionData = reactionsWithUsers[emoji];
                const hasReacted = user && reactionData?.users?.some((u: any) => u.id === user.id);
                return (
                  <Button
                    key={emoji}
                    variant="ghost"
                    size="sm"
                    className={`h-9 w-9 p-0 rounded-lg hover:scale-125 transition-transform ${
                      hasReacted ? "bg-primary/20" : ""
                    }`}
                    onClick={() => handleReaction(emoji)}
                  >
                    <span className="text-lg">{emoji}</span>
                  </Button>
                );
              })}
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </TooltipProvider>
  );
}
