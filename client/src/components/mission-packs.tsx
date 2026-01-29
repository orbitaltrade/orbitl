import { Ticket, Building2, TrendingUp, Shield } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { MissionPack } from "@shared/schema";

interface MissionPacksProps {
  packs: MissionPack[];
  selectedPack: string | null;
  onSelectPack: (packId: string) => void;
}

const iconMap: Record<string, typeof Ticket> = {
  ticket: Ticket,
  building: Building2,
  trending: TrendingUp,
  shield: Shield,
};

const colorMap: Record<string, { bg: string; border: string; text: string; glow: string }> = {
  amber: {
    bg: "bg-gradient-to-br from-amber-500/10 to-amber-600/5",
    border: "border-amber-500/30 hover:border-amber-400/50",
    text: "text-amber-400",
    glow: "group-hover:shadow-amber-500/20"
  },
  blue: {
    bg: "bg-gradient-to-br from-blue-500/10 to-blue-600/5",
    border: "border-blue-500/30 hover:border-blue-400/50",
    text: "text-blue-400",
    glow: "group-hover:shadow-blue-500/20"
  },
  rose: {
    bg: "bg-gradient-to-br from-rose-500/10 to-rose-600/5",
    border: "border-rose-500/30 hover:border-rose-400/50",
    text: "text-rose-400",
    glow: "group-hover:shadow-rose-500/20"
  },
  emerald: {
    bg: "bg-gradient-to-br from-emerald-500/10 to-emerald-600/5",
    border: "border-emerald-500/30 hover:border-emerald-400/50",
    text: "text-emerald-400",
    glow: "group-hover:shadow-emerald-500/20"
  },
};

export function MissionPacks({ packs, selectedPack, onSelectPack }: MissionPacksProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground" data-testid="text-mission-packs-header">
          Mission Packs
        </h3>
        <span className="text-xs text-muted-foreground" data-testid="text-mission-packs-hint">Tap to load strategy</span>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {packs.map((pack) => {
          const Icon = iconMap[pack.icon] || Ticket;
          const colors = colorMap[pack.color] || colorMap.amber;
          const isSelected = selectedPack === pack.id;

          return (
            <Card
              key={pack.id}
              onClick={() => onSelectPack(pack.id)}
              className={`group relative cursor-pointer overflow-hidden border transition-all duration-300 ${colors.border} ${colors.bg} ${isSelected ? 'ring-2 ring-primary ring-offset-2 ring-offset-background' : ''} hover-elevate`}
              data-testid={`mission-pack-${pack.id}`}
            >
              <div className={`absolute inset-0 opacity-0 transition-opacity group-hover:opacity-100 ${colors.glow}`} style={{ boxShadow: `0 0 40px currentColor` }} />
              
              <div className="relative p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-lg border ${colors.border} bg-black/40`}>
                    <Icon className={`h-5 w-5 ${colors.text}`} />
                  </div>
                  {isSelected && (
                    <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary">
                      <div className="h-2 w-2 rounded-full bg-primary-foreground" />
                    </div>
                  )}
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

              <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
            </Card>
          );
        })}
      </div>
    </div>
  );
}
