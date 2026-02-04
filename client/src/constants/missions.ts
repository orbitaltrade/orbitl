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
  riskLabel: string;
  colorClass: string;
  borderColor: string;
  description: string;
  bestTime: string;
  criteria: MissionCriteria;
}

export const MISSIONS: Mission[] = [
  {
    id: "preflight",
    label: "PRE-FLIGHT",
    riskLabel: "MODERATE",
    colorClass: "text-amber-400",
    borderColor: "border-amber-500",
    description: "Pre-market movers with high volume. Scanning for gap-ups and momentum plays.",
    bestTime: "4:00 AM - 9:30 AM ET",
    criteria: {
      minChange: 2,
      minRelativeVolume: 1.5,
    },
  },
  {
    id: "liftoff",
    label: "LIFT-OFF",
    riskLabel: "VOLATILE",
    colorClass: "text-orange-400",
    borderColor: "border-orange-500",
    description: "Low-priced stocks with explosive momentum. High risk, high reward.",
    bestTime: "9:30 AM - 10:30 AM ET",
    criteria: {
      maxPrice: 5,
      minChange: 5,
      minRelativeVolume: 2,
    },
  },
  {
    id: "accelerate",
    label: "ACCELERATE",
    riskLabel: "HIGH RISK",
    colorClass: "text-red-400",
    borderColor: "border-red-500",
    description: "Penny stocks breaking out with extreme volume. Maximum volatility.",
    bestTime: "9:30 AM - 11:00 AM ET",
    criteria: {
      maxPrice: 3,
      minChange: 10,
      minRelativeVolume: 3,
    },
  },
  {
    id: "orbit",
    label: "ORBIT",
    riskLabel: "MODERATE",
    colorClass: "text-blue-400",
    borderColor: "border-blue-500",
    description: "Mid-cap stocks with steady momentum and institutional interest.",
    bestTime: "10:00 AM - 3:00 PM ET",
    criteria: {
      minPrice: 10,
      maxPrice: 100,
      minChange: 2,
      minMarketCap: 1000000000,
    },
  },
  {
    id: "reentry",
    label: "RE-ENTRY",
    riskLabel: "LOW RISK",
    colorClass: "text-emerald-400",
    borderColor: "border-emerald-500",
    description: "Oversold blue chips bouncing back. Lower risk recovery plays.",
    bestTime: "2:00 PM - 4:00 PM ET",
    criteria: {
      minPrice: 20,
      minMarketCap: 10000000000,
      maxChange: -2,
    },
  },
  {
    id: "landing",
    label: "LANDING",
    riskLabel: "HIGH RISK",
    colorClass: "text-purple-400",
    borderColor: "border-purple-500",
    description: "Short squeeze candidates with high short interest. Contrarian plays.",
    bestTime: "All day",
    criteria: {
      minChange: 3,
      minRelativeVolume: 2,
      maxMarketCap: 2000000000,
    },
  },
];
