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

// Risk based on pack ID strategy, not mission number
const riskByPackId: Record<string, { label: string; bars: number }> = {
  "1": { label: "HIGH", bars: 4 },      // LIFT-OFF: Under $5 penny stocks - highest risk
  "2": { label: "LOW", bars: 1 },       // ACCELERATE: Big Tech - stable, low risk
  "3": { label: "MED-HIGH", bars: 3 },  // ORBIT: High Float Rotation - medium-high risk
  "4": { label: "LOW", bars: 1 },       // RE-ENTRY: Slow & Steady - lowest risk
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
        <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground" data-testid="text-mission-packs-header">
          Mission Packs
        </h3>
        <span className="text-xs text-muted-foreground" data-testid="text-mission-packs-hint">Choose Your Mission Below</span>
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
                  <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${colors.bg}`}>
                    <Icon className={`h-5 w-5 ${colors.text}`} />
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <div className="flex items-center gap-1.5">
                      <Badge variant="outline" className={`text-[10px] px-1.5 py-0 h-5 ${colors.border} ${colors.text}`}>
                        MISSION {pack.level}
                      </Badge>
                      {isSelected && (
                        <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary">
                          <div className="h-2 w-2 rounded-full bg-primary-foreground" />
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-[9px] text-muted-foreground uppercase tracking-wide">Risk</span>
                      <div className="flex gap-0.5">
                        {[1, 2, 3, 4].map((bar) => (
                          <div
                            key={bar}
                            className={`w-1.5 rounded-sm ${
                              bar <= (riskByPackId[pack.id]?.bars || 1)
                                ? bar <= 1 ? 'bg-emerald-500' 
                                  : bar <= 2 ? 'bg-primary' 
                                  : bar <= 3 ? 'bg-orange-500' 
                                  : 'bg-rose-500'
                                : 'bg-muted-foreground/20'
                            }`}
                            style={{ height: `${bar * 3 + 4}px` }}
                          />
                        ))}
                      </div>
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

                <div className="mt-3 rounded-md bg-black/30 px-2 py-1">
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
