import { useState, useEffect, useRef, useCallback } from "react";

const MISSION_CONTROL_SOUND = "data:audio/wav;base64,UklGRnQFAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YVAFAACAf4B/gH+Af4B/gH+Af4B/gH+Af4B/gH+Af4B/gH+Af5Z/zn/sf+x/zn+Wf4B/Wn8Gf9B+tn6Tfnd+d3+Tf7Z+0H4Gf1p/gH+Wf85/7H/sf85/ln+Af1p/Bn/Qfq5+kn53fnd/kn6uftB+Bn9af4B/ln/Of+x/7H/Of5Z/gH9afwZ/0H6ufrJ+d353f5J+rn7QfgZ/Wn+Af5Z/zn/sf+x/zn+Wf4B/Wn8Gf9B+rn6SfnR+dH+SfrJ+0H4Gf1p/gH+Wf85/7H/sf85/ln+Af1p/Bn/Qfq5+kn50fnR/kn6uftB+Bn9af4B/ln/Of+x/7H/Of5Z/gH9afwZ/0H6ufrJ+dH50f5J+rn7QfgZ/Wn+Af5Z/zn/sf+x/zn+Wf4B/Wn8Gf9B+rn6yfnR+dH+Sfq5+0H4Gf1p/gH+Wf85/7H/sf85/ln+Af1p/Bn/QfrJ+kn50fnR/kn6yftB+Bn9af4B/ln/Of+x/7H/Of5Z/gH9afwZ/0H6yfrJ+dH50f7J+sn7QfgZ/Wn+Af5Z/zn/sf+x/zn+Wf4B/Wn8Gf9B+sn6yfnR+dH+yfrJ+0H4Gf1p/gH+Wf85/7H/sf85/ln+Af2p/Fn/gfrp+sn54fnB/rn6yftB+Bn9af4B/ln/Of+x/7H/Of5Z/gH9qfxZ/4H66frJ+eH5wf65+sn7QfgZ/an+Af5Z/zn/sf+x/zn+Wf4B/an8Wf+B+un6yfnh+cH+ufrJ+0H4Gf2p/gH+Wf85/7H/sf85/ln+Af2p/Fn/gfrp+sn54fnB/rn6yftB+Bn9qf4B/ln/Of+x/7H/Of5Z/gH9qfxZ/4H66frJ+eH5wf65+sn7QfgZ/an+Af5Z/zn/sf+x/zn+Wf4B/an8Wf+B+un6yfnh+cH+ufrJ+0H4Gf2p/gH+Wf85/7H/sf85/ln+Af2p/Fn/gfrp+sn54fnB/rn6yftB+Bn9qf4B/ln/Of+x/7H/Of5Z/gH9qfxZ/4H66frJ+eH5wf65+sn7QfgZ/an+Af5Z/zn/sf+x/zn+Wf4B/an8Wf+B+un6yfnh+cH+ufrJ+0H4Gf2p/gH+Wf85/7H/sf85/ln+Af2p/Fn/gfrp+sn54fnB/rn6yftB+Bn9qf4B/ln/Of+x/7H/Of5Z/gH9qfxZ/4H66frJ+eH5wf65+sn7QfgZ/an+Af5Z/zn/sf+x/zn+Wf4B/an8Wf+B+un6yfnh+cH+ufrJ+0H4Gf2p/gH+Wf85/7H/sf85/ln+Af2p/Fn/gfrp+sn54fnB/rn6yftB+Bn9qf4B/ln/Of+x/7H/Of5Z/gH9qfxZ/4H66frJ+eH5wf65+sn7QfgZ/an+Af5Z/zn/sf+x/zn+Wf4B/an8Wf+B+un6yfnh+cH+ufrJ+0H4Gf2p/gH+Wf85/7H/sf85/ln+Af2p/Fn/gfrp+sn54fnB/rn6yftB+Bn9qf4B/ln/Of+x/7H/Of5Z/gH9qfxZ/4H66frJ+eH5wf65+sn7QfgZ/an+Af5Z/zn/sf+x/zn+Wf4B/an8Wf+B+un6yfnh+cH+ufrJ+0H4Gf2p/gH+Wf85/7H/sf85/ln+Af2p/Fn/gfrp+sn54fnB/rn6yftB+Bn9qf4B/ln/Of+x/7H/Of5Z/gH9qfxZ/4H66frJ+eH5wf65+sn7QfgZ/an+Af5Z/zn/sf+x/zn+Wf4B/an8Wf+B+un6yfnh+cH+ufrJ+0H4Gf2p/gH+Wf85/7H/sf85/ln+Af4B/gH+Af4B/gH+Af4B/gH+Af4B/gH+Af4B/gH+Af4B/";

const ALERT_SOUND = "data:audio/wav;base64,UklGRtQGAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YbAGAACAf4B/hH+Kf5B/ln+cf6J/qH+uf7R/un/Af8Z/zH/Sf9h/3n/kf+p/8H/2f/x/AoAIgA6AFIAagCCAJoAsgDKAOIA+gESASoBQgFaAXIBigGiAboBsgHKAeIB+gISAioCQgJaAnIChoKegq6CwoLWguqC/oMSgyaDOoNOg2KDdoOKg56DsoO6g86D4oPyg/6ACoQWhCKELoQ6hEaEUoRehGqEdoSChI6EnoqugqKCloKKgn6CcoJmglqCToJCgjaCKoIeghKCBoH6ge6B4oHWgcqBvoGygaaBmoGOgYKBdoFqgV6BUoFGgTqBLoEigRaBCoD+gPKA5oDegtqC0oLKgsKCuoKygqqCooKagoKCjoKagqaCsoK+gsqC1oLiguqC8oL+gwaDDoMWgx6DJoMugy6DNoM+g0aDToNWg16DZoNug3aDfoOGg46DloOeg6aDroO2g76DxoPOg9aD3oPmg+6D9oP+gAaEDoQWhB6EJoQuhDaEPoRGhE6EVoRehGaEboR2hH6EhoSOhJaEnoSmhK6EtoS+hMaEzoTWhN6E5oTuhPaE/oUGhQ6FHoUmhSqFMoU6hUKFSoVShVqFXoVmhW6FdoV+hYaFjoWWhaKFqoWyhbqFvoXGhc6F1oXehe6F9oX+hgaGDoYWhhqGIoYqhjKGOoZChkaGToZWhl6GZoZuhnaGfoaGho6GloaehqaGroa2hr6Gxobyhv6HCocWhyKHLocyhz6HSodWh2KHbod6h4aHkoeeh6qHtoe+h8qH1ofih+6H+oQGiBKIHogqiDaIQohOiFqIZohyiH6IioiWiKKIroi6iMaI0ojeiOqI9okCiQ6JGokmiTKJPomShaqFsoW6hcKFyoXShd6F5oXuhe6F9oX+hgaGDoYWhh6GJoYuhjaGPoZGhk6GVoZehmqGcoZ6hoKGioaShpqGoqaqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoKqgqqCqoA==";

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
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lastCheckedMinuteRef = useRef<number>(-1);

  useEffect(() => {
    audioRef.current = new Audio(ALERT_SOUND);
    audioRef.current.volume = 0.6;
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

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
        if (!triggeredAlerts.includes(todayKey)) {
          setTriggeredAlerts(prev => [...prev, todayKey]);
          
          if (soundEnabled && audioRef.current) {
            audioRef.current.currentTime = 0;
            audioRef.current.play().catch(() => {});
          }

          if ("Notification" in window && Notification.permission === "granted") {
            new Notification("ORBITL Market Alert", {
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
  }, [alertEnabled, alertTimes, soundEnabled, triggeredAlerts]);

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
    if (soundEnabled && audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {});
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
  const audio = new Audio(MISSION_CONTROL_SOUND);
  audio.volume = 0.6;
  audio.play().catch(() => {});
}
