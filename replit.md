# Moonshot Elite: The Launchpad Edition

## Overview

Moonshot Elite is a luxury trading dashboard application designed to solve analysis paralysis for new traders. The core concept is "Timing is Everything" - the app dynamically changes its behavior based on the time of day, acting like a mission control center that guides users through the phases of the trading day.

The application features a high-end, black-and-gold SpaceX mission control aesthetic with time-based market phases (Fueling, Liftoff, Orbit, Closed), curated "Mission Packs" for pre-built trading strategies, watchlist management, AI-powered stock insights (Quick Take), 1-Day Move Forecasts, Technical Play analysis, and sortable stock tables using OpenAI integration via Replit AI Integrations. This is a pure analysis tool without simulated trading functionality.

## Recent Changes (February 2, 2026)

- Added Mission Control feature: full-page 3x3 grid for active day trading
- Mission Control layout persists to PostgreSQL per user (missionControlSlots table)
- Added navigation bar to switch between Dashboard and Mission Control pages
- Real-time price updates in Mission Control via existing SSE stream
- Grid viewable without login; adding stocks requires authentication

## Previous Changes (January 31, 2026)

- Removed simulated trading features: PositionsPanel, MissionReport, and TradeModal components
- Removed portfolio management, position tracking, and trade history functionality  
- Cleaned up backend routes: removed /api/trades, /api/portfolio, /api/positions endpoints
- TechnicalPlayModal now shows technical levels without trade execution
- Watchlist items open StockPreviewModal for viewing details instead of trading
- Added column sorting to stock table with visual indicators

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