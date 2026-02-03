# ORBITL: Stock Trade Finder

## Overview

ORBITL is a professional-grade stock trade finder and analysis dashboard. The core focus is helping traders find high-probability setups and know their exact entry, stop loss, and target levels FAST.

The application features a sleek black-and-gold aesthetic with time-based market phases (Fueling, Liftoff, Orbit, Closed), curated "Mission Packs" for pre-built trading strategies, AI-powered stock scanning, watchlist management, Technical Play analysis with entry/stop/target levels, and live TradingView charts. This is a pure analysis tool - no simulated trading.

## Recent Changes (February 3, 2026)

### UI Simplification & Professional Polish
- Streamlined color palette: gold/primary + neutral grays only (green/red reserved for up/down indicators)
- Removed visual noise: excessive borders, shadows, gradients, decorative elements
- Simplified AI Scanner: removed sort/expand buttons, cleaner result cards with neutral confidence badges
- Simplified PreMarketMovers: neutral gray styling, minimal green/red for change percentages only
- Simplified Watchlist: cleaner header, removed expand button clutter
- All panels now use consistent `bg-card border-border` styling

### Dashboard Redesign
- Removed Mission Control page and navigation bar for streamlined single-page experience
- Renamed "TOP MOONSHOTS" to "AI SCANNER" with cleaner branding
- "SCAN FOR OPPORTUNITIES" button triggers AI analysis using OpenAI gpt-4o-mini
- AI Scanner results show confidence levels (HIGH/MEDIUM/LOW), potential upside, and reasoning
- Simplified TechnicalPlayModal - only "Add to Watchlist" button remains

### Key Features
- **AI Scanner**: POST /api/generate-moonshots analyzes top 30 stocks and returns 5 best opportunities
- **Technical Play Modal**: Shows Entry, Stop Loss, Target 1, Target 2 levels with TradingView chart
- **Mission Packs**: Pre-built filtering strategies (Lotto, Momentum, Blue Chip, etc.)
- **Market Phase Display**: Real-time countdown and phase tracking
- **Watchlist**: Track stocks you're interested in

### Design Philosophy
- Professional, information-dense interface for experienced traders
- Color used sparingly and meaningfully (gold = primary actions, green/red = direction only)
- Clean typography and spacing without decorative distractions

## Previous Changes (February 2, 2026)

- Added AI-powered moonshot generation feature
- Improved button styling and layout consistency
- Fixed API endpoint mismatches

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state
- **Styling**: Tailwind CSS with CSS variables for theming
- **Component Library**: shadcn/ui (Radix UI primitives with custom styling)
- **Build Tool**: Vite with React plugin

The frontend follows a component-based architecture with:
- Feature components in `/client/src/components/` (chrono-trigger, mission-packs, stock-table, etc.)
- Reusable UI primitives in `/client/src/components/ui/`
- Pages in `/client/src/pages/`
- Custom hooks in `/client/src/hooks/`

### Backend Architecture
- **Framework**: Express 5 with TypeScript
- **Runtime**: Node.js with tsx for development
- **Database ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema Validation**: Zod with drizzle-zod integration
- **API Pattern**: RESTful endpoints under `/api/` prefix

Key backend files:
- `server/index.ts` - Express app setup and middleware
- `server/routes.ts` - API route definitions
- `server/storage.ts` - Data access layer with in-memory implementation
- `server/vite.ts` - Vite dev server integration
- `server/static.ts` - Production static file serving

### Data Layer
- **Schema Definition**: Shared TypeScript interfaces in `/shared/schema.ts`
- **Database Config**: Drizzle Kit configured for PostgreSQL migrations
- **Current Storage**: In-memory storage implementation (can be swapped for database)

### Build System
- **Development**: Vite dev server with HMR, proxied through Express
- **Production**: 
  - Client: Vite builds to `dist/public`
  - Server: esbuild bundles to `dist/index.cjs`
- **Type Checking**: TypeScript with strict mode

## External Dependencies

### Database
- **PostgreSQL**: Primary database (requires `DATABASE_URL` environment variable)
- **Drizzle ORM**: Database toolkit for TypeScript
- **connect-pg-simple**: PostgreSQL session store for Express

### UI Components
- **Radix UI**: Full suite of accessible UI primitives
- **shadcn/ui**: Pre-configured component variants
- **Lucide React**: Icon library
- **Embla Carousel**: Carousel component
- **CMDK**: Command menu component
- **Vaul**: Drawer component

### API & Data
- **TanStack React Query**: Data fetching and caching
- **Zod**: Runtime schema validation
- **React Hook Form**: Form handling with @hookform/resolvers

### Development Tools
- **Vite**: Frontend build tool with HMR
- **esbuild**: Server bundling for production
- **Tailwind CSS**: Utility-first CSS framework
- **TypeScript**: Type safety across the stack

### Replit-Specific
- **@replit/vite-plugin-runtime-error-modal**: Error overlay in development
- **@replit/vite-plugin-cartographer**: Development tooling
- **@replit/vite-plugin-dev-banner**: Development banner