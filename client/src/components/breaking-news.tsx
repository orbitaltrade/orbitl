import { Zap, TrendingUp, TrendingDown } from "lucide-react";

const NEWS_ITEMS = [
  { symbol: "TIRX", headline: "Tiran Therapeutics announces merger with major pharma company, shares surge 340%", isUp: true },
  { symbol: "FEED", headline: "AgriTech Foods receives FDA fast-track approval for revolutionary crop technology", isUp: true },
  { symbol: "NVDA", headline: "NVIDIA beats earnings expectations, AI chip demand continues to soar", isUp: true },
  { symbol: "TSLA", headline: "Tesla announces new gigafactory location, stock sees unusual volume", isUp: false },
  { symbol: "SPCE", headline: "Virgin Galactic completes successful commercial flight, short sellers scramble", isUp: true },
  { symbol: "GME", headline: "GameStop announces major e-commerce expansion, retail traders rally", isUp: true },
  { symbol: "AMC", headline: "AMC Entertainment reports strong box office weekend, shares jump in pre-market", isUp: false },
  { symbol: "AAPL", headline: "Apple unveils new AI features at developer conference, analysts upgrade price targets", isUp: true },
];

export function BreakingNews() {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-primary/30 bg-black/95 backdrop-blur-sm">
      <div className="flex items-center h-10 px-4 gap-4 overflow-hidden">
        <div className="flex items-center gap-2 shrink-0 z-10 bg-black/95 pr-2">
          <div className="flex items-center gap-1.5 bg-rose-900/80 border border-rose-700/50 px-2 py-0.5 rounded">
            <Zap className="h-3 w-3 text-white animate-pulse" />
            <span className="text-xs font-bold uppercase tracking-wider text-white">News</span>
          </div>
        </div>
        
        <div className="flex-1 overflow-hidden">
          <div 
            className="inline-flex items-center gap-8 whitespace-nowrap animate-scroll-left"
            data-testid="breaking-news-content"
          >
            {[...NEWS_ITEMS, ...NEWS_ITEMS].map((item, i) => (
              <span key={i} className="inline-flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5">
                  {item.isUp ? (
                    <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
                  ) : (
                    <TrendingDown className="h-3.5 w-3.5 text-rose-500" />
                  )}
                  <span className={`font-mono font-bold ${item.isUp ? 'text-emerald-500' : 'text-rose-500'}`} data-testid={`news-symbol-${item.symbol}-${i}`}>
                    {item.symbol}
                  </span>
                </span>
                <span className="text-sm text-foreground" data-testid={`news-headline-${i}`}>
                  {item.headline}
                </span>
                <span className="text-primary/50 mx-2">|</span>
              </span>
            ))}
          </div>
        </div>
      </div>
      
      <style>{`
        @keyframes scroll-left {
          0% {
            transform: translateX(0);
          }
          100% {
            transform: translateX(-50%);
          }
        }
        .animate-scroll-left {
          animation: scroll-left 60s linear infinite;
        }
        .animate-scroll-left:hover {
          animation-play-state: paused;
        }
      `}</style>
    </div>
  );
}
