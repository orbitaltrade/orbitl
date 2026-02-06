export interface MissionCriteria {
  minPrice?: number;
  maxPrice?: number;
  minChange?: number;
  maxChange?: number;
  minVolume?: number;
  maxVolume?: number;
  minRelativeVolume?: number;
  minMarketCap?: number;
  maxMarketCap?: number;
}

export interface Mission {
  id: string;
  label: string;
  subtitle: string;
  riskLabel: string;
  colorClass: string;
  borderColor: string;
  description: string;
  goal: string;
  bestTime: string;
  criteria: MissionCriteria;
  filterDetails: string[];
}

export const MISSIONS: Mission[] = [
  {
    id: "launch",
    label: "LAUNCH",
    subtitle: "Pre-Market Recon",
    riskLabel: "HIGH",
    colorClass: "text-red-400",
    borderColor: "border-red-500",
    description: "Finding the stocks that are fueling up before the bell rings. Pre-market liquidity is thin - prices can fake out.",
    goal: "Find the pre-market gappers",
    bestTime: "7:00 AM - 9:25 AM ET",
    criteria: {
      maxPrice: 10,
      minChange: 5,
      minVolume: 10000,
    },
    filterDetails: [
      "Price: Under $10",
      "Gap Up: Above 5%",
      "Volume: Above 10K",
      "Catalyst: Has News (Opt.)",
    ],
  },
  {
    id: "accelerate",
    label: "ACCELERATE",
    subtitle: "Momentum Breakout",
    riskLabel: "EXTREME",
    colorClass: "text-red-500",
    borderColor: "border-red-600",
    description: "The main event. Catching the rapid price expansion right at the open. Maximum volatility, highest reward potential.",
    goal: "Catch the low-float explosion",
    bestTime: "9:30 AM - 10:30 AM ET",
    criteria: {
      minRelativeVolume: 3,
      minChange: 2,
    },
    filterDetails: [
      "Rel Vol: Above 3x",
      "Float: Under 20M",
      "Price Action: At High of Day",
      "Velocity: Up 2%+ from Open",
    ],
  },
  {
    id: "orbit",
    label: "ORBIT",
    subtitle: "Trend Following",
    riskLabel: "MODERATE",
    colorClass: "text-yellow-400",
    borderColor: "border-yellow-500",
    description: "Stocks that survived the morning chaos and are holding a steady line. The volatility has settled - safer holds.",
    goal: "Ride the steady trend above VWAP",
    bestTime: "11:00 AM - 2:00 PM ET",
    criteria: {
      minChange: 10,
      minVolume: 500000,
    },
    filterDetails: [
      "Trend: Price above VWAP",
      "Change: Up 10%+ today",
      "Volume: Above 500K",
      "Holding: Within 5% of HOD",
    ],
  },
  {
    id: "reentry",
    label: "RE-ENTRY",
    subtitle: "Dip Buy / Reversal",
    riskLabel: "HIGH",
    colorClass: "text-orange-400",
    borderColor: "border-orange-500",
    description: "Catching a stock that is cooling off for a second run or a bounce. You are catching a falling knife - trade carefully.",
    goal: "Buy the VWAP dip (Oversold)",
    bestTime: "10:30 AM - 3:00 PM ET",
    criteria: {
      maxChange: -5,
    },
    filterDetails: [
      "Pullback: Down 10-15% from HOD",
      "Floor: Price near VWAP",
      "Trigger: RSI (5m) under 30",
      "Logic: Betting on support hold",
    ],
  },
];
