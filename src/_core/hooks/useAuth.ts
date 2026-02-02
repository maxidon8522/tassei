import { trpc } from "@/lib/trpc";
import type { User } from "../../../server/schema";

export function useAuth() {
  const { data: user, isLoading } = trpc.auth.me.useQuery();
  const logoutMutation = trpc.auth.logout.useMutation();
  
  const logout = async () => {
    try {
      await logoutMutation.mutateAsync();
      // Reload the page to clear state
      window.location.reload();
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };
  
  return {
    user: user as User | null | undefined,
    isLoading,
    isAuthenticated: !!user,
    logout,
  };
}
