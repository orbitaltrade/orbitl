import { Rocket, Fuel, CircleDot, Moon, Clock, Timer } from "lucide-react";
import { useState, useEffect } from "react";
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

function getLiftoffCountdown(): { minutes: number; seconds: number } | null {
  const now = new Date();
  const etFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    hour12: false
  });
  const etParts = etFormatter.formatToParts(now);
  const hour = parseInt(etParts.find(p => p.type === 'hour')?.value || '0');
  const minute = parseInt(etParts.find(p => p.type === 'minute')?.value || '0');
  const second = parseInt(etParts.find(p => p.type === 'second')?.value || '0');
  
  // Market opens at 9:30 AM ET, pre-market starts at 8:30 AM ET
  // Countdown during 8:30-9:30 AM ET (fueling phase)
  if (hour === 8 && minute >= 30) {
    // 8:30 AM - 8:59 AM: counting down to 9:30
    const totalSecondsLeft = (60 - minute) * 60 + (60 - second) - 30 * 60;
    if (totalSecondsLeft > 0) {
      return {
        minutes: Math.floor(totalSecondsLeft / 60),
        seconds: totalSecondsLeft % 60
      };
    }
  } else if (hour === 9 && minute < 30) {
    // 9:00 AM - 9:29 AM: counting down to 9:30
    const totalSecondsLeft = (30 - minute) * 60 - second;
    if (totalSecondsLeft > 0) {
      return {
        minutes: Math.floor(totalSecondsLeft / 60),
        seconds: totalSecondsLeft % 60
      };
    }
  }
  return null;
}

export function ChronoTrigger({ status }: ChronoTriggerProps) {
  const config = phaseConfig[status.phase];
  const Icon = config.icon;
  const [countdown, setCountdown] = useState<{ minutes: number; seconds: number } | null>(null);

  useEffect(() => {
    const updateCountdown = () => {
      setCountdown(getLiftoffCountdown());
    };
    
    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, []);

  const showCountdown = status.phase === "fueling" && countdown !== null;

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
          {showCountdown && (
            <div className="flex items-center gap-2 mb-1" data-testid="liftoff-countdown">
              <Timer className="h-5 w-5 text-amber-400 animate-pulse" />
              <div className="flex flex-col items-end">
                <span className="text-[10px] uppercase tracking-widest text-amber-400/80">T-Minus Liftoff</span>
                <span className="font-mono text-xl font-bold text-amber-400" data-testid="text-countdown">
                  {String(countdown.minutes).padStart(2, '0')}:{String(countdown.seconds).padStart(2, '0')}
                </span>
              </div>
            </div>
          )}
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
