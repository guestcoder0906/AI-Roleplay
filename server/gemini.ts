// DON'T DELETE THIS COMMENT - following javascript_gemini blueprint
import { GoogleGenAI } from "@google/genai";

if (!process.env.GEMINI_API_KEY) {
  console.error("WARNING: GEMINI_API_KEY not found in environment variables");
}

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function generateAdventure(prompt: string) {
  const systemPrompt = `Generate a fantasy adventure world. Return JSON only.

Structure:
{
  "name": "Short adventure name",
  "world": { "description": "Brief world description", "startLocation": "starting area" },
  "lore": { "history": "2-3 sentences", "mainConflict": "primary threat" },
  "rules": { "magic": "brief description" },
  "timeline": { "currentTime": "time of day" },
  "environment": { "weather": "current weather" },
  "npcs": [{ "name": "Name", "role": "Role" }],
  "creatures": [{ "name": "Name", "type": "Type" }],
  "items": [{ "name": "Item", "description": "Brief" }],
  "quests": [{ "title": "Quest title", "description": "Brief goal" }],
  "threats": [{ "name": "Threat name" }],
  "interactions": { "rules": "Basic interaction rules" },
  "checks": []
}

Keep it concise and focused.`;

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
  const systemPrompt = `Create a character for: ${adventureContext.name}

Return JSON:
{
  "name": "Name",
  "class": "Class",
  "role": "Role",
  "stats": { "strength": 10, "agility": 10, "intelligence": 10, "wisdom": 10, "charisma": 10, "vitality": 10 },
  "inventory": [{ "name": "Item", "description": "Brief" }],
  "skills": ["skill1", "skill2"],
  "abilities": ["ability1"],
  "personality": "1 sentence",
  "goals": "Brief goal",
  "backstory": "2-3 sentences",
  "effects": [],
  "currentLocation": "${adventureContext.world?.startLocation || 'Starting area'}"
}

Be concise.`;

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

export async function generateAICompanion(adventureContext: any) {
  const systemPrompt = `Create an AI companion character for: ${adventureContext.name}
Generate a unique fantasy character that would make a good adventure companion.

Return JSON:
{
  "name": "Name",
  "class": "Class",
  "role": "Role",
  "stats": { "strength": 10, "agility": 10, "intelligence": 10, "wisdom": 10, "charisma": 10, "vitality": 10 },
  "inventory": [{ "name": "Item", "description": "Brief" }],
  "skills": ["skill1", "skill2"],
  "abilities": ["ability1"],
  "personality": "1 sentence personality trait",
  "goals": "Brief personal goal",
  "backstory": "2-3 sentences background",
  "effects": [],
  "currentLocation": "${adventureContext.world?.startLocation || 'Starting area'}"
}

Make them interesting and diverse.`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    config: {
      systemInstruction: systemPrompt,
      responseMimeType: "application/json",
    },
    contents: "Generate a unique AI companion character.",
  });

  const rawJson = response.text;
  if (!rawJson) {
    throw new Error("Empty response from AI");
  }

  return JSON.parse(rawJson);
}

export async function generateAIAction(
  adventureContext: any,
  character: any,
  currentSituation: string
) {
  const systemPrompt = `You are ${character.name}, a ${character.class}.
Personality: ${character.personality}
Goal: ${character.goals}

Current situation: ${currentSituation}

Return a single action this character would take in 1-2 sentences.
Be in character and make it interesting but brief.`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    config: {
      systemInstruction: systemPrompt,
    },
    contents: "What do you do?",
  });

  const action = response.text;
  if (!action) {
    return "I observe the situation carefully.";
  }

  return action.trim();
}

export async function advanceStory(
  adventureContext: any,
  gameState: any,
  characters: any[],
  playerActions: any[]
) {
  const systemPrompt = `Game Master AI. Advance story based on player actions.

World: ${adventureContext.name}
Actions: ${JSON.stringify(playerActions.map(a => ({ player: a.playerId, action: a.action })))}

Return JSON:
{
  "narrative": "Brief story update (2-3 sentences)",
  "characterUpdates": [{ "characterId": "id", "stats": {}, "currentLocation": "location", "isDead": false }],
  "gameStateUpdates": { "timeOfDay": "time", "environment": {} },
  "newChecks": [],
  "appliedEffects": []
}

Check if any character's vitality reaches 0 or below - set isDead to true for them.
Keep it concise and engaging.`;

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
