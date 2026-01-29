import { useState } from "react";
import { X, Bell, User, LogOut, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/hooks/use-auth";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const [priceAlertsEnabled, setPriceAlertsEnabled] = useState(true);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm" 
        onClick={onClose}
      />
      <Card className="relative z-10 w-full max-w-md border-primary/30 bg-card">
        <div className="flex items-center justify-between border-b border-border/50 p-4">
          <h2 className="text-lg font-semibold text-foreground">Settings</h2>
          <Button 
            size="icon" 
            variant="ghost" 
            onClick={onClose}
            data-testid="button-close-settings"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        <div className="p-4 space-y-6">
          <div className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
              <User className="h-4 w-4" />
              Account
            </h3>
            
            {isLoading ? (
              <div className="animate-pulse h-16 bg-muted/20 rounded-lg" />
            ) : isAuthenticated && user ? (
              <div className="flex items-center justify-between rounded-lg bg-black/20 border border-border/30 p-4">
                <div className="flex items-center gap-3">
                  {user.profileImageUrl ? (
                    <img 
                      src={user.profileImageUrl} 
                      alt="Profile" 
                      className="h-10 w-10 rounded-full"
                    />
                  ) : (
                    <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center">
                      <User className="h-5 w-5 text-primary" />
                    </div>
                  )}
                  <div>
                    <p className="font-medium text-foreground">
                      {user.firstName} {user.lastName}
                    </p>
                    <p className="text-xs text-muted-foreground">{user.email}</p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => window.location.href = "/api/logout"}
                  data-testid="button-logout"
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  Logout
                </Button>
              </div>
            ) : (
              <div className="flex items-center justify-between rounded-lg bg-black/20 border border-border/30 p-4">
                <p className="text-sm text-muted-foreground">
                  Sign in to save your alerts and preferences
                </p>
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => window.location.href = "/api/login"}
                  data-testid="button-login"
                >
                  <LogIn className="h-4 w-4 mr-2" />
                  Sign In
                </Button>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
              <Bell className="h-4 w-4" />
              Notifications
            </h3>
            
            <div className="flex items-center justify-between rounded-lg bg-black/20 border border-border/30 p-4">
              <div>
                <p className="font-medium text-foreground">Price Alerts</p>
                <p className="text-xs text-muted-foreground">
                  Get notified when stocks hit your target prices
                </p>
              </div>
              <Switch
                checked={priceAlertsEnabled}
                onCheckedChange={setPriceAlertsEnabled}
                data-testid="switch-price-alerts"
              />
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
