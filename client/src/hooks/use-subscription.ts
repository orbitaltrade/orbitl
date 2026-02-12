import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "./use-auth";

interface SubscriptionStatus {
  status: string;
  isPro: boolean;
  subscriptionEndsAt?: string;
}

export function useSubscription() {
  const { isAuthenticated } = useAuth();

  const { data, isLoading } = useQuery<SubscriptionStatus>({
    queryKey: ["/api/subscription/status"],
    enabled: isAuthenticated,
    staleTime: 1000 * 60 * 5,
    retry: false,
  });

  const checkoutMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/subscription/create-checkout");
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      }
    },
  });

  const portalMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/subscription/create-portal");
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      }
    },
  });

  return {
    isPro: data?.isPro ?? false,
    status: data?.status ?? "free",
    subscriptionEndsAt: data?.subscriptionEndsAt,
    isLoading,
    checkout: checkoutMutation.mutate,
    isCheckingOut: checkoutMutation.isPending,
    openPortal: portalMutation.mutate,
    isOpeningPortal: portalMutation.isPending,
  };
}
