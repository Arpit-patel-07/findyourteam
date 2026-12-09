import { GoogleGenAI } from "@google/genai";

let aiClient = null;

export function getAiClient() {
    
  if (!process.env.GEMINI_API_KEY) {
    const err = new Error("GEMINI_API_KEY is not configured in environment");
    err.statusCode = 500;
    throw err;
  }

  if (!aiClient) {
    aiClient = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }

  return aiClient;
}

export const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";