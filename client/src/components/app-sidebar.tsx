import { useState } from "react";
import { Rocket, Zap, TrendingUp, TrendingDown, Star, Eye, Search, Settings, User, LogIn, ChevronDown } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useAuth } from "@/hooks/use-auth";
import { MISSIONS, type Mission } from "@/constants/missions";
import type { Stock, WatchlistItem, MarketStatus } from "@shared/schema";

interface AppSidebarProps {
  selectedMission: string | null;
  onSelectMission: (id: string | null) => void;
  marketStatus: MarketStatus;
  localCountdown: string | null;
  watchlist: WatchlistItem[];
  onOpenWatchlist: () => void;
  onOpenSettings: () => void;
  apexPicks: { subTenPick: { stock: Stock; score: number } | null; plusTenPick: { stock: Stock; score: number } | null };
  onSelectStock: (stock: Stock) => void;
  currentTime: string;
}

function ApexPickItem({ label, stock, score, onClick }: { label: string; stock: Stock; score: number; onClick: () => void }) {
  const isPositive = stock.changePercent >= 0;
  return (
    <button
      onClick={onClick}
      className="w-full text-left px-2 py-2 rounded-md hover-elevate active-elevate-2 transition-colors"
      data-testid={`sidebar-apex-${stock.symbol}`}
    >
      <div className="flex items-center justify-between gap-2 mb-1">
        <span className="text-[9px] font-bold uppercase tracking-widest text-primary truncate">{label}</span>
        <span className={`text-sm font-black tabular-nums leading-none ${score >= 70 ? "text-primary" : score >= 40 ? "text-amber-400" : "text-gray-400"}`}>
          {score}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-sm font-bold text-white">{stock.symbol}</span>
        <span className="font-mono text-xs text-gray-300">${stock.price.toFixed(2)}</span>
        <div className="flex items-center gap-0.5 ml-auto">
          {isPositive ? <TrendingUp className="h-2.5 w-2.5 text-emerald-400" /> : <TrendingDown className="h-2.5 w-2.5 text-red-500" />}
          <span className={`font-mono text-[11px] font-semibold ${isPositive ? "text-emerald-400" : "text-red-500"}`}>
            {isPositive ? "+" : ""}{stock.changePercent.toFixed(2)}%
          </span>
        </div>
      </div>
    </button>
  );
}

export function AppSidebar({
  selectedMission,
  onSelectMission,
  marketStatus,
  localCountdown,
  watchlist,
  onOpenWatchlist,
  onOpenSettings,
  apexPicks,
  onSelectStock,
  currentTime,
}: AppSidebarProps) {
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const [expandedMission, setExpandedMission] = useState<string | null>(null);

  return (
    <Sidebar collapsible="offcanvas">
      <SidebarHeader className="p-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center bg-sidebar-accent border border-primary/40" style={{ borderRadius: '4px' }}>
            <Rocket className="h-4 w-4 text-primary" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-wider" data-testid="text-app-title">
              <span className="text-gold-gradient">ORBITL</span>
            </h1>
            <p className="text-[9px] uppercase tracking-widest text-muted-foreground" data-testid="text-app-subtitle">TRADE LAUNCHER</p>
          </div>
        </div>
        <div className="flex items-center gap-2 mt-2 px-1">
          <div className={`h-1.5 w-1.5 rounded-full shrink-0 ${marketStatus.phase === "closed" ? "bg-slate-500" : marketStatus.phase === "liftoff" ? "bg-emerald-500" : marketStatus.phase === "orbit" ? "bg-blue-500" : "bg-primary"}`} />
          <span className="text-[10px] font-semibold text-primary truncate" data-testid="text-market-status">{marketStatus.statusText}</span>
          <span className="font-mono text-[10px] font-bold text-gray-400 ml-auto" data-testid="text-countdown">{localCountdown || marketStatus.timeRemaining}</span>
        </div>
      </SidebarHeader>

      <SidebarSeparator />

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-[10px] uppercase tracking-widest text-gray-500">Mission Profiles</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {MISSIONS.map((mission) => {
                const isActive = selectedMission === mission.id;
                const isExpanded = expandedMission === mission.id;
                const riskColor = mission.riskLabel === "EXTREME" ? "text-red-400" : mission.riskLabel === "HIGH" ? "text-red-300" : "text-yellow-400";

                return (
                  <SidebarMenuItem key={mission.id}>
                    <Collapsible open={isExpanded} onOpenChange={(open) => setExpandedMission(open ? mission.id : null)}>
                      <div className="flex items-center">
                        <SidebarMenuButton
                          isActive={isActive}
                          onClick={() => onSelectMission(isActive ? null : mission.id)}
                          className="flex-1"
                          data-testid={`mission-tab-${mission.id}`}
                        >
                          <Rocket className={`h-3.5 w-3.5 ${isActive ? "text-primary" : ""}`} />
                          <span className="font-bold text-xs tracking-wide">{mission.label}</span>
                          <Badge variant="outline" className={`ml-auto text-[8px] ${riskColor} border-current/20 no-default-hover-elevate no-default-active-elevate`}>
                            {mission.riskLabel}
                          </Badge>
                        </SidebarMenuButton>
                        <CollapsibleTrigger asChild>
                          <Button variant="ghost" size="icon" className="shrink-0" data-testid={`mission-expand-${mission.id}`}>
                            <ChevronDown className={`h-3 w-3 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                          </Button>
                        </CollapsibleTrigger>
                      </div>
                      <CollapsibleContent>
                        <div className="ml-6 mr-2 mt-1 mb-2 space-y-1.5 text-[11px] text-gray-400">
                          <p className="font-medium text-gray-300">{mission.subtitle}</p>
                          <p className="leading-relaxed">{mission.description}</p>
                          <p className="text-[10px] text-gray-500">{mission.bestTime}</p>
                          <div className="flex flex-wrap gap-1 pt-0.5">
                            {mission.filterDetails.map((detail, i) => (
                              <span key={i} className="text-[9px] text-gray-500 bg-gray-900 px-1.5 py-0.5 rounded" data-testid={`filter-badge-${mission.id}-${i}`}>{detail}</span>
                            ))}
                          </div>
                        </div>
                      </CollapsibleContent>
                    </Collapsible>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator />

        <SidebarGroup>
          <SidebarGroupLabel className="text-[10px] uppercase tracking-widest text-gray-500">
            <Zap className="h-3 w-3 text-primary mr-1" />
            Apex Picks
          </SidebarGroupLabel>
          <SidebarGroupContent>
            {apexPicks.subTenPick || apexPicks.plusTenPick ? (
              <div className="px-1 space-y-1">
                {apexPicks.subTenPick && (
                  <ApexPickItem
                    label="Sub-$10 Pick"
                    stock={apexPicks.subTenPick.stock}
                    score={apexPicks.subTenPick.score}
                    onClick={() => onSelectStock(apexPicks.subTenPick!.stock)}
                  />
                )}
                {apexPicks.plusTenPick && (
                  <ApexPickItem
                    label="$10+ Pick"
                    stock={apexPicks.plusTenPick.stock}
                    score={apexPicks.plusTenPick.score}
                    onClick={() => onSelectStock(apexPicks.plusTenPick!.stock)}
                  />
                )}
              </div>
            ) : (
              <div className="px-3 py-4 text-center">
                <p className="text-[11px] text-gray-500">Loading picks...</p>
              </div>
            )}
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator />

        <SidebarGroup>
          <SidebarGroupLabel className="text-[10px] uppercase tracking-widest text-gray-500">
            <Eye className="h-3 w-3 mr-1" />
            Watchlist
            {watchlist.length > 0 && (
              <span className="ml-auto h-4 min-w-4 rounded-full bg-primary text-[9px] font-bold text-primary-foreground flex items-center justify-center px-1">
                {watchlist.length}
              </span>
            )}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton onClick={onOpenWatchlist} data-testid="button-watchlist-sidebar">
                  <Star className="h-3.5 w-3.5" />
                  <span className="text-xs">View Watchlist</span>
                  {watchlist.length > 0 && (
                    <span className="ml-auto text-[10px] text-gray-400">{watchlist.length} stocks</span>
                  )}
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarSeparator />

      <SidebarFooter className="p-3">
        <div className="flex items-center justify-between gap-2">
          <Badge variant="outline" className="border-border font-mono text-[10px] no-default-hover-elevate no-default-active-elevate" data-testid="badge-current-time">
            {currentTime}
          </Badge>
          <div className="flex items-center gap-1">
            <Button size="icon" variant="ghost" onClick={onOpenSettings} aria-label="Settings" data-testid="button-settings">
              <Settings className="h-4 w-4" />
            </Button>
            {!isAuthLoading && (
              isAuthenticated && user ? (
                user.profileImageUrl ? (
                  <img src={user.profileImageUrl} alt="Profile" className="h-7 w-7 rounded-full" data-testid="img-user-profile" />
                ) : (
                  <div className="h-7 w-7 rounded-full bg-sidebar-accent flex items-center justify-center">
                    <User className="h-3.5 w-3.5 text-primary" />
                  </div>
                )
              ) : (
                <Button size="sm" variant="outline" onClick={() => window.location.href = "/api/login"} data-testid="button-header-login">
                  <LogIn className="h-3.5 w-3.5 mr-1" />
                  Sign In
                </Button>
              )
            )}
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
