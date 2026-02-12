import { X, Bell, User, LogOut, LogIn, Clock, Volume2, VolumeX, Check, Zap, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/hooks/use-auth";
import { useSubscription } from "@/hooks/use-subscription";
import { useToast } from "@/hooks/use-toast";
import { useMarketAlerts } from "@/hooks/use-market-alerts";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const ALERT_TIMES = [
  { value: "60", label: "1 hour before" },
  { value: "45", label: "45 minutes before" },
  { value: "30", label: "30 minutes before" },
  { value: "15", label: "15 minutes before" },
  { value: "10", label: "10 minutes before" },
  { value: "5", label: "5 minutes before" },
  { value: "1", label: "1 minute before" },
];

export function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const { isPro, checkout, isCheckingOut, openPortal, isOpeningPortal } = useSubscription();
  const { toast } = useToast();
  const { 
    settings, 
    setAlertEnabled, 
    setSoundEnabled, 
    toggleAlertTime, 
    playTestSound 
  } = useMarketAlerts();
  
  const { alertEnabled, alertTimes, soundEnabled } = settings;

  const handleTestAlert = () => {
    playTestSound();
    
    const selectedLabels = alertTimes
      .map(t => ALERT_TIMES.find(at => at.value === t)?.label)
      .filter(Boolean)
      .join(", ");
    
    toast({
      title: "Market Open Alert",
      description: `Alerts set for: ${selectedLabels}`,
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div 
        className="absolute inset-0 bg-black" 
        onClick={onClose}
      />
      <Card className="relative z-10 w-full max-w-md border-primary/30 bg-black">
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
                    <div className="h-10 w-10 rounded-full bg-white/10 flex items-center justify-center">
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
                  Sign in to save your preferences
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

          {isAuthenticated && (
            <div className="space-y-4">
              <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                <Zap className="h-4 w-4" />
                Subscription
              </h3>
              <div className="flex items-center justify-between rounded-lg bg-black/20 border border-border/30 p-4">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-foreground">
                      {isPro ? "ASCEND Pro" : "Free Plan"}
                    </p>
                    <Badge variant={isPro ? "default" : "outline"} className={isPro ? "bg-primary text-primary-foreground" : ""}>
                      {isPro ? "Active" : "Limited"}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {isPro ? "Unlimited access to all features" : "Viewing top 3 stocks only"}
                  </p>
                </div>
                {isPro ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openPortal()}
                    disabled={isOpeningPortal}
                    data-testid="button-manage-subscription"
                  >
                    <CreditCard className="h-4 w-4 mr-2" />
                    {isOpeningPortal ? "Loading..." : "Manage"}
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    onClick={() => checkout()}
                    disabled={isCheckingOut}
                    data-testid="button-upgrade-settings"
                  >
                    <Zap className="h-4 w-4 mr-2" />
                    {isCheckingOut ? "Loading..." : "Upgrade"}
                  </Button>
                )}
              </div>
            </div>
          )}

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                <Bell className="h-4 w-4" />
                Market Open Alert
              </h3>
              {alertEnabled && (
                <Badge variant="outline" className="border-primary/30 text-primary">
                  Active
                </Badge>
              )}
            </div>

            <div className="rounded-lg bg-black/20 border border-border/30 p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Clock className="h-5 w-5 text-primary" />
                  <div>
                    <p className="text-sm font-medium text-foreground">Enable Alert</p>
                    <p className="text-xs text-muted-foreground">Get notified before market opens at 9:30 AM ET</p>
                  </div>
                </div>
                <Switch
                  checked={alertEnabled}
                  onCheckedChange={setAlertEnabled}
                  data-testid="switch-alert-enabled"
                />
              </div>

              {alertEnabled && (
                <>
                  <div className="border-t border-border/30 pt-4">
                    <label className="text-xs text-muted-foreground mb-2 block">Alert Timing (select multiple)</label>
                    <div className="grid grid-cols-2 gap-2">
                      {ALERT_TIMES.map(time => (
                        <button
                          key={time.value}
                          type="button"
                          onClick={() => toggleAlertTime(time.value)}
                          className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors ${
                            alertTimes.includes(time.value)
                              ? "bg-primary/20 border border-primary/50 text-primary"
                              : "bg-black/20 border border-border/30 text-muted-foreground hover:border-border/50"
                          }`}
                          data-testid={`checkbox-alert-time-${time.value}`}
                        >
                          <div className={`h-4 w-4 rounded border flex items-center justify-center ${
                            alertTimes.includes(time.value)
                              ? "bg-primary border-primary"
                              : "border-muted-foreground/50"
                          }`}>
                            {alertTimes.includes(time.value) && (
                              <Check className="h-3 w-3 text-black" />
                            )}
                          </div>
                          {time.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {soundEnabled ? (
                        <Volume2 className="h-5 w-5 text-primary" />
                      ) : (
                        <VolumeX className="h-5 w-5 text-muted-foreground" />
                      )}
                      <div>
                        <p className="text-sm font-medium text-foreground">Sound</p>
                        <p className="text-xs text-muted-foreground">Play sound when alert triggers</p>
                      </div>
                    </div>
                    <Switch
                      checked={soundEnabled}
                      onCheckedChange={setSoundEnabled}
                      data-testid="switch-sound-enabled"
                    />
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleTestAlert}
                    className="w-full"
                    data-testid="button-test-alert"
                  >
                    <Bell className="h-4 w-4 mr-2" />
                    Test Alert
                  </Button>
                </>
              )}
            </div>

            <p className="text-xs text-muted-foreground text-center">
              Catch early moonshots by being ready when the market opens
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
