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
  const selectedPackData = packs.find(p => p.id === selectedPack);
  
  return (
    <div className="space-y-2">
      {/* Compact Tab Row */}
      <div className="flex gap-1 flex-wrap">
        {packs.map((pack) => {
          const colors = colorMap[pack.color] || colorMap.amber;
          const isSelected = selectedPack === pack.id;
          const riskLevel = riskByPackId[pack.id]?.bars || 1;

          return (
            <button
              key={pack.id}
              onClick={() => onSelectPack(pack.id)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                isSelected 
                  ? `${colors.text} bg-slate-800 border ${colors.borderSelected}` 
                  : 'text-muted-foreground bg-slate-900/60 border border-slate-700/50 hover-elevate'
              }`}
              data-testid={`mission-pack-${pack.id}`}
            >
              <span>{pack.name}</span>
              <div className="flex gap-[2px]">
                {[1, 2, 3, 4].map((level) => {
                  const barColors = ['#22c55e', '#eab308', '#f97316', '#dc2626'];
                  return (
                    <div
                      key={level}
                      className="w-[3px] h-1.5 rounded-sm"
                      style={{ 
                        backgroundColor: level <= riskLevel ? barColors[level - 1] : '#444',
                        opacity: level <= riskLevel ? 1 : 0.3
                      }}
                    />
                  );
                })}
              </div>
            </button>
          );
        })}
      </div>

      {/* Expanded Details - Only for Selected */}
      {selectedPackData && (
        <div className="flex items-center gap-3 px-3 py-2 rounded-md bg-slate-900/40 border border-slate-700/30 text-xs text-muted-foreground">
          <span className="text-foreground font-medium">{selectedPackData.subtitle}</span>
          <span className="hidden sm:inline">—</span>
          <span className="hidden sm:inline flex-1">{selectedPackData.description}</span>
          <span className="font-mono text-[10px] hidden lg:inline opacity-70">{selectedPackData.algorithm}</span>
        </div>
      )}
    </div>
  );
}
