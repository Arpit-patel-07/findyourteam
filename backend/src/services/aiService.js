import { getAiClient, GEMINI_MODEL } from "../config/ai.js";
import { redisClient } from "../config/redis.js";
import { Project, ProjectRole, User } from "../models/index.js";

const MATCH_CACHE_TTL_SECONDS = 86400; // 24 hours

function parseJsonResponse(rawText) {
  const cleaned = String(rawText || "")
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  return JSON.parse(cleaned);
}

// 1. AI Project Scope & Role Generator
export async function generateProjectScope(body) {

  const idea = body.idea ? String(body.idea).trim() : "";
  
  const compensationType = body.compensationType
    ? String(body.compensationType).trim()
    : "UNPAID_COLLAB";

  if (!idea) {
    const err = new Error("idea is required to generate a project scope");
    err.statusCode = 400;
    throw err;
  }

  const ai = getAiClient();

  const prompt = `
You are a technical product planner for FindYourTeam, a developer collaboration platform.
Given a rough project idea and compensation model, return ONLY valid JSON with this exact shape:
{
  "title": "Concise project title",
  "description": "Clear 2-4 sentence description of what the team will build and why it matters",
  "techStack": ["Node.js", "React"],
  "roles": [
    {
      "roleName": "Backend Developer",
      "slotsTotal": 1,
      "requiredSkills": ["Node.js", "PostgreSQL"]
    }
  ],
  "milestones": [
    "Set up repository, database schema, and authentication",
    "Build core API and primary user flow",
    "Integrate frontend UI and end-to-end testing",
    "Deploy demo and prepare launch pitch"
  ]
}

Rough Idea: ${idea}
Compensation Type: ${compensationType}
Keep milestones to 4 practical steps and roles to 2-4 focused roles.
`.trim();

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      temperature: 0.4,
    },
  });

  try {
    return parseJsonResponse(response.text);
  } catch (err) {
    const parseErr = new Error("AI returned invalid JSON structure");
    parseErr.statusCode = 502;
    throw parseErr;
  }
}

// 2. AI Skill-Match Analyzer & Pitch Writer (Redis cached for 24h)
export async function analyzeProjectMatch(userId, projectId) {
  if (!projectId || !Number.isInteger(Number(projectId)) || Number(projectId) <= 0) {
    const err = new Error("Valid projectId is required");
    err.statusCode = 400;
    throw err;
  }

  const numericProjectId = Number(projectId);
  const cacheKey = `ai:match:${userId}:${numericProjectId}`;

  // Step A: Check Redis cache first
  if (redisClient.isOpen) {
    const cached = await redisClient.get(cacheKey);
    if (cached) {
      return {
        ...JSON.parse(cached),
        cached: true,
      };
    }
  }

  // Step B: Load User and Project + Roles from database
  const user = await User.findByPk(userId, {
    attributes: ["id", "name", "role", "skills", "weeklyHours", "bio"],
  });

  if (!user) {
    const err = new Error("User not found");
    err.statusCode = 404;
    throw err;
  }

  const project = await Project.findByPk(numericProjectId, {
    include: [
      {
        model: ProjectRole,
        as: "roles",
      },
    ],
  });

  if (!project) {
    const err = new Error("Project not found");
    err.statusCode = 404;
    throw err;
  }

  const ai = getAiClient();

  const prompt = `
You are an engineering team matching assistant.
Compare the candidate's profile with the project details and open roles.
Return ONLY valid JSON with this exact shape:
{
  "matchPercentage": 82,
  "recommendedRole": "Backend Developer",
  "strengthsAndGaps": [
    "Strong match on Node.js and API design based on listed skills.",
    "Gap: limited prior mention of Docker or Redis in profile."
  ],
  "pitch": "Write a concise 3-sentence application pitch tailored to this project and candidate."
}

Candidate Profile:
${JSON.stringify(user.toJSON())}

Project Details:
${JSON.stringify(project.toJSON())}

Rules:
- matchPercentage must be an integer between 0 and 100.
- strengthsAndGaps must have exactly 2 concise bullet strings.
- pitch must be strictly 3 sentences.
`.trim();

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      temperature: 0.4,
    },
  });

  let parsed;
  try {
    parsed = parseJsonResponse(response.text);
  } catch (err) {
    const parseErr = new Error("AI returned invalid JSON match analysis");
    parseErr.statusCode = 502;
    throw parseErr;
  }

  const result = {
    userId,
    projectId: numericProjectId,
    ...parsed,
  };

  // Step C: Save in Redis with 24-hour TTL
  if (redisClient.isOpen) {
    await redisClient.set(cacheKey, JSON.stringify(result), {
      EX: MATCH_CACHE_TTL_SECONDS,
    });
  }

  return {
    ...result,
    cached: false,
  };
}
