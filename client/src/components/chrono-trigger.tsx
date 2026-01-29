import { Rocket, Fuel, CircleDot, Moon, Clock } from "lucide-react";
import type { MarketStatus, MarketPhase } from "@shared/schema";

interface ChronoTriggerProps {
  status: MarketStatus;
}

const phaseConfig: Record<MarketPhase, { 
  icon: typeof Rocket; 
  bgClass: string; 
  glowClass: string;
  textColor: string;
  borderColor: string;
}> = {
  fueling: {
    icon: Fuel,
    bgClass: "bg-gradient-to-r from-amber-500/20 via-yellow-500/30 to-amber-500/20",
    glowClass: "pulse-gold",
    textColor: "text-amber-400",
    borderColor: "border-amber-500/40"
  },
  liftoff: {
    icon: Rocket,
    bgClass: "bg-gradient-to-r from-emerald-500/20 via-green-500/30 to-emerald-500/20",
    glowClass: "pulse-green",
    textColor: "text-emerald-400",
    borderColor: "border-emerald-500/40"
  },
  orbit: {
    icon: CircleDot,
    bgClass: "bg-gradient-to-r from-slate-400/15 via-slate-300/20 to-slate-400/15",
    glowClass: "",
    textColor: "text-slate-300",
    borderColor: "border-slate-400/30"
  },
  closed: {
    icon: Moon,
    bgClass: "bg-gradient-to-r from-slate-600/15 via-slate-500/20 to-slate-600/15",
    glowClass: "",
    textColor: "text-slate-500",
    borderColor: "border-slate-600/30"
  }
};

export function ChronoTrigger({ status }: ChronoTriggerProps) {
  const config = phaseConfig[status.phase];
  const Icon = config.icon;

  return (
    <div 
      className={`relative overflow-hidden rounded-lg border ${config.borderColor} ${config.bgClass} ${config.glowClass} p-6`}
      data-testid="chrono-trigger"
    >
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/20" />
      
      <div className="relative flex items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className={`flex h-14 w-14 items-center justify-center rounded-full border ${config.borderColor} bg-black/30`}>
            <Icon className={`h-7 w-7 ${config.textColor}`} />
          </div>
          
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <span className={`text-xs font-semibold uppercase tracking-widest ${config.textColor}`} data-testid="text-market-phase">
                {status.phase === "fueling" && "Pre-Market Fueling"}
                {status.phase === "liftoff" && "Market Open"}
                {status.phase === "orbit" && "Mid-Day Orbit"}
                {status.phase === "closed" && "Market Closed"}
              </span>
              <div className={`h-2 w-2 rounded-full ${config.textColor} animate-pulse`} style={{ backgroundColor: 'currentColor' }} />
            </div>
            <h2 className="text-xl font-bold tracking-tight text-foreground" data-testid="text-status">
              {status.statusText}
            </h2>
            <p className="text-sm text-muted-foreground" data-testid="text-description">
              {status.description}
            </p>
          </div>
        </div>

        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Clock className="h-4 w-4" />
            <span className="font-mono text-sm" data-testid="text-time-remaining">{status.timeRemaining}</span>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <div className={`h-2 w-2 rounded-full ${status.actionsEnabled.watchlist ? 'bg-emerald-500' : 'bg-slate-600'}`} />
              <span className="text-xs text-muted-foreground">Watchlist</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className={`h-2 w-2 rounded-full ${status.actionsEnabled.trade ? 'bg-emerald-500' : 'bg-slate-600'}`} />
              <span className="text-xs text-muted-foreground">Trading</span>
            </div>
          </div>
        </div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
    </div>
  );
}
