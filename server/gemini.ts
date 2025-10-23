// DON'T DELETE THIS COMMENT - following javascript_gemini blueprint
import { GoogleGenAI } from "@google/genai";

if (!process.env.GEMINI_API_KEY) {
  console.error("WARNING: GEMINI_API_KEY not found in environment variables");
}

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function generateAdventure(prompt: string) {
  const systemPrompt = `You are a creative fantasy world builder. Generate a fantasy adventure world based EXACTLY on the user's request.

Return JSON only with this structure:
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

IMPORTANT: Follow the user's prompt closely. If they want a specific theme, setting, or style, make sure the adventure matches their request.`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    config: {
      systemInstruction: systemPrompt,
      responseMimeType: "application/json",
    },
    contents: `User's adventure request: ${prompt}\n\nGenerate an adventure world that matches this description.`,
  });

  const rawJson = response.text;
  if (!rawJson) {
    throw new Error("Empty response from AI");
  }

  return JSON.parse(rawJson);
}

export async function generateCharacter(adventureContext: any, characterPrompt: string) {
  const systemPrompt = `You are creating a character for the adventure: ${adventureContext.name}

World context: ${adventureContext.world?.description || 'A fantasy world'}

Return JSON with this exact structure:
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

IMPORTANT: Create the character based EXACTLY on the user's description. Match their requested class, personality, background, and any specific traits they mention.`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    config: {
      systemInstruction: systemPrompt,
      responseMimeType: "application/json",
    },
    contents: `User's character request: ${characterPrompt}\n\nCreate a character that matches this description for the ${adventureContext.name} adventure.`,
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
  const characterDetails = characters.map(c => 
    `${c.name} (${c.class}): Stats: ${JSON.stringify(c.stats)}, Location: ${c.currentLocation}`
  ).join('\n');

  const actionDetails = playerActions.map(a => 
    `${a.characterName || 'Player'}: ${a.action}`
  ).join('\n');

  const systemPrompt = `You are the Game Master for: ${adventureContext.name}

World: ${adventureContext.world?.description || 'A fantasy world'}
Current Situation: ${gameState.environment || 'Ongoing adventure'}

Characters:
${characterDetails}

Player Actions:
${actionDetails}

Return JSON:
{
  "narrative": "Story update describing what happens (2-4 sentences)",
  "characterUpdates": [{ "characterId": "id", "stats": {}, "currentLocation": "location", "isDead": false }],
  "gameStateUpdates": { "timeOfDay": "time", "environment": {} },
  "newChecks": [],
  "appliedEffects": []
}

IMPORTANT: 
- Respond directly to what the players actually did in their actions
- Update character stats based on what happened (combat, damage, healing)
- Set isDead to true if vitality reaches 0 or character dies
- Make the narrative match the players' actions`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    config: {
      systemInstruction: systemPrompt,
      responseMimeType: "application/json",
    },
    contents: `Process these player actions and advance the story:\n\n${actionDetails}\n\nRespond to what the players did and describe the consequences.`,
  });

  const rawJson = response.text;
  if (!rawJson) {
    throw new Error("Empty response from AI");
  }

  return JSON.parse(rawJson);
}
