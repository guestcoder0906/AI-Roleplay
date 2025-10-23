import { randomUUID } from "crypto";
import type {
  Adventure, InsertAdventure,
  Character, InsertCharacter,
  Room, InsertRoom,
  RoomPlayer, InsertRoomPlayer,
  Turn, InsertTurn,
  StoryMessage, InsertStoryMessage
} from "@shared/schema";

export interface IStorage {
  // Adventures
  createAdventure(adventure: InsertAdventure): Promise<Adventure>;
  getAdventure(id: string): Promise<Adventure | undefined>;
  getAllAdventures(): Promise<Adventure[]>;
  getAdventuresByPlayer(playerId: string): Promise<Adventure[]>;
  updateAdventure(id: string, updates: Partial<Adventure>): Promise<Adventure | undefined>;
  deleteAdventure(id: string): Promise<void>;

  // Characters
  createCharacter(character: InsertCharacter): Promise<Character>;
  getCharacter(id: string): Promise<Character | undefined>;
  getCharactersByAdventure(adventureId: string): Promise<Character[]>;
  getCharacterByPlayer(playerId: string, adventureId: string): Promise<Character | undefined>;
  updateCharacter(id: string, updates: Partial<Character>): Promise<Character | undefined>;
  deleteCharacter(id: string): Promise<void>;

  // Rooms
  createRoom(room: InsertRoom): Promise<Room>;
  getRoom(id: string): Promise<Room | undefined>;
  getRoomByCode(code: string): Promise<Room | undefined>;
  updateRoom(id: string, updates: Partial<Room>): Promise<Room | undefined>;
  deleteRoom(id: string): Promise<void>;

  // Room Players
  addPlayerToRoom(roomPlayer: InsertRoomPlayer): Promise<RoomPlayer>;
  getRoomPlayers(roomId: string): Promise<RoomPlayer[]>;
  getRoomPlayer(roomId: string, playerId: string): Promise<RoomPlayer | undefined>;
  updateRoomPlayer(roomId: string, playerId: string, updates: Partial<RoomPlayer>): Promise<RoomPlayer | undefined>;
  removePlayerFromRoom(roomId: string, playerId: string): Promise<void>;

  // Turns
  createTurn(turn: InsertTurn): Promise<Turn>;
  getTurnsByRoom(roomId: string, turnNumber?: number): Promise<Turn[]>;
  clearTurns(roomId: string, turnNumber: number): Promise<void>;

  // Story Messages
  createStoryMessage(message: InsertStoryMessage): Promise<StoryMessage>;
  getStoryMessages(roomId: string): Promise<StoryMessage[]>;
}

export class MemStorage implements IStorage {
  private adventures: Map<string, Adventure>;
  private characters: Map<string, Character>;
  private rooms: Map<string, Room>;
  private roomPlayers: Map<string, RoomPlayer>;
  private turns: Map<string, Turn>;
  private storyMessages: Map<string, StoryMessage>;

  constructor() {
    this.adventures = new Map();
    this.characters = new Map();
    this.rooms = new Map();
    this.roomPlayers = new Map();
    this.turns = new Map();
    this.storyMessages = new Map();
  }

  // Adventures
  async createAdventure(insertAdventure: InsertAdventure): Promise<Adventure> {
    const id = randomUUID();
    const adventure: Adventure = {
      ...insertAdventure,
      id,
      createdAt: new Date(),
      updatedAt: new Date(),
      isArchived: insertAdventure.isArchived ?? false,
    };
    this.adventures.set(id, adventure);
    return adventure;
  }

  async getAdventure(id: string): Promise<Adventure | undefined> {
    return this.adventures.get(id);
  }

  async getAllAdventures(): Promise<Adventure[]> {
    return Array.from(this.adventures.values());
  }

  async getAdventuresByPlayer(playerId: string): Promise<Adventure[]> {
    return Array.from(this.adventures.values()).filter(
      (adventure) => adventure.createdBy === playerId && !adventure.isArchived
    );
  }

  async updateAdventure(id: string, updates: Partial<Adventure>): Promise<Adventure | undefined> {
    const adventure = this.adventures.get(id);
    if (!adventure) return undefined;
    const updated = { ...adventure, ...updates, updatedAt: new Date() };
    this.adventures.set(id, updated);
    return updated;
  }

  async deleteAdventure(id: string): Promise<void> {
    // Soft delete by marking as archived
    const adventure = this.adventures.get(id);
    if (adventure) {
      this.adventures.set(id, { ...adventure, isArchived: true, updatedAt: new Date() });
    }
  }

  // Characters
  async createCharacter(insertCharacter: InsertCharacter): Promise<Character> {
    const id = randomUUID();
    const character: Character = {
      ...insertCharacter,
      id,
      createdAt: new Date(),
      currentLocation: insertCharacter.currentLocation ?? null,
      isAI: insertCharacter.isAI ?? false,
      isDead: insertCharacter.isDead ?? false,
    };
    this.characters.set(id, character);
    return character;
  }

  async getCharacter(id: string): Promise<Character | undefined> {
    return this.characters.get(id);
  }

  async getCharactersByAdventure(adventureId: string): Promise<Character[]> {
    return Array.from(this.characters.values()).filter(
      (char) => char.adventureId === adventureId
    );
  }

  async getCharacterByPlayer(playerId: string, adventureId: string): Promise<Character | undefined> {
    return Array.from(this.characters.values()).find(
      (char) => char.playerId === playerId && char.adventureId === adventureId
    );
  }

  async updateCharacter(id: string, updates: Partial<Character>): Promise<Character | undefined> {
    const character = this.characters.get(id);
    if (!character) return undefined;
    const updated = { ...character, ...updates };
    this.characters.set(id, updated);
    return updated;
  }

  async deleteCharacter(id: string): Promise<void> {
    this.characters.delete(id);
  }

  // Rooms
  async createRoom(insertRoom: InsertRoom): Promise<Room> {
    const id = randomUUID();
    const code = this.generateRoomCode();
    const room: Room = {
      ...insertRoom,
      id,
      code,
      createdAt: new Date(),
      status: insertRoom.status ?? 'waiting',
      maxPlayers: insertRoom.maxPlayers ?? 6,
      currentTurn: insertRoom.currentTurn ?? 0,
      isSinglePlayer: insertRoom.isSinglePlayer ?? false,
      lastTurnTime: insertRoom.lastTurnTime ?? null,
    };
    this.rooms.set(id, room);
    return room;
  }

  async getRoom(id: string): Promise<Room | undefined> {
    return this.rooms.get(id);
  }

  async getRoomByCode(code: string): Promise<Room | undefined> {
    return Array.from(this.rooms.values()).find((room) => room.code === code);
  }

  async updateRoom(id: string, updates: Partial<Room>): Promise<Room | undefined> {
    const room = this.rooms.get(id);
    if (!room) return undefined;
    const updated = { ...room, ...updates };
    this.rooms.set(id, updated);
    return updated;
  }

  async deleteRoom(id: string): Promise<void> {
    this.rooms.delete(id);
    // Also cleanup related data
    Array.from(this.roomPlayers.keys()).forEach(key => {
      const player = this.roomPlayers.get(key);
      if (player && player.roomId === id) {
        this.roomPlayers.delete(key);
      }
    });
  }

  // Room Players
  async addPlayerToRoom(insertRoomPlayer: InsertRoomPlayer): Promise<RoomPlayer> {
    const id = randomUUID();
    const roomPlayer: RoomPlayer = {
      ...insertRoomPlayer,
      id,
      joinedAt: new Date(),
      characterId: insertRoomPlayer.characterId ?? null,
      isReady: insertRoomPlayer.isReady ?? false,
      isOnline: insertRoomPlayer.isOnline ?? true,
    };
    this.roomPlayers.set(id, roomPlayer);
    return roomPlayer;
  }

  async getRoomPlayers(roomId: string): Promise<RoomPlayer[]> {
    return Array.from(this.roomPlayers.values()).filter(
      (rp) => rp.roomId === roomId
    );
  }

  async getRoomPlayer(roomId: string, playerId: string): Promise<RoomPlayer | undefined> {
    return Array.from(this.roomPlayers.values()).find(
      (rp) => rp.roomId === roomId && rp.playerId === playerId
    );
  }

  async updateRoomPlayer(roomId: string, playerId: string, updates: Partial<RoomPlayer>): Promise<RoomPlayer | undefined> {
    const roomPlayer = await this.getRoomPlayer(roomId, playerId);
    if (!roomPlayer) return undefined;
    const updated = { ...roomPlayer, ...updates };
    this.roomPlayers.set(roomPlayer.id, updated);
    return updated;
  }

  async removePlayerFromRoom(roomId: string, playerId: string): Promise<void> {
    const roomPlayer = await this.getRoomPlayer(roomId, playerId);
    if (roomPlayer) {
      this.roomPlayers.delete(roomPlayer.id);
    }
  }

  // Turns
  async createTurn(insertTurn: InsertTurn): Promise<Turn> {
    const id = randomUUID();
    const turn: Turn = {
      ...insertTurn,
      id,
      submittedAt: new Date(),
      characterId: insertTurn.characterId ?? null,
      action: insertTurn.action ?? null,
      isSkipped: insertTurn.isSkipped ?? false,
      turnStartTime: insertTurn.turnStartTime ?? null,
      turnEndTime: insertTurn.turnEndTime ?? null,
      turnDuration: insertTurn.turnDuration ?? null,
    };
    this.turns.set(id, turn);
    return turn;
  }

  async getTurnsByRoom(roomId: string, turnNumber?: number): Promise<Turn[]> {
    return Array.from(this.turns.values()).filter(
      (turn) => turn.roomId === roomId && (turnNumber === undefined || turn.turnNumber === turnNumber)
    );
  }

  async clearTurns(roomId: string, turnNumber: number): Promise<void> {
    Array.from(this.turns.keys()).forEach(key => {
      const turn = this.turns.get(key);
      if (turn && turn.roomId === roomId && turn.turnNumber === turnNumber) {
        this.turns.delete(key);
      }
    });
  }

  // Story Messages
  async createStoryMessage(insertMessage: InsertStoryMessage): Promise<StoryMessage> {
    const id = randomUUID();
    const message: StoryMessage = {
      ...insertMessage,
      id,
      createdAt: new Date(),
      playerId: insertMessage.playerId ?? null,
      characterName: insertMessage.characterName ?? null,
      metadata: insertMessage.metadata ?? null,
    };
    this.storyMessages.set(id, message);
    return message;
  }

  async getStoryMessages(roomId: string): Promise<StoryMessage[]> {
    return Array.from(this.storyMessages.values())
      .filter((msg) => msg.roomId === roomId)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  }

  // Helper methods
  private generateRoomCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Excluding confusing chars
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    // Check if code already exists
    if (Array.from(this.rooms.values()).some(room => room.code === code)) {
      return this.generateRoomCode(); // Recursive retry
    }
    return code;
  }
}

export const storage = new MemStorage();
