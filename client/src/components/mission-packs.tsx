import { Rocket, ChevronDown } from "lucide-react";
import type { MissionPack } from "@shared/schema";

interface MissionPacksProps {
  packs: MissionPack[];
  selectedPack: string | null;
  onSelectPack: (packId: string) => void;
}

// Risk based on pack ID strategy
const riskByPackId: Record<string, { label: string; bars: number }> = {
  "lotto": { label: "HIGH", bars: 4 },
  "bluechip": { label: "MED-HIGH", bars: 3 },
  "squeeze": { label: "LOW", bars: 2 },
  "safe": { label: "LOW", bars: 1 },
};

const colorMap: Record<string, { border: string; borderSelected: string; text: string }> = {
  amber: { border: "border-primary/30", borderSelected: "border-primary", text: "text-primary" },
  blue: { border: "border-blue-800/40", borderSelected: "border-blue-400", text: "text-blue-400" },
  rose: { border: "border-rose-800/40", borderSelected: "border-red-500", text: "text-red-500" },
  emerald: { border: "border-emerald-800/40", borderSelected: "border-emerald-400", text: "text-emerald-400" },
};

export function MissionPacks({ packs, selectedPack, onSelectPack }: MissionPacksProps) {
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {packs.map((pack) => {
          const colors = colorMap[pack.color] || colorMap.amber;
          const isSelected = selectedPack === pack.id;
          const riskLevel = riskByPackId[pack.id]?.bars || 1;

          return (
            <div
              key={pack.id}
              onClick={() => onSelectPack(pack.id)}
              className={`cursor-pointer rounded-lg border transition-all duration-200 bg-slate-900/60 ${isSelected ? colors.borderSelected : colors.border}`}
              data-testid={`mission-pack-${pack.id}`}
            >
              {/* Compact Header - Always Visible */}
              <div className="flex items-center justify-between gap-2 px-3 py-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`font-semibold text-sm ${isSelected ? colors.text : 'text-foreground'}`}>
                    {pack.name}
                  </span>
                  <span className="text-xs text-muted-foreground hidden sm:inline">
                    {pack.subtitle}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {/* Mini Risk Meter */}
                  <div className="flex gap-[2px]">
                    {[1, 2, 3, 4].map((level) => {
                      const barColors = ['#22c55e', '#eab308', '#f97316', '#dc2626'];
                      return (
                        <div
                          key={level}
                          className="w-[4px] h-2 rounded-sm"
                          style={{ 
                            backgroundColor: level <= riskLevel ? barColors[level - 1] : '#333',
                            opacity: level <= riskLevel ? 1 : 0.3
                          }}
                        />
                      );
                    })}
                  </div>
                  <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${isSelected ? 'rotate-180' : ''}`} />
                </div>
              </div>

              {/* Expandable Details - Only When Selected */}
              {isSelected && (
                <div className="px-3 pb-3 pt-1 border-t border-border/50 space-y-2">
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {pack.description}
                  </p>
                  <div className="rounded bg-black/50 px-2 py-1">
                    <p className="font-mono text-[10px] text-muted-foreground">
                      {pack.algorithm}
                    </p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
