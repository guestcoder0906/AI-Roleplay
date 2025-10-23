# Multiplayer AI Roleplay Story Game - Design Guidelines

## Design Approach

**Selected System**: Gaming-focused design inspired by Discord's multiplayer interface + Linear's data organization + Fantasy RPG aesthetics (D&D Beyond, Roll20)

**Justification**: This application requires clear information hierarchy for complex game data while maintaining an immersive, engaging experience. The design balances utility (stats, inventory, turn management) with atmosphere (fantasy/sci-fi narrative context).

**Core Principles**:
- Information density without clutter
- Dark-first design for extended play sessions
- Clear visual hierarchy for game state
- Immersive but functional aesthetics
- Real-time status visibility

---

## Color Palette

**Dark Mode Primary** (default):
- Background: 222 15% 8% (deep charcoal)
- Surface: 222 15% 12% (elevated panels)
- Surface Elevated: 222 15% 16% (cards, modals)
- Border: 222 15% 25% (subtle separators)

**Light Mode**:
- Background: 210 20% 98%
- Surface: 0 0% 100%
- Surface Elevated: 210 17% 95%
- Border: 220 13% 85%

**Brand Colors**:
- Primary: 265 85% 58% (vibrant purple - magic/AI theme)
- Primary Hover: 265 85% 65%
- Secondary: 190 75% 45% (teal - adventure/exploration)

**Semantic Colors**:
- Success: 142 76% 36% (stat increases, positive effects)
- Warning: 38 92% 50% (environmental hazards)
- Danger: 0 72% 51% (threats, damage)
- Info: 217 91% 60% (AI status updates)

**Text Colors**:
- Primary Text: 0 0% 95% (dark mode) / 222 15% 15% (light)
- Secondary Text: 0 0% 70% (dark) / 222 10% 45% (light)
- Muted Text: 0 0% 50% (dark) / 222 8% 60% (light)

---

## Typography

**Font Families**:
- **Primary (UI)**: Inter (Google Fonts) - clean, readable for stats and data
- **Display (Headers)**: Cinzel (Google Fonts) - fantasy/medieval aesthetic for adventure titles
- **Monospace (Code/Stats)**: JetBrains Mono - for numerical data, inventory codes

**Type Scale**:
- Display: text-5xl font-bold (adventure titles)
- H1: text-3xl font-semibold
- H2: text-2xl font-semibold
- H3: text-xl font-medium
- Body Large: text-base
- Body: text-sm
- Caption: text-xs

**Text Treatments**:
- Adventure/world names: Cinzel display font
- Player stats: Monospace for alignment
- Chat messages: Inter regular
- AI status updates: Italic with info color

---

## Layout System

**Spacing Scale**: Tailwind units of 1, 2, 3, 4, 6, 8, 12, 16 for consistent rhythm

**Container Strategy**:
- Full-width app shell with fixed sidebar navigation
- Main content: max-w-7xl mx-auto
- Chat/gameplay area: max-w-4xl
- Character sheets: max-w-2xl

**Grid Patterns**:
- Adventure creation: 2-column split (settings/preview)
- Lobby: 3-column (players list, chat, game info)
- Turn interface: Asymmetric 2-column (larger chat, narrower stats panel)
- Dashboard: Responsive grid (grid-cols-1 md:grid-cols-2 lg:grid-cols-3)

---

## Component Library

### Navigation
- **App Shell**: Fixed left sidebar (w-64) with adventure list, active game indicator
- **Top Bar**: Current adventure name (Cinzel), player count, room code
- **Tab Navigation**: Segmented controls for Create/Join/Active Games

### Adventure Creation Interface
- **Multi-step wizard** with progress indicator (Steps: Prompt → Review → Customize → Launch)
- **AI Generation Panel**: 
  - Large textarea for story prompt (min-h-48)
  - Real-time status cards showing "Generating [Component]..." with spinner
  - Expandable sections for each generated component (World, NPCs, Items, etc.)
- **Component Cards**: Dark surface with icon, title, description, edit button
- **Preview Panel**: Live-updating world summary with key stats

### Character Creation
- **Character Sheet Layout**: 
  - Hero section with character portrait placeholder (aspect-square, w-48)
  - Stats grid (3-4 columns on desktop, 2 on tablet, 1 on mobile)
  - Inventory list with item icons and effect badges
  - Backstory in expandable text area
- **Stat Blocks**: Compact cards with label, value, and modifier (e.g., "+2 STR")
- **Edit Mode**: Inline editing with save/cancel actions

### Multiplayer Lobby
- **Room Header**: Large room code (text-4xl monospace), copy button, share link
- **Player List**: Avatar + name + ready status (checkmark icon)
- **Host Controls**: Start game button (primary, disabled until all ready)
- **Chat Preview**: Last 5 messages with timestamp

### Turn-Based Gameplay
- **Chat Interface**: 
  - Message list with alternating player/AI messages
  - Player messages: Right-aligned, secondary background
  - AI responses: Left-aligned, primary background with Gemini icon
  - Turn submissions: Highlighted with turn number badge
- **Action Input**: 
  - Large textarea (min-h-32) with character counter
  - Submit/Skip buttons (Submit = primary, Skip = outline)
  - Turn timer if enabled
- **Player Status Bar**: 
  - Horizontal scrollable list of player avatars
  - Turn status indicators (pending/submitted/skipped)
- **Stats Sidebar** (collapsible on mobile):
  - Current character stats
  - Active effects with countdown
  - Quick inventory
  - Location/time/weather info
- **AI Status Overlay**: 
  - Toast-style notifications for AI processing
  - "Updating [Component]..." with subtle pulse animation

### Component Management Dashboard
- **Tabbed Interface**: Characters / NPCs / Items / Locations / Events
- **Data Table**: Sortable columns, search filter, bulk actions
- **Detail Panels**: Slide-over panel for editing individual components
- **Effect Badges**: Colored pills showing hardcoded effects (e.g., "+2 HP", "Fatigue", "Night Vision")

---

## Visual Treatments

### Cards & Panels
- Border radius: rounded-lg (8px)
- Shadow: Subtle on light mode (shadow-sm), none on dark mode
- Borders: 1px solid border color
- Hover state: Slight brightness increase + scale(1.01)

### Buttons
- Primary: bg-primary, rounded-md, px-4 py-2
- Outline on images: backdrop-blur-md bg-white/10 border border-white/30
- Icon buttons: Square (w-10 h-10), rounded-md

### Input Fields
- Dark mode: bg-surface-elevated, border-border
- Focus: border-primary with ring-2 ring-primary/20
- Consistent height: h-10 for text inputs

### Badges & Status
- Pill shape: rounded-full, px-2 py-1, text-xs
- Color-coded: Success/warning/danger/info based on effect type
- Subtle background: bg-color/10 text-color

### Animations
- **Minimal usage**: Only for AI status updates and turn transitions
- Status pulse: Gentle opacity animation (75% → 100%)
- Page transitions: Fade only, no sliding

---

## Images

**Hero Image**: Large atmospheric fantasy/sci-fi illustration for landing page (if created)
- Placement: Full-width hero section, h-96 lg:h-[600px]
- Treatment: Subtle gradient overlay (from-black/60 to-transparent)
- Content: Fantasy adventurers or abstract AI-generated landscapes

**Component Placeholders**:
- Character portraits: 192x192px circular avatars
- Location thumbnails: 16:9 aspect ratio cards
- Item icons: 64x64px centered in inventory slots

**No hero image for app interfaces** - focus on functional UI after authentication

---

## Key Interface Specifications

### Adventure Creation
- 2-column layout (60% settings, 40% preview on desktop)
- Status updates stack vertically with checkmarks when complete
- Generated components in accordion sections

### Gameplay Interface
- 70% chat area, 30% stats sidebar (collapsible to 100% chat on mobile)
- Fixed bottom action bar with submit/skip
- Scrollable message history with lazy loading

### Lobby
- Centered room code (text-6xl) with one-click copy
- Grid of player cards (2-3 columns)
- Prominent "Start Game" button when all ready

This design creates an immersive yet highly functional multiplayer RPG experience, balancing fantasy aesthetics with the clarity needed for complex game state management.