import { Clock, Timer, Bell, BellOff } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import type { MarketStatus, MarketPhase } from "@shared/schema";

interface ChronoTriggerProps {
  status: MarketStatus;
}

const phaseConfig: Record<MarketPhase, { 
  bgClass: string;
  glowClass: string;
  textColor: string;
  borderColor: string;
  iconColor: string;
}> = {
  fueling: {
    bgClass: "bg-gradient-to-r from-amber-500/15 via-amber-400/25 to-amber-500/15",
    glowClass: "pulse-gold",
    textColor: "text-amber-400",
    borderColor: "border-amber-500/40",
    iconColor: "#f59e0b"
  },
  liftoff: {
    bgClass: "bg-gradient-to-r from-emerald-500/15 via-green-500/25 to-emerald-500/15",
    glowClass: "pulse-green",
    textColor: "text-emerald-400",
    borderColor: "border-emerald-500/40",
    iconColor: "#22c55e"
  },
  orbit: {
    bgClass: "bg-gradient-to-r from-blue-500/15 via-blue-400/25 to-blue-500/15",
    glowClass: "",
    textColor: "text-blue-400",
    borderColor: "border-blue-500/40",
    iconColor: "#60a5fa"
  },
  reentry: {
    bgClass: "bg-gradient-to-r from-rose-500/15 via-rose-400/25 to-rose-500/15",
    glowClass: "",
    textColor: "text-rose-400",
    borderColor: "border-rose-500/40",
    iconColor: "#fb7185"
  },
  closed: {
    bgClass: "bg-gradient-to-r from-slate-600/25 via-slate-500/40 to-slate-600/25",
    glowClass: "",
    textColor: "text-slate-400",
    borderColor: "border-slate-500/50",
    iconColor: "#94a3b8"
  }
};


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
      
      <div className="relative flex items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center">
            {status.phase === "closed" ? (
              /* Crescent Moon with orbiting circle - yellow for closed */
              <div className="relative h-8 w-8 flex items-center justify-center">
                <svg viewBox="0 0 32 32" className="h-7 w-7">
                  <path
                    d="M16 4C9.4 4 4 9.4 4 16s5.4 12 12 12c1.5 0 2.9-.3 4.2-.7-4.8-1.8-8.2-6.4-8.2-11.8s3.4-10 8.2-11.8C18.9 4.3 17.5 4 16 4z"
                    fill="#F7B500"
                    opacity="0.9"
                  />
                </svg>
                {/* Orbiting circle */}
                <div 
                  className="absolute w-full h-full animate-spin"
                  style={{ animationDuration: '4s' }}
                >
                  <div 
                    className="absolute w-2 h-2 rounded-full bg-primary"
                    style={{ 
                      top: '-2px',
                      left: '50%',
                      transform: 'translateX(-50%)',
                      boxShadow: '0 0 6px 2px rgba(247, 181, 0, 0.6)'
                    }}
                  />
                </div>
              </div>
            ) : status.phase === "fueling" ? (
              /* Rising Sun - yellow for fueling */
              <div className="relative h-8 w-8 flex items-center justify-center">
                <svg viewBox="0 0 32 32" className="h-7 w-7">
                  {/* Horizon line */}
                  <line x1="4" y1="20" x2="28" y2="20" stroke={config.iconColor} strokeWidth="1.5" opacity="0.6" />
                  {/* Half sun */}
                  <path
                    d="M16 20 A6 6 0 0 1 10 20 L22 20 A6 6 0 0 1 16 20"
                    fill={config.iconColor}
                    opacity="0.9"
                  />
                  {/* Rays */}
                  <line x1="16" y1="6" x2="16" y2="10" stroke={config.iconColor} strokeWidth="2" strokeLinecap="round" opacity="0.8" />
                  <line x1="8" y1="12" x2="10.5" y2="14.5" stroke={config.iconColor} strokeWidth="2" strokeLinecap="round" opacity="0.7" />
                  <line x1="24" y1="12" x2="21.5" y2="14.5" stroke={config.iconColor} strokeWidth="2" strokeLinecap="round" opacity="0.7" />
                  <line x1="5" y1="16" x2="8" y2="16" stroke={config.iconColor} strokeWidth="2" strokeLinecap="round" opacity="0.6" />
                  <line x1="24" y1="16" x2="27" y2="16" stroke={config.iconColor} strokeWidth="2" strokeLinecap="round" opacity="0.6" />
                </svg>
              </div>
            ) : (
              /* Full Sun with rays - for liftoff (red) and orbit (blue) */
              <div className="relative h-8 w-8 flex items-center justify-center">
                <div 
                  className="absolute w-4 h-4 rounded-full"
                  style={{ 
                    backgroundColor: config.iconColor,
                    opacity: 0.9
                  }}
                />
                {[...Array(8)].map((_, i) => (
                  <div
                    key={i}
                    className="absolute"
                    style={{
                      width: '2px',
                      height: '5px',
                      backgroundColor: config.iconColor,
                      opacity: 0.6,
                      transform: `rotate(${i * 45}deg) translateY(-12px)`,
                      transformOrigin: 'center center'
                    }}
                  />
                ))}
              </div>
            )}
          </div>
          
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className={`text-xs font-semibold uppercase tracking-widest ${config.textColor}`} data-testid="text-market-phase">
                {status.phase === "fueling" && "Pre-Market Fueling"}
                {status.phase === "liftoff" && "Market Open"}
                {status.phase === "orbit" && "Mid-Day Orbit"}
                {status.phase === "reentry" && "Re-Entry"}
                {status.phase === "closed" && "Market Closed"}
              </span>
            </div>
            <h2 className={`text-xl font-bold tracking-tight ${status.phase === "closed" ? "text-[#F7B500]" : "text-foreground"}`} data-testid="text-status">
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
              <Timer className="h-5 w-5 text-primary animate-pulse" />
              <div className="flex flex-col items-end">
                <span className="text-[10px] uppercase tracking-widest text-primary/80">T-Minus Liftoff</span>
                <span className="font-mono text-xl font-bold text-primary" data-testid="text-countdown">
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
                <Bell className="h-4 w-4 text-primary" />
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
