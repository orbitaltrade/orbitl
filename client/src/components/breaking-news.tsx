import { useQuery } from "@tanstack/react-query";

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
      <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-primary/30 bg-black">
        <div className="flex items-center h-10 px-4 gap-4">
          <span className="text-sm text-muted-foreground">
            {isLoading ? "Loading market news..." : "No news available"}
          </span>
        </div>
      </div>
    );
  }

  const duplicatedNews = [...news, ...news, ...news];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-primary/30 bg-black">
      <div className="flex items-center h-10 px-4 overflow-hidden">
        <div className="flex-1 overflow-hidden">
          <div 
            className="inline-flex items-center gap-2 whitespace-nowrap animate-scroll-left"
            data-testid="breaking-news-content"
          >
            {duplicatedNews.map((item, i) => (
              <span key={i} className="inline-flex items-center gap-3">
                <span className={`font-mono font-bold ${
                  item.sentiment === "positive" ? "text-emerald-400" :
                  item.sentiment === "negative" ? "text-red-400" :
                  "text-primary"
                }`} data-testid={`news-symbol-${item.symbol}-${i}`}>
                  {item.symbol}
                </span>
                <a 
                  href={item.url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-sm text-foreground hover:text-primary transition-colors uppercase"
                  data-testid={`news-headline-${i}`}
                >
                  {item.headline}
                </a>
                <span className="text-gray-700 mx-2">|</span>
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
            transform: translateX(-33.33%);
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
