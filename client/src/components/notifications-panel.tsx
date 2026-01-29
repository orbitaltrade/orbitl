import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { X, Bell, TrendingUp, TrendingDown, Trash2, Plus, AlertCircle, LogIn } from "lucide-react";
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

interface NotificationsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  watchlistStocks: Stock[];
}

export function NotificationsPanel({ isOpen, onClose, watchlistStocks }: NotificationsPanelProps) {
  const { isAuthenticated } = useAuth();
  const [selectedStockId, setSelectedStockId] = useState<string>("");
  const [targetPrice, setTargetPrice] = useState<string>("");
  const [direction, setDirection] = useState<"above" | "below">("above");

  const { data: alerts = [], isLoading } = useQuery<PriceAlertWithStock[]>({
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
      <Card className="relative z-10 w-full max-w-lg border-primary/30 bg-card max-h-[80vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between border-b border-border/50 p-4">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-semibold text-foreground">Price Alerts</h2>
            {isAuthenticated && activeAlerts.length > 0 && (
              <Badge variant="outline" className="border-primary/30 text-primary">
                {activeAlerts.length} active
              </Badge>
            )}
          </div>
          <Button 
            size="icon" 
            variant="ghost" 
            onClick={onClose}
            data-testid="button-close-notifications"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto flex-1">
          {!isAuthenticated ? (
            <div className="text-center py-8">
              <LogIn className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
              <p className="text-sm text-muted-foreground mb-4">
                Sign in to create and manage price alerts
              </p>
              <Button
                onClick={() => window.location.href = "/api/login"}
                data-testid="button-login-alerts"
              >
                <LogIn className="h-4 w-4 mr-2" />
                Sign In
              </Button>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Create New Alert
                </h3>
                
                {watchlistStocks.length === 0 ? (
                  <div className="text-center py-4 border border-dashed border-border/50 rounded-md">
                    <AlertCircle className="h-8 w-8 mx-auto text-muted-foreground/30 mb-2" />
                    <p className="text-sm text-muted-foreground">
                      Add stocks to your watchlist first to create price alerts
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <Select value={selectedStockId} onValueChange={setSelectedStockId}>
                        <SelectTrigger data-testid="select-stock">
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
                        <SelectTrigger data-testid="select-direction">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="above">Goes Above</SelectItem>
                          <SelectItem value="below">Goes Below</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                
                    <div className="flex gap-3">
                      <Input
                        type="number"
                        placeholder="Target price"
                        value={targetPrice}
                        onChange={(e) => setTargetPrice(e.target.value)}
                        className="flex-1"
                        data-testid="input-target-price"
                      />
                      <Button
                        onClick={handleCreateAlert}
                        disabled={!selectedStockId || !targetPrice || createAlertMutation.isPending}
                        data-testid="button-create-alert"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add Alert
                      </Button>
                    </div>
                  </>
                )}
              </div>

              {isLoading ? (
                <div className="space-y-2">
                  {[1, 2].map(i => (
                    <div key={i} className="animate-pulse h-16 bg-muted/20 rounded-lg" />
                  ))}
                </div>
              ) : (
                <>
                  {activeAlerts.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                        Active Alerts
                      </h3>
                      {activeAlerts.map(alert => (
                        <div
                          key={alert.id}
                          className="flex items-center justify-between rounded-lg bg-black/20 border border-border/30 p-3"
                          data-testid={`alert-${alert.id}`}
                        >
                          <div className="flex items-center gap-3">
                            {alert.direction === "above" ? (
                              <TrendingUp className="h-5 w-5 text-emerald-400" />
                            ) : (
                              <TrendingDown className="h-5 w-5 text-rose-400" />
                            )}
                            <div>
                              <p className="font-semibold text-foreground">{alert.stockSymbol}</p>
                              <p className="text-xs text-muted-foreground">
                                {alert.direction === "above" ? "Above" : "Below"} ${alert.targetPrice.toFixed(2)}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">
                              Current: ${alert.stock?.price.toFixed(2)}
                            </span>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 text-muted-foreground hover:text-rose-400"
                              onClick={() => deleteAlertMutation.mutate(alert.id)}
                              disabled={deleteAlertMutation.isPending}
                              data-testid={`button-delete-alert-${alert.id}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {triggeredAlerts.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                        Triggered Alerts
                      </h3>
                      {triggeredAlerts.map(alert => (
                        <div
                          key={alert.id}
                          className="flex items-center justify-between rounded-lg bg-primary/10 border border-primary/30 p-3"
                          data-testid={`alert-triggered-${alert.id}`}
                        >
                          <div className="flex items-center gap-3">
                            <AlertCircle className="h-5 w-5 text-primary" />
                            <div>
                              <p className="font-semibold text-foreground">{alert.stockSymbol}</p>
                              <p className="text-xs text-muted-foreground">
                                Hit ${alert.targetPrice.toFixed(2)} target
                              </p>
                            </div>
                          </div>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-muted-foreground hover:text-rose-400"
                            onClick={() => deleteAlertMutation.mutate(alert.id)}
                            disabled={deleteAlertMutation.isPending}
                            data-testid={`button-delete-triggered-${alert.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}

                  {alerts.length === 0 && (
                    <div className="text-center py-8">
                      <Bell className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
                      <p className="text-sm text-muted-foreground">
                        No price alerts yet. Create one above to get notified when stocks hit your target prices.
                      </p>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </Card>
    </div>
  );
}
