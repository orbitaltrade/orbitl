import { Rocket } from "lucide-react";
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

const iconMap: Record<string, typeof Rocket> = {
  rocket: Rocket,
  zap: Rocket,
  orbit: Rocket,
  parachute: Rocket,
};

// Risk based on pack ID strategy
const riskByPackId: Record<string, { label: string; bars: number }> = {
  "lotto": { label: "HIGH", bars: 4 },     // LIFT-OFF: Under $5 penny stocks - highest risk
  "bluechip": { label: "LOW", bars: 1 },   // ACCELERATE: Big Tech - stable, low risk
  "squeeze": { label: "MED-HIGH", bars: 3 }, // ORBIT: High Float Rotation - medium-high risk
  "safe": { label: "LOW", bars: 1 },       // RE-ENTRY: Slow & Steady - lowest risk
};

const colorMap: Record<string, { bg: string; bgSelected: string; border: string; borderSelected: string; text: string }> = {
  amber: {
    bg: "bg-primary/10",
    bgSelected: "bg-primary/30",
    border: "border-primary/40",
    borderSelected: "border-primary",
    text: "text-primary",
  },
  blue: {
    bg: "bg-blue-950/30",
    bgSelected: "bg-blue-900/50",
    border: "border-blue-800/40",
    borderSelected: "border-blue-400",
    text: "text-blue-400",
  },
  rose: {
    bg: "bg-rose-950/30",
    bgSelected: "bg-rose-900/50",
    border: "border-rose-800/40",
    borderSelected: "border-rose-400",
    text: "text-rose-400",
  },
  emerald: {
    bg: "bg-emerald-950/30",
    bgSelected: "bg-emerald-900/50",
    border: "border-emerald-800/40",
    borderSelected: "border-emerald-400",
    text: "text-emerald-400",
  },
};

export function MissionPacks({ packs, selectedPack, onSelectPack }: MissionPacksProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center">
        <h3 className="text-[10px] font-medium uppercase tracking-[0.2em] text-white" data-testid="text-mission-packs-header">
          Choose Your Mission
        </h3>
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
              className={`group cursor-pointer border transition-all duration-300 ${isSelected ? colors.borderSelected : colors.border} ${isSelected ? colors.bgSelected : colors.bg}`}
              data-testid={`mission-pack-${pack.id}`}
            >
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-col items-start gap-1">
                    <span className="text-[10px] text-white uppercase tracking-wide font-semibold">Risk Meter</span>
                    <div className="relative">
                      <div className="flex gap-[2px] rounded overflow-hidden border border-white/30 p-[2px]">
                        {[1, 2, 3, 4].map((level) => {
                          const barColors = ['#22c55e', '#eab308', '#f97316', '#dc2626'];
                          const riskLevel = riskByPackId[pack.id]?.bars || 1;
                          return (
                            <div
                              key={level}
                              className="w-[10px] h-4 rounded-sm"
                              style={{ 
                                backgroundColor: level <= riskLevel ? barColors[level - 1] : '#333',
                                opacity: level <= riskLevel ? 1 : 0.3
                              }}
                            />
                          );
                        })}
                      </div>
                      <div 
                        className="absolute -top-1.5 w-0 h-0"
                        style={{
                          left: `${((riskByPackId[pack.id]?.bars || 1) - 0.5) * 12 + 2}px`,
                          borderLeft: '4px solid transparent',
                          borderRight: '4px solid transparent',
                          borderTop: '5px solid white'
                        }}
                      />
                    </div>
                  </div>
                  {isSelected && (
                    <div className={`flex h-10 w-10 items-center justify-center rounded ${colors.bg}`}>
                      <Icon className={`h-5 w-5 ${colors.text}`} />
                    </div>
                  )}
                </div>

                <div className="mt-3 space-y-1">
                  <h4 className="font-semibold text-foreground">{pack.name}</h4>
                  <p className={`text-xs font-medium ${colors.text}`}>{pack.subtitle}</p>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-white/70 line-clamp-2">
                  {pack.description}
                </p>

                <div className="mt-3 rounded bg-black/40 px-2 py-1 border border-white/5">
                  <p className="font-mono text-[10px] text-white/60 truncate">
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
