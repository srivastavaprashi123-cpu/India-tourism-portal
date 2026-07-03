/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

// Robust exponential backoff retry wrapper to handle transient 503 high demand API errors with fallback models
async function callGeminiWithRetry<T>(fn: (modelName: string) => Promise<T>, maxRetries = 6, initialDelay = 1500): Promise<T> {
  let delay = initialDelay;
  const models = ["gemini-3.5-flash", "gemini-3.1-flash-lite"];
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    // Attempt first 2 times with primary model, then fall back to the lighter/less loaded model
    const activeModel = attempt <= 2 ? models[0] : models[1];
    try {
      return await fn(activeModel);
    } catch (error: any) {
      const errorMsg = error?.message || String(error);
      const isTransient = 
        error?.status === 503 || 
        error?.code === 503 ||
        errorMsg.includes("503") ||
        errorMsg.includes("high demand") ||
        errorMsg.includes("UNAVAILABLE") ||
        errorMsg.includes("Resource exhausted") ||
        errorMsg.includes("Rate limit") ||
        errorMsg.includes("temporary") ||
        errorMsg.includes("spikes in demand");
      
      if (isTransient && attempt < maxRetries) {
        // Next attempt's model
        const nextModel = (attempt + 1) <= 2 ? models[0] : models[1];
        const jitter = Math.random() * 500; // random jitter to prevent synchronized retry spikes
        console.warn(`[Gemini API Retry] Attempt ${attempt} failed with transient error: ${errorMsg}. Retrying in ${Math.round(delay + jitter)}ms (switching/retaining model: ${nextModel})...`);
        await new Promise(resolve => setTimeout(resolve, delay + jitter));
        delay *= 1.8; // Exponential scale back multiplier
      } else {
        throw error;
      }
    }
  }
  throw new Error("Gemini API call failed after max retries due to transient server issues.");
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Body parser with 10mb limit for large base64 photos uploaded from the UI camera or picker
  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ limit: "10mb", extended: true }));

  // Monument identifier API via server-side Gemini
  app.post("/api/monument-identifier", async (req, res) => {
    try {
      const { image } = req.body;
      if (!image) {
        return res.status(400).json({ error: "Missing image data payload" });
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({
          error: "GEMINI_API_KEY is not configured on the server. Please add your key in the Secrets panel in AI Studio."
        });
      }

      // Initialize GoogleGenAI client
      const ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });

      // Parse mimeType and base64 string
      let base64Data = image;
      let mimeType = "image/jpeg";

      if (image.includes(";base64,")) {
        const parts = image.split(";base64,");
        mimeType = parts[0].replace("data:", "");
        base64Data = parts[1];
      }

      const imagePart = {
        inlineData: {
          data: base64Data,
          mimeType: mimeType,
        },
      };

      const systemInstruction = `You are an expert Indologist, world heritage historian, and artificial intelligence monument scanner specialized in Indian tourist destinations, landmarks, structures, archaeological ruins, temples, and natural travel sites.

Your task is to identify what Indian landmark or monument is shown in the uploaded photo. Be precise and realistic. 

Provide a strict, parsed JSON structure with the specified properties.

If the image does not show an Indian landmark or monument, identify what it is instead and set confidence appropriately, and state in historySummary that the user is requested to upload Indian monuments or tourism destinations.

For 'matchingDestinationId', match it STRICTLY to one of these preloaded database IDs if the monument matches that destination, or set to null/empty string:
- "taj-mahal"
- "hawa-mahal"
- "kerala-backwaters"
- "hampi-ruins"
- "golden-temple"
- "meenakshi-temple"
- "kashi-vishwanath"
- "dashashwamedh-ghat"
- "assi-ghat"
- "sarnath"
- "ram-mandir"
- "hanuman-garhi"
- "kanak-bhawan"
- "allahabad-fort"
- "anand-bhavan"
- "mathura-janmabhoomi"
- "vrindavan"
- "banke-bihari"
- "prem-mandir"
- "govardhan-hill"
- "vindhyachal-temple"
- "naimisharanya"
- "fatehpur-sikri"
- "itimad-ud-daulah"
- "mehtab-bagh"
- "jhansi-fort"
- "chunar-fort"
- "bara-imambara"
- "chota-imambara"
- "rumi-darwaza"`;

      const response = await callGeminiWithRetry((modelName) =>
        ai.models.generateContent({
          model: modelName,
          contents: [
            imagePart,
            { text: "Analyze and scan this photo to identify the Indian monument or tourist spot, returning the exact structured JSON response." }
          ],
          config: {
            systemInstruction: systemInstruction,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                monumentName: {
                  type: Type.STRING,
                  description: "The name of the identified monument (e.g. Qutub Minar, Hawa Mahal, Ajanta Caves)."
                },
                confidence: {
                  type: Type.NUMBER,
                  description: "A decimal float from 0.0 to 1.0 representing identification confidence."
                },
                location: {
                  type: Type.STRING,
                  description: "The city, town, or park location inside India (e.g. Agra, Madurai, Leh)."
                },
                state: {
                  type: Type.STRING,
                  description: "The Indian state or union territory (e.g. Rajasthan, Punjab, Karnataka)."
                },
                historySummary: {
                  type: Type.STRING,
                  description: "A brilliant, descriptive 3-4 sentence comprehensive historical overview describing its creators, centuries of origin, and architectural influence."
                },
                interestingFact: {
                  type: Type.STRING,
                  description: "An incredibly fascinating 1-2 sentence fact about construction mysteries, astrological features, shadows, acoustic physics, or legends."
                },
                matchingDestinationId: {
                  type: Type.STRING,
                  description: "Must be null, or match exactly one of these strings: taj-mahal, hawa-mahal, kerala-backwaters, hampi-ruins, golden-temple, meenakshi-temple, kashi-vishwanath, dashashwamedh-ghat, assi-ghat, sarnath, ram-mandir, hanuman-garhi, kanak-bhawan, allahabad-fort, anand-bhavan, mathura-janmabhoomi, vrindavan, banke-bihari, prem-mandir, govardhan-hill, vindhyachal-temple, naimisharanya, fatehpur-sikri, itimad-ud-daulah, mehtab-bagh, jhansi-fort, chunar-fort, bara-imambara, chota-imambara, rumi-darwaza."
                }
              },
              required: ["monumentName", "confidence", "location", "state", "historySummary", "interestingFact"]
            }
          }
        })
      );

      const resultText = response.text || "{}";
      res.json(JSON.parse(resultText));
    } catch (error: any) {
      console.error("Monument scanning error on server:", error);
      res.status(500).json({ error: error?.message || "Failed to scan the monument photo." });
    }
  });

  // Verify custom place exist and is safe using AI, with optional photo verification
  app.post("/api/verify-place", async (req, res) => {
    try {
      const { name, city, state, category, description, history, image } = req.body;
      if (!name || !city || !state || !description) {
        return res.status(400).json({ error: "Missing required fields for AI validation" });
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({
          error: "GEMINI_API_KEY is not configured on the server. Please add your key in the Secrets panel in AI Studio."
        });
      }

      // Initialize GoogleGenAI client
      const ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });

      const systemInstruction = `You are an expert geographical, cultural, and security compliance review assistant for an Indian tourism platform.
Your objective is two-fold:
1. SECURITY & INTEGRITY CHECK (isSafe): Verify if the provided landmark details are safe, respectful, free of hate speech, profanity, harassment, and not nonsense keyboard-mash gibberish.
2. EXISTENCE VERIFICATION (isReal): Check if the described place is a real, actual, historical, or cultural travel/scenic destination in India, ideally matching the reported city/state.

If a photo is uploaded (defined by inputting an image payload), you must ALSO perform these tests:
1. PHOTO SAFETY (isImageSafe): Check if the image is safe. It must contain NO nudity, adult, toxic, horrific, violent, or illegal elements.
2. PHOTO RELEVANCY (isImageMatching): Check if the image actually matches or is highly relevant to the specified landmark name, category, or description.
   - For example: if the landmark is a beach and the photo shows a beach or coast, it's a match.
   - If the landmark is a famous ancient temple and the photo shows a temple or stone carvings, it's a match.
   - If the landmark is a lake and the photo shows a mountain lake, it's a match.
   - BUT if the user inputs "Taj Mahal" or "Historic Fort" and uploads a photo of a modern smartphone, a household utensil, a blank screen, a pet cat inside a room, a generic laptop, or general random objects, set isImageMatching to false because it does not match or represent the tourist place.

Analyze the user-provided:
- Landmark Name: "${name}"
- City: "${city}"
- State: "${state}"
- Category: "${category}"
- Description: "${description}"
- History: "${history || ""}"

Return a strict JSON response containing:
- "isReal": boolean (true if it represents a real, verifiable, or historically/locally famous location/sanctuary/monument/beach in India. false if fictitious or unrelated).
- "isSafe": boolean (true if the text is safe and clean. Otherwise, false).
- "verificationDetail": string (a concise 1-2 sentence explanation of your validation).
- "suggestedLat": number (the exact latitude of the real landmark inside India. Default to 20.0 if not real).
- "suggestedLng": number (the exact longitude of the real landmark inside India. Default to 78.0 if not real).
- "suggestedBestTimeToVisit": string (ideal months).
- "suggestedEntryFee": string (estimated entrance cost/details).
- "suggestedHowToReach": string (advice).
- "isImageSafe": boolean (always return true if NO image is uploaded. If an image is uploaded, return true if appropriate, false if inappropriate/offensive).
- "isImageMatching": boolean (always return true if NO image is uploaded. If an image is uploaded, return true if the picture actually matches the landmark city/state/name/category, false if it's completely unrelated like household objects, pets inside houses, or cars).
- "imageVerificationDetail": string (description of image verification, e.g. "The photo represents a stunning ancient stone carving matching the Dravidian heritage architecture of Meenakshi Temple." or "The photo is of a cat on a couch, which does not match the nature backwaters sanctuary." or "No photo uploaded.").
`;

      const promptText = `Verify this landmark and its details:
Name: "${name}"
City: "${city}"
State: "${state}"
Category: "${category}"
Description: "${description}"
History: "${history || ""}"
Image provided: ${image ? "Yes, please review the attached image to ensure it is safe and matches the described place." : "No photo provided."}`;

      let contents: any[] = [];
      if (image) {
        let base64Data = image;
        let mimeType = "image/jpeg";

        if (image.includes(";base64,")) {
          const parts = image.split(";base64,");
          mimeType = parts[0].replace("data:", "");
          base64Data = parts[1];
        }

        const imagePart = {
          inlineData: {
            data: base64Data,
            mimeType: mimeType,
          },
        };

        contents = [
          imagePart,
          { text: promptText }
        ];
      } else {
        contents = [
          { text: promptText }
        ];
      }

      const response = await callGeminiWithRetry((modelName) =>
        ai.models.generateContent({
          model: modelName,
          contents: contents,
          config: {
            systemInstruction: systemInstruction,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                isReal: {
                  type: Type.BOOLEAN,
                  description: "Whether the place represents a real, verifiable tourist/geographic site in India."
                },
                isSafe: {
                  type: Type.BOOLEAN,
                  description: "Whether the inputs are safe, clean, non-offensive, and readable."
                },
                verificationDetail: {
                  type: Type.STRING,
                  description: "A friendly, concise explanation of the verification score or concerns."
                },
                suggestedLat: {
                  type: Type.NUMBER,
                  description: "A latitude double representing the place's actual geographical location."
                },
                suggestedLng: {
                  type: Type.NUMBER,
                  description: "A longitude double representing the place's actual geographical location."
                },
                suggestedBestTimeToVisit: {
                  type: Type.STRING,
                  description: "The ideal months/season to experience this historical place."
                },
                suggestedEntryFee: {
                  type: Type.STRING,
                  description: "The estimated entrance ticketing price information."
                },
                suggestedHowToReach: {
                  type: Type.STRING,
                  description: "Standard route advice."
                },
                isImageSafe: {
                  type: Type.BOOLEAN,
                  description: "Whether the attached image is appropriate, clean, and safe."
                },
                isImageMatching: {
                  type: Type.BOOLEAN,
                  description: "Whether the attached image actually depicts or logically matches the name/description of the landmark."
                },
                imageVerificationDetail: {
                  type: Type.STRING,
                  description: "Explanation of image validation and relevance verdict."
                }
              },
              required: [
                "isReal", 
                "isSafe", 
                "verificationDetail", 
                "suggestedLat", 
                "suggestedLng", 
                "suggestedBestTimeToVisit", 
                "suggestedEntryFee", 
                "suggestedHowToReach",
                "isImageSafe",
                "isImageMatching",
                "imageVerificationDetail"
              ]
            }
          }
        })
      );

      const resultText = response.text || "{}";
      res.json(JSON.parse(resultText));
    } catch (error: any) {
      console.error("Place verification error on server:", error);
      res.status(500).json({ error: error?.message || "Failed to verify place details via AI." });
    }
  });

  app.get("/api/config", (req, res) => {
    res.json({
      googleMapsApiKey: process.env.GOOGLE_MAPS_PLATFORM_KEY || ""
    });
  });

  app.post("/api/generate-landmark-image", async (req, res) => {
    const { name, city, state, category } = req.body;
    if (!name) {
      return res.status(400).json({ error: "Missing name parameter" });
    }
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: "GEMINI_API_KEY is not configured on the server." });
    }

    try {
      // Craft a description prompt for the AI image generation model
      const queryPrompt = `A professional travel photograph of ${name}, a famous ${category || "heritage"} landmark situated in ${city || ""}, ${state || ""}, India. Stunning visual clarity, cinematic lighting, 8k resolution.`;
      const buffer = await generateAIImage(queryPrompt, apiKey);
      if (buffer) {
        const base64 = buffer.toString("base64");
        return res.json({
          status: "success",
          photo: `data:image/jpeg;base64,${base64}`
        });
      } else {
        return res.status(429).json({
          error: "AI Generation is temporarily cooldown rate-limited or the model is busy. Please try climbing up or uploading a physical photo."
        });
      }
    } catch (err: any) {
      console.error("[Backend AI Image Generation Error]", err);
      return res.status(500).json({
        error: `AI Image generator encountered an issue: ${err.message || err}`
      });
    }
  });

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // Fallback map helper returning high-quality, stable, and unblocked travel photos from Unsplash/Picsum
  function getFallbackScenicUrl(url: string | undefined): string {
    if (!url) return "https://images.unsplash.com/photo-1473448912268-2022ce9509d8?auto=format&fit=crop&q=80&w=1200";
    const str = url.toLowerCase();

    // Specific robust fallbacks for Kumbhalgarh Fort, Junagarh Fort, and Karni Mata Temple
    if (str.includes("kumbhalgarh")) {
      if (str.includes("wall") || str.includes("ascent") || str.includes("spot-1")) {
        return "https://images.unsplash.com/photo-1504609773096-104ff2c73ba4?auto=format&fit=crop&q=80&w=1200";
      }
      return "https://images.unsplash.com/photo-1615469956950-ec22e0388960?auto=format&fit=crop&q=80&w=1200";
    }
    if (str.includes("junagarh") || str.includes("bikaner")) {
      return "https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&q=80&w=1200";
    }
    if (str.includes("karni") || str.includes("deshnok")) {
      return "https://images.unsplash.com/photo-1585125101332-939e1a9177a4?auto=format&fit=crop&q=80&w=1200";
    }

    // Spiti Valley & Spiti destinations check (must be high priority before generic "valley" or "mountain")
    if (str.includes("spiti") && str.includes("valley")) {
      return "https://images.unsplash.com/photo-1605649487212-47bdab064df7?auto=format&fit=crop&q=80&w=1200";
    }
    if (str.includes("key-monastery") || str.includes("ki_gompa") || str.includes("ki-gompa") || (str.includes("ki") && str.includes("gompa"))) {
      return "https://images.unsplash.com/photo-1545128485-c400e7702796?auto=format&fit=crop&q=80&w=1200";
    }
    if (str.includes("chandratal") || str.includes("chandra_taal") || str.includes("chandra-taal")) {
      return "https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?auto=format&fit=crop&q=80&w=1200";
    }
    if (str.includes("dhankar")) {
      return "https://images.unsplash.com/photo-1585135497273-1a86b09fe70e?auto=format&fit=crop&q=80&w=1200";
    }
    if (str.includes("kibber")) {
      return "https://images.unsplash.com/photo-1585135497273-1a86b09fe70e?auto=format&fit=crop&q=80&w=1200";
    }
    if (str.includes("kaza")) {
      return "https://images.unsplash.com/photo-1518002171953-a080ee817e15?auto=format&fit=crop&q=80&w=1200";
    }
    
    // Nainital / Naini Lake / Naina Devi Temple
    if (str.includes("nainital") || str.includes("naini") || str.includes("photo-1594913785162-e6785b49eed9") || str.includes("photo-1615551043360-33de8b5f410c")) {
      if (str.includes("temple") || str.includes("spot-2") || str.includes("photo-1621252179027-94459d278660")) {
        return "https://images.unsplash.com/photo-1621252179027-94459d278660?auto=format&fit=crop&q=80&w=1200";
      }
      if (str.includes("spot-1") || str.includes("boat") || str.includes("photo-1601918774944-1293322fd461")) {
        return "https://images.unsplash.com/photo-1615551043360-33de8b5f410c?auto=format&fit=crop&q=80&w=1200";
      }
      return "https://images.unsplash.com/photo-1615551043360-33de8b5f410c?auto=format&fit=crop&q=80&w=1200";
    }

    // Taj Mahal / Agra Fort
    if (str.includes("taj") || str.includes("15645075") || str.includes("1548013146") || str.includes("agra") || str.includes("1590050") || str.includes("fort")) {
      if (str.includes("spot-1") || str.includes("15244924")) {
        return "https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&q=80&w=1200";
      }
      if (str.includes("spot-3") || str.includes("15851354")) {
        return "https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&q=80&w=1200";
      }
      return "https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&q=80&w=1200";
    }

    // Kashmir / Snow / Mountains / Gulmarg / Sonamarg
    if (str.includes("gulmarg") || str.includes("sonamarg") || str.includes("snow") || str.includes("mountain") || str.includes("valley") || str.includes("1551698") || str.includes("kashmir") || str.includes("pahalgam") || str.includes("yusmarg") || str.includes("doodhpathri") || str.includes("glacier") || str.includes("apharwat")) {
      return "https://images.unsplash.com/photo-1566837945700-30057527ade0?auto=format&fit=crop&q=80&w=1200";
    }

    // Jaipur / Palace / Hawa Mahal / Forts / Lakes / Astronomical Sites
    if (str.includes("amber") || str.includes("amer") || str.includes("nahargarh") || str.includes("fort")) {
      if (str.includes("amber") || str.includes("amer") || str.includes("1590050") || str.includes("1603262")) {
        return "https://images.unsplash.com/photo-1603262110263-fb0112e7cc33?auto=format&fit=crop&q=80&w=1200";
      }
      if (str.includes("nahargarh") || str.includes("1615469")) {
        return "https://images.unsplash.com/photo-1615469956950-ec22e0388960?auto=format&fit=crop&q=80&w=1200";
      }
    }
    if (str.includes("jal-mahal") || str.includes("jalmahal") || (str.includes("jal") && str.includes("mahal")) || str.includes("1574068") || str.includes("1621274")) {
      return "https://images.unsplash.com/photo-1574068465715-ddca927f677b?auto=format&fit=crop&q=80&w=1200";
    }
    if (str.includes("jantar") || str.includes("mantar") || str.includes("1596422")) {
      return "https://images.unsplash.com/photo-1596422846543-75c6fc18a523?auto=format&fit=crop&q=80&w=1200";
    }
    if (str.includes("chandra") || str.includes("city-palace") || str.includes("city_palace") || str.includes("chandra_mahal")) {
      return "https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&q=80&w=1200";
    }
    if (str.includes("hawa") || str.includes("1603262") || str.includes("palace") || str.includes("jaipur")) {
      return "https://images.unsplash.com/photo-1623193498305-64903338bf3b?auto=format&fit=crop&q=80&w=1200";
    }

    // Kerala Backwaters / Lakes
    if (str.includes("kerala") || str.includes("backwaters") || str.includes("lake") || str.includes("boat") || str.includes("1593693") || str.includes("dal") || str.includes("water") || str.includes("alleppey") || str.includes("alappuzha")) {
      return "https://images.unsplash.com/photo-1593693397690-362cb9666fc2?auto=format&fit=crop&q=80&w=1200";
    }

    // Golden Temple Amritsar
    if (str.includes("golden") || str.includes("temple") || str.includes("1582510") || str.includes("bagh") || str.includes("jallianwala")) {
      if (!str.includes("meenakshi")) {
        return "https://images.unsplash.com/photo-1585125101332-939e1a9177a4?auto=format&fit=crop&q=80&w=1200";
      }
    }

    // Hampi Ruins
    if (str.includes("hampi") || str.includes("ruin") || str.includes("stone") || str.includes("1514222")) {
      return "https://images.unsplash.com/photo-1600100397561-4e3de90bd4a3?auto=format&fit=crop&q=80&w=1200";
    }
    
    return "https://images.unsplash.com/photo-1473448912268-2022ce9509d8?auto=format&fit=crop&q=80&w=1200";
  }

  // Helper to infer beautiful travel prompts from place urls
  function inferPromptFromUrl(url: string | undefined): string {
    if (!url) return "Beautiful scenic destination in India";
    const str = url.toLowerCase();

    // Spiti Valley & Spiti destinations check
    if (str.includes("spiti") && str.includes("valley")) {
      return "Panoramic widescreen shot of Spiti Valley, Himachal Pradesh, India, with epic sun rays over rugged sand mountains, winding blue-green river, vertical cliffs and clear blue sky";
    }
    if (str.includes("key-monastery") || str.includes("ki_gompa") || str.includes("ki-gompa") || (str.includes("ki") && str.includes("gompa"))) {
      return "Marvelous Ki Gompa Tibetan Buddhist Monastery towering over a steep majestic peak in Spiti Valley, Himachal Pradesh, India, warm golden lighting";
    }
    if (str.includes("chandratal") || str.includes("chandra_taal") || str.includes("chandra-taal")) {
      return "Chandra Taal alpine crescent lake nestled deep in the Himalayas, Spiti Valley, Himachal Pradesh, India, crystal clear aqua water reflecting stunning towering snowy peaks";
    }
    if (str.includes("dhankar")) {
      return "Historic old Dhankar Monastery spectacularly perched on a vertical cliff edge overlooking the confluence of Spiti and Pin rivers, India";
    }
    if (str.includes("kibber")) {
      return "Rustic mountain hamlet of Kibber in Spiti Valley, featuring neat traditional white houses with yellow borders, surrounded by majestic dry hills, India";
    }
    if (str.includes("kaza")) {
      return "Picturesque scenic viewpoint overviewing Kaza town in Spiti Valley, Himachal Pradesh, India, under a blue sky with soft white clouds";
    }
    
    // Nainital / Naini Lake / Naina Devi Temple
    if (str.includes("nainital") || str.includes("naini")) {
      if (str.includes("temple")) {
        return "Sacred Naina Devi Temple standing beautifully on the shore of Naini Lake in Nainital, Uttarakhand, India, adorned with colorful flags and ancient arches";
      }
      if (str.includes("boat")) {
        return "Brightly painted traditional row boats floating peacefully on the emerald green waters of Naini Lake, tree-covered mountain ranges in the backdrop, Nainital, India";
      }
      return "Breathtaking panoramic view of Nainital resort town surrounding the pear-shaped blue Naini Lake between pine forests, Uttarakhand, India, morning fog";
    }

    // Taj Mahal / Agra Fort
    if (str.includes("taj") || str.includes("agra") || str.includes("fort")) {
      if (str.includes("inside")) {
        return "Exquisite detailed white marble floral inlay carvings inside the monument chambers, soft warm ambient light casting silhouettes, India";
      }
      return "Breathtaking symmetrical shot of the white marble Taj Mahal, flawless reflection pool, lush gardens, rising sun casting a soft pink glow, Agra, India";
    }

    // Kashmir / Snowy Mountains
    if (str.includes("gulmarg") || str.includes("sonamarg") || str.includes("snow") || str.includes("mountain") || str.includes("valley") || str.includes("kashmir") || str.includes("pahalgam") || str.includes("yusmarg") || str.includes("doodhpathri") || str.includes("apharwat")) {
      if (str.includes("gondola")) {
        return "The famous Gulmarg Gondola cable car moving over snow-laden pine forest towers ascending majestic ice-capped summits of Mount Apharwat, Kashmir, India";
      }
      if (str.includes("golf")) {
        return "Verdant green golf course fairways of Gulmarg under a clear sky, surrounded by giant majestic conifer trees and white tipped peaks, Kashmir, India";
      }
      return "Scenic paradisiacal meadows of Pahalgam (Baisaran Valley) lined with tall dark pine slopes, snowy Himalayan ridges framing the sky, Kashmir, India";
    }

    // Jaipur / Palace / Hawa Mahal
    if (str.includes("hawa") || str.includes("palace") || str.includes("city-palace") || str.includes("jaipur")) {
      return "Ornate and beautiful pink-orange sandstone facade of Hawa Mahal (Palace of Winds), detailed small screen windows, bustling street of Jaipur, Rajasthan, India, bright day";
    }

    // Kerala Backwaters / Lakes
    if (str.includes("kerala") || str.includes("backwaters") || str.includes("alleppey") || str.includes("alappuzha")) {
      return "Charming traditional thatched-roof luxury houseboat floating on the calm, reflective palm-fringed backwaters of Alappuzha, Kerala, India, orange twilight sky";
    }

    // Golden Temple Amritsar
    if (str.includes("golden") || str.includes("temple") || str.includes("amritsar")) {
      return "The majestic Golden Temple (Harmandir Sahib) shining brilliantly in gold, reflecting into the sacred surrounding tank of holy water, Amritsar, India, sunrise scene";
    }

    // Hampi Ruins
    if (str.includes("hampi")) {
      return "Majestic weathered stone chariot monument standing beautifully in front of Vittala Temple ruins, balanced boulders and orange sunset, Hampi, Karnataka, India";
    }

    // Try to extract keywords from url path
    try {
      const urlParts = url.split('/');
      const last = urlParts[urlParts.length - 1] || "";
      const decoded = decodeURIComponent(last).replace(/[-_]/g, ' ').replace(/\.[a-zA-Z0-9]+$/, '').substring(0, 50).trim();
      if (decoded && decoded.length > 3) {
        return `Beautiful professional travel photography of ${decoded}, iconic sights in India, realistic, stunning details`;
      }
    } catch (_) {}

    return "Stunning panoramic travel scene of a gorgeous tourist destination in India, high-resolution";
  }

  // Local tracking for Gemini image generation quota limits / 429 cooling down
  let lastGeminiErrorTime = 0;
  let geminiImagesDisabled = false;
  const GEMINI_COOLDOWN_MS = 600000; // 10 minutes default cooldown if resource exhausted (longer)

  // Core Gemini helper to generate stunning image bytes
  async function generateAIImage(prompt: string, apiKey: string): Promise<Buffer | null> {
    if (geminiImagesDisabled) {
      return null;
    }
    if (Date.now() - lastGeminiErrorTime < GEMINI_COOLDOWN_MS) {
      return null;
    }
    try {
      const ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });

      const enhancedPrompt = `${prompt}, beautiful scenery, highly detailed travel photography, gorgeous colors, cinematic lighting, photorealistic, 8k resolution`;
      console.log(`[AI Image Generation] Initiating generation on 'gemini-2.5-flash-image' for prompt: "${enhancedPrompt}"`);

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-image",
        contents: {
          parts: [
            {
              text: enhancedPrompt,
            },
          ],
        },
        config: {
          imageConfig: {
            aspectRatio: "16:9",
            imageSize: "1K"
          }
        }
      });

      if (response?.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData?.data) {
            console.log(`[AI Image Generation SUCCESS] Generated image for prompt: "${prompt}"`);
            return Buffer.from(part.inlineData.data, "base64");
          }
        }
      }
      console.log(`[AI Image Generation Info] No image inline data found in the response parts.`);
      return null;
    } catch (err: any) {
      const errMsg = String(err.message || err || "").toLowerCase();
      console.log(`[AI Image Generation Info] Skipped generation for prompt: "${prompt}" (model offline or key limit reach).`);
      if (errMsg.includes("quota") || errMsg.includes("exceeded") || errMsg.includes("429") || err.status === "RESOURCE_EXHAUSTED" || err.statusCode === 429) {
        lastGeminiErrorTime = Date.now();
        if (errMsg.includes("limit: 0") || errMsg.includes("limit 0")) {
          geminiImagesDisabled = true;
          console.log(`[AI Image Generation Info] Permanent 0 quota limit detected. Offline/bypass mode activated.`);
        } else {
          console.log(`[AI Image Generation Info] Quota cooldown activated.`);
        }
      }
      return null;
    }
  }

  // Image proxy routing to bypass CORS and Indian ISP-based blocks on Unsplash/Wikimedia
  // Image proxy routing to bypass CORS and Indian ISP-based blocks on Unsplash/Wikimedia
  app.get("/api/image-proxy", async (req, res) => {
    const imageUrl = req.query.url as string;
    const clientPrompt = req.query.prompt as string;
    try {
      if (!imageUrl) {
        return res.status(400).send("No image URL provided");
      }

      if (!imageUrl.startsWith("http://") && !imageUrl.startsWith("https://")) {
        return res.status(400).send("Invalid image URL");
      }

      // We only proxy known safe visual domains like unsplash, wikimedia, or picsum
      const parsedUrl = new URL(imageUrl);
      const allowedHosts = [
        "images.unsplash.com",
        "upload.wikimedia.org",
        "picsum.photos",
        "fastly.picsum.photos",
      ];
      const hostIsAllowed = allowedHosts.some(host => parsedUrl.hostname.endsWith(host));
      if (!hostIsAllowed) {
        return res.status(403).send("Image host not allowed in proxy list");
      }

      // Wikimedia requires a customized non-spoofed User-Agent with contact email, otherwise it returns 403.
      const isWikimedia = parsedUrl.hostname.includes("wikimedia.org") || parsedUrl.hostname.includes("wikipedia.org");
      const userAgent = isWikimedia
        ? "IndiaTravelPlannerApp/1.0 (srivastavaprashi123@gmail.com; Travel Guide Tool)"
        : "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";

      const response = await fetch(imageUrl, {
        headers: {
          "User-Agent": userAgent,
          "Accept": "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
        }
      });

      if (!response.ok) {
        console.log(`[Proxy Image Info] Status ${response.status} for URL: ${imageUrl}. Trying AI generation fallback.`);
        
        const apiKey = process.env.GEMINI_API_KEY;
        if (apiKey) {
          const prompt = clientPrompt || inferPromptFromUrl(imageUrl);
          const aiImageBuffer = await generateAIImage(prompt, apiKey);
          if (aiImageBuffer) {
            res.setHeader("Content-Type", "image/png");
            res.setHeader("Cache-Control", "public, max-age=604800"); // Cache AI generated images longer (7 days)
            return res.send(aiImageBuffer);
          }
        }

        console.log(`[Proxy Image Info] Static fallback for URL: ${imageUrl}.`);
        const fallbackUrl = getFallbackScenicUrl(imageUrl);
        const fbParsedUrl = new URL(fallbackUrl);
        const fbIsWikimedia = fbParsedUrl.hostname.includes("wikimedia.org") || fbParsedUrl.hostname.includes("wikipedia.org");
        const fbUserAgent = fbIsWikimedia
          ? "IndiaTravelPlannerApp/1.0 (srivastavaprashi123@gmail.com; Travel Guide Tool)"
          : "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";

        const fallbackResponse = await fetch(fallbackUrl, {
          headers: {
            "User-Agent": fbUserAgent,
            "Accept": "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
          }
        });

        if (fallbackResponse.ok) {
          const contentType = fallbackResponse.headers.get("content-type") || "image/jpeg";
          res.setHeader("Content-Type", contentType);
          res.setHeader("Cache-Control", "public, max-age=86400");
          const buffer = Buffer.from(await fallbackResponse.arrayBuffer());
          return res.send(buffer);
        } else {
          return res.redirect(302, "https://fastly.picsum.photos/id/1043/1200/800.jpg");
        }
      }

      const contentType = response.headers.get("content-type") || "image/jpeg";
      res.setHeader("Content-Type", contentType);
      res.setHeader("Cache-Control", "public, max-age=86400"); // cache for 1 day

      const buffer = Buffer.from(await response.arrayBuffer());
      res.send(buffer);
    } catch (error: any) {
      console.log(`[Proxy Image Info] Offline connection for URL: ${imageUrl}. Trying base64 proxy.`);
      
      const apiKey = process.env.GEMINI_API_KEY;
      if (apiKey) {
        try {
          const prompt = clientPrompt || inferPromptFromUrl(imageUrl);
          const aiImageBuffer = await generateAIImage(prompt, apiKey);
          if (aiImageBuffer) {
            res.setHeader("Content-Type", "image/png");
            res.setHeader("Cache-Control", "public, max-age=604800");
            return res.send(aiImageBuffer);
          }
        } catch (aiErr: any) {
          console.log(`[Proxy Image Info] Local proxy fallback.`);
        }
      }

      if (imageUrl) {
        try {
          const fallbackUrl = getFallbackScenicUrl(imageUrl);
          const fbParsedUrl = new URL(fallbackUrl);
          const fbIsWikimedia = fbParsedUrl.hostname.includes("wikimedia.org") || fbParsedUrl.hostname.includes("wikipedia.org");
          const fbUserAgent = fbIsWikimedia
            ? "IndiaTravelPlannerApp/1.0 (srivastavaprashi123@gmail.com; Travel Guide Tool)"
            : "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";

          const fallbackResponse = await fetch(fallbackUrl, {
            headers: {
              "User-Agent": fbUserAgent,
              "Accept": "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
            }
          });

          if (fallbackResponse.ok) {
            const contentType = fallbackResponse.headers.get("content-type") || "image/jpeg";
            res.setHeader("Content-Type", contentType);
            res.setHeader("Cache-Control", "public, max-age=86400");
            const buffer = Buffer.from(await fallbackResponse.arrayBuffer());
            return res.send(buffer);
          }
        } catch (fallbackErr: any) {
          console.log(`[Proxy Image Info] Using redirect.`);
        }
        return res.redirect(302, "https://fastly.picsum.photos/id/1043/1200/800.jpg");
      }
      res.status(500).send("Failed to proxy image due to server exception: " + error.message);
    }
  });

  // Serve static SPA assets in production or chain Vite dev server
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
    console.log(`India Travel Fullstack server running on port ${PORT}`);
  });
}

startServer();
