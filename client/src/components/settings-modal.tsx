import { useState, useEffect } from "react";
import { X, Bell, User, LogOut, LogIn, Clock, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";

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
  const { toast } = useToast();
  
  const [alertEnabled, setAlertEnabled] = useState(() => {
    const saved = localStorage.getItem("marketOpenAlertEnabled");
    return saved === "true";
  });
  
  const [alertTime, setAlertTime] = useState(() => {
    return localStorage.getItem("marketOpenAlertTime") || "15";
  });
  
  const [soundEnabled, setSoundEnabled] = useState(() => {
    const saved = localStorage.getItem("marketOpenSoundEnabled");
    return saved !== "false";
  });

  useEffect(() => {
    localStorage.setItem("marketOpenAlertEnabled", String(alertEnabled));
  }, [alertEnabled]);

  useEffect(() => {
    localStorage.setItem("marketOpenAlertTime", alertTime);
  }, [alertTime]);

  useEffect(() => {
    localStorage.setItem("marketOpenSoundEnabled", String(soundEnabled));
  }, [soundEnabled]);

  const handleTestAlert = () => {
    if (soundEnabled) {
      const audio = new Audio("data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2teleQAAz/GN/+6E+5+prrGEPSUpTHWy3e2aRQAAfOD0jaP7lOebzrZ6XCoYMWee0OqdYgAAcNbnhHnpjeGo0K5hPyYeP3Om0++NYAAAYc3lgGvjhN+03aRVOSEfSoK03d6bdwAAU8DgfFzcfdu75ZdRNCMkVpG93sqogQAARLXbdE3SdNfB5JBPLyQpZqLA0rmzkAAAOKrSbD/HatXI4YpRKyMtdLfA0Mm8nAAA");
      audio.volume = 0.5;
      audio.play().catch(() => {});
    }
    
    toast({
      title: "Market Open Alert",
      description: `Alert set for ${ALERT_TIMES.find(t => t.value === alertTime)?.label || alertTime + " minutes before"}`,
    });
  };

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
                    <label className="text-xs text-muted-foreground mb-2 block">Alert Timing</label>
                    <Select value={alertTime} onValueChange={setAlertTime}>
                      <SelectTrigger data-testid="select-alert-time">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ALERT_TIMES.map(time => (
                          <SelectItem key={time.value} value={time.value}>
                            {time.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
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
