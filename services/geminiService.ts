
import { CoachFeedback, LevelConfig, Language } from "../types";

const sanitizeKey = (key?: string | null) => (key || '').trim().replace(/['"]/g, '');

const resolveApiKeyFromEnv = (): string => {
    // Prefer Vite style env vars when running in-browser
    try {
        const env = (import.meta as ImportMeta).env;
        const candidate = env?.VITE_ZHIPU_API_KEY || env?.VITE_API_KEY || env?.VITE_GEMINI_API_KEY || env?.GEMINI_API_KEY;
        if (candidate) return candidate;
    } catch (e) {
        // ignore – import.meta may be undefined in certain runtimes
    }

    if (typeof window !== 'undefined') {
        const win = window as Window;
        if (win.__AI_KEY__) return win.__AI_KEY__;
        if (win.__ZHIPU_KEY__) return win.__ZHIPU_KEY__;
    }

    if (typeof process !== 'undefined' && process.env) {
        return process.env.ZHIPU_API_KEY || process.env.API_KEY || process.env.VITE_API_KEY || "";
    }
    return "";
};

// Allow uppercase hex and broader secret characters
const keyPattern = /([a-fA-F0-9]{32})\.([a-zA-Z0-9_\-]+)/;

const normalizeApiKey = (key: string) => {
    const clean = sanitizeKey(key);
    const match = clean.match(keyPattern);
    if (match) {
        return match[0];
    } else if (clean && !clean.includes('.')) {
        console.warn("Warning: The provided API Key does not look like a typical Zhipu GLM key (id.secret).");
    }
    return clean;
};

let apiKey = normalizeApiKey(resolveApiKeyFromEnv());

// --- CONFIGURATION ---
// Zhipu GLM Configuration
const API_ENDPOINT = 'https://open.bigmodel.cn/api/paas/v4/chat/completions';
const TEXT_MODEL = 'glm-4-flash'; // Fast and efficient for game logic
const VISION_MODEL = 'glm-4v-flash'; // For image analysis

// --- JWT TOKEN GENERATION ---
let cachedToken: string | null = null;
let tokenExpiryTime: number = 0;

// Zhipu API requires a signed JWT token instead of raw API Key for direct calls
async function generateToken(key: string): Promise<string> {
    const now = Date.now();

    // Return cached token if valid (refresh 5 mins before expiry)
    if (cachedToken && now < tokenExpiryTime - 300000) {
        return cachedToken;
    }

    let id: string;
    let secret: string;

    const parts = key.split('.');
    if (parts.length === 2) {
        id = parts[0];
        secret = parts[1];
    } else {
        // Fallback: Attempt to extract pattern again if simple split fails
        // This helps if the passed 'key' was not cleaned up properly or contains extra noise
        const cleanMatch = key.match(/([a-fA-F0-9]{32})\.([a-zA-Z0-9_\-]+)/);
        if (cleanMatch) {
            id = cleanMatch[1];
            secret = cleanMatch[2];
        } else {
            console.error("Invalid Zhipu API Key format. Expected 'id.secret'");
            return '';
        }
    }
    
    // Header
    const header = { alg: 'HS256', sign_type: 'SIGN' };
    
    // Payload
    // Adjust timestamp back by 10 seconds to allow for client-server clock skew
    // The server is strict about "future" timestamps.
    const timestamp = now - 10000;
    const exp = timestamp + 3600 * 1000; // 1 hour validity

    const payload = {
        api_key: id,
        exp: exp,
        timestamp: timestamp
    };

    const textEncoder = new TextEncoder();
    
    // Helper: Base64URL Encode
    const base64UrlEncode = (binaryStr: string): string => {
        return btoa(binaryStr)
            .replace(/\+/g, '-')
            .replace(/\//g, '_')
            .replace(/=+$/, '');
    };

    // Helper: UTF-8 String to Binary String for btoa
    const utf8ToBinaryString = (str: string): string => {
        const bytes = textEncoder.encode(str);
        let binary = '';
        for (let i = 0; i < bytes.length; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        return binary;
    };

    const encodedHeader = base64UrlEncode(utf8ToBinaryString(JSON.stringify(header)));
    const encodedPayload = base64UrlEncode(utf8ToBinaryString(JSON.stringify(payload)));
    const dataToSign = `${encodedHeader}.${encodedPayload}`;

    try {
        // Import secret as HMAC key
        const keyData = textEncoder.encode(secret);
        const cryptoKey = await window.crypto.subtle.importKey(
            'raw', 
            keyData, 
            { name: 'HMAC', hash: { name: 'SHA-256' } }, 
            false, 
            ['sign']
        );
        
        // Sign data
        const signatureBuffer = await window.crypto.subtle.sign(
            'HMAC', 
            cryptoKey, 
            textEncoder.encode(dataToSign)
        );
        
        // Convert signature Buffer to Binary String
        const signatureBytes = new Uint8Array(signatureBuffer);
        let binarySignature = '';
        for (let i = 0; i < signatureBytes.length; i++) {
            binarySignature += String.fromCharCode(signatureBytes[i]);
        }
        
        const encodedSignature = base64UrlEncode(binarySignature);
        const newToken = `${encodedHeader}.${encodedPayload}.${encodedSignature}`;

        // Cache the token
        cachedToken = newToken;
        tokenExpiryTime = exp;

        return newToken;
    } catch (e) {
        console.error("JWT Token generation failed:", e);
        return '';
    }
}

// Helper for making GLM API calls
// Added retryCount to handle 401 token expiry race conditions
async function callGLM(messages: any[], model: string = TEXT_MODEL, jsonMode: boolean = false, retryCount: number = 0): Promise<string> {
    if (!apiKey) {
        // Try to refresh from env one last time in case it was injected late
        const lazyKey = normalizeApiKey(resolveApiKeyFromEnv());
        if (lazyKey) {
            apiKey = lazyKey;
        }
        
        if (!apiKey) {
            throw new Error("API Key is missing. Please set VITE_API_KEY (or process.env.API_KEY) to your GLM API Key.");
        }
    }

    // Generate JWT Token
    const token = await generateToken(apiKey);
    if (!token) {
         throw new Error("Failed to generate Zhipu Auth Token. Please check your API Key format (id.secret).");
    }

    const payload: any = {
        model: model,
        messages: messages,
        temperature: 0.5,
    };

    // Note: GLM-4 supports response_format: { type: "json_object" } but prompt engineering is often safer across versions
    if (jsonMode) {
        payload.temperature = 0.1;
    }

    try {
        const response = await fetch(API_ENDPOINT, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}` // Using generated JWT
            },
            body: JSON.stringify(payload)
        });

        const data = await response.json();

        // Handle HTTP errors
        if (!response.ok) {
            // If 401, clear token and retry once
            if (response.status === 401 && retryCount < 1) {
                console.warn("GLM 401 Error. Retrying with new token...");
                cachedToken = null;
                return callGLM(messages, model, jsonMode, retryCount + 1);
            }
            const errText = JSON.stringify(data);
            throw new Error(`GLM API Error: ${response.status} - ${errText}`);
        }

        // Handle API-level errors (sometimes 200 OK is returned but with error in body)
        if (data.error) {
             // If 401 (code string or number), clear token and retry
             if ((data.error.code === "401" || data.error.code === 401) && retryCount < 1) {
                console.warn("GLM 401 Error (Body). Retrying with new token...");
                cachedToken = null;
                return callGLM(messages, model, jsonMode, retryCount + 1);
            }
            throw new Error(`GLM API Error: ${data.error.message || JSON.stringify(data.error)}`);
        }

        return data.choices[0]?.message?.content || "";
    } catch (error: any) {
        // Pass through if it's already an Error object we created, otherwise wrap
        if (error.message && error.message.includes("GLM API Error")) {
            throw error;
        }
        throw new Error(`GLM Request Failed: ${error.message || error}`);
    }
}

// Reusable schema definition string for prompt injection (GLM follows instructions well)
const JSON_SCHEMA_INSTRUCTION = `
Return ONLY valid JSON matching this structure, no markdown, no code blocks:
{
    "label": "String (Level Name)",
    "description": "String (Funny description)",
    "buttonText": "String (Action button)",
    "themeColor": "String (Tailwind 'from-color to-color' classes)",
    "gradient": "String (Tailwind 'bg-gradient-to...' classes)",
    "bgStyle": "String (CSS filter e.g. 'contrast(1.2)')",
    "interactionType": "String ('SLICE' or 'COLLECT')",
    "visualTheme": "String ('DESTRUCTION', 'SAD_RAIN', 'UNDERWATER', 'DEFAULT')",
    "musicBpm": "Integer",
    "musicTheme": "String ('HEAVY_METAL', 'LO_FI', 'ARCADE', 'DEFAULT')",
    "items": [
        {
            "name": "String",
            "emoji": "String (1 char)",
            "color": "String (Hex)",
            "points": "Integer",
            "isBomb": "Boolean"
        }
    ],
    "impactWords": ["String", "String", ...] (6-8 short words)
}`;

export const suggestEmojiForText = async (text: string): Promise<string> => {
    try {
        const prompt = `
          User text: "${text}"
          Task: Pick exactly ONE emoji 🎁 that best visually represents this text.
          Examples: "Boss"->"👹", "Love"->"❤️".
          Output: ONE emoji char only. No text.
        `;
        
        const content = await callGLM([{ role: "user", content: prompt }]);
        const emoji = content.trim();
        
        // Simple validation
        if (emoji && [...emoji].length <= 2) {
             return emoji;
        }
        return ''; 
    } catch (error) {
        console.error("GLM Emoji Gen Error:", error);
        return ''; 
    }
};

export const getGameFeedback = async (score: number, maxCombo: number): Promise<CoachFeedback> => {
  return { message: "", badge: "" };
};

export const generateLevelFromPrompt = async (userPrompt: string, language: Language): Promise<LevelConfig> => {
    try {
        const prompt = `
          User Input: "${userPrompt}"
          Target Language: ${language === 'zh' ? 'Simplified Chinese' : 'English'}
          
          Based on this user's complaint or wish, generate a game level configuration.
          1. Complaint -> interactionType='SLICE', theme='DESTRUCTION'/'SAD_RAIN'.
          2. Wish/Happy -> interactionType='COLLECT', theme='UNDERWATER'.
          3. Generate 5-7 items + 1 Bomb item.
          
          ${JSON_SCHEMA_INSTRUCTION}
        `;

        const jsonStr = await callGLM([{ role: "user", content: prompt }], TEXT_MODEL, true);
        
        // Clean up potential markdown formatting from LLM
        const cleanJson = jsonStr.replace(/```json/g, '').replace(/```/g, '').trim();
        
        const config = JSON.parse(cleanJson) as LevelConfig;
        
        // Fallback defaults if LLM hallucinates values
        if (!['HEAVY_METAL', 'LO_FI', 'ARCADE', 'DEFAULT'].includes(config.musicTheme)) {
            config.musicTheme = 'DEFAULT';
        }
        return config;

    } catch (error) {
        console.error("GLM Level Gen Error:", error);
        return getFallbackLevel(language);
    }
};

export const generateLevelFromImage = async (base64Image: string, language: Language): Promise<LevelConfig> => {
    try {
        // Ensure base64 has the correct prefix for GLM/OpenAI format if strictly required, 
        // but usually we send the url format.
        const fullDataUrl = base64Image.startsWith('data:') ? base64Image : `data:image/jpeg;base64,${base64Image}`;

        const prompt = `
          Analyze this image. 
          Target Language: ${language === 'zh' ? 'Simplified Chinese' : 'English'}
          1. Stressful/Messy -> 'SLICE' level.
          2. Happy/Calm -> 'COLLECT' level.
          Generate items based on objects in image.
          
          ${JSON_SCHEMA_INSTRUCTION}
        `;

        const messages = [
            {
                role: "user",
                content: [
                    { type: "text", text: prompt },
                    { type: "image_url", image_url: { url: fullDataUrl } }
                ]
            }
        ];

        const jsonStr = await callGLM(messages, VISION_MODEL, true);
         // Clean up potential markdown
        const cleanJson = jsonStr.replace(/```json/g, '').replace(/```/g, '').trim();
        
        const config = JSON.parse(cleanJson) as LevelConfig;
        return config;

    } catch (error) {
        console.error("GLM Image Gen Error:", error);
        return getFallbackLevel(language);
    }
};

const getFallbackLevel = (language: Language): LevelConfig => {
    if (language === 'zh') {
        return {
            label: "GLM 连接失败",
            description: "API 连接出现问题，请检查 Key",
            buttonText: "本地模式",
            themeColor: "from-gray-500 to-gray-700",
            gradient: "bg-gradient-to-r from-gray-800 to-gray-900",
            bgStyle: "grayscale(0.8)",
            interactionType: 'COLLECT',
            visualTheme: 'DEFAULT',
            musicBpm: 100,
            musicTheme: 'LO_FI',
            items: [
                { name: '网络错误', emoji: '📡', color: '#999', points: 10, isBomb: false },
                { name: '重试', emoji: '🔄', color: '#666', points: 10, isBomb: false },
                { name: 'Bug', emoji: '🐛', color: '#f00', points: -50, isBomb: true }
            ],
            impactWords: ["404", "Lag", "Error", "卡了", "等等"]
        };
    } else {
        return {
            label: "Connection Failed",
            description: "GLM API Issue. Check Key.",
            buttonText: "Local Mode",
            themeColor: "from-gray-500 to-gray-700",
            gradient: "bg-gradient-to-r from-gray-800 to-gray-900",
            bgStyle: "grayscale(0.8)",
            interactionType: 'COLLECT',
            visualTheme: 'DEFAULT',
            musicBpm: 100,
            musicTheme: 'LO_FI',
            items: [
                { name: 'Network Err', emoji: '📡', color: '#999', points: 10, isBomb: false },
                { name: 'Retry', emoji: '🔄', color: '#666', points: 10, isBomb: false },
                { name: 'Bug', emoji: '🐛', color: '#f00', points: -50, isBomb: true }
            ],
            impactWords: ["404", "Lag", "Error", "Wait", "Slow"]
        };
    }
};
