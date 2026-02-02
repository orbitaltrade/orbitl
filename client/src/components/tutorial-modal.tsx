import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Rocket, 
  Clock, 
  Target, 
  Eye, 
  TrendingUp, 
  Search, 
  Bell,
  Sunrise,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Sparkles
} from "lucide-react";

interface TutorialModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const tutorialSteps = [
  {
    title: "Welcome to ORBITL",
    subtitle: "Your Day Trade Navigator",
    icon: Rocket,
    content: "ORBITL is your mission control for day trading. The app changes behavior based on market phases, guiding you through each stage of the trading day.",
    tips: [
      "Gold = important actions, Green = gains, Red = losses",
      "All data is real-time during market hours",
      "Features unlock based on the time of day"
    ]
  },
  {
    title: "Market Phases",
    subtitle: "Timing Is Everything",
    icon: Clock,
    content: "The app automatically adjusts based on market time (Eastern Time):",
    tips: [
      "FUELING (4:00-9:30 AM): Pre-market scanning phase",
      "LIFTOFF (9:30-10:30 AM): Market open - highest volatility",
      "ORBIT (10:30 AM-4:00 PM): Regular trading hours",
      "CLOSED (4:00 PM-4:00 AM): Markets closed - review mode"
    ]
  },
  {
    title: "Mission Packs",
    subtitle: "Pre-Built Trading Strategies",
    icon: Target,
    content: "Choose a Mission Pack to filter stocks based on different strategies:",
    tips: [
      "LIFT-OFF: Penny stocks under $5 with 10%+ gains (High Risk)",
      "ACCELERATE: Big Tech stocks with high relative volume (Low Risk)",
      "ORBIT: Potential squeeze candidates (Medium-High Risk)",
      "RE-ENTRY: Steady, low-volatility stocks (Low Risk)"
    ]
  },
  {
    title: "Flight Commander",
    subtitle: "AI-Powered Insights",
    icon: Sparkles,
    content: "The Flight Commander panel shows AI analysis for the top stock in your selected mission:",
    tips: [
      "Quick Take: Brief AI summary of the stock",
      "1-Day Move Forecast: Predicted price direction",
      "Technical Play: Stop loss/price target levels",
      "Updates automatically when you change mission packs"
    ]
  },
  {
    title: "Stock Table",
    subtitle: "Analyze Your Targets",
    icon: BarChart3,
    content: "The main table shows stocks matching your mission criteria:",
    tips: [
      "Click column headers to sort by any metric",
      "Eye icon: View detailed stock preview",
      "Chart icon: See technical analysis levels",
      "Green/Red badges show daily price changes"
    ]
  },
  {
    title: "Watchlist",
    subtitle: "Track Your Favorites",
    icon: Eye,
    content: "Build a personal watchlist of stocks you're monitoring:",
    tips: [
      "Click the + button on any stock to add it",
      "Your watchlist persists across sessions",
      "Click any watchlist item to see details",
      "Available during market hours only"
    ]
  },
  {
    title: "TOP MOONSHOTS",
    subtitle: "Today's Biggest Movers",
    icon: TrendingUp,
    content: "See the top performing stocks of the day ranked by gains:",
    tips: [
      "Shows price, change %, and AI signal",
      "Click 'LOAD MORE' to see additional stocks",
      "Expand for full analysis table with targets",
      "Updates in real-time during market hours"
    ]
  },
  {
    title: "PRE-MARKET MOVERS",
    subtitle: "Extended Hours Data",
    icon: Sunrise,
    content: "During pre-market hours (4:00-9:30 AM ET), see early movers:",
    tips: [
      "Top gainers and losers before market open",
      "Helps identify momentum before the bell",
      "Only available during pre-market phase",
      "Uses Finnhub extended hours data"
    ]
  },
  {
    title: "Stock Search",
    subtitle: "Find Any Stock",
    icon: Search,
    content: "Search for stocks outside the mission pack recommendations:",
    tips: [
      "Type any stock symbol to search",
      "View detailed info for any stock",
      "Add searched stocks to your watchlist",
      "Works even when market is closed"
    ]
  },
  {
    title: "Alerts & Settings",
    subtitle: "Customize Your Experience",
    icon: Bell,
    content: "Configure alerts and preferences in Settings:",
    tips: [
      "Set market open alerts (5, 10, 15 min before)",
      "Toggle horn sound for alerts",
      "T-Minus countdown before market open",
      "9:20 AM notification for final prep"
    ]
  }
];

export function TutorialModal({ isOpen, onClose }: TutorialModalProps) {
  const [currentStep, setCurrentStep] = useState(0);
  
  const step = tutorialSteps[currentStep];
  const Icon = step.icon;
  const isFirst = currentStep === 0;
  const isLast = currentStep === tutorialSteps.length - 1;
  
  const handleNext = () => {
    if (isLast) {
      onClose();
      setCurrentStep(0);
    } else {
      setCurrentStep(prev => prev + 1);
    }
  };
  
  const handlePrev = () => {
    if (!isFirst) {
      setCurrentStep(prev => prev - 1);
    }
  };
  
  const handleClose = () => {
    onClose();
    setCurrentStep(0);
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg border-primary/30 bg-gradient-to-b from-background to-card">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/20 border border-primary/30">
              <Icon className="h-6 w-6 text-primary" />
            </div>
            <div>
              <DialogTitle className="text-xl text-primary">{step.title}</DialogTitle>
              <DialogDescription className="text-sm text-muted-foreground">
                {step.subtitle}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <p className="text-sm text-foreground leading-relaxed">
            {step.content}
          </p>
          
          <div className="space-y-2">
            {step.tips.map((tip, index) => (
              <div 
                key={index}
                className="flex items-start gap-2 p-2 rounded-md bg-muted/30 border border-border/50"
              >
                <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-5 border-primary/50 text-primary shrink-0 mt-0.5">
                  {index + 1}
                </Badge>
                <span className="text-sm text-muted-foreground">{tip}</span>
              </div>
            ))}
          </div>
        </div>
        
        <div className="flex items-center justify-between pt-4 border-t border-border/50">
          <div className="flex items-center gap-1">
            {tutorialSteps.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentStep(index)}
                className={`h-2 rounded-full transition-all ${
                  index === currentStep 
                    ? 'w-6 bg-primary' 
                    : 'w-2 bg-muted-foreground/30 hover:bg-muted-foreground/50'
                }`}
                data-testid={`tutorial-dot-${index}`}
              />
            ))}
          </div>
          
          <div className="flex items-center gap-2">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={handlePrev}
              disabled={isFirst}
              className="gap-1"
              data-testid="button-tutorial-prev"
            >
              <ChevronLeft className="h-4 w-4" />
              Back
            </Button>
            <Button 
              size="sm" 
              onClick={handleNext}
              className="gap-1"
              data-testid="button-tutorial-next"
            >
              {isLast ? "Get Started" : "Next"}
              {!isLast && <ChevronRight className="h-4 w-4" />}
            </Button>
          </div>
        </div>
        
        <p className="text-center text-xs text-muted-foreground">
          Step {currentStep + 1} of {tutorialSteps.length}
        </p>
      </DialogContent>
    </Dialog>
  );
}
