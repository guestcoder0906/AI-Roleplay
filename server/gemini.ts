// DON'T DELETE THIS COMMENT - following javascript_gemini blueprint
import { GoogleGenAI } from "@google/genai";

if (!process.env.GEMINI_API_KEY) {
  console.error("WARNING: GEMINI_API_KEY not found in environment variables");
}

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function generateAdventure(prompt: string) {
  const systemPrompt = `You are a creative game master AI for a multiplayer roleplay story game. Generate a complete adventure world based on the user's prompt.

Return a JSON object with this structure:
{
  "name": "Adventure name",
  "world": { "regions": [], "locations": [], "map": "description" },
  "lore": { "history": "...", "factions": [], "myths": [] },
  "rules": { "magic": "...", "physics": "...", "logic": "..." },
  "timeline": { "dayNight": "description", "events": [], "time": "current time" },
  "environment": { "weather": "current", "seasons": [], "hazards": [] },
  "npcs": [{ "name": "...", "personality": "...", "role": "...", "dialogue": [], "effects": [] }],
  "creatures": [{ "name": "...", "behavior": "...", "habitat": "...", "effects": [] }],
  "items": [{ "name": "...", "description": "...", "effects": [] }],
  "quests": [{ "title": "...", "description": "...", "objectives": [] }],
  "threats": [{ "name": "...", "description": "..." }],
  "interactions": { "rules": "...", "system": "..." },
  "checks": []
}

Make it creative, detailed, and immersive. Include hardcoded effects for items, NPCs, creatures, and locations.`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    config: {
      systemInstruction: systemPrompt,
      responseMimeType: "application/json",
    },
    contents: prompt,
  });

  const rawJson = response.text;
  if (!rawJson) {
    throw new Error("Empty response from AI");
  }

  return JSON.parse(rawJson);
}

export async function generateCharacter(adventureContext: any, characterPrompt: string) {
  const systemPrompt = `You are a character creation AI for a roleplay game. Generate a complete character profile based on the user's description.

Adventure context: ${JSON.stringify(adventureContext, null, 2)}

Return a JSON object with this structure:
{
  "name": "Character name",
  "class": "Class/profession",
  "role": "Role in the party",
  "stats": { "strength": 10, "agility": 10, "intelligence": 10, "wisdom": 10, "charisma": 10, "vitality": 10 },
  "inventory": [{ "name": "...", "description": "...", "effects": [] }],
  "skills": ["skill1", "skill2", "skill3"],
  "abilities": ["ability1", "ability2"],
  "personality": "Personality description",
  "goals": "Character goals",
  "backstory": "Detailed backstory",
  "effects": [],
  "currentLocation": "Starting location"
}

Make the character fit the adventure world and be balanced with interesting abilities.`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    config: {
      systemInstruction: systemPrompt,
      responseMimeType: "application/json",
    },
    contents: characterPrompt,
  });

  const rawJson = response.text;
  if (!rawJson) {
    throw new Error("Empty response from AI");
  }

  return JSON.parse(rawJson);
}

export async function advanceStory(
  adventureContext: any,
  gameState: any,
  characters: any[],
  playerActions: any[]
) {
  const systemPrompt = `You are the AI Game Master for a multiplayer roleplay story game. Process player turns and advance the story.

Adventure World: ${JSON.stringify(adventureContext, null, 2)}

Current Game State: ${JSON.stringify(gameState, null, 2)}

Characters: ${JSON.stringify(characters, null, 2)}

Player Actions: ${JSON.stringify(playerActions, null, 2)}

Your tasks:
1. Narrate what happens based on player actions
2. Evaluate active checks and apply effects
3. Update character stats, inventory, and effects based on events
4. Update environment (time, weather, location changes)
5. Trigger new events or encounters if appropriate

Return a JSON object with this structure:
{
  "narrative": "Story narration of what happened...",
  "characterUpdates": [{ "characterId": "...", "stats": {...}, "effects": [...], "inventory": [...], "currentLocation": "..." }],
  "gameStateUpdates": { "timeOfDay": "...", "environment": {...}, "activeEvents": [...] },
  "newChecks": ["check1", "check2"],
  "appliedEffects": ["Effect on X", "Effect on Y"]
}

Be creative, dramatic, and fair. Apply hardcoded effects from items, locations, NPCs, and the environment.`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    config: {
      systemInstruction: systemPrompt,
      responseMimeType: "application/json",
    },
    contents: "Process the turn and advance the story.",
  });

  const rawJson = response.text;
  if (!rawJson) {
    throw new Error("Empty response from AI");
  }

  return JSON.parse(rawJson);
}
