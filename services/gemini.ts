import { GoogleGenAI, SchemaType, Type } from "@google/genai";
import { getApiKey as getEnvKey } from "../utils/secure";
import { getConfig } from "../utils/configStore";

// Helper to get the most up-to-date client
const getClient = () => {
    const config = getConfig();
    // Prefer user Setting > Env Variable > Secure Fallback
    const apiKey = config.geminiApiKey || getEnvKey();
    return new GoogleGenAI({ apiKey });
}

// Models
const MODEL_FLASH = 'gemini-3-flash-preview';
const MODEL_PRO = 'gemini-3-pro-preview';
const MODEL_FLASH_LITE = 'gemini-2.5-flash-lite-latest';
const MODEL_IMAGE = 'gemini-3-pro-image-preview';
const MODEL_IMAGE_EDIT = 'gemini-2.5-flash-image';
const MODEL_VEO = 'veo-3.1-fast-generate-preview';
const MODEL_TTS = 'gemini-2.5-flash-preview-tts';
const MODEL_LIVE = 'gemini-2.5-flash-native-audio-preview-12-2025';

// --- NotebookLM Features ---

export const generatePodcastScript = async (sourceText: string) => {
  const genAI = getClient();
  const prompt = `
    Based on the following source text, create a conversational podcast script between two hosts (Host A and Host B).
    They should discuss the key ideas, sound natural, enthusiastic, and insightful.
    Return ONLY a JSON array of objects with "speaker" (either "Host A" or "Host B") and "text" fields.
    
    Source Text:
    ${sourceText.substring(0, 30000)}
  `;

  try {
    const response = await genAI.models.generateContent({
      model: MODEL_PRO,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              speaker: { type: Type.STRING },
              text: { type: Type.STRING }
            }
          }
        }
      }
    });
    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("Podcast Gen Error", error);
    throw error;
  }
};

export const generatePodcastAudio = async (script: {speaker: string, text: string}[]) => {
  const genAI = getClient();
  let prompt = "TTS the following conversation:\n";
  script.forEach(line => {
    prompt += `${line.speaker}: ${line.text}\n`;
  });

  try {
    const response = await genAI.models.generateContent({
      model: MODEL_TTS,
      contents: prompt,
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          multiSpeakerVoiceConfig: {
            speakerVoiceConfigs: [
              { speaker: 'Host A', voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } } },
              { speaker: 'Host B', voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } }
            ]
          }
        }
      }
    });
    
    const parts = response.candidates?.[0]?.content?.parts;
    if (parts && parts[0]?.inlineData?.data) {
      return parts[0].inlineData.data;
    }
    throw new Error("No audio data generated");
  } catch (error) {
    console.error("TTS Error", error);
    throw error;
  }
};

export const generateVisualIdeas = async (sourceText: string) => {
  const genAI = getClient();
  const prompt = `
    Analyze the text and extract 3 key visual metaphors or concepts.
    For each, provide a title, a short description, and a specific image generation prompt.
    Return JSON.
  `;
  
  const response = await genAI.models.generateContent({
    model: MODEL_FLASH,
    contents: `${prompt}\n\n${sourceText.substring(0, 20000)}`,
    config: {
        responseMimeType: 'application/json',
        responseSchema: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    imagePrompt: { type: Type.STRING }
                }
            }
        }
    }
  });
  return JSON.parse(response.text || "[]");
};

// --- Media Studio Features ---

export const generateImage = async (prompt: string, size: '1K' | '2K' | '4K' = '1K') => {
  const genAI = getClient();
  try {
    const response = await genAI.models.generateContent({
        model: MODEL_IMAGE,
        contents: prompt,
        config: {
            imageConfig: {
                imageSize: size,
                aspectRatio: "1:1"
            }
        }
    });
    
    for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
            return `data:image/png;base64,${part.inlineData.data}`;
        }
    }
    throw new Error("No image generated");
  } catch (e) {
    console.error(e);
    throw e;
  }
};

export const editImage = async (base64Image: string, prompt: string) => {
  const genAI = getClient();
  const mimeType = base64Image.startsWith('data:image/png') ? 'image/png' : 'image/jpeg';
  const cleanBase64 = base64Image.split(',')[1];

  const response = await genAI.models.generateContent({
    model: MODEL_IMAGE_EDIT,
    contents: {
      parts: [
        { inlineData: { mimeType, data: cleanBase64 } },
        { text: prompt }
      ]
    }
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  throw new Error("No edited image returned");
};

export const generateVideo = async (prompt: string, aspectRatio: '16:9' | '9:16') => {
    const genAI = getClient();
    const config = getConfig();
    const apiKey = config.geminiApiKey || getEnvKey();

    let operation = await genAI.models.generateVideos({
        model: MODEL_VEO,
        prompt: prompt,
        config: {
            numberOfVideos: 1,
            aspectRatio: aspectRatio,
            resolution: '720p'
        }
    });

    while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 5000));
        operation = await genAI.operations.getVideosOperation({ operation });
    }

    const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!videoUri) throw new Error("Video generation failed");
    
    const vidResponse = await fetch(`${videoUri}&key=${apiKey}`);
    const blob = await vidResponse.blob();
    return URL.createObjectURL(blob);
};

// --- Chat & Grounding ---

export const chatWithGrounding = async (
    history: {role: string, parts: {text: string}[]}[],
    message: string,
    tools: { search?: boolean, maps?: boolean }
) => {
    const genAI = getClient();
    
    const activeTools: any[] = [];
    if (tools.search) activeTools.push({ googleSearch: {} });
    if (tools.maps) activeTools.push({ googleMaps: {} });

    const model = (tools.search || tools.maps) ? MODEL_PRO : MODEL_FLASH_LITE;

    const chat = genAI.chats.create({
        model: model,
        history: history,
        config: {
            tools: activeTools
        }
    });

    const result = await chat.sendMessage(message);
    const text = result.text;
    
    let groundingData: any = {};
    const chunks = result.candidates?.[0]?.groundingMetadata?.groundingChunks;
    
    if (chunks) {
        groundingData.search = chunks
            .filter((c: any) => c.web)
            .map((c: any) => ({ title: c.web.title, url: c.web.uri }));
            
        groundingData.maps = chunks
            .filter((c: any) => c.maps)
            .map((c: any) => ({ title: c.maps.title, url: c.maps.uri }));
    }

    return { text, grounding: groundingData };
};

export const getLiveClient = () => {
  const genAI = getClient();
  return genAI.live;
}

export const getModelName = (type: 'live') => MODEL_LIVE;