import { AlertTriangle, Zap } from "lucide-react";
import { useEffect, useState } from "react";

const NEWS_ITEMS = [
  { symbol: "TIRX", headline: "Tiran Therapeutics announces merger with major pharma company, shares surge 340%" },
  { symbol: "FEED", headline: "AgriTech Foods receives FDA fast-track approval for revolutionary crop technology" },
  { symbol: "NVDA", headline: "NVIDIA beats earnings expectations, AI chip demand continues to soar" },
  { symbol: "TSLA", headline: "Tesla announces new gigafactory location, stock sees unusual volume" },
  { symbol: "SPCE", headline: "Virgin Galactic completes successful commercial flight, short sellers scramble" },
  { symbol: "GME", headline: "GameStop announces major e-commerce expansion, retail traders rally" },
  { symbol: "AMC", headline: "AMC Entertainment reports strong box office weekend, shares jump in pre-market" },
  { symbol: "AAPL", headline: "Apple unveils new AI features at developer conference, analysts upgrade price targets" },
];

export function BreakingNews() {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % NEWS_ITEMS.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const currentNews = NEWS_ITEMS[currentIndex];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-primary/30 bg-black/95 backdrop-blur-sm">
      <div className="flex items-center h-10 px-4 gap-4 overflow-hidden">
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 bg-rose-900/80 border border-rose-700/50 px-2 py-0.5 rounded">
            <Zap className="h-3 w-3 text-white animate-pulse" />
            <span className="text-xs font-bold uppercase tracking-wider text-white">Breaking</span>
          </div>
        </div>
        
        <div className="flex-1 overflow-hidden">
          <div 
            className="flex items-center gap-3 animate-marquee whitespace-nowrap"
            data-testid="breaking-news-content"
          >
            <span className="font-mono font-bold text-primary" data-testid={`news-symbol-${currentNews.symbol}`}>
              {currentNews.symbol}
            </span>
            <span className="text-sm text-foreground" data-testid="news-headline">
              {currentNews.headline}
            </span>
            <span className="text-muted-foreground mx-4">|</span>
            <span className="text-xs text-muted-foreground">
              {NEWS_ITEMS.map((item, i) => (
                <span key={i} className="inline-flex items-center gap-2 mr-6">
                  <span className={`font-mono font-semibold ${i === currentIndex ? 'text-primary' : 'text-muted-foreground'}`}>
                    {item.symbol}
                  </span>
                  <span className={i === currentIndex ? 'text-foreground' : 'text-muted-foreground/60'}>
                    {item.headline.substring(0, 50)}...
                  </span>
                </span>
              ))}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {NEWS_ITEMS.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrentIndex(i)}
              className={`h-1.5 w-1.5 rounded-full transition-colors ${i === currentIndex ? 'bg-primary' : 'bg-muted-foreground/30'}`}
              data-testid={`news-indicator-${i}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
