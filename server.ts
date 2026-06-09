import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import dns from "dns";

// Optimize DNS resolution order to prevent native fetch failures
dns.setDefaultResultOrder("ipv4first");

dotenv.config();

const app = express();
const PORT = 3000;

// Enable JSON parsing
app.use(express.json());

// Lazy-loaded Gemini client with secure check
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("A chave de API do Gemini (GEMINI_API_KEY) não está configurada nos Secrets da aplicação.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// Helper to extract retry delays from a Gemini error response
function extractRetryDelay(err: any): number {
  let waitSeconds = 5; // default backoff
  try {
    const msg = err.message || "";
    if (msg) {
      // Try to parse the message as JSON if possible
      try {
        const parsed = JSON.parse(msg);
        if (parsed.error && parsed.error.details) {
          const retryInfo = parsed.error.details.find(
            (d: any) => d["@type"] === "type.googleapis.com/google.rpc.RetryInfo"
          );
          if (retryInfo && retryInfo.retryDelay) {
            const match = retryInfo.retryDelay.match(/^(\d+)/);
            if (match) {
              return parseInt(match[1], 10);
            }
          }
        }
      } catch {
        // Not a JSON string
      }

      // Regex pattern queries
      const regexMatch = msg.match(/retry in ([\d\.]+)s/i);
      if (regexMatch) {
        return Math.ceil(parseFloat(regexMatch[1]));
      }

      const secMatch = msg.match(/(\d+)\s*seconds?/i);
      if (secMatch) {
        return parseInt(secMatch[1], 10);
      }
    }
  } catch (e) {
    console.warn("[Gemini] Fallback parsing retryDelay failed:", e);
  }
  return waitSeconds;
}

// Robust content generation with retries and fallback
async function generateContentWithRetryAndFallback(params: any, retries = 3, delay = 1000): Promise<any> {
  let attempt = 0;
  
  // Choose fallback sequence prioritizing robust, higher-quota non-deprecated models
  const requestedModel = params.model || "gemini-3.5-flash";
  let modelsToTry = [
    "gemini-3.5-flash",
    "gemini-3.1-flash-lite",
    "gemini-2.5-flash",
    "gemini-flash-latest"
  ];
  
  if (requestedModel) {
    // Put requested model first, keeping others as backup
    modelsToTry = Array.from(new Set([requestedModel, ...modelsToTry]));
  }
  
  // Filter out any deprecated/prohibited models to strictly adhere to the guidelines
  const prohibitedModels = ["gemini-1.5-flash", "gemini-1.5-pro", "gemini-pro", "gemini-2.0-flash", "gemini-2.0-pro", "gemini-2.0-flash-thinking"];
  modelsToTry = modelsToTry.filter(m => !prohibitedModels.includes(m));
  
  for (const modelName of modelsToTry) {
    for (let r = 0; r < retries; r++) {
      try {
        console.log(`[Gemini] Requesting contents using model=${modelName} (Attempt ${r + 1}/${retries})...`);
        const p = { ...params, model: modelName };
        const res = await getGeminiClient().models.generateContent(p);
        if (res && res.text) {
          console.log(`[Gemini] Success using model=${modelName}.`);
          return res;
        }
        throw new Error("Empty text returned from Gemini API");
      } catch (err: any) {
        attempt++;
        const errMsg = err.message || JSON.stringify(err);
        console.warn(`[Gemini] Error on attempt ${attempt} (model=${modelName}):`, errMsg);
        
        // If it's a Bad Request (400), don't keep retrying as the query structure/parameters might be wrong
        if (err.status === 400 || errMsg.includes("400")) {
          console.error(`[Gemini] Bad request on model=${modelName}. Skipping retries.`);
          break; 
        }
        
        // Check for 503 Service Unavailable, 429 Rate Limit, or other exhaustion errors
        const isHighDemandOrQuota = 
          err.status === 429 ||
          err.status === 503 || 
          errMsg.includes("503") || 
          errMsg.includes("429") || 
          errMsg.includes("UNAVAILABLE") || 
          errMsg.includes("RESOURCE_EXHAUSTED") ||
          errMsg.includes("quota") ||
          errMsg.includes("high demand");

        const hasNextModel = modelsToTry.indexOf(modelName) < modelsToTry.length - 1;

        if (isHighDemandOrQuota) {
          if (r === 0) {
            // First failure, give a quick retry to this model before switching
            const waitSec = Math.min(extractRetryDelay(err), 2);
            console.warn(`[Gemini] Model ${modelName} hit load/quota (Attempt 1). Sleeping ${waitSec}s before retrying same model...`);
            await new Promise((resolve) => setTimeout(resolve, waitSec * 1000));
            continue;
          } else if (hasNextModel) {
            // Second failure (or later) on the same model - fast-track to next fallback model
            console.warn(`[Gemini] Model ${modelName} still unavailable. Fast-tracking to the next fallback model...`);
            // Add a tiny sleep of 500ms to allow context load to settle before hitting the next model
            await new Promise((resolve) => setTimeout(resolve, 500));
            break; // Exit the retry loop for this model, moving to the next modelName in modelsToTry
          } else {
            // No fallback channels are left, so wait with backoff as a last resort
            const waitSec = Math.min(extractRetryDelay(err), 15);
            console.warn(`[Gemini] Final model ${modelName} rate limited. Sleeping ${waitSec}s before retry...`);
            await new Promise((resolve) => setTimeout(resolve, waitSec * 1000));
            continue;
          }
        }

        if (r < retries - 1) {
          const backoff = delay * Math.pow(2, r);
          console.log(`[Gemini] Waiting ${backoff}ms before retry...`);
          await new Promise((resolve) => setTimeout(resolve, backoff));
        }
      }
    }
  }
  throw new Error("All attempts to query Gemini models failed due to temporary high demand or rate limits. Please try again in 1 minute.");
}

// Middleware to log requests
app.use((req, res, next) => {
  console.log(`[Server] ${req.method} ${req.url}`);
  next();
});

// === AI ENDPOINTS ===

// Route: Edit/Enhance script using Gemini
app.post("/api/ai/script", async (req, res) => {
  try {
    const { story, action } = req.body;
    if (!story) {
      return res.status(400).json({ error: "Story script is empty" });
    }

    const actionPrompts: Record<string, string> = {
      expand: "Reescreva o texto abaixo adicionando detalhes visuais descritivos, emoções intensas, atmosfera rica e mistério. Responda APENAS com o texto reescrito em português, mantendo a mensagem central intacta.",
      summarize: "Resuma o texto abaixo mantendo apenas os pontos narrativos mais cruciais e envolventes. Responda APENAS com o texto resumido em português.",
      dramatic: "Reescreva o texto abaixo com um tom altamente dramático, heróico, cinematográfico e poético. Responda APENAS com o texto reescrito em português.",
      funny: "Reescreva o texto abaixo com humor, sarcasmo leve, trocadilhos engraçados e diversão contagiante. Responda APENAS com o texto reescrito em português.",
      kids: "Adapte o texto abaixo para crianças pequenas, usando uma linguagem extremamente simples, fofa, doce, lúdica e alegre. Responda APENAS com o texto adaptado em português.",
      youtube: "Adapte o texto abaixo no formato de um roteiro curto dinâmico de vídeo para internet (YouTube Shorts / TikTok), contendo um gancho inicial super magnético que prenda a atenção e uma chamada para ação (CTA) persuasiva ao final. Responda APENAS com o roteiro em português."
    };

    const instruction = actionPrompts[action] || actionPrompts.expand;

    const response = await generateContentWithRetryAndFallback({
      model: "gemini-3.5-flash",
      contents: [
        {
          role: "user",
          parts: [{ text: `${instruction}\n\nTexto original:\n${story}` }]
        }
      ],
      config: {
        temperature: 0.8,
        systemInstruction: "Você é um roteirista de elite especialista em storytelling e dinamismo audiovisual."
      }
    });

    const resultText = response.text || "";
    res.json({ result: resultText.trim() });
  } catch (error: any) {
    console.error("Error enhancing script:", error);
    res.status(500).json({ error: error.message || "Failed to process script" });
  }
});

const BACKEND_THEMES: Record<string, string> = {
  forest: "amazon rainforest, lush jungle, misty exotic foliage with deep greens",
  space: "deep space, cosmic stars, nebula, colorful galaxies with deep blacks and bright celestial glows",
  ocean: "underwater coral reef, sun rays penetrating ocean depths with beautiful blue gradients",
  sunset: "golden hour sunset, warm ambient light, silhouette horizon with orange and golden hues",
  neon: "cyberpunk metropolis, neon glows, wet streets reflection with purple and cyan accents",
  fire: "fiery volcano, hot molten lava, volcanic ash, dramatic glowing embers with intense red/orange light",
  medieval: "ancient medieval stone castle, scenic mountain landscape, fantasy sky",
  desert: "vast desert sand dunes, blazing sun, mystic sand storm haze with warm golden sands"
};

const BACKEND_STYLES: Record<string, string> = {
  cinematic: "cinematic photography, ultra realistic detail, award-winning lighting, 4k resolution, bokeh, photorealistic depth of field",
  cartoon: "cute cartoon animation style, colorful and soft Disney Pixar illustration, bold highlights, rounded edges",
  anime: "anime aesthetic, hand-drawn digital painting, detailed Studio Ghibli background, beautiful fantasy sky, clear expressive lines",
  oil: "heavy textured oil painting style, visible artistic brushstrokes, high-rich paint textures, classical renaissance art style",
  watercolor: "soft watercolor splash medium, artistic paper texture, pastel elegant tones, translucent beautiful washes",
  pixel: "isometric 16-bit retro game art, detailed pixel assets, nostalgic arcades, pixelated textures",
  comic: "vintage comic book illustration, pop art halftone dot patterns, hand-drawn ink lines, bold comic outlines",
  '3d': "3D animated model, highly polished clay texture, adorable character design, volumetric lighting, digital CGI style",
  cyberpunk: "cyberpunk anime aesthetic, high-tech neon implants, massive skyscrapers, holograms, high-tech dark atmosphere",
  vaporwave: "80s vaporwave aesthetic, pink pastel sunset, low-poly grids, marble statues, nostalgic synthwave colors",
  noir: "1940s detective film style, black and white high-contrast shadow photography, smoky vintage atmosphere, moody chiaroscuro lighting",
  fantasy: "epic detailed fantasy illustration, spell particles, dragon on horizons, mysterious mist, heroic magical landscape"
};

// Route: Deep Semantic Scene Division and Prompt Generator
app.post("/api/ai/scenes", async (req, res) => {
  try {
    const { story, theme, style } = req.body;
    if (!story) {
      return res.status(400).json({ error: "Story is empty" });
    }

    const resolvedStylePrompt = BACKEND_STYLES[style] || BACKEND_STYLES.cinematic;
    const resolvedThemePrompt = BACKEND_THEMES[theme] || BACKEND_THEMES.forest;

    const systemInstruction = 
      "Você é um diretor de animação primoroso e mestre em inteligência visual e storytelling.\n" +
      "Sua tarefa é receber uma história em português, dividi-la em cenas curtas sequenciais (mínimo de 3, máximo de 10 cenas, o ideal é de 4 a 7) e planejar a ilustração exata correspondente para cada uma.\n\n" +
      "--- DIRETRIZES EXTREMAMENTE CRÍTICAS DE COERÊNCIA E ALINHAMENTO IMAGEM-TEXTO ---\n" +
      "1. CORRELAÇÃO LITERAL E INDISSOCIÁVEL:\n" +
      "   O campo 'visualPrompt' de cada cena DEVE retratar diretamente e literalmente as mesmas pessoas, animais, objetos, ações, emoções e cenários descritos no campo 'text' daquela mesma cena.\n" +
      "   Se o texto em português fala sobre 'Uma raposa vermelha de óculos de sol lendo um livro sob a macieira', o 'visualPrompt' correspondente DEVE conter rigorosamente 'A red fox wearing sunglasses reading a book under an apple tree'. Não use prompts genéricos, poéticos ou vagos.\n\n" +
      "2. PRIORIDADE DA ORDEM DAS PALAVRAS (WORD ORDER - ESSENCIAL PARA GERADORES DE IMAGEM):\n" +
      "   Os modelos de IA de imagem dão um peso gigantesco para as primeiras palavras do prompt. Por isso, você DEVE estruturar o 'visualPrompt' começando IMEDIATAMENTE pelo ASSUNTO PRINCIPAL (personagem, criatura, animal ou objeto central) e pela AÇÃO ATIVA que ele realiza, seguido pelo cenários, clima e por fim o estilo.\n" +
      "   - FORMATO CORRETO DE PROMPT: [Assunto Principal + Detalhes Físicos do Assunto] + [Ação Ativa que ele faz] + [Cenário de Fundo e Elementos ao redor] + [Tema solicitado] + [Iluminação e Detalhes da Câmera] + [Estilo Visual solicitado]\n" +
      "   - Exemplo Correto: 'A small blue dragon with golden wings blowing a small golden flame, nestled among high misty mountain rocks, colorful nebula stars background, fantasy style, cinematic lighting, 4k detail'\n" +
      "   - Exemplo Errado (NUNCA FAÇA): 'A realistic majestic fantasy adventure illustration of gold nebula stars background with a small blue dragon...'\n\n" +
      "3. SEGUIDA E CONTINUIDADE DOS PERSONAGENS (SUBJECT CONTINUITY):\n" +
      "   Mantenha os traços dos personagens consistentes ao longo das cenas. Descreva-os com detalhes físicos fáceis de reproduzir (ex: se o protagonista é um robô de latão com olhos azuis brilhantes, repita 'a vintage brass robot with glowing blue eyes' em todas as cenas em que ele aparece).\n\n" +
      "4. IDIOMA DOS PROMPTS:\n" +
      "   - 'text': DEVE ser em português (a narração falada pelo locutor).\n" +
      "   - 'visualPrompt': DEVE ser inteiramente em INGLÊS. Nunca coloque palavras em português no prompt visual.\n\n" +
      `Estilo visual solicitado pelo usuário (Modificador final): ${resolvedStylePrompt}.\n` +
      `Tema solicitado (Modificador de cenário): ${resolvedThemePrompt}.\n\n` +
      "Instruções extras de Estilo:\n" +
      "Adicione as tags de Estilo e Tema no final do prompt, separadas por vírgulas, para dar o tom visual sem competir com a descrição física do assunto principal. Garanta que todas as cenas tenham conexão estreita e fiel com o texto falado correspondente.";

    const response = await generateContentWithRetryAndFallback({
      model: "gemini-3.5-flash",
      contents: [
        {
          role: "user",
          parts: [{ text: `Divida esta história no formato estruturado desejado:\n\n${story}` }]
        }
      ],
      config: {
        temperature: 0.7,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["scenes"],
          properties: {
            scenes: {
              type: Type.ARRAY,
              description: "Lista de cenas que compõem o vídeo",
              items: {
                type: Type.OBJECT,
                required: ["text", "visualPrompt"],
                properties: {
                  text: {
                    type: Type.STRING,
                    description: "A frase exata a ser lida pelo narrador em português."
                  },
                  visualPrompt: {
                    type: Type.STRING,
                    description: "A descrição visual detalhada em INGLÊS para gerar a imagem."
                  }
                }
              }
            }
          }
        },
        systemInstruction
      }
    });

    const jsonStr = response.text || "{}";
    const data = JSON.parse(jsonStr);
    res.json(data);
  } catch (error: any) {
    console.error("Error dividing scenes:", error);
    res.status(500).json({ error: error.message || "Failed to generate scenes and visual prompts" });
  }
});

// Route: Public Google Translation TTS Proxy
app.get("/api/ai/tts", async (req, res) => {
  try {
    const text = req.query.text as string;
    const lang = (req.query.lang as string) || "pt";
    
    if (!text) {
      return res.status(400).json({ error: "Missing text to synthesize" });
    }
    
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${encodeURIComponent(lang)}&client=tw-ob&q=${encodeURIComponent(text)}`;
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
      }
    });
    
    if (!response.ok) {
      throw new Error(`Google TTS status error: ${response.status}`);
    }
    
    const arrayBuffer = await response.arrayBuffer();
    res.setHeader("Content-Type", "audio/mpeg");
    res.send(Buffer.from(arrayBuffer));
  } catch (error: any) {
    console.error("[TTS Proxy] Error generating voice audio:", error);
    res.status(500).json({ error: error.message || "Erro vocalizando o texto." });
  }
});

// Route: Image Proxy to fetch images server-side (bypass CORS and adblock blocklists)
app.get("/api/ai/image-proxy", async (req, res) => {
  try {
    const targetUrl = req.query.url as string;
    if (!targetUrl) {
      return res.status(400).json({ error: "Missing url parameter" });
    }

    // Validate target domain to ensure it is only pollinations image generator
    if (!targetUrl.startsWith("https://image.pollinations.ai/")) {
      return res.status(400).json({ error: "Invalid target domain" });
    }

    // Build realistic, clean headers that do not trigger anti-bot or WAF rate-limiting / fake blocks of Pollinations
    const cleanHeaders = {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
      "Accept": "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
      "Accept-Language": "en-US,en;q=0.9",
      "Cache-Control": "no-cache"
    };

    console.log(`[Image Proxy] Fetching image with clean minimal headers: ${targetUrl}`);
    let response = await fetch(targetUrl, { headers: cleanHeaders });

    // Fallback 1: If 402 or other error, try a simplified, standard Pollinations request with no headers to ensure maximum accessibility
    if (!response.ok || response.status === 402) {
      console.warn(`[Image Proxy] First attempt returned status ${response.status}. Trying Fallback 1 (simplified URL without custom headers)...`);
      
      // Parse the prompt from original URL to make a simple, clean request
      const promptMatch = targetUrl.match(/\/prompt\/([^?]+)/);
      if (promptMatch && promptMatch[1]) {
        const decodedPrompt = decodeURIComponent(promptMatch[1]);
        // Simple, highly cached standard URL structure
        const fallbackUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(decodedPrompt)}?width=512&height=512`;
        console.log(`[Image Proxy] Requesting fallback URL: ${fallbackUrl}`);
        response = await fetch(fallbackUrl);
      }
    }

    // Fallback 2: If still failing or blocked, fetch a beautiful thematic visual from Unsplash as ultimate recovery
    if (!response.ok) {
      console.warn(`[Image Proxy] All Pollinations attempts failed with status ${response.status || "Unknown"}. Trying Fallback 2 (Thematic Unsplash Recovery)...`);
      const promptMatch = targetUrl.match(/\/prompt\/([^?]+)/) || [];
      const rawPrompt = promptMatch[1] ? decodeURIComponent(promptMatch[1]) : "beautiful scenery";
      const normalizedPrompt = rawPrompt.toLowerCase();
      
      const themeBackgrounds = {
        star: "https://images.unsplash.com/photo-1464802686167-b939a6910659", // magical cosmic sky with galaxy stars
        neon: "https://images.unsplash.com/photo-1515621061946-eff1c2a352bd", // glowing abstract geometric pink/purple neon light
        beach: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e", // tropical beach sunset
        mountain: "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05", // cinematic mountain fog
        forest: "https://images.unsplash.com/photo-1447752875215-b2761acb3c5d", // beautiful forest path
        fantasy: "https://images.unsplash.com/photo-1534447677768-be436bb09401", // mysterious ancient stone castle
        abstract: "https://images.unsplash.com/photo-1541701494587-cb58502866ab", // colorful abstract splash
        natureGreen: "https://images.unsplash.com/photo-1518531933037-91b2f5f229cc", // beautiful vibrant green leaf
        sunset: "https://images.unsplash.com/photo-1472214222541-d510753a4907" // serene green meadow mountain sunset
      };

      let chosenBaseUrl = themeBackgrounds.sunset;
      
      // Smart contextual classification based on prompt keywords
      if (normalizedPrompt.includes("forest") || normalizedPrompt.includes("wood") || normalizedPrompt.includes("tree") || normalizedPrompt.includes("nature") || normalizedPrompt.includes("jungle") || normalizedPrompt.includes("plant")) {
        chosenBaseUrl = normalizedPrompt.includes("neon") ? themeBackgrounds.natureGreen : themeBackgrounds.forest;
      } else if (normalizedPrompt.includes("space") || normalizedPrompt.includes("star") || normalizedPrompt.includes("galaxy") || normalizedPrompt.includes("cosmic") || normalizedPrompt.includes("planet") || normalizedPrompt.includes("universe") || normalizedPrompt.includes("astronomy") || normalizedPrompt.includes("sky")) {
        chosenBaseUrl = themeBackgrounds.star;
      } else if (normalizedPrompt.includes("neon") || normalizedPrompt.includes("cyberpunk") || normalizedPrompt.includes("futuristic") || normalizedPrompt.includes("city") || normalizedPrompt.includes("street") || normalizedPrompt.includes("hologram") || normalizedPrompt.includes("tech")) {
        chosenBaseUrl = themeBackgrounds.neon;
      } else if (normalizedPrompt.includes("beach") || normalizedPrompt.includes("sea") || normalizedPrompt.includes("ocean") || normalizedPrompt.includes("island") || normalizedPrompt.includes("water") || normalizedPrompt.includes("sand") || normalizedPrompt.includes("tropical")) {
        chosenBaseUrl = themeBackgrounds.beach;
      } else if (normalizedPrompt.includes("mountain") || normalizedPrompt.includes("hill") || normalizedPrompt.includes("snow") || normalizedPrompt.includes("fog") || normalizedPrompt.includes("cloud") || normalizedPrompt.includes("peak") || normalizedPrompt.includes("climb")) {
        chosenBaseUrl = themeBackgrounds.mountain;
      } else if (normalizedPrompt.includes("castle") || normalizedPrompt.includes("ancient") || normalizedPrompt.includes("kingdom") || normalizedPrompt.includes("fantasy") || normalizedPrompt.includes("knight") || normalizedPrompt.includes("stone") || normalizedPrompt.includes("magic") || normalizedPrompt.includes("sword")) {
        chosenBaseUrl = themeBackgrounds.fantasy;
      } else if (normalizedPrompt.includes("art") || normalizedPrompt.includes("abstract") || normalizedPrompt.includes("drawing") || normalizedPrompt.includes("illustration") || normalizedPrompt.includes("color") || normalizedPrompt.includes("paint")) {
        chosenBaseUrl = themeBackgrounds.abstract;
      } else {
        // Fallback to deterministic list selector if no explicit keywords are found
        const samplePool = [
          themeBackgrounds.sunset,
          themeBackgrounds.natureGreen,
          themeBackgrounds.star,
          themeBackgrounds.forest,
          themeBackgrounds.beach,
          themeBackgrounds.mountain,
          themeBackgrounds.abstract
        ];
        const hash = Array.from(normalizedPrompt).reduce((acc, char) => acc + char.charCodeAt(0), 0);
        chosenBaseUrl = samplePool[Math.abs(hash) % samplePool.length];
      }

      const unsplashUrl = `${chosenBaseUrl}?auto=format&fit=crop&q=80&w=1280`;
      console.log(`[Image Proxy] Fetching contextually matched Unsplash image for prompt keyword: ${unsplashUrl}`);
      response = await fetch(unsplashUrl);
    }

    if (!response.ok) {
      throw new Error(`Fallback target also returned error status: ${response.status}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    const contentType = response.headers.get("content-type") || "image/jpeg";

    res.setHeader("Content-Type", contentType);
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Cache-Control", "public, max-age=31536000");
    res.send(Buffer.from(arrayBuffer));
  } catch (error: any) {
    console.error("[Image Proxy] Critical failure loading image:", error);
    res.status(500).json({ error: error.message || "Erro copiando a imagem do gerador." });
  }
});

// === VITE INTEGRATION ===

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Server] Running on http://localhost:${PORT}`);
  });
}

startServer();
