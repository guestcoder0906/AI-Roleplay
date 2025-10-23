import { sql } from "drizzle-orm";
import { pgTable, text, varchar, jsonb, timestamp, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Adventure Schema
export const adventures = pgTable("adventures", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  prompt: text("prompt").notNull(),
  world: jsonb("world").notNull(), // { regions, locations, map }
  lore: jsonb("lore").notNull(), // { history, factions, myths }
  rules: jsonb("rules").notNull(), // { magic, physics, logic }
  timeline: jsonb("timeline").notNull(), // { dayNight, events, time }
  environment: jsonb("environment").notNull(), // { weather, seasons, hazards }
  npcs: jsonb("npcs").notNull(), // Array of NPC objects
  creatures: jsonb("creatures").notNull(), // Array of creature objects
  items: jsonb("items").notNull(), // Array of item objects
  quests: jsonb("quests").notNull(), // Array of quest objects
  threats: jsonb("threats").notNull(), // Array of threat objects
  interactions: jsonb("interactions").notNull(), // Interaction system rules
  checks: jsonb("checks").notNull(), // Active checks list
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  createdBy: varchar("created_by").notNull(), // Player ID who created this adventure
  isArchived: boolean("is_archived").notNull().default(false), // Soft delete for adventure library
});

export const insertAdventureSchema = createInsertSchema(adventures).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertAdventure = z.infer<typeof insertAdventureSchema>;
export type Adventure = typeof adventures.$inferSelect;

// Character Schema
export const characters = pgTable("characters", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  adventureId: varchar("adventure_id").notNull().references(() => adventures.id),
  playerId: varchar("player_id").notNull(), // Session/user identifier
  name: text("name").notNull(),
  class: text("class").notNull(),
  role: text("role").notNull(),
  stats: jsonb("stats").notNull(), // { strength, agility, intelligence, etc. }
  inventory: jsonb("inventory").notNull(), // Array of item objects
  skills: jsonb("skills").notNull(), // Array of skill objects
  abilities: jsonb("abilities").notNull(), // Array of ability objects
  personality: text("personality").notNull(),
  goals: text("goals").notNull(),
  backstory: text("backstory").notNull(),
  effects: jsonb("effects").notNull(), // Active effects with hardcoded attributes
  currentLocation: text("current_location"),
  isAI: boolean("is_ai").notNull().default(false), // AI companion vs human player
  isDead: boolean("is_dead").notNull().default(false), // Death state tracking
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertCharacterSchema = createInsertSchema(characters).omit({
  id: true,
  createdAt: true,
});

export type InsertCharacter = z.infer<typeof insertCharacterSchema>;
export type Character = typeof characters.$inferSelect;

// Room Schema (Multiplayer Lobbies)
export const rooms = pgTable("rooms", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  code: varchar("code", { length: 6 }).notNull().unique(), // 6-char room code
  adventureId: varchar("adventure_id").notNull().references(() => adventures.id),
  hostId: varchar("host_id").notNull(),
  status: varchar("status", { length: 20 }).notNull().default('waiting'), // waiting, playing, completed
  maxPlayers: integer("max_players").notNull().default(6),
  currentTurn: integer("current_turn").notNull().default(0),
  gameState: jsonb("game_state").notNull(), // Current story state, world state, active effects
  isSinglePlayer: boolean("is_single_player").notNull().default(false), // Allow solo play
  lastTurnTime: timestamp("last_turn_time"), // Track when last turn was processed
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertRoomSchema = createInsertSchema(rooms).omit({
  id: true,
  createdAt: true,
  code: true,
});

export type InsertRoom = z.infer<typeof insertRoomSchema>;
export type Room = typeof rooms.$inferSelect;

// Room Players (Join table)
export const roomPlayers = pgTable("room_players", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  roomId: varchar("room_id").notNull().references(() => rooms.id),
  playerId: varchar("player_id").notNull(),
  characterId: varchar("character_id").references(() => characters.id),
  isReady: boolean("is_ready").notNull().default(false),
  isOnline: boolean("is_online").notNull().default(true),
  joinedAt: timestamp("joined_at").defaultNow().notNull(),
});

export const insertRoomPlayerSchema = createInsertSchema(roomPlayers).omit({
  id: true,
  joinedAt: true,
});

export type InsertRoomPlayer = z.infer<typeof insertRoomPlayerSchema>;
export type RoomPlayer = typeof roomPlayers.$inferSelect;

// Turn Schema (Player Actions)
export const turns = pgTable("turns", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  roomId: varchar("room_id").notNull().references(() => rooms.id),
  turnNumber: integer("turn_number").notNull(),
  playerId: varchar("player_id").notNull(),
  characterId: varchar("character_id").references(() => characters.id),
  action: text("action"), // null if skipped
  isSkipped: boolean("is_skipped").notNull().default(false),
  turnStartTime: timestamp("turn_start_time"), // When this turn phase started
  turnEndTime: timestamp("turn_end_time"), // When this turn phase ended
  turnDuration: integer("turn_duration"), // Duration in seconds
  submittedAt: timestamp("submitted_at").defaultNow().notNull(),
});

export const insertTurnSchema = createInsertSchema(turns).omit({
  id: true,
  submittedAt: true,
});

export type InsertTurn = z.infer<typeof insertTurnSchema>;
export type Turn = typeof turns.$inferSelect;

// Story Messages (AI responses and player actions in chat)
export const storyMessages = pgTable("story_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  roomId: varchar("room_id").notNull().references(() => rooms.id),
  turnNumber: integer("turn_number").notNull(),
  type: varchar("type", { length: 20 }).notNull(), // 'player_action', 'ai_response', 'system'
  playerId: varchar("player_id"), // null for AI responses
  characterName: text("character_name"), // null for AI responses
  content: text("content").notNull(),
  metadata: jsonb("metadata"), // Additional data like effects applied, stats changed
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertStoryMessageSchema = createInsertSchema(storyMessages).omit({
  id: true,
  createdAt: true,
});

export type InsertStoryMessage = z.infer<typeof insertStoryMessageSchema>;
export type StoryMessage = typeof storyMessages.$inferSelect;

// AI Status Updates (for real-time notifications)
export interface AIStatusUpdate {
  type: 'generating' | 'updating' | 'applying' | 'complete' | 'error';
  component: string; // e.g., "Dark Forest location", "Goby (Goblin NPC)", "swamp fatigue effect"
  message: string;
  progress?: number; // 0-100
}

// WebSocket Message Types
export interface WSMessage {
  type: 'player_joined' | 'player_left' | 'player_ready' | 'turn_submitted' | 'ai_processing' | 'story_update' | 'game_state_update' | 'ai_status' | 'player_died' | 'turn_complete' | 'room_settings_updated' | 'player_update' | 'game_started';
  roomId: string;
  playerId?: string;
  data?: any;
}
