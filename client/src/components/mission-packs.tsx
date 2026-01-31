import { Rocket, Zap, Orbit } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { MissionPack } from "@shared/schema";

interface MissionPacksProps {
  packs: MissionPack[];
  selectedPack: string | null;
  onSelectPack: (packId: string) => void;
}

const RocketDown = ({ className }: { className?: string }) => (
  <Rocket className={`${className} -scale-y-100`} />
);

const iconMap: Record<string, typeof Rocket | typeof RocketDown> = {
  rocket: Rocket,
  zap: Zap,
  orbit: Orbit,
  parachute: RocketDown,
};

// Risk based on pack ID strategy
const riskByPackId: Record<string, { label: string; bars: number }> = {
  "lotto": { label: "HIGH", bars: 4 },     // LIFT-OFF: Under $5 penny stocks - highest risk
  "bluechip": { label: "LOW", bars: 1 },   // ACCELERATE: Big Tech - stable, low risk
  "squeeze": { label: "MED-HIGH", bars: 3 }, // ORBIT: High Float Rotation - medium-high risk
  "safe": { label: "LOW", bars: 1 },       // RE-ENTRY: Slow & Steady - lowest risk
};

const colorMap: Record<string, { bg: string; border: string; text: string }> = {
  amber: {
    bg: "bg-primary/10",
    border: "border-primary/40",
    text: "text-primary",
  },
  blue: {
    bg: "bg-blue-950/30",
    border: "border-blue-800/40",
    text: "text-blue-400",
  },
  rose: {
    bg: "bg-rose-950/30",
    border: "border-rose-800/40",
    text: "text-rose-400",
  },
  emerald: {
    bg: "bg-emerald-950/30",
    border: "border-emerald-800/40",
    text: "text-emerald-400",
  },
};

export function MissionPacks({ packs, selectedPack, onSelectPack }: MissionPacksProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground" data-testid="text-mission-packs-header">
          Mission Packs
        </h3>
        <span className="text-[10px] text-muted-foreground uppercase tracking-widest" data-testid="text-mission-packs-hint">Select Mission</span>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {packs.map((pack) => {
          const Icon = iconMap[pack.icon] || Rocket;
          const colors = colorMap[pack.color] || colorMap.amber;
          const isSelected = selectedPack === pack.id;

          return (
            <Card
              key={pack.id}
              onClick={() => onSelectPack(pack.id)}
              className={`group cursor-pointer border transition-all duration-300 ${isSelected ? 'border-primary' : colors.border} ${colors.bg}`}
              data-testid={`mission-pack-${pack.id}`}
            >
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className={`flex h-10 w-10 items-center justify-center rounded ${colors.bg}`}>
                    <Icon className={`h-5 w-5 ${colors.text}`} />
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    {isSelected && (
                      <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary">
                        <div className="h-2 w-2 rounded-full bg-primary-foreground" />
                      </div>
                    )}
                    <div className="flex flex-col items-end gap-1">
                      <div className="relative w-10 h-5 overflow-hidden">
                        <div 
                          className="absolute inset-0 rounded-t-full"
                          style={{ 
                            borderBottom: 'none',
                            background: 'conic-gradient(from 180deg at 50% 100%, #22c55e 0deg, #eab308 60deg, #f97316 120deg, #ef4444 180deg, transparent 180deg)',
                            opacity: 0.4
                          }}
                        />
                        <div 
                          className="absolute inset-[2px] rounded-t-full bg-black/80"
                          style={{ borderBottom: 'none' }}
                        />
                        <div 
                          className="absolute bottom-0 left-1/2 w-[2px] h-4 bg-primary origin-bottom"
                          style={{ 
                            transform: `translateX(-50%) rotate(${-90 + ((riskByPackId[pack.id]?.bars || 1) / 4) * 180}deg)`,
                            boxShadow: '0 0 6px rgba(234,179,8,0.6)'
                          }}
                        />
                        <div className="absolute bottom-0 left-1/2 w-1.5 h-1.5 bg-primary rounded-full -translate-x-1/2 translate-y-1/2" />
                      </div>
                      <span className="text-[8px] text-white/60 uppercase tracking-wide font-medium">Fuel</span>
                    </div>
                  </div>
                </div>

                <div className="mt-3 space-y-1">
                  <h4 className="font-semibold text-foreground">{pack.name}</h4>
                  <p className={`text-xs font-medium ${colors.text}`}>{pack.subtitle}</p>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-muted-foreground line-clamp-2">
                  {pack.description}
                </p>

                <div className="mt-3 rounded bg-black/40 px-2 py-1 border border-white/5">
                  <p className="font-mono text-[10px] text-muted-foreground truncate">
                    {pack.algorithm}
                  </p>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
