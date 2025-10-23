# AI Roleplay - Multiplayer Story Game

## Overview

This is a multiplayer AI-powered roleplay story game built with React, Express, and PostgreSQL. Players create AI-generated fantasy adventures using Google's Gemini 2.5 Flash, build unique characters, and engage in turn-based multiplayer storytelling sessions. The application features real-time WebSocket communication for live gameplay, dynamic AI-driven narrative generation, comprehensive game state management, and AI-powered action validation.

The game flow consists of:
1. Adventure creation (AI generates complete worlds, NPCs, items, quests, and rules)
2. Character creation (AI generates character profiles with stats, inventory, and abilities)
3. Room creation/joining (multiplayer lobbies with join codes and AI companions)
4. Turn-based gameplay (players submit actions with AI validation, AI advances the story)

## Recent Updates (October 23, 2025)

### UI Fixes
- **Fixed**: Widescreen header layout no longer condensed or overlapping
- Improved spacing on large screens (lg: 1024px+) with better padding and gaps
- Time/Weather badges now only show on large screens to prevent overlap
- Added flex-wrap for responsive header elements

### AI Story Pacing
- **Improved**: AI now fully executes player actions with concrete outcomes every turn
- AI completes actions instead of stalling with "you begin to..." responses
- Every turn has meaningful progression (discoveries, encounters, consequences)
- Dynamic responses with immediate results and new story elements
- Stats updated based on actions (combat damage, healing, exhaustion)
- Death mechanics properly applied when vitality reaches 0

### Turn Processing
- **Fixed**: Turns now only process when ALL alive human players have submitted/skipped their actions
- **Removed**: Timer-based auto-resolution that caused premature turn processing
- **Behavior**: Game waits for all players before advancing the story
- **Retry Logic**: Automatic retry with exponential backoff for AI service overload

### Action Validation
- **New Feature**: AI validates all player actions before submission
- Validates actions against character abilities, stats, inventory, skills
- Checks if actions are possible in current scenario and world rules
- Rejects impossible actions (e.g., "fly" for humans without magic/wings)
- Frontend shows validation status and clear error feedback

### Mobile Responsiveness
- **Optimized**: Gameplay interface now fully responsive for iPad and iPhone
- Touch-friendly buttons with larger tap targets (min-h-11)
- Responsive layouts that adapt to screen sizes (vertical stacking on mobile)
- Reduced padding and optimized spacing for mobile devices
- Proper text wrapping and truncation for small screens

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React with TypeScript, using Vite as the build tool

**UI Component System**: Shadcn/ui (Radix UI primitives) with Tailwind CSS
- Design approach follows gaming-focused aesthetics inspired by Discord, Linear, and fantasy RPG interfaces
- Dark-first design with configurable light mode
- Component library uses "New York" style variant
- Custom color system with HSL-based theming supporting dark/light modes
- Gaming-themed color palette (purple for magic/AI, teal for adventure)

**State Management**:
- TanStack Query (React Query) for server state management and data fetching
- Session storage for player identification (generates unique player IDs)
- Local component state with React hooks

**Routing**: Wouter (lightweight client-side routing)

**Real-time Communication**: WebSocket client connecting to `/ws` endpoint for:
- Room player updates
- Turn notifications
- AI status updates during generation
- Story message broadcasts

**Key Pages**:
- Home: Landing page with adventure creation and room joining
- Create Adventure: AI-powered adventure generation with progress tracking
- Create Character: AI-powered character generation with editing
- Room Lobby: Pre-game multiplayer lobby with ready system
- Gameplay: Main game interface with turn-based action submission and story display

### Backend Architecture

**Framework**: Express.js with TypeScript

**Server Structure**:
- `server/index.ts`: Main entry point with middleware setup and request logging
- `server/routes.ts`: API routes and WebSocket server initialization
- `server/gemini.ts`: AI integration layer for Google Gemini API
- `server/storage.ts`: Data persistence abstraction layer
- `server/vite.ts`: Development server integration with Vite HMR

**API Design Pattern**: RESTful endpoints with WebSocket for real-time features

**Key Endpoints**:
- `POST /api/adventures`: Generate new adventure from prompt
- `POST /api/characters/generate`: Generate character from prompt
- `POST /api/characters`: Save character profile
- `POST /api/rooms`: Create multiplayer room
- `POST /api/rooms/join`: Join room by code
- `POST /api/rooms/:id/ready`: Mark player as ready
- `POST /api/rooms/:id/start`: Start game session
- `POST /api/rooms/:id/action`: Submit player action during gameplay
- `GET /api/rooms/:id/messages`: Retrieve story messages

**WebSocket Events**:
- `join_room` / `join_game`: Client subscribes to room updates
- `ai_status`: Server broadcasts AI generation progress
- `player_update`: Room player state changes
- `turn_complete`: Turn processing finished
- `story_update`: New story messages available

**Data Storage**:
- In-memory storage implementation (`MemStorage` class)
- Interface-based design (`IStorage`) allows easy migration to database
- Stores: Adventures, Characters, Rooms, Room Players, Turns, Story Messages
- UUID-based identifiers for all entities

### AI Integration

**Provider**: Google Gemini 2.5 Flash via `@google/genai` SDK

**AI Capabilities**:
1. **Adventure Generation**: Creates complete game worlds with structured JSON output
   - World maps, locations, regions
   - Lore, history, factions, myths
   - Game rules (magic, physics, logic)
   - NPCs with dialogue and effects
   - Creatures, items, quests, threats
   - Environment systems (weather, seasons, hazards)
   - Hardcoded attribute effects for all components

2. **Character Generation**: Creates player character profiles
   - Stats, class, role, personality
   - Inventory, skills, abilities
   - Backstory and goals
   - Hardcoded attribute effects

3. **Story Advancement**: Processes player actions and generates narrative responses
   - Tracks game state and character data
   - Applies effects and updates attributes
   - Generates contextual story progression
   - Handles turn-based action resolution

**AI Configuration**:
- Uses system instructions to enforce structured output
- JSON response format for parsing
- Context-aware prompts including adventure and character data
- Real-time status updates during generation

### Database Schema

**ORM**: Drizzle ORM with PostgreSQL dialect

**Tables**:
- `adventures`: Complete adventure definitions with JSONB fields for complex data
- `characters`: Player character profiles linked to adventures
- `rooms`: Multiplayer game sessions with status tracking
- `room_players`: Many-to-many relationship between rooms and characters
- `turns`: Individual turn records for action history
- `story_messages`: Narrative output and game events

**Key Design Decisions**:
- JSONB columns for flexible game data (world, NPCs, items, effects)
- UUID primary keys for all entities
- Timestamp tracking for creation and updates
- Status enums for room states (waiting, playing, finished)
- Turn-based sequencing with turn numbers

### Session Management

**Player Identification**: 
- Session-based player IDs stored in `sessionStorage`
- Auto-generated on first visit: `player_${random}`
- Passed via `x-player-id` header in all API requests
- No authentication system (simplified for gameplay)

**Room Codes**: 
- 6-character alphanumeric codes for room joining
- Generated server-side for easy sharing
- Case-insensitive input handling

## External Dependencies

### AI Services
- **Google Gemini API**: Story generation, character creation, narrative advancement
  - API key required via `GEMINI_API_KEY` environment variable
  - Model: `gemini-2.5-flash`

### Database
- **PostgreSQL**: Primary data store (via Neon Database serverless driver)
  - Connection via `DATABASE_URL` environment variable
  - Schema managed with Drizzle Kit migrations

### UI Libraries
- **Radix UI**: Headless component primitives (dialogs, popovers, dropdowns, etc.)
- **Tailwind CSS**: Utility-first styling framework
- **Lucide React**: Icon library
- **cmdk**: Command palette component
- **class-variance-authority**: CSS variant management
- **vaul**: Drawer component

### Development Tools
- **Vite**: Build tool and development server with HMR
- **TypeScript**: Type safety across full stack
- **ESBuild**: Server bundle compilation for production
- **Replit plugins**: Development environment integration (cartographer, dev banner, error overlay)

### Real-time Communication
- **ws**: WebSocket server library for Node.js
- Native WebSocket API on client

### Form Handling
- **React Hook Form**: Form state management
- **Zod**: Schema validation
- **@hookform/resolvers**: Validation resolver integration

### State & Data Fetching
- **TanStack Query**: Server state management, caching, and synchronization
- **Wouter**: Lightweight routing library

### Date Handling
- **date-fns**: Date manipulation and formatting utilities