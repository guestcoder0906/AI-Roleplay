import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { generateAdventure, generateCharacter, advanceStory } from "./gemini";
import type { WSMessage, AIStatusUpdate } from "@shared/schema";

// WebSocket clients management
const roomClients = new Map<string, Set<WebSocket>>();

function broadcastToRoom(roomId: string, message: WSMessage) {
  const clients = roomClients.get(roomId);
  if (clients) {
    const messageStr = JSON.stringify(message);
    clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(messageStr);
      }
    });
  }
}

function sendAIStatus(roomId: string, status: AIStatusUpdate) {
  broadcastToRoom(roomId, {
    type: 'ai_status',
    roomId,
    data: status,
  });
}

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  // WebSocket server setup - following javascript_websocket blueprint
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (ws) => {
    let currentRoomId: string | null = null;

    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString());

        if (message.type === 'join_room' || message.type === 'join_game') {
          currentRoomId = message.roomId;
          if (!roomClients.has(currentRoomId)) {
            roomClients.set(currentRoomId, new Set());
          }
          roomClients.get(currentRoomId)!.add(ws);
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });

    ws.on('close', () => {
      if (currentRoomId && roomClients.has(currentRoomId)) {
        roomClients.get(currentRoomId)!.delete(ws);
        if (roomClients.get(currentRoomId)!.size === 0) {
          roomClients.delete(currentRoomId);
        }
      }
    });
  });

  // Adventures
  app.post("/api/adventures", async (req, res) => {
    try {
      const { prompt } = req.body;
      if (!prompt) {
        return res.status(400).json({ error: "Prompt is required" });
      }

      const playerId = req.headers['x-player-id'] as string || 'default-player';

      // Generate adventure using Gemini AI
      const generatedData = await generateAdventure(prompt);

      const adventure = await storage.createAdventure({
        name: generatedData.name || "Untitled Adventure",
        prompt,
        world: generatedData.world || {},
        lore: generatedData.lore || {},
        rules: generatedData.rules || {},
        timeline: generatedData.timeline || {},
        environment: generatedData.environment || {},
        npcs: generatedData.npcs || [],
        creatures: generatedData.creatures || [],
        items: generatedData.items || [],
        quests: generatedData.quests || [],
        threats: generatedData.threats || [],
        interactions: generatedData.interactions || {},
        checks: generatedData.checks || [],
        createdBy: playerId,
      });

      res.json(adventure);
    } catch (error: any) {
      console.error('Adventure creation error:', error);
      res.status(500).json({ error: error.message || "Failed to create adventure" });
    }
  });

  app.get("/api/adventures/:id", async (req, res) => {
    try {
      const adventure = await storage.getAdventure(req.params.id);
      if (!adventure) {
        return res.status(404).json({ error: "Adventure not found" });
      }
      res.json(adventure);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Characters
  app.post("/api/characters/generate", async (req, res) => {
    try {
      const { adventureId, prompt } = req.body;
      if (!adventureId || !prompt) {
        return res.status(400).json({ error: "Adventure ID and prompt are required" });
      }

      const adventure = await storage.getAdventure(adventureId);
      if (!adventure) {
        return res.status(404).json({ error: "Adventure not found" });
      }

      // Generate character using Gemini AI with adventure context
      const adventureContext = {
        world: adventure.world,
        lore: adventure.lore,
        rules: adventure.rules,
      };
      const generatedCharacter = await generateCharacter(adventureContext, prompt);

      res.json(generatedCharacter);
    } catch (error: any) {
      console.error('Character generation error:', error);
      res.status(500).json({ error: error.message || "Failed to generate character" });
    }
  });

  app.post("/api/characters", async (req, res) => {
    try {
      const playerId = req.headers['x-player-id'] as string || 'default-player';
      const characterData = { ...req.body, playerId };

      const character = await storage.createCharacter(characterData);
      res.json(character);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/characters/:characterId", async (req, res) => {
    try {
      const character = await storage.getCharacter(req.params.characterId);
      if (!character) {
        return res.status(404).json({ error: "Character not found" });
      }
      res.json(character);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Rooms
  app.post("/api/rooms", async (req, res) => {
    try {
      const { characterId } = req.body;
      const playerId = req.headers['x-player-id'] as string || 'default-player';

      if (!characterId) {
        return res.status(400).json({ error: "Character ID is required" });
      }

      const character = await storage.getCharacter(characterId);
      if (!character) {
        return res.status(404).json({ error: "Character not found" });
      }

      const adventure = await storage.getAdventure(character.adventureId);
      if (!adventure) {
        return res.status(404).json({ error: "Adventure not found" });
      }

      // Create room
      const room = await storage.createRoom({
        adventureId: character.adventureId,
        hostId: playerId,
        status: 'waiting',
        maxPlayers: 6,
        currentTurn: 0,
        gameState: {
          timeOfDay: adventure.timeline?.currentTime || 'Day',
          environment: adventure.environment || {},
          activeEvents: [],
          characters: [],
        },
      });

      // Add host as first player
      await storage.addPlayerToRoom({
        roomId: room.id,
        playerId,
        characterId,
        isReady: false,
        isOnline: true,
      });

      res.json(room);
    } catch (error: any) {
      console.error('Room creation error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/rooms/:roomId", async (req, res) => {
    try {
      const room = await storage.getRoom(req.params.roomId);
      if (!room) {
        return res.status(404).json({ error: "Room not found" });
      }

      const adventure = await storage.getAdventure(room.adventureId);
      res.json({
        ...room,
        adventureName: adventure?.name || "Unknown Adventure",
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/rooms/join", async (req, res) => {
    try {
      const { code } = req.body;
      const playerId = req.headers['x-player-id'] as string || 'default-player';

      const room = await storage.getRoomByCode(code);
      if (!room) {
        return res.status(404).json({ error: "Room not found" });
      }

      const players = await storage.getRoomPlayers(room.id);
      if (players.length >= room.maxPlayers) {
        return res.status(400).json({ error: "Room is full" });
      }

      // Check if player already in room
      const existingPlayer = await storage.getRoomPlayer(room.id, playerId);
      if (existingPlayer) {
        return res.json({ roomId: room.id });
      }

      // Add player to room
      await storage.addPlayerToRoom({
        roomId: room.id,
        playerId,
        characterId: null,
        isReady: false,
        isOnline: true,
      });

      broadcastToRoom(room.id, {
        type: 'player_joined',
        roomId: room.id,
        playerId,
      });

      res.json({ roomId: room.id });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/rooms/:roomId/players", async (req, res) => {
    try {
      const roomPlayers = await storage.getRoomPlayers(req.params.roomId);
      const room = await storage.getRoom(req.params.roomId);
      
      // Enrich with character data
      const enrichedPlayers = await Promise.all(
        roomPlayers.map(async (rp) => {
          if (rp.characterId) {
            const character = await storage.getCharacter(rp.characterId);
            return {
              ...rp,
              characterName: character?.name,
              characterClass: character?.class,
              hasTurnSubmitted: room?.status === 'playing' ? rp.isReady : false,
            };
          }
          return {
            ...rp,
            hasTurnSubmitted: room?.status === 'playing' ? rp.isReady : false,
          };
        })
      );

      res.json(enrichedPlayers);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/rooms/:roomId/ready", async (req, res) => {
    try {
      const playerId = req.headers['x-player-id'] as string || 'default-player';
      
      const updated = await storage.updateRoomPlayer(req.params.roomId, playerId, {
        isReady: true,
      });

      if (!updated) {
        return res.status(404).json({ error: "Player not in room" });
      }

      broadcastToRoom(req.params.roomId, {
        type: 'player_ready',
        roomId: req.params.roomId,
        playerId,
      });

      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/rooms/:roomId/start", async (req, res) => {
    try {
      const playerId = req.headers['x-player-id'] as string || 'default-player';
      const room = await storage.getRoom(req.params.roomId);

      if (!room) {
        return res.status(404).json({ error: "Room not found" });
      }

      if (room.hostId !== playerId) {
        return res.status(403).json({ error: "Only host can start the game" });
      }

      const players = await storage.getRoomPlayers(room.id);
      if (!players.every(p => p.isReady)) {
        return res.status(400).json({ error: "Not all players are ready" });
      }

      // Update room status
      await storage.updateRoom(room.id, { status: 'playing' });

      // Create initial story message
      const adventure = await storage.getAdventure(room.adventureId);
      const initialMessage = `Welcome, adventurers! You find yourselves at the beginning of your journey in ${adventure?.name}. ${adventure?.lore?.history || 'The world awaits your exploration.'}`;

      await storage.createStoryMessage({
        roomId: room.id,
        turnNumber: 0,
        type: 'ai_response',
        playerId: null,
        characterName: null,
        content: initialMessage,
        metadata: null,
      });

      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/rooms/:roomId/messages", async (req, res) => {
    try {
      const messages = await storage.getStoryMessages(req.params.roomId);
      res.json(messages);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/rooms/:roomId/turn", async (req, res) => {
    try {
      const { action, isSkipped } = req.body;
      const playerId = req.headers['x-player-id'] as string || 'default-player';
      const room = await storage.getRoom(req.params.roomId);

      if (!room) {
        return res.status(404).json({ error: "Room not found" });
      }

      const roomPlayer = await storage.getRoomPlayer(room.id, playerId);
      if (!roomPlayer) {
        return res.status(404).json({ error: "Player not in room" });
      }

      const character = roomPlayer.characterId ? await storage.getCharacter(roomPlayer.characterId) : null;

      // Create turn
      await storage.createTurn({
        roomId: room.id,
        turnNumber: room.currentTurn + 1,
        playerId,
        characterId: roomPlayer.characterId,
        action: isSkipped ? null : action,
        isSkipped,
      });

      // Create story message for player action
      if (!isSkipped && action) {
        await storage.createStoryMessage({
          roomId: room.id,
          turnNumber: room.currentTurn + 1,
          type: 'player_action',
          playerId,
          characterName: character?.name || null,
          content: action,
          metadata: null,
        });
      }

      // Mark player turn as submitted
      await storage.updateRoomPlayer(room.id, playerId, {
        isReady: true, // Reusing isReady for turn submission
      });

      broadcastToRoom(room.id, {
        type: 'turn_submitted',
        roomId: room.id,
        playerId,
      });

      // Check if all players have submitted
      const allPlayers = await storage.getRoomPlayers(room.id);
      const allSubmitted = allPlayers.every(p => p.isReady);

      if (allSubmitted) {
        // Process turn with AI
        await processTurn(room.id);
      }

      res.json({ success: true });
    } catch (error: any) {
      console.error('Turn submission error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  async function processTurn(roomId: string) {
    try {
      const room = await storage.getRoom(roomId);
      if (!room) return;

      broadcastToRoom(roomId, {
        type: 'ai_processing',
        roomId,
      });

      // Get adventure context
      const adventure = await storage.getAdventure(room.adventureId);
      if (!adventure) return;

      // Get all characters in the room
      const roomPlayers = await storage.getRoomPlayers(roomId);
      const characters = await Promise.all(
        roomPlayers.filter(rp => rp.characterId).map(rp => storage.getCharacter(rp.characterId!))
      );

      // Get player actions for this turn
      const turns = await storage.getTurnsByRoom(roomId, room.currentTurn + 1);
      const playerActions = turns.map(t => ({
        playerId: t.playerId,
        action: t.action,
        isSkipped: t.isSkipped,
      }));

      // Send AI status updates
      sendAIStatus(roomId, {
        type: 'generating',
        component: 'Story Response',
        message: 'AI is processing player actions...',
      });

      // Call AI to advance story
      const storyUpdate = await advanceStory(
        adventure,
        room.gameState,
        characters,
        playerActions
      );

      sendAIStatus(roomId, {
        type: 'applying',
        component: 'Character Effects',
        message: 'Applying effects to characters...',
      });

      // Update characters with new stats/effects
      if (storyUpdate.characterUpdates) {
        for (const update of storyUpdate.characterUpdates) {
          await storage.updateCharacter(update.characterId, {
            stats: update.stats,
            effects: update.effects,
            inventory: update.inventory,
            currentLocation: update.currentLocation,
          });
        }
      }

      // Update game state
      if (storyUpdate.gameStateUpdates) {
        await storage.updateRoom(roomId, {
          gameState: {
            ...room.gameState,
            ...storyUpdate.gameStateUpdates,
          },
          currentTurn: room.currentTurn + 1,
        });
      }

      // Create AI story message
      await storage.createStoryMessage({
        roomId,
        turnNumber: room.currentTurn + 1,
        type: 'ai_response',
        playerId: null,
        characterName: null,
        content: storyUpdate.narrative,
        metadata: {
          effects: storyUpdate.appliedEffects || [],
        },
      });

      // Reset player ready states for next turn
      for (const player of roomPlayers) {
        await storage.updateRoomPlayer(roomId, player.playerId, { isReady: false });
      }

      sendAIStatus(roomId, {
        type: 'complete',
        component: 'Turn Processing',
        message: 'Turn complete!',
      });

      broadcastToRoom(roomId, {
        type: 'story_update',
        roomId,
      });
    } catch (error) {
      console.error('Error processing turn:', error);
      sendAIStatus(roomId, {
        type: 'error',
        component: 'Turn Processing',
        message: 'An error occurred processing the turn',
      });
    }
  }

  return httpServer;
}
