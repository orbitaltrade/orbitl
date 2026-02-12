import { useState, useEffect, useRef, useCallback } from "react";

// Generate a beep sound using Web Audio API
function playBeepSound(): void {
  try {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = 880; // A5 note
    oscillator.type = 'sine';
    
    gainNode.gain.setValueAtTime(0.5, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.5);
    
    // Play a second beep
    setTimeout(() => {
      try {
        const osc2 = audioContext.createOscillator();
        const gain2 = audioContext.createGain();
        osc2.connect(gain2);
        gain2.connect(audioContext.destination);
        osc2.frequency.value = 1100;
        osc2.type = 'sine';
        gain2.gain.setValueAtTime(0.5, audioContext.currentTime);
        gain2.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
        osc2.start(audioContext.currentTime);
        osc2.stop(audioContext.currentTime + 0.5);
      } catch (e) {
        // ignore
      }
    }, 200);
  } catch (e) {
    console.log('Audio playback failed:', e);
  }
}

interface MarketAlertSettings {
  alertEnabled: boolean;
  alertTimes: string[];
  soundEnabled: boolean;
}

interface UseMarketAlertsReturn {
  settings: MarketAlertSettings;
  setAlertEnabled: (enabled: boolean) => void;
  setAlertTimes: (times: string[]) => void;
  setSoundEnabled: (enabled: boolean) => void;
  toggleAlertTime: (time: string) => void;
  playTestSound: () => void;
  triggeredAlerts: string[];
}

export function useMarketAlerts(): UseMarketAlertsReturn {
  const [alertEnabled, setAlertEnabled] = useState(() => {
    const saved = localStorage.getItem("marketOpenAlertEnabled");
    return saved === "true";
  });

  const [alertTimes, setAlertTimes] = useState<string[]>(() => {
    const saved = localStorage.getItem("marketOpenAlertTimes");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return ["15"];
      }
    }
    return ["15"];
  });

  const [soundEnabled, setSoundEnabled] = useState(() => {
    const saved = localStorage.getItem("marketOpenSoundEnabled");
    return saved !== "false";
  });

  const [triggeredAlerts, setTriggeredAlerts] = useState<string[]>([]);
  const lastCheckedMinuteRef = useRef<number>(-1);
  const triggeredAlertsRef = useRef<string[]>([]);

  useEffect(() => {
    localStorage.setItem("marketOpenAlertEnabled", String(alertEnabled));
  }, [alertEnabled]);

  useEffect(() => {
    localStorage.setItem("marketOpenAlertTimes", JSON.stringify(alertTimes));
  }, [alertTimes]);

  useEffect(() => {
    localStorage.setItem("marketOpenSoundEnabled", String(soundEnabled));
  }, [soundEnabled]);

  useEffect(() => {
    if (!alertEnabled) {
      setTriggeredAlerts([]);
      triggeredAlertsRef.current = [];
      return;
    }

    const checkAlerts = () => {
      const now = new Date();
      const etOptions: Intl.DateTimeFormatOptions = {
        timeZone: "America/New_York",
        hour: "numeric",
        minute: "numeric",
        hour12: false,
      };
      const etTime = now.toLocaleString("en-US", etOptions);
      const [hourStr, minuteStr] = etTime.split(":");
      const hour = parseInt(hourStr, 10);
      const minute = parseInt(minuteStr, 10);

      if (minute === lastCheckedMinuteRef.current) {
        return;
      }
      lastCheckedMinuteRef.current = minute;

      const marketOpenHour = 9;
      const marketOpenMinute = 30;
      const totalMinutesToOpen = (marketOpenHour * 60 + marketOpenMinute) - (hour * 60 + minute);

      if (totalMinutesToOpen <= 0 || totalMinutesToOpen > 60) {
        return;
      }

      const matchingAlerts = alertTimes.filter(alertMinutes => {
        const mins = parseInt(alertMinutes, 10);
        return totalMinutesToOpen === mins;
      });

      matchingAlerts.forEach(alertTime => {
        const todayKey = `${now.toDateString()}-${alertTime}`;
        if (!triggeredAlertsRef.current.includes(todayKey)) {
          triggeredAlertsRef.current = [...triggeredAlertsRef.current, todayKey];
          setTriggeredAlerts(triggeredAlertsRef.current);
          
          if (soundEnabled) {
            playBeepSound();
          }

          if ("Notification" in window && Notification.permission === "granted") {
            new Notification("ASCEND Market Alert", {
              body: `Market opens in ${alertTime} minute${alertTime === "1" ? "" : "s"}!`,
              icon: "/favicon.ico",
            });
          }
        }
      });
    };

    checkAlerts();
    const interval = setInterval(checkAlerts, 10000);
    return () => clearInterval(interval);
  }, [alertEnabled, alertTimes, soundEnabled]);

  const toggleAlertTime = useCallback((time: string) => {
    setAlertTimes(prev => {
      if (prev.includes(time)) {
        if (prev.length === 1) return prev;
        return prev.filter(t => t !== time);
      }
      return [...prev, time];
    });
  }, []);

  const playTestSound = useCallback(() => {
    if (soundEnabled) {
      playBeepSound();
    }
  }, [soundEnabled]);

  return {
    settings: {
      alertEnabled,
      alertTimes,
      soundEnabled,
    },
    setAlertEnabled,
    setAlertTimes,
    setSoundEnabled,
    toggleAlertTime,
    playTestSound,
    triggeredAlerts,
  };
}

export function play920Sound() {
  playBeepSound();
}
