import { Switch, Route, Link, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import MissionControlPage from "@/pages/mission-control-page";
import { LayoutDashboard, Radio } from "lucide-react";

function Navigation() {
  const [location] = useLocation();
  
  return (
    <nav className="flex items-center gap-1 px-4 py-2 border-b border-border bg-background/95 backdrop-blur">
      <Link href="/">
        <a
          className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
            location === "/" 
              ? "bg-primary/10 text-primary" 
              : "text-muted-foreground hover:text-foreground hover:bg-muted"
          }`}
          data-testid="nav-dashboard"
        >
          <LayoutDashboard className="w-4 h-4" />
          DASHBOARD
        </a>
      </Link>
      <Link href="/mission-control">
        <a
          className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
            location === "/mission-control" 
              ? "bg-primary/10 text-primary" 
              : "text-muted-foreground hover:text-foreground hover:bg-muted"
          }`}
          data-testid="nav-mission-control"
        >
          <Radio className="w-4 h-4" />
          MISSION CONTROL
        </a>
      </Link>
    </nav>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/mission-control" component={MissionControlPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <div className="min-h-screen flex flex-col">
          <Navigation />
          <main className="flex-1">
            <Router />
          </main>
        </div>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
