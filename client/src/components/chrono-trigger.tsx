import { Clock, Timer, Bell, BellOff } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import type { MarketStatus, MarketPhase } from "@shared/schema";
import moonIconImg from "@assets/moon_1769816752852.png";
import sunIconImg from "@assets/sun_1769817071164.png";
import morningIconImg from "@assets/morning_1769817177163.png";

interface ChronoTriggerProps {
  status: MarketStatus;
}

const phaseConfig: Record<MarketPhase, { 
  bgClass: string; 
  glowClass: string;
  textColor: string;
  borderColor: string;
}> = {
  fueling: {
    bgClass: "bg-gradient-to-r from-amber-500/20 via-yellow-500/30 to-amber-500/20",
    glowClass: "pulse-gold",
    textColor: "text-amber-400",
    borderColor: "border-amber-500/40"
  },
  liftoff: {
    bgClass: "bg-gradient-to-r from-emerald-500/20 via-green-500/30 to-emerald-500/20",
    glowClass: "pulse-green",
    textColor: "text-emerald-400",
    borderColor: "border-emerald-500/40"
  },
  orbit: {
    bgClass: "bg-gradient-to-r from-slate-400/15 via-slate-300/20 to-slate-400/15",
    glowClass: "",
    textColor: "text-slate-300",
    borderColor: "border-slate-400/30"
  },
  closed: {
    bgClass: "bg-gradient-to-r from-slate-600/15 via-slate-500/20 to-slate-600/15",
    glowClass: "",
    textColor: "text-slate-500",
    borderColor: "border-slate-600/30"
  }
};

// Returns which icon to show: 0 = sunrise (morning), 1 = sun (midday), 2 = moon (closed/night)
function getTimeOfDayIconPosition(): number {
  const now = new Date();
  const etFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    hour: 'numeric',
    minute: 'numeric',
    hour12: false
  });
  const etParts = etFormatter.formatToParts(now);
  const hour = parseInt(etParts.find(p => p.type === 'hour')?.value || '0');
  
  // Before 10:30 AM - Sunrise (morning)
  if (hour < 10 || (hour === 10 && parseInt(etParts.find(p => p.type === 'minute')?.value || '0') < 30)) {
    return 0; // sunrise
  }
  // 10:30 AM onwards - Full sun (midday/afternoon)
  return 1; // sun
}

function getMarketOpenCountdown(): string | null {
  const now = new Date();
  const etFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  
  const parts = etFormatter.formatToParts(now);
  const getPart = (type: string) => parts.find(p => p.type === type)?.value || '0';
  
  const etYear = parseInt(getPart('year'));
  const etMonth = parseInt(getPart('month')) - 1;
  const etDay = parseInt(getPart('day'));
  const etHour = parseInt(getPart('hour'));
  const etMinute = parseInt(getPart('minute'));
  const etDayOfWeek = new Date(etYear, etMonth, etDay).getDay();
  
  const marketOpenHour = 9;
  const marketOpenMinute = 30;
  const marketCloseHour = 16;
  
  const isBeforeOpen = etHour < marketOpenHour || (etHour === marketOpenHour && etMinute < marketOpenMinute);
  const isAfterClose = etHour >= marketCloseHour;
  const isWeekend = etDayOfWeek === 0 || etDayOfWeek === 6;
  const isMarketOpen = !isWeekend && !isBeforeOpen && !isAfterClose;
  
  if (isMarketOpen) {
    return null;
  }
  
  let daysToAdd = 0;
  if (isWeekend) {
    daysToAdd = etDayOfWeek === 0 ? 1 : 2;
  } else if (isAfterClose) {
    daysToAdd = etDayOfWeek === 5 ? 3 : 1;
  }
  
  const nextOpen = new Date(etYear, etMonth, etDay + daysToAdd, marketOpenHour, marketOpenMinute, 0, 0);
  const etOffset = new Date().toLocaleString('en-US', { timeZone: 'America/New_York' });
  const localOffset = new Date().toLocaleString('en-US');
  const diff = new Date(localOffset).getTime() - new Date(etOffset).getTime();
  
  const targetTime = new Date(nextOpen.getTime() + diff);
  const remaining = targetTime.getTime() - now.getTime();
  
  if (remaining <= 0) return null;
  
  const hours = Math.floor(remaining / (1000 * 60 * 60));
  const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((remaining % (1000 * 60)) / 1000);
  
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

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
  // Icon based on market phase:
  // fueling (pre-market) = sunrise, liftoff/orbit (market open) = full sun, closed = moon
  const getIconForPhase = () => {
    switch (status.phase) {
      case "fueling": return 0; // sunrise
      case "liftoff": return 1; // full sun
      case "orbit": return 1; // full sun
      case "closed": return 2; // moon
      default: return 1;
    }
  };
  const iconPosition = getIconForPhase();
  const [countdown, setCountdown] = useState<{ minutes: number; seconds: number } | null>(null);
  const [marketCountdown, setMarketCountdown] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(() => {
    const saved = localStorage.getItem('marketOpenSoundEnabled');
    return saved !== 'false';
  });
  const hasPlayedRef = useRef(false);

  // Market open countdown
  useEffect(() => {
    const updateMarketCountdown = () => {
      setMarketCountdown(getMarketOpenCountdown());
    };
    updateMarketCountdown();
    const interval = setInterval(updateMarketCountdown, 1000);
    return () => clearInterval(interval);
  }, []);

  // Check for 9:20 AM ET notification
  useEffect(() => {
    if (!soundEnabled) {
      hasPlayedRef.current = false;
      return;
    }

    const checkNotificationTime = () => {
      const now = new Date();
      const etFormatter = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/New_York',
        hour: 'numeric',
        minute: 'numeric',
        hour12: false
      });
      const etParts = etFormatter.formatToParts(now);
      const hour = parseInt(etParts.find(p => p.type === 'hour')?.value || '0');
      const minute = parseInt(etParts.find(p => p.type === 'minute')?.value || '0');

      // 9:20 AM ET - 10 minutes before market opens
      if (hour === 9 && minute === 20 && !hasPlayedRef.current) {
        hasPlayedRef.current = true;
        const { play920Sound } = require('@/hooks/use-market-alerts');
        play920Sound();
      }
      // Reset at 9:21 so it can play again next day
      if (hour === 9 && minute === 21) {
        hasPlayedRef.current = false;
      }
    };

    const interval = setInterval(checkNotificationTime, 1000);
    return () => clearInterval(interval);
  }, [soundEnabled]);

  const toggleSound = () => {
    const newValue = !soundEnabled;
    setSoundEnabled(newValue);
    localStorage.setItem('marketOpenSoundEnabled', String(newValue));
  };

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
          <div className={`flex h-14 w-14 items-center justify-center rounded-full border ${config.borderColor} bg-black/30 overflow-hidden`}>
            {status.phase === "closed" ? (
              <img 
                src={moonIconImg} 
                alt="Moon" 
                className="h-12 w-12 object-contain"
              />
            ) : iconPosition === 1 ? (
              <img 
                src={sunIconImg} 
                alt="Sun" 
                className="h-12 w-12 object-contain"
              />
            ) : (
              <img 
                src={morningIconImg} 
                alt="Sunrise" 
                className="h-12 w-12 object-contain"
              />
            )}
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
          {showCountdown ? (
            <div className="flex items-center gap-2 mb-1" data-testid="liftoff-countdown">
              <Timer className="h-5 w-5 text-amber-400 animate-pulse" />
              <div className="flex flex-col items-end">
                <span className="text-[10px] uppercase tracking-widest text-amber-400/80">T-Minus Liftoff</span>
                <span className="font-mono text-xl font-bold text-amber-400" data-testid="text-countdown">
                  {String(countdown.minutes).padStart(2, '0')}:{String(countdown.seconds).padStart(2, '0')}
                </span>
              </div>
            </div>
          ) : marketCountdown ? (
            <div className="flex items-center gap-2" data-testid="market-open-countdown">
              <Clock className="h-4 w-4 text-primary" />
              <div className="flex flex-col items-end">
                <span className="text-[10px] uppercase tracking-widest text-primary/80">Opens in</span>
                <span className="font-mono text-xl font-bold text-primary">{marketCountdown}</span>
              </div>
            </div>
          ) : status.phase !== "closed" && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span className="font-mono text-sm" data-testid="text-time-remaining">{status.timeRemaining}</span>
            </div>
          )}
          
          <div className="flex items-center gap-3">
            <Button
              size="icon"
              variant="ghost"
              onClick={toggleSound}
              className="h-7 w-7"
              title={soundEnabled ? "Disable 9:20 AM alert" : "Enable 9:20 AM alert"}
              data-testid="button-sound-toggle"
            >
              {soundEnabled ? (
                <Bell className="h-4 w-4 text-amber-400" />
              ) : (
                <BellOff className="h-4 w-4 text-muted-foreground" />
              )}
            </Button>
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
