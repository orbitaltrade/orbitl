import { Rocket, Settings, User, LogIn, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/use-auth";

interface HeaderProps {
  currentTime: string;
  onOpenSettings: () => void;
  onOpenWatchlist: () => void;
  watchlistCount?: number;
}

export function Header({ currentTime, onOpenSettings, onOpenWatchlist, watchlistCount = 0 }: HeaderProps) {
  const { user, isAuthenticated, isLoading } = useAuth();

  return (
    <header className="sticky top-0 z-50 premium-header bg-slate-950">
      <div className="flex h-16 items-center justify-between px-6">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center bg-slate-800 border border-primary/40 gold-glow" style={{ borderRadius: '4px' }}>
              <Rocket className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-luxury" data-testid="text-app-title">
                <span className="text-gold-gradient">ORBITL</span><span className="text-muted-foreground">.APP</span>
              </h1>
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground" data-testid="text-app-subtitle">Trade Momentum</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <Badge variant="outline" className="border-border font-mono text-xs" data-testid="badge-current-time">
            {currentTime}
          </Badge>
          
          <div className="flex items-center gap-1">
            <Button 
              size="icon" 
              variant="ghost" 
              onClick={onOpenWatchlist}
              aria-label="Open watchlist"
              data-testid="button-open-watchlist"
              className="relative"
            >
              <Eye className="h-5 w-5" />
              {watchlistCount > 0 && (
                <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-primary text-[10px] font-bold text-primary-foreground flex items-center justify-center">
                  {watchlistCount > 9 ? '9+' : watchlistCount}
                </span>
              )}
            </Button>
            <Button 
              size="icon" 
              variant="ghost" 
              onClick={onOpenSettings}
              aria-label="Open settings"
              data-testid="button-settings"
            >
              <Settings className="h-5 w-5" />
            </Button>
            
            {!isLoading && (
              isAuthenticated && user ? (
                <div className="flex items-center gap-2 ml-2 pl-2 border-l border-border">
                  {user.profileImageUrl ? (
                    <img 
                      src={user.profileImageUrl} 
                      alt="Profile" 
                      className="h-8 w-8 rounded-full"
                      data-testid="img-user-profile"
                    />
                  ) : (
                    <div className="h-8 w-8 rounded-full bg-slate-700 flex items-center justify-center">
                      <User className="h-4 w-4 text-primary" />
                    </div>
                  )}
                </div>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  className="ml-2"
                  onClick={() => window.location.href = "/api/login"}
                  data-testid="button-header-login"
                >
                  <LogIn className="h-4 w-4 mr-2" />
                  Sign In
                </Button>
              )
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
