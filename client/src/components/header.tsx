import { Rocket, Settings, User, LogIn, HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/use-auth";

interface HeaderProps {
  currentTime: string;
  onOpenSettings: () => void;
  onOpenTutorial: () => void;
}

export function Header({ currentTime, onOpenSettings, onOpenTutorial }: HeaderProps) {
  const { user, isAuthenticated, isLoading } = useAuth();

  return (
    <header className="sticky top-0 z-50 premium-header backdrop-blur-xl supports-[backdrop-filter]:bg-background/80">
      <div className="flex h-16 items-center justify-between px-6">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center bg-gradient-to-br from-primary/25 to-primary/5 border border-primary/40 gold-glow" style={{ borderRadius: '4px' }}>
              <Rocket className="h-5 w-5 text-primary" />
            </div>
            <div>
              <div className="relative inline-block">
                <h1 className="text-lg font-bold tracking-luxury" data-testid="text-app-title">
                  <span className="text-gold-gradient">ORBITL</span>
                </h1>
                {/* Orbiting circle around the word */}
                <div 
                  className="absolute inset-0 animate-spin pointer-events-none"
                  style={{ 
                    animationDuration: '4s',
                    width: 'calc(100% + 16px)',
                    height: 'calc(100% + 16px)',
                    top: '-8px',
                    left: '-8px'
                  }}
                >
                  <div 
                    className="absolute w-1.5 h-1.5 rounded-full bg-primary"
                    style={{ 
                      top: '0',
                      left: '50%',
                      transform: 'translateX(-50%)',
                      boxShadow: '0 0 6px 2px rgba(247, 181, 0, 0.7)'
                    }}
                  />
                </div>
              </div>
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground" data-testid="text-app-subtitle">Trading Tool</p>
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
              onClick={onOpenTutorial}
              data-testid="button-tutorial"
              title="How to use ORBITL"
            >
              <HelpCircle className="h-5 w-5" />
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
                    <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center">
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
