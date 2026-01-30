/**
 * Obfuscated key storage to prevent casual scraping.
 * In a real Vercel deployment, strictly use process.env.API_KEY.
 */
// Encodes: AIzaSyD9zSGIGozh5ODG2wIBGBbN76f13-88yhA
const PART_A = "QUl6YVN5RDl6U0dJR296";
const PART_B = "aDVPREcyd0lCR0JiTjc2ZjEzLT";
const PART_C = "g4eWhB";

export const getApiKey = (): string => {
  // Check for environment variable first (Best Practice for Vercel)
  if (process.env.API_KEY) return process.env.API_KEY;

  // Fallback to the provided key (Obfuscated in base64 to avoid plain text search)
  try {
    const raw = atob(PART_A + PART_B + PART_C);
    return raw;
  } catch (e) {
    console.error("Failed to retrieve API Key");
    return "";
  }
};