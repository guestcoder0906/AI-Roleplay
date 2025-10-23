import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { generateAdventure, generateCharacter, advanceStory, generateAICompanion, generateAIAction, validateAction } from "./gemini";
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
          const roomId = message.roomId;
          if (typeof roomId === 'string') {
            currentRoomId = roomId;
            if (!roomClients.has(roomId)) {
              roomClients.set(roomId, new Set());
            }
            roomClients.get(roomId)!.add(ws);
          }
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

  // Adventure Library
  app.get("/api/adventures/library/mine", async (req, res) => {
    try {
      const playerId = req.headers['x-player-id'] as string || 'default-player';
      const adventures = await storage.getAdventuresByPlayer(playerId);
      res.json(adventures);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.patch("/api/adventures/:id", async (req, res) => {
    try {
      const playerId = req.headers['x-player-id'] as string || 'default-player';
      const adventure = await storage.getAdventure(req.params.id);
      
      if (!adventure) {
        return res.status(404).json({ error: "Adventure not found" });
      }

      if (adventure.createdBy !== playerId) {
        return res.status(403).json({ error: "Not authorized to edit this adventure" });
      }

      const updated = await storage.updateAdventure(req.params.id, req.body);
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.delete("/api/adventures/:id", async (req, res) => {
    try {
      const playerId = req.headers['x-player-id'] as string || 'default-player';
      const adventure = await storage.getAdventure(req.params.id);
      
      if (!adventure) {
        return res.status(404).json({ error: "Adventure not found" });
      }

      if (adventure.createdBy !== playerId) {
        return res.status(403).json({ error: "Not authorized to delete this adventure" });
      }

      await storage.deleteAdventure(req.params.id);
      res.json({ success: true });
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
      const timeline = adventure.timeline as any;
      const environment = adventure.environment as any;
      const room = await storage.createRoom({
        adventureId: character.adventureId,
        hostId: playerId,
        status: 'waiting',
        maxPlayers: 6,
        currentTurn: 0,
        gameState: {
          timeOfDay: timeline?.currentTime || 'Day',
          environment: environment || {},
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
              isAI: character?.isAI || false,
              hasTurnSubmitted: room?.status === 'playing' ? rp.isReady : false,
            };
          }
          return {
            ...rp,
            isAI: false,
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

  // Assign character to room player
  app.post("/api/rooms/:roomId/character", async (req, res) => {
    try {
      const playerId = req.headers['x-player-id'] as string || 'default-player';
      const { characterId } = req.body;

      if (!characterId) {
        return res.status(400).json({ error: "Character ID is required" });
      }

      const character = await storage.getCharacter(characterId);
      if (!character) {
        return res.status(404).json({ error: "Character not found" });
      }

      const updated = await storage.updateRoomPlayer(req.params.roomId, playerId, {
        characterId,
      });

      if (!updated) {
        return res.status(404).json({ error: "Player not in room" });
      }

      broadcastToRoom(req.params.roomId, {
        type: 'player_update',
        roomId: req.params.roomId,
        playerId,
      });

      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Update room settings (host only)
  app.patch("/api/rooms/:roomId/settings", async (req, res) => {
    try {
      const playerId = req.headers['x-player-id'] as string || 'default-player';
      const { isSinglePlayer } = req.body;
      const room = await storage.getRoom(req.params.roomId);

      if (!room) {
        return res.status(404).json({ error: "Room not found" });
      }

      if (room.hostId !== playerId) {
        return res.status(403).json({ error: "Only host can update room settings" });
      }

      if (room.status !== 'waiting') {
        return res.status(400).json({ error: "Cannot change settings after game starts" });
      }

      await storage.updateRoom(room.id, { isSinglePlayer: isSinglePlayer ?? false });

      broadcastToRoom(room.id, {
        type: 'room_settings_updated',
        roomId: room.id,
        data: { isSinglePlayer },
      });

      res.json({ success: true, isSinglePlayer });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Add AI companion to room
  app.post("/api/rooms/:roomId/add-ai-companion", async (req, res) => {
    try {
      const playerId = req.headers['x-player-id'] as string || 'default-player';
      const room = await storage.getRoom(req.params.roomId);

      if (!room) {
        return res.status(404).json({ error: "Room not found" });
      }

      if (room.hostId !== playerId) {
        return res.status(403).json({ error: "Only host can add AI companions" });
      }

      const adventure = await storage.getAdventure(room.adventureId);
      if (!adventure) {
        return res.status(404).json({ error: "Adventure not found" });
      }

      const players = await storage.getRoomPlayers(room.id);
      if (players.length >= room.maxPlayers) {
        return res.status(400).json({ error: "Room is full" });
      }

      // Generate AI companion character
      const aiCharacterData = await generateAICompanion(adventure);
      const aiCharacter = await storage.createCharacter({
        ...aiCharacterData,
        adventureId: room.adventureId,
        playerId: `ai-companion-${Date.now()}`,
        isAI: true,
      });

      // Add AI companion to room
      await storage.addPlayerToRoom({
        roomId: room.id,
        playerId: aiCharacter.playerId,
        characterId: aiCharacter.id,
        isReady: true,
        isOnline: true,
      });

      broadcastToRoom(room.id, {
        type: 'player_joined',
        roomId: room.id,
        playerId: aiCharacter.playerId,
      });

      res.json(aiCharacter);
    } catch (error: any) {
      console.error('AI companion creation error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/rooms/:roomId/start", async (req, res) => {
    try {
      const playerId = req.headers['x-player-id'] as string || 'default-player';
      const { isSinglePlayer } = req.body;
      const room = await storage.getRoom(req.params.roomId);

      if (!room) {
        return res.status(404).json({ error: "Room not found" });
      }

      if (room.hostId !== playerId) {
        return res.status(403).json({ error: "Only host can start the game" });
      }

      const players = await storage.getRoomPlayers(room.id);
      
      // For single-player mode, only require host to be ready
      if (isSinglePlayer) {
        const hostPlayer = players.find(p => p.playerId === playerId);
        if (!hostPlayer?.isReady) {
          return res.status(400).json({ error: "Host must be ready" });
        }
      } else {
        // Multiplayer mode requires all players to be ready
        if (!players.every(p => p.isReady)) {
          return res.status(400).json({ error: "Not all players are ready" });
        }
      }

      // Update room status
      await storage.updateRoom(room.id, { 
        status: 'playing',
        isSinglePlayer: isSinglePlayer ?? false,
        lastTurnTime: new Date(),
      });

      // Reset all players' isReady status for first turn
      for (const player of players) {
        await storage.updateRoomPlayer(room.id, player.playerId, { isReady: false });
      }

      // Create initial story message
      const adventure = await storage.getAdventure(room.adventureId);
      const lore = adventure?.lore as any;
      const initialMessage = `Welcome, adventurers! You find yourselves at the beginning of your journey in ${adventure?.name}. ${lore?.history || 'The world awaits your exploration.'}`;

      await storage.createStoryMessage({
        roomId: room.id,
        turnNumber: 0,
        type: 'ai_response',
        playerId: null,
        characterName: null,
        content: initialMessage,
        metadata: null,
      });

      // Broadcast game start to all players
      broadcastToRoom(room.id, {
        type: 'game_started',
        roomId: room.id,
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

  // Helper functions for turn processing
  const MIN_TURN_DURATION = 6; // seconds

  async function processPlayerTurn(
    roomId: string,
    playerId: string,
    action: string | null,
    isSkipped: boolean,
    turnNumber: number,
    characterId: string | null
  ) {
    const turnStartTime = new Date();
    await storage.createTurn({
      roomId,
      turnNumber,
      playerId,
      characterId,
      action: isSkipped ? null : action,
      isSkipped,
      turnStartTime,
      turnEndTime: null,
      turnDuration: null,
    });
  }

  async function resolveMissingTurns(roomId: string, turnNumber: number, allPlayers: any[]) {
    const room = await storage.getRoom(roomId);
    if (!room || !room.lastTurnTime) return;

    const elapsedSeconds = (Date.now() - room.lastTurnTime.getTime()) / 1000;
    
    if (elapsedSeconds >= MIN_TURN_DURATION) {
      const submittedTurns = await storage.getTurnsByRoom(roomId, turnNumber);
      const submittedPlayerIds = new Set(submittedTurns.map(t => t.playerId));

      // Auto-skip players who haven't submitted
      for (const player of allPlayers) {
        if (!submittedPlayerIds.has(player.playerId)) {
          const character = player.characterId ? await storage.getCharacter(player.characterId) : null;
          if (!character?.isDead) {
            await processPlayerTurn(roomId, player.playerId, null, true, turnNumber, player.characterId);
          }
        }
      }
    }
  }

  async function resolveAITurns(roomId: string, turnNumber: number, adventure: any) {
    const allPlayers = await storage.getRoomPlayers(roomId);
    const aiPlayers = allPlayers.filter(p => p.playerId.startsWith('ai-companion-'));

    for (const aiPlayer of aiPlayers) {
      if (!aiPlayer.characterId) continue;

      const character = await storage.getCharacter(aiPlayer.characterId);
      if (!character || character.isDead) continue;

      // Get recent story context
      const recentMessages = await storage.getStoryMessages(roomId);
      const lastMessages = recentMessages.slice(-3);
      const situation = lastMessages.map(m => m.content).join(' ');

      // Generate AI action
      const aiAction = await generateAIAction(adventure, character, situation);

      await processPlayerTurn(roomId, aiPlayer.playerId, aiAction, false, turnNumber, aiPlayer.characterId);

      // Create story message for AI action
      await storage.createStoryMessage({
        roomId,
        turnNumber,
        type: 'player_action',
        playerId: aiPlayer.playerId,
        characterName: character.name,
        content: aiAction,
        metadata: { isAI: true },
      });

      broadcastToRoom(roomId, {
        type: 'turn_submitted',
        roomId,
        playerId: aiPlayer.playerId,
      });
    }
  }

  async function commitTurnResolution(roomId: string) {
    const room = await storage.getRoom(roomId);
    if (!room) return;

    const turnStartTime = room.lastTurnTime || new Date();
    const turnNumber = room.currentTurn + 1;

    try {
      broadcastToRoom(roomId, {
        type: 'ai_processing',
        roomId,
      });

      // Get adventure and characters
      const adventure = await storage.getAdventure(room.adventureId);
      if (!adventure) return;

      const roomPlayers = await storage.getRoomPlayers(roomId);
      const characters = (await Promise.all(
        roomPlayers.filter(rp => rp.characterId).map(rp => storage.getCharacter(rp.characterId!))
      )).filter(c => c && !c.isDead);

      // Get player actions
      const turns = await storage.getTurnsByRoom(roomId, turnNumber);
      const playerActions = turns.map(t => ({
        playerId: t.playerId,
        action: t.action,
        isSkipped: t.isSkipped,
      }));

      // Send AI status
      sendAIStatus(roomId, {
        type: 'generating',
        component: 'Story Response',
        message: 'AI is processing actions...',
      });

      // Call AI to advance story
      const storyUpdate = await advanceStory(adventure, room.gameState, characters, playerActions);

      // Apply character updates and handle deaths
      if (storyUpdate.characterUpdates) {
        for (const update of storyUpdate.characterUpdates) {
          const character = await storage.getCharacter(update.characterId);
          if (!character) continue;

          // Check for death
          if (update.isDead && !character.isDead) {
            await storage.updateCharacter(update.characterId, { isDead: true });
            
            // Notify about death
            await storage.createStoryMessage({
              roomId,
              turnNumber,
              type: 'system',
              playerId: null,
              characterName: null,
              content: `${character.name} has fallen in battle...`,
              metadata: { characterDeath: true, characterId: update.characterId },
            });

            broadcastToRoom(roomId, {
              type: 'player_died',
              roomId,
              data: { characterId: update.characterId, characterName: character.name },
            });
          } else {
            // Normal updates
            await storage.updateCharacter(update.characterId, {
              stats: update.stats,
              effects: update.effects,
              inventory: update.inventory,
              currentLocation: update.currentLocation,
            });
          }
        }
      }

      // Update game state
      const turnEndTime = new Date();
      const turnDuration = Math.floor((turnEndTime.getTime() - turnStartTime.getTime()) / 1000);

      const currentGameState = room.gameState as Record<string, any>;
      await storage.updateRoom(roomId, {
        gameState: {
          ...currentGameState,
          ...storyUpdate.gameStateUpdates,
        },
        currentTurn: turnNumber,
        lastTurnTime: new Date(),
      });

      // Update turn end times
      for (const turn of turns) {
        await storage.createTurn({
          ...turn,
          turnEndTime,
          turnDuration,
        });
      }

      // Create AI story message
      await storage.createStoryMessage({
        roomId,
        turnNumber,
        type: 'ai_response',
        playerId: null,
        characterName: null,
        content: storyUpdate.narrative,
        metadata: {
          effects: storyUpdate.appliedEffects,
          gameStateUpdates: storyUpdate.gameStateUpdates,
        },
      });

      // Reset player ready status for next turn
      for (const player of roomPlayers) {
        await storage.updateRoomPlayer(roomId, player.playerId, { isReady: false });
      }

      broadcastToRoom(roomId, {
        type: 'turn_complete',
        roomId,
      });

      broadcastToRoom(roomId, {
        type: 'story_update',
        roomId,
      });
    } catch (error) {
      console.error('Turn resolution error:', error);
      broadcastToRoom(roomId, {
        type: 'ai_status',
        roomId,
        data: { type: 'error', message: 'Failed to process turn', component: 'Turn Resolution' },
      });
    }
  }

  app.post("/api/rooms/:roomId/validate-action", async (req, res) => {
    try {
      const { action } = req.body;
      const playerId = req.headers['x-player-id'] as string || 'default-player';
      const room = await storage.getRoom(req.params.roomId);

      if (!room) {
        return res.status(404).json({ error: "Room not found" });
      }

      if (room.status !== 'playing') {
        return res.status(400).json({ error: "Game is not in progress" });
      }

      const roomPlayer = await storage.getRoomPlayer(room.id, playerId);
      if (!roomPlayer) {
        return res.status(404).json({ error: "Player not in room" });
      }

      const character = roomPlayer.characterId ? await storage.getCharacter(roomPlayer.characterId) : null;
      if (!character) {
        return res.status(404).json({ error: "Character not found" });
      }

      // Get adventure context
      const adventure = await storage.getAdventure(room.adventureId);
      if (!adventure) {
        return res.status(404).json({ error: "Adventure not found" });
      }

      // Get recent story context
      const recentMessages = await storage.getStoryMessages(room.id);
      const lastMessages = recentMessages.slice(-5);
      const recentStory = lastMessages.map(m => 
        m.type === 'player_action' 
          ? `${m.characterName}: ${m.content}`
          : m.content
      ).join('\n');

      // Validate the action with AI
      const validation = await validateAction(character, action, adventure, recentStory);

      res.json(validation);
    } catch (error: any) {
      console.error('Action validation error:', error);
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

      if (room.status !== 'playing') {
        return res.status(400).json({ error: "Game is not in progress" });
      }

      const roomPlayer = await storage.getRoomPlayer(room.id, playerId);
      if (!roomPlayer) {
        return res.status(404).json({ error: "Player not in room" });
      }

      const character = roomPlayer.characterId ? await storage.getCharacter(roomPlayer.characterId) : null;

      // Check if character is dead
      if (character?.isDead) {
        return res.status(403).json({ error: "Dead characters cannot take actions" });
      }

      const turnNumber = room.currentTurn + 1;

      // Process player turn
      await processPlayerTurn(room.id, playerId, action, isSkipped, turnNumber, roomPlayer.characterId);

      // Create story message for player action
      if (!isSkipped && action && character) {
        await storage.createStoryMessage({
          roomId: room.id,
          turnNumber,
          type: 'player_action',
          playerId,
          characterName: character.name,
          content: action,
          metadata: null,
        });
      }

      // Mark player turn as submitted
      await storage.updateRoomPlayer(room.id, playerId, { isReady: true });

      broadcastToRoom(room.id, {
        type: 'turn_submitted',
        roomId: room.id,
        playerId,
      });

      // Get all players
      const allPlayers = await storage.getRoomPlayers(room.id);
      const alivePlayers = await Promise.all(
        allPlayers.map(async p => {
          if (!p.characterId) return null;
          const char = await storage.getCharacter(p.characterId);
          return char?.isDead ? null : p;
        })
      );
      const alivePlayersFiltered = alivePlayers.filter(p => p !== null);

      // Filter out AI players when checking submissions (only check human players)
      const aliveHumanPlayers = await Promise.all(
        alivePlayersFiltered.map(async p => {
          if (!p!.characterId) return p;
          const char = await storage.getCharacter(p!.characterId);
          return char?.isAI ? null : p;
        })
      );
      const aliveHumanPlayersFiltered = aliveHumanPlayers.filter(p => p !== null);

      // Check if all alive human players have submitted
      const allSubmitted = aliveHumanPlayersFiltered.every(p => p!.isReady);

      if (allSubmitted) {
        // Get adventure for AI turn processing
        const adventure = await storage.getAdventure(room.adventureId);
        if (adventure) {
          // Process AI companion turns
          await resolveAITurns(room.id, turnNumber, adventure);
        }

        // Commit turn resolution
        await commitTurnResolution(room.id);
      }

      res.json({ success: true });
    } catch (error: any) {
      console.error('Turn submission error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  return httpServer;
}
