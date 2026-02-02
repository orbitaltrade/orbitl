import { useQuery } from "@tanstack/react-query";
import { Zap, TrendingUp, TrendingDown, Minus } from "lucide-react";

interface NewsItem {
  symbol: string;
  headline: string;
  source: string;
  url: string;
  datetime: number;
  sentiment: "positive" | "negative" | "neutral";
}

export function BreakingNews() {
  const { data: news = [], isLoading } = useQuery<NewsItem[]>({
    queryKey: ["/api/news"],
    refetchInterval: 120000,
  });

  if (isLoading || news.length === 0) {
    return (
      <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-primary/30 bg-black/95 backdrop-blur-sm">
        <div className="flex items-center h-10 px-4 gap-4">
          <Zap className="h-4 w-4 text-primary animate-pulse" />
          <span className="text-sm text-muted-foreground">
            {isLoading ? "Loading market news..." : "No news available"}
          </span>
        </div>
      </div>
    );
  }

  const duplicatedNews = [...news, ...news];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-primary/30 bg-black/95 backdrop-blur-sm">
      <div className="flex items-center h-10 px-4 gap-4 overflow-hidden">
        <div className="shrink-0 z-10 bg-black/95 pr-3">
          <Zap className="h-4 w-4 text-primary animate-pulse" />
        </div>
        
        <div className="flex-1 overflow-hidden">
          <div 
            className="inline-flex items-center gap-2 whitespace-nowrap animate-scroll-left"
            data-testid="breaking-news-content"
          >
            {duplicatedNews.map((item, i) => (
              <span key={i} className="inline-flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5">
                  {item.sentiment === "positive" ? (
                    <TrendingUp className="h-5 w-5 text-emerald-500" />
                  ) : item.sentiment === "negative" ? (
                    <TrendingDown className="h-5 w-5 text-red-600" />
                  ) : (
                    <Minus className="h-5 w-5 text-muted-foreground" />
                  )}
                  <span className="font-mono font-bold text-primary" data-testid={`news-symbol-${item.symbol}-${i}`}>
                    {item.symbol}
                  </span>
                </span>
                <a 
                  href={item.url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-sm text-foreground hover:text-primary transition-colors"
                  data-testid={`news-headline-${i}`}
                >
                  {item.headline}
                </a>
                <span className="text-xs text-muted-foreground">
                  ({item.source})
                </span>
                <span className="text-primary mx-2">•</span>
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
          animation: scroll-left 90s linear infinite;
        }
        .animate-scroll-left:hover {
          animation-play-state: paused;
        }
      `}</style>
    </div>
  );
}
