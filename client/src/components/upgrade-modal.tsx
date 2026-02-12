import { Lock, Zap, BarChart3, Brain, Star, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useSubscription } from "@/hooks/use-subscription";
import { useAuth } from "@/hooks/use-auth";

interface UpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function UpgradeModal({ isOpen, onClose }: UpgradeModalProps) {
  const { checkout, isCheckingOut } = useSubscription();
  const { isAuthenticated } = useAuth();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4" onClick={onClose}>
      <div 
        className="w-full max-w-md bg-slate-950 border border-primary/30 rounded-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        data-testid="upgrade-modal"
      >
        <div className="bg-gradient-to-r from-primary/20 to-transparent border-b border-primary/20 px-6 py-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="h-10 w-10 rounded-md bg-primary/20 border border-primary/40 flex items-center justify-center">
              <Zap className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white" data-testid="text-upgrade-title">ASCEND Pro</h2>
              <p className="text-xs text-muted-foreground">Unlock full trading power</p>
            </div>
          </div>
        </div>

        <div className="px-6 py-5 space-y-4">
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <BarChart3 className="h-4 w-4 text-primary mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-white">Unlimited Stock Access</p>
                <p className="text-xs text-muted-foreground">View all stocks in every mission pack</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Brain className="h-4 w-4 text-primary mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-white">AI Analysis</p>
                <p className="text-xs text-muted-foreground">AI-powered catalysts and trading insights</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Star className="h-4 w-4 text-primary mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-white">Key Levels & Pivot Points</p>
                <p className="text-xs text-muted-foreground">Full technical analysis with support/resistance</p>
              </div>
            </div>
          </div>

          <div className="border border-border rounded-md p-4 bg-black/50">
            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-bold text-white">$9.99</span>
              <span className="text-sm text-muted-foreground">/month</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">Cancel anytime. No commitment.</p>
          </div>

          {isAuthenticated ? (
            <Button
              className="w-full"
              onClick={() => checkout()}
              disabled={isCheckingOut}
              data-testid="button-upgrade-checkout"
            >
              {isCheckingOut ? "Redirecting..." : "Upgrade to Pro"}
            </Button>
          ) : (
            <Button
              className="w-full"
              onClick={() => window.location.href = "/api/login"}
              data-testid="button-upgrade-login"
            >
              <LogIn className="h-4 w-4 mr-2" />
              Sign In to Upgrade
            </Button>
          )}

          <button
            onClick={onClose}
            className="w-full text-center text-xs text-muted-foreground hover:text-white transition-colors py-1"
            data-testid="button-upgrade-dismiss"
          >
            Continue with free access
          </button>
        </div>
      </div>
    </div>
  );
}

export function UpgradeBanner({ onUpgrade }: { onUpgrade: () => void }) {
  return (
    <div 
      className="flex items-center justify-between gap-3 px-4 py-2.5 bg-black border border-primary/20 rounded-lg cursor-pointer hover-elevate"
      onClick={onUpgrade}
      data-testid="upgrade-banner"
    >
      <div className="flex items-center gap-2">
        <Lock className="h-3.5 w-3.5 text-primary" />
        <span className="text-xs font-medium text-muted-foreground">
          Free plan: showing top 3 stocks
        </span>
      </div>
      <Badge variant="outline" className="border-primary/40 text-primary text-[10px]">
        Upgrade
      </Badge>
    </div>
  );
}
