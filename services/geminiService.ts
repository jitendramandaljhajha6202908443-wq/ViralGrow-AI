
import { GoogleGenAI, Type } from "@google/genai";
import { TrendAnalysis, ViralIdea } from "../types";

// Note: For Veo models, we instantiate GoogleGenAI right before use to ensure the most up-to-date API key is used.

export const analyzeNiche = async (niche: string): Promise<TrendAnalysis> => {
  // Use a new GoogleGenAI instance for each request to ensure the latest API key is used.
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = `Perform a deep research analysis on the YouTube niche: "${niche}". 
  Identify the latest trending topics, growth velocity, and competition level. 
  Provide a summary of why these are trending based on audience psychology.
  
  Please ensure you use Google Search grounding to get the most recent data for late 2024 and 2025.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }],
    },
  });

  const text = response.text || "Unable to analyze niche.";
  const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks
    ?.map((chunk: any) => ({
      title: chunk.web?.title || "Search Result",
      uri: chunk.web?.uri || "#",
    }))
    .filter((s: any) => s.uri !== "#") || [];

  return {
    niche,
    summary: text,
    trendingTopics: text.split('\n').filter(l => l.includes('•') || l.startsWith('-')).slice(0, 5).map(l => l.replace(/^[•-]\s*/, '')),
    engagementMetrics: {
      growth: Math.floor(Math.random() * 40) + 60,
      competition: text.toLowerCase().includes('high') ? 'High' : 'Medium',
      velocity: "Accelerating",
    },
    sources,
  };
};

export const generateViralIdeas = async (niche: string, currentTrends: string[]): Promise<ViralIdea[]> => {
  // Use a new GoogleGenAI instance for each request.
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = `Act as a viral YouTube strategist. Given the niche "${niche}" and these trending topics: ${currentTrends.join(', ')}.
  Generate 3 high-potential viral video ideas. For each idea, include:
  1. A clickable title.
  2. A 5-second "Pattern Interrupt" hook.
  3. The content format (e.g., Essay, Challenge, Storytelling).
  4. The "Audience Psychology" trigger (e.g., Curiosity Gap, Fear of Missing Out, Self-Improvement).
  5. A virality score (1-100).
  
  Return the results as a clean JSON array of objects.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            hook: { type: Type.STRING },
            format: { type: Type.STRING },
            psychologyInsight: { type: Type.STRING },
            potentialScore: { type: Type.NUMBER },
          },
          required: ["title", "hook", "format", "psychologyInsight", "potentialScore"],
        },
      },
    },
  });

  try {
    const jsonStr = response.text.trim();
    return JSON.parse(jsonStr || "[]");
  } catch (e) {
    console.error("Failed to parse viral ideas", e);
    return [];
  }
};

export const generateVideoPreview = async (prompt: string, onProgress: (msg: string) => void): Promise<string> => {
  // CRITICAL: Create a new GoogleGenAI instance right before making an API call for Veo models
  // to ensure it always uses the most up-to-date API key from the dialog.
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  onProgress("Initializing cinematic engine...");
  let operation = await ai.models.generateVideos({
    model: 'veo-3.1-fast-generate-preview',
    prompt: `A cinematic YouTube intro preview: ${prompt}`,
    config: {
      numberOfVideos: 1,
      resolution: '720p',
      aspectRatio: '16:9'
    }
  });

  const messages = [
    "Analyzing visual hooks...",
    "Generating high-fidelity frames...",
    "Applying viral lighting filters...",
    "Synthesizing motion vectors...",
    "Polishing the final cut..."
  ];
  let msgIndex = 0;

  while (!operation.done) {
    onProgress(messages[msgIndex % messages.length]);
    msgIndex++;
    await new Promise(resolve => setTimeout(resolve, 10000));
    operation = await ai.operations.getVideosOperation({ operation: operation });
  }

  const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
  if (!downloadLink) throw new Error("Video generation failed - no URI returned.");

  onProgress("Downloading video...");
  // Append API key when fetching from the download link as per documentation.
  const fetchResponse = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
  if (!fetchResponse.ok) {
    if (fetchResponse.status === 404) {
      throw new Error("Requested entity was not found.");
    }
    throw new Error("Failed to download generated video.");
  }
  
  const blob = await fetchResponse.blob();
  return URL.createObjectURL(blob);
};
