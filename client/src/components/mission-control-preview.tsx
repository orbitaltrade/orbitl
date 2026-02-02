import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Card } from "@/components/ui/card";
import { Radio, ArrowRight, TrendingUp, TrendingDown } from "lucide-react";
import { Link } from "wouter";
import type { MissionControlSlotWithStock } from "@shared/schema";

export function MissionControlPreview() {
  const { user } = useAuth();

  const { data: slots = [] } = useQuery<MissionControlSlotWithStock[]>({
    queryKey: ["/api/mission-control"],
    enabled: !!user,
    retry: false,
  });

  const previewSlots = slots.slice(0, 4);

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Radio className="w-4 h-4 text-primary" />
          <h3 className="font-semibold text-sm tracking-wide">MISSION CONTROL</h3>
        </div>
        <Link
          href="/mission-control"
          className="flex items-center gap-1 text-xs text-primary hover:underline"
          data-testid="link-mission-control"
        >
          VIEW ALL
          <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {[0, 1, 2, 3].map((index) => {
          const slot = previewSlots.find(s => s.position === index);

          if (slot) {
            const isPositive = slot.stock.changePercent >= 0;
            return (
              <Link
                key={index}
                href="/mission-control"
                className="block"
              >
                <div
                  className="p-2 rounded-md bg-card border border-border hover:border-primary/50 transition-colors cursor-pointer"
                  data-testid={`preview-slot-${index}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-xs text-primary">
                      {slot.stockSymbol}
                    </span>
                    {isPositive ? (
                      <TrendingUp className="w-3 h-3 text-green-500" />
                    ) : (
                      <TrendingDown className="w-3 h-3 text-red-500" />
                    )}
                  </div>
                  <div className="text-sm font-semibold">${slot.stock.price.toFixed(2)}</div>
                  <div className={`text-xs ${isPositive ? "text-green-500" : "text-red-500"}`}>
                    {isPositive ? "+" : ""}{slot.stock.changePercent.toFixed(1)}%
                  </div>
                </div>
              </Link>
            );
          }

          return (
            <Link
              key={index}
              href="/mission-control"
              className="block"
            >
              <div
                className="p-2 rounded-md border border-dashed border-border hover:border-primary/30 transition-colors cursor-pointer flex items-center justify-center h-[72px]"
                data-testid={`preview-empty-${index}`}
              >
                <span className="text-xs text-muted-foreground">EMPTY</span>
              </div>
            </Link>
          );
        })}
      </div>

      {!user && (
        <p className="text-xs text-muted-foreground mt-2 text-center">
          Sign in to track stocks
        </p>
      )}
    </Card>
  );
}
