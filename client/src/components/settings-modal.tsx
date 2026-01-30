import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { X, Bell, User, LogOut, LogIn, TrendingUp, TrendingDown, Trash2, Plus, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import type { Stock, PriceAlert } from "@shared/schema";

interface PriceAlertWithStock extends PriceAlert {
  stock: Stock;
}

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  watchlistStocks?: Stock[];
}

export function SettingsModal({ isOpen, onClose, watchlistStocks = [] }: SettingsModalProps) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const [selectedStockId, setSelectedStockId] = useState<string>("");
  const [targetPrice, setTargetPrice] = useState<string>("");
  const [direction, setDirection] = useState<"above" | "below">("above");

  const { data: alerts = [], isLoading: isAlertsLoading } = useQuery<PriceAlertWithStock[]>({
    queryKey: ["/api/alerts"],
    enabled: isAuthenticated,
  });

  const createAlertMutation = useMutation({
    mutationFn: async (data: { stockId: string; targetPrice: number; direction: "above" | "below" }) => {
      const res = await apiRequest("POST", "/api/alerts", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/alerts"] });
      setSelectedStockId("");
      setTargetPrice("");
      setDirection("above");
    },
  });

  const deleteAlertMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/alerts/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/alerts"] });
    },
  });

  const handleCreateAlert = () => {
    if (!selectedStockId || !targetPrice) return;
    const price = parseFloat(targetPrice);
    if (isNaN(price) || price <= 0) return;
    
    createAlertMutation.mutate({
      stockId: selectedStockId,
      targetPrice: price,
      direction,
    });
  };

  const activeAlerts = alerts.filter(a => !a.triggered);
  const triggeredAlerts = alerts.filter(a => a.triggered);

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
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                <Bell className="h-4 w-4" />
                Price Alerts
              </h3>
              {isAuthenticated && activeAlerts.length > 0 && (
                <Badge variant="outline" className="border-primary/30 text-primary">
                  {activeAlerts.length} active
                </Badge>
              )}
            </div>
            
            {!isAuthenticated ? (
              <div className="text-center py-4 rounded-lg bg-black/20 border border-border/30">
                <p className="text-sm text-muted-foreground">
                  Sign in to create and manage price alerts
                </p>
              </div>
            ) : (
              <>
                {watchlistStocks.length === 0 ? (
                  <div className="text-center py-4 border border-dashed border-border/50 rounded-lg">
                    <AlertCircle className="h-6 w-6 mx-auto text-muted-foreground/30 mb-2" />
                    <p className="text-xs text-muted-foreground">
                      Add stocks to your watchlist to create price alerts
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <Select value={selectedStockId} onValueChange={setSelectedStockId}>
                        <SelectTrigger className="text-xs" data-testid="select-stock">
                          <SelectValue placeholder="Select stock" />
                        </SelectTrigger>
                        <SelectContent>
                          {watchlistStocks.map(stock => (
                            <SelectItem key={stock.id} value={stock.id}>
                              {stock.symbol} - ${stock.price.toFixed(2)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      
                      <Select value={direction} onValueChange={(v) => setDirection(v as "above" | "below")}>
                        <SelectTrigger className="text-xs" data-testid="select-direction">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="above">Goes Above</SelectItem>
                          <SelectItem value="below">Goes Below</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  
                    <div className="flex gap-2">
                      <Input
                        type="number"
                        placeholder="Target price"
                        value={targetPrice}
                        onChange={(e) => setTargetPrice(e.target.value)}
                        className="flex-1 text-xs"
                        data-testid="input-target-price"
                      />
                      <Button
                        size="sm"
                        onClick={handleCreateAlert}
                        disabled={!selectedStockId || !targetPrice || createAlertMutation.isPending}
                        data-testid="button-create-alert"
                      >
                        <Plus className="h-3 w-3 mr-1" />
                        Add
                      </Button>
                    </div>
                  </div>
                )}

                {isAlertsLoading ? (
                  <div className="animate-pulse h-12 bg-muted/20 rounded-lg" />
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {activeAlerts.map(alert => (
                      <div
                        key={alert.id}
                        className="flex items-center justify-between rounded-lg bg-black/20 border border-border/30 p-2"
                        data-testid={`alert-${alert.id}`}
                      >
                        <div className="flex items-center gap-2">
                          {alert.direction === "above" ? (
                            <TrendingUp className="h-4 w-4 text-emerald-400" />
                          ) : (
                            <TrendingDown className="h-4 w-4 text-rose-400" />
                          )}
                          <div>
                            <p className="text-sm font-medium text-foreground">{alert.stockSymbol}</p>
                            <p className="text-xs text-muted-foreground">
                              {alert.direction === "above" ? "Above" : "Below"} ${alert.targetPrice.toFixed(2)}
                            </p>
                          </div>
                        </div>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-muted-foreground hover:text-rose-400"
                          onClick={() => deleteAlertMutation.mutate(alert.id)}
                          disabled={deleteAlertMutation.isPending}
                          data-testid={`button-delete-alert-${alert.id}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}

                    {triggeredAlerts.map(alert => (
                      <div
                        key={alert.id}
                        className="flex items-center justify-between rounded-lg bg-primary/10 border border-primary/30 p-2"
                        data-testid={`alert-triggered-${alert.id}`}
                      >
                        <div className="flex items-center gap-2">
                          <AlertCircle className="h-4 w-4 text-primary" />
                          <div>
                            <p className="text-sm font-medium text-foreground">{alert.stockSymbol}</p>
                            <p className="text-xs text-muted-foreground">
                              Hit ${alert.targetPrice.toFixed(2)}
                            </p>
                          </div>
                        </div>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-muted-foreground hover:text-rose-400"
                          onClick={() => deleteAlertMutation.mutate(alert.id)}
                          disabled={deleteAlertMutation.isPending}
                          data-testid={`button-delete-triggered-${alert.id}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}

                    {alerts.length === 0 && watchlistStocks.length > 0 && (
                      <p className="text-xs text-muted-foreground text-center py-2">
                        No alerts yet. Create one above.
                      </p>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
