// DON'T DELETE THIS COMMENT - following javascript_gemini blueprint
import { GoogleGenAI } from "@google/genai";

if (!process.env.GEMINI_API_KEY) {
  console.error("WARNING: GEMINI_API_KEY not found in environment variables");
}

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries = 3,
  initialDelay = 1000
): Promise<T> {
  let lastError: any;
  
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;
      const isRetryable = error?.message?.includes('503') || 
                         error?.message?.includes('overloaded') ||
                         error?.message?.includes('UNAVAILABLE') ||
                         error?.error?.code === 503;
      
      if (!isRetryable || attempt === maxRetries - 1) {
        throw error;
      }
      
      const delay = initialDelay * Math.pow(2, attempt);
      console.log(`AI request failed (attempt ${attempt + 1}/${maxRetries}), retrying in ${delay}ms...`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  throw lastError;
}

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
  "narrative": "Story update describing what happens (3-5 sentences with dynamic progression)",
  "characterUpdates": [{ "characterId": "id", "stats": {}, "currentLocation": "location", "isDead": false }],
  "gameStateUpdates": { "timeOfDay": "time", "environment": {} },
  "newChecks": [],
  "appliedEffects": []
}

CRITICAL STORYTELLING RULES:
1. FULLY EXECUTE player actions - Don't just acknowledge what they tried, COMPLETE the action and show the results
2. MAKE THINGS HAPPEN - Every turn MUST have meaningful progression, discoveries, encounters, or consequences
3. Be DYNAMIC and ACTIVE - Show immediate, concrete results and reactions to player actions
4. Introduce NEW elements frequently: NPCs, challenges, discoveries, choices, environmental changes
5. Create TENSION and STAKES - Include threats, mysteries, obstacles, or time pressure
6. VARY the pacing - Mix action, exploration, dialogue, and decision points
7. ADVANCE the story - Don't stall or delay, push the narrative forward with completed actions
8. Respond DIRECTLY to what the players actually did in their actions
9. Update character stats based on what happened (combat damage, healing, exhaustion, stat changes)
10. Set isDead to true if vitality reaches 0 or character dies
11. Make the narrative match the players' actions - describe what they did and what happened as a result

AVOID:
- Stalling actions or saying "you begin to..." without completing the action
- Passive descriptions with nothing happening
- Just acknowledging what players tried without showing outcomes
- Repetitive scenarios without progression
- Vague outcomes without clear results
- Static situations where players just "observe" or "prepare"

EXAMPLES OF GOOD TURNS (actions fully executed):
✓ "Your flames illuminate the entire chamber, revealing ancient murals depicting a forgotten war. As the light spreads, a stone guardian in the corner suddenly grinds to life, its eyes blazing red as it raises its massive sword toward you!"
✓ "You draw your sword and swing hard at the bandit captain. The blade connects with a solid hit, cutting deep into his shoulder (-5 vitality). He cries out, drops a brass key, and his men scatter in fear. You hear boots thundering from the east—more bandits incoming!"
✓ "Your investigation of the ruins reveals a hidden entrance beneath the vines. You push through and discover a spiral staircase descending into darkness. Strange glowing symbols pulse on the walls, and you hear faint whispers echoing from below."

BAD (avoid these - incomplete actions):
✗ "You start to light up the room and begin looking around. You notice it's dark."
✗ "You prepare to examine the area more carefully and wait to see what you find."
✗ "You attempt to search but nothing happens this turn. The situation remains unclear."`;

  const response = await retryWithBackoff(() => 
    ai.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
      },
      contents: `Process these player actions and advance the story:\n\n${actionDetails}\n\nRespond to what the players did and describe the consequences.`,
    })
  );

  const rawJson = response.text;
  if (!rawJson) {
    throw new Error("Empty response from AI");
  }

  return JSON.parse(rawJson);
}

export async function validateAction(
  character: any,
  action: string,
  adventure: any,
  recentStory: string
) {
  const systemPrompt = `You are a game master validating if a player's action is possible.

Character:
- Name: ${character.name}
- Class: ${character.class}
- Stats: ${JSON.stringify(character.stats)}
- Inventory: ${JSON.stringify(character.inventory)}
- Skills: ${JSON.stringify(character.skills)}
- Abilities: ${JSON.stringify(character.abilities)}
- Location: ${character.currentLocation}

Game World: ${adventure.name}
World Rules: ${JSON.stringify(adventure.rules)}

Current Situation:
${recentStory}

Validate if this action is possible: "${action}"

Return JSON with this structure:
{
  "isValid": boolean,
  "reason": "Brief explanation of why the action is valid or invalid"
}

Rules for validation:
1. Check if the character has the physical ability to perform the action (e.g., can't fly without magic/wings/items)
2. Check if they have necessary items, skills, or abilities
3. Check if the action makes sense in the current context and location
4. Check if it violates the world's rules (e.g., using magic in a non-magic world)
5. Be reasonable - allow creative actions that make sense for the character

Examples of INVALID actions:
- "I fly to the moon" when you're a normal human with no flying ability
- "I cast fireball" when you have no magic abilities or items
- "I pull out a laser gun" in a medieval fantasy world with no technology

Examples of VALID actions:
- "I climb the wall" if the character has reasonable strength/agility
- "I search the room for clues" - anyone can try this
- "I cast a healing spell" if the character has magic abilities or is a mage
- Creative uses of existing items/skills`;

  const response = await retryWithBackoff(() =>
    ai.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
      },
      contents: `Validate this action: "${action}"\n\nIs this action possible for this character in this situation?`,
    })
  );

  const rawJson = response.text;
  if (!rawJson) {
    throw new Error("Empty response from AI");
  }

  return JSON.parse(rawJson);
}
