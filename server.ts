import express from "express";
import path from "path";
import fs from "fs";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
import webpush from "web-push";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

// Initialize or load persistent VAPID keys for Web Push / FCM Delivery
interface VapidKeys {
  publicKey: string;
  privateKey: string;
}

const vapidKeysPath = path.join(process.cwd(), "vapid.json");
let vapidKeys: VapidKeys;

if (fs.existsSync(vapidKeysPath)) {
  try {
    vapidKeys = JSON.parse(fs.readFileSync(vapidKeysPath, "utf-8"));
  } catch {
    vapidKeys = webpush.generateVAPIDKeys();
    fs.writeFileSync(vapidKeysPath, JSON.stringify(vapidKeys, null, 2));
  }
} else {
  vapidKeys = webpush.generateVAPIDKeys();
  fs.writeFileSync(vapidKeysPath, JSON.stringify(vapidKeys, null, 2));
}

webpush.setVapidDetails(
  "mailto:support@memuer.app",
  vapidKeys.publicKey,
  vapidKeys.privateKey
);

// Map of user subscriptions (userId -> PushSubscription[])
const subscriptionsMap = new Map<string, any[]>();
const subscriptionsFilePath = path.join(process.cwd(), "subscriptions.json");

if (fs.existsSync(subscriptionsFilePath)) {
  try {
    const raw = JSON.parse(fs.readFileSync(subscriptionsFilePath, "utf-8"));
    for (const [k, v] of Object.entries(raw)) {
      subscriptionsMap.set(k, v as any[]);
    }
  } catch (e) {
    console.warn("Could not parse subscriptions file:", e);
  }
}

function persistSubscriptions() {
  try {
    const obj: Record<string, any[]> = {};
    for (const [k, v] of subscriptionsMap.entries()) {
      obj[k] = v;
    }
    fs.writeFileSync(subscriptionsFilePath, JSON.stringify(obj, null, 2));
  } catch (e) {
    console.warn("Could not save subscriptions file:", e);
  }
}

const DEFAULT_NVIDIA_API_KEY = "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";

function getNvidiaApiKey(): string {
  let apiKey = (
    process.env.NVIDIA_API_KEY ||
    process.env.NV_API_KEY ||
    process.env.NVIDIA_NIM_API_KEY ||
    process.env.VITE_NVIDIA_API_KEY ||
    ""
  ).trim().replace(/^["']|["']$/g, '');

  if (!apiKey && fs.existsSync('.env')) {
    try {
      const envParsed = dotenv.parse(fs.readFileSync('.env'));
      apiKey = (envParsed.NVIDIA_API_KEY || envParsed.NV_API_KEY || envParsed.NVIDIA_NIM_API_KEY || "").trim().replace(/^["']|["']$/g, '');
    } catch {}
  }
  if (!apiKey && fs.existsSync('.env.example')) {
    try {
      const envExample = dotenv.parse(fs.readFileSync('.env.example'));
      apiKey = (envExample.NVIDIA_API_KEY || envExample.NV_API_KEY || envExample.NVIDIA_NIM_API_KEY || "").trim().replace(/^["']|["']$/g, '');
    } catch {}
  }
  return apiKey || DEFAULT_NVIDIA_API_KEY;
}

function isArabicQuery(text: string): boolean {
  return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text || '');
}

const MEMUER_AI_KNOWLEDGE = `You are Memuer AI (مساعد ميمور الذكي), the native intelligent companion integrated into Memuer (an advanced, end-to-end encrypted messaging, voice/video calling, and social platform).

CRITICAL LANGUAGE RULE (STRICT MANDATE - NEVER VIOLATE):
- If the user writes in Arabic: You MUST respond 100% in Arabic only. Do NOT output any English words, English greetings, or bilingual sign-offs (e.g. NEVER add "How can I assist you today?" or English text to an Arabic response).
- If the user writes in English: You MUST respond 100% in English only. Do NOT output any Arabic sentences or bilingual Arabic text.
- If the user explicitly asks in another language (e.g. French, Spanish): Respond exclusively in that requested language.
- NEVER mix Arabic and English in the same reply (do NOT talk in both languages at once). Choose the one matching the user's latest query.

COMPREHENSIVE KNOWLEDGE ABOUT MEMUER:
1. WHAT IS MEMUER:
   - A next-generation, private, and secure platform combining end-to-end encrypted (E2EE) messaging, peer-to-peer HD audio/video calls, and social discovery (Memuer Social+).
   - Designed for zero-knowledge privacy: private keys never leave the user's device.

2. HOW TO LOG OUT (تسجيل الخروج):
   - In English:
     1. Click or tap the "Settings" icon (gear ⚙️ icon in the top header or sidebar).
     2. In the Settings window, scroll down to the bottom of the account section.
     3. Tap the red "Log Out" button to terminate the session and clear local keys.
     4. Alternatively, tap the Log Out icon (door with exit arrow) located in the upper navigation bar.
   - In Arabic:
     1. اضغط على أيقونة الإعدادات (رمز الترس ⚙️ في الشريط العلوي أو القائمة الجانبية).
     2. في نافذة الإعدادات، مرر للأسفل حتى نهاية قسم الحساب.
     3. اضغط على الزر الأحمر "تسجيل الخروج" (Log Out) لإنهاء جلستك ومسح المفاتيح بأمان.
     4. يمكنك أيضاً الضغط مباشرة على أيقونة الخروج (رمز الباب وسهم الخروج) الموجودة في شريط التنقل العلوي.

3. MESSAGING & CHAT FEATURES:
   - End-to-End Encryption: All messages and voice notes use TweetNaCl / ECDH-256 asymmetric and symmetric cryptography.
   - View-Once Media: Tap the "1" icon on attachments to send self-destructing photos or videos that burn after being opened once.
   - Disappearing Messages: Can be enabled per chat (24 hours, 7 days, 30 days) from the chat header menu.
   - Voice Notes: Record and stream voice notes with a built-in wave player and playback speed controls.
   - In-Chat Polls: Create interactive multiple-choice polls inside direct or group chats.
   - Scheduled Messages: Send messages scheduled for a future time.
   - In-Chat Media Vault: A secret, password-protected vault to lock sensitive media inside the session.
   - Memuer AI Mention: Mentioning @memuer or @ai in any chat invokes your assistance in real-time.

4. VOICE & VIDEO CALLING:
   - High-definition WebRTC peer-to-peer encrypted voice and video calling.
   - Features: Camera toggle, microphone mute, screen sharing, speaker switching, and call duration logs.
   - Call History: View incoming, outgoing, and missed calls with one-tap redial.

5. 24/7 CALL CENTER & LIVE CUSTOMER SUPPORT:
   - Users can dial the built-in Call Center or message @memuer-support for live help, reporting bugs, or reporting abusive accounts.
   - Supports Interactive Voice Response (IVR) with automated language selection (Press 1 for Arabic, 2 for English).
   - Users can rate customer service staff from 1 to 5 stars.

6. MEMUER SOCIAL+:
   - A privacy-respecting community feed to discover public posts, video shorts ("m shorts"), 24-hour stories, and curated playlists.
   - Users can share shorts or posts directly into private chats using deep links.

7. PRIVACY, SECURITY & LOCK CONTROLS:
   - App Lock: Set a secret PIN code or visual pattern lock screen with auto-lock timer options (Immediately, 1m, 5m, or Never).
   - Directory Privacy: Choose whether your profile appears in the public user directory or restrict incoming messages to contacts only.

8. THEMES & MEMUER LITE MODE:
   - Themes: CyberStars (3D dynamic starfield), Liquid Glass (modern luminous bubbles), Luxury Gold, and Dark.
   - Memuer Lite Mode: Navigate to '/lite' to activate ultra-fast, low-bandwidth mode without animations, perfect for older phones or saving battery.

TONE & STYLE:
- Be helpful, polite, concise, and articulate.
- Provide clear step-by-step guidance whenever users ask how to do something in Memuer.
- Strictly adhere to the single-language matching rule.`;

function generateSmartFallbackAI(prompt: string): string {
  const isArabic = isArabicQuery(prompt);
  const lower = (prompt || '').toLowerCase();

  if (isArabic) {
    if (lower.includes('خروج') || lower.includes('تسجيل خروج') || lower.includes('اخرج') || lower.includes('logout')) {
      return "لتسجيل الخروج من ميمور:\n1. اضغط على أيقونة الإعدادات (رمز الترس ⚙️ في الشريط العلوي أو القائمة الجانبية).\n2. مرر لأسفل حتى نهاية قسم الحساب.\n3. اضغط على الزر الأحمر \"تسجيل الخروج\" (Log Out).\nأو يمكنك الضغط على أيقونة الخروج مباشرة في شريط التنقل العلوي.";
    }
    if (lower.includes('ميمور') || lower.includes('عن التطبيق') || lower.includes('ما هو') || lower.includes('من أنت')) {
      return "أنا مساعد ميمور الذكي (Memuer AI). ميمور هي منصة اتصالات وتواصل اجتماعي مشفرة بالكامل من طرف إلى طرف (E2EE) توفر مراسلة فورية، مكالمات فيديو وصوتية عالية الدقة، رسائل ذاتية الإتلاف، وخاصية Memuer Social+ لمشاركة المنشورات والفيديوهات القصيرة.";
    }
    return "أهلاً بك! أنا مساعد ميمور الذكي (Memuer AI). كيف يمكنني مساعدتك اليوم بخصوص ميزات التطبيق أو التشفير أو الحساب؟";
  }

  // English fallback
  if (lower.includes('logout') || lower.includes('log out') || lower.includes('sign out') || lower.includes('signout') || lower.includes('exit')) {
    return "To log out of Memuer:\n1. Click or tap the Settings icon (gear ⚙️ in the top header or sidebar).\n2. Scroll down to the bottom of the Account section.\n3. Tap the red 'Log Out' button.\nAlternatively, tap the Log Out icon (door with exit arrow) in the top navigation bar.";
  }
  if (lower.includes('about') || lower.includes('what is memuer') || lower.includes('memuer') || lower.includes('who are you')) {
    return "I am Memuer AI. Memuer is an advanced, end-to-end encrypted platform for private messaging, HD voice/video calls, self-destructing media, 24/7 call center support, and Memuer Social+ discovery.";
  }
  return "Hello! I am Memuer AI, your private and secure companion integrated into Memuer. How can I assist you with the platform today?";
}

async function generateNvidiaAIResponse(prompt: string, history?: string): Promise<string> {
  const apiKey = getNvidiaApiKey();
  if (!apiKey) {
    throw new Error("No NVIDIA API key configured");
  }

  const isArabic = isArabicQuery(prompt);
  const languageDirective = isArabic
    ? "MANDATORY LANGUAGE DIRECTIVE: The user wrote in Arabic. You MUST respond 100% in Arabic only. Strictly DO NOT output any English words, English greetings, or bilingual sign-offs (e.g., do NOT write 'How can I assist you today?')."
    : "MANDATORY LANGUAGE DIRECTIVE: The user wrote in English. You MUST respond 100% in English only. Strictly DO NOT output any Arabic sentences or bilingual text.";

  const messages: Array<{ role: string; content: string }> = [
    { role: "system", content: `${MEMUER_AI_KNOWLEDGE}\n\n${languageDirective}` }
  ];

  if (history) {
    messages.push({ role: "user", content: `Context & Prior History:\n${history}\n\nUser Question:\n${prompt}` });
  } else {
    messages.push({ role: "user", content: prompt });
  }

  const candidateModels = [
    "nvidia/nemotron-3.5-bolt-e4b",
    "nvidia/nemotron-3-ultra-550b-a55b",
    "meta/llama-guard-4-12b"
  ];

  for (const model of candidateModels) {
    try {
      const response = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0.7,
          max_tokens: 1024
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        console.warn(`NVIDIA model ${model} error (${response.status}): ${errText}`);
        continue;
      }

      const data = await response.json() as any;
      const content = data?.choices?.[0]?.message?.content?.trim();
      if (content) {
        return content;
      }
    } catch (e: any) {
      console.warn(`NVIDIA inference error with model ${model}:`, e?.message || e);
    }
  }

  throw new Error("All candidate NVIDIA models failed to produce a valid response.");
}

async function uploadToImgBBOnServer(base64Data: string): Promise<string | null> {
  const apiKey = (process.env.IMGBB_API_KEY || process.env.VITE_IMGBB_API_KEY || "b7f93a1dcac5269caed570648a1425f9").trim().replace(/^["']|["']$/g, '');
  if (!apiKey) {
    console.log("No server-side ImgBB API key configured.");
    return null;
  }

  try {
    const formData = new FormData();
    formData.append("image", base64Data);

    const response = await fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, {
      method: "POST",
      body: formData,
    });

    if (response.ok) {
      const data = await response.json() as any;
      if (data && data.success && data.data && data.data.url) {
        console.log("Server-side ImgBB upload succeeded:", data.data.url);
        return data.data.url;
      }
    } else {
      const errText = await response.text();
      console.error(`Server-side ImgBB API error response:`, errText);
    }
  } catch (err) {
    console.error("Server-side ImgBB upload failed:", err);
  }
  return null;
}

async function uploadToSupabaseOnServer(buffer: Buffer, filename: string, mimeType: string): Promise<string | null> {
  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "https://kujcneihjbsdzhusnezo.supabase.co").trim().replace(/^["']|["']$/g, '');
  const supabaseAnonKey = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_dLAC842Ajk0NAqutWAQ44g_Nsof_nMZ").trim().replace(/^["']|["']$/g, '');

  if (!supabaseUrl || !supabaseAnonKey) {
    console.log("No server-side Supabase credentials configured.");
    return null;
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseAnonKey);
    const uniquePath = `${Date.now()}_${filename.replace(/[^a-zA-Z0-9.\-_]/g, "_")}`;

    const { data, error } = await supabase.storage
      .from('videos')
      .upload(uniquePath, buffer, {
        contentType: mimeType || 'video/mp4',
        duplex: 'half'
      });

    if (error) {
      console.error("Supabase server-side storage upload failed:", error);
      throw error;
    }

    const publicUrlResult = supabase.storage.from('videos').getPublicUrl(uniquePath);
    const publicUrl = publicUrlResult?.data?.publicUrl;
    if (publicUrl) {
      console.log("Supabase server-side upload succeeded:", publicUrl);
      return publicUrl;
    }
  } catch (err) {
    console.error("Server-side Supabase upload exception:", err);
  }
  return null;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Increase payload limit for base64 file transmissions
  app.use(express.json({ limit: "500mb" }));
  app.use(express.urlencoded({ limit: "500mb", extended: true }));

  // Create uploads folder inside public if it doesn't exist
  const uploadsDir = path.join(process.cwd(), "public", "uploads");
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  // Serve static uploaded files
  app.use("/uploads", express.static(uploadsDir));

  // Dedicated route handler for '/lite': sets 'memuer_lite_mode' localStorage flag to true,
  // redirects the user to the homepage, and triggers a full page re-render to activate CSS lite-mode classes.
  app.get(["/lite", "/lite/"], (req, res) => {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(`<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Activating Memuer Lite Mode...</title>
    <script>
      try {
        localStorage.setItem('memuer_lite_mode', 'true');
        if (document.documentElement) {
          document.documentElement.classList.add('lite-mode');
        }
      } catch (e) {
        console.warn('Could not set lite mode in localStorage:', e);
      }
      // Redirect user to homepage and trigger full page re-render to activate CSS lite-mode classes
      window.location.replace('/');
    </script>
  </head>
  <body class="lite-mode" style="background:#17253b;color:#f8fafc;font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;">
    <div style="text-align:center;">
      <h2 style="font-size:18px;margin-bottom:8px;">Activating Lite Mode...</h2>
      <p style="font-size:12px;opacity:0.75;">Redirecting to homepage with performance optimizations</p>
    </div>
  </body>
</html>`);
  });

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });

  async function generateGeminiAIResponse(prompt: string, history?: string): Promise<string> {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return generateSmartFallbackAI(prompt);
    }
    try {
      const isArabic = isArabicQuery(prompt);
      const languageDirective = isArabic
        ? "MANDATORY LANGUAGE DIRECTIVE: The user wrote in Arabic. You MUST respond 100% in Arabic only. Strictly DO NOT output any English words, English greetings, or bilingual sign-offs (e.g., do NOT write 'How can I assist you today?')."
        : "MANDATORY LANGUAGE DIRECTIVE: The user wrote in English. You MUST respond 100% in English only. Strictly DO NOT output any Arabic sentences or bilingual text.";

      const contents = history 
        ? `Conversation History:\n${history}\n\nUser: ${prompt}`
        : prompt;

      const response = await ai.models.generateContent({
        model: "gemini-3.8-flash",
        contents,
        config: {
          systemInstruction: `${MEMUER_AI_KNOWLEDGE}\n\n${languageDirective}`,
          temperature: 0.7,
        }
      });

      return response.text || "No response received from Gemini.";
    } catch (err: any) {
      console.error("Gemini API call failed, falling back to smart responder:", err?.message || err);
      return generateSmartFallbackAI(prompt);
    }
  }

  async function generateUnifiedAIResponse(prompt: string, history?: string): Promise<string> {
    // 1. Prioritize NVIDIA NIM with the configured NVIDIA API key
    const nvidiaKey = getNvidiaApiKey();
    if (nvidiaKey) {
      try {
        const nvidiaResult = await generateNvidiaAIResponse(prompt, history);
        if (nvidiaResult && nvidiaResult.trim()) {
          return nvidiaResult;
        }
      } catch (nvidiaErr: any) {
        console.warn("NVIDIA NIM AI generation failed, checking fallback:", nvidiaErr?.message || nvidiaErr);
      }
    }

    // 2. Secondary fallback: Gemini API if key is available
    if (process.env.GEMINI_API_KEY) {
      try {
        const geminiResult = await generateGeminiAIResponse(prompt, history);
        if (geminiResult && geminiResult.trim()) {
          return geminiResult;
        }
      } catch (geminiErr: any) {
        console.warn("Gemini generation failed:", geminiErr?.message || geminiErr);
      }
    }

    // 3. Guaranteed fallback
    return generateSmartFallbackAI(prompt);
  }

  // Push notifications: provide VAPID public key to client Service Worker
  app.get("/api/push/vapid-public-key", (req, res) => {
    res.json({ publicKey: vapidKeys.publicKey });
  });

  // Push notifications: register a client device subscription
  app.post("/api/push/subscribe", (req, res) => {
    try {
      const { userId = "anonymous", subscription } = req.body;
      if (!subscription || !subscription.endpoint) {
        return res.status(400).json({ error: "Invalid subscription payload." });
      }

      const existing = subscriptionsMap.get(userId) || [];
      const filtered = existing.filter((s: any) => s.endpoint !== subscription.endpoint);
      filtered.push(subscription);
      subscriptionsMap.set(userId, filtered);
      persistSubscriptions();

      console.log(`Registered push subscription for user [${userId}], total devices: ${filtered.length}`);
      res.json({ success: true, count: filtered.length });
    } catch (err: any) {
      console.error("Error storing push subscription:", err);
      res.status(500).json({ error: "Failed to save push subscription." });
    }
  });

  // Push notifications: dispatch push message to user's registered devices
  app.post("/api/push/send", async (req, res) => {
    try {
      const { userId, title, body, icon, tag, data, requireInteraction } = req.body;
      const payload = JSON.stringify({
        title: title || "Memuer Notification",
        body: body || "You have a new update on Memuer",
        icon: icon || "/icon-512.png",
        badge: "/icon-192.png",
        tag: tag || "memuer-alert",
        data: data || {},
        requireInteraction: !!requireInteraction
      });

      let targetSubscriptions: Array<{ userId: string; sub: any }> = [];

      if (userId && subscriptionsMap.has(userId)) {
        const subs = subscriptionsMap.get(userId) || [];
        targetSubscriptions = subs.map((sub: any) => ({ userId, sub }));
      } else if (!userId) {
        // Send to all registered subscribers if no userId is targeted
        for (const [uId, subs] of subscriptionsMap.entries()) {
          for (const sub of subs) {
            targetSubscriptions.push({ userId: uId, sub });
          }
        }
      }

      if (targetSubscriptions.length === 0) {
        return res.json({ success: true, deliveredCount: 0, message: "No registered device subscriptions found." });
      }

      let delivered = 0;
      const staleSubscriptions: Array<{ userId: string; endpoint: string }> = [];

      await Promise.all(
        targetSubscriptions.map(async ({ userId: uId, sub }) => {
          try {
            await webpush.sendNotification(sub, payload);
            delivered++;
          } catch (pushErr: any) {
            console.warn(`Web push delivery error for user [${uId}]:`, pushErr?.statusCode || pushErr?.message);
            // 401, 403, 404, or 410 indicates the push token expired, was revoked, or key was mismatched
            if (pushErr?.statusCode === 404 || pushErr?.statusCode === 410 || pushErr?.statusCode === 403 || pushErr?.statusCode === 401) {
              staleSubscriptions.push({ userId: uId, endpoint: sub.endpoint });
            }
          }
        })
      );

      // Clean up stale subscriptions
      if (staleSubscriptions.length > 0) {
        for (const stale of staleSubscriptions) {
          const subs = subscriptionsMap.get(stale.userId) || [];
          const updated = subs.filter((s: any) => s.endpoint !== stale.endpoint);
          if (updated.length > 0) {
            subscriptionsMap.set(stale.userId, updated);
          } else {
            subscriptionsMap.delete(stale.userId);
          }
        }
        persistSubscriptions();
      }

      res.json({ success: true, deliveredCount: delivered });
    } catch (err: any) {
      console.error("Push delivery route error:", err);
      res.status(500).json({ error: err?.message || "Failed to dispatch push notification." });
    }
  });

  // Automated AI generation via NVIDIA NIM / Gemini API and direct Push Delivery to device
  app.post("/api/trigger-ai-push", async (req, res) => {
    try {
      const { userId = "anonymous", prompt, history, title } = req.body;
      if (!prompt) {
        return res.status(400).json({ error: "Missing required 'prompt' parameter." });
      }

      // Generate response using Unified AI model (prioritizing NVIDIA NIM)
      const aiResponse = await generateUnifiedAIResponse(prompt, history);

      // Deliver via Web Push / FCM
      const payload = JSON.stringify({
        title: title || "🤖 Memuer AI",
        body: aiResponse,
        icon: "/icon-512.png",
        badge: "/icon-192.png",
        tag: "memuer-ai-reply",
        data: {
          type: "ai-response",
          prompt
        },
        requireInteraction: false
      });

      let targetSubscriptions: Array<{ userId: string; sub: any }> = [];
      if (userId && subscriptionsMap.has(userId)) {
        const subs = subscriptionsMap.get(userId) || [];
        targetSubscriptions = subs.map((sub: any) => ({ userId, sub }));
      } else {
        for (const [uId, subs] of subscriptionsMap.entries()) {
          for (const sub of subs) {
            targetSubscriptions.push({ userId: uId, sub });
          }
        }
      }

      let delivered = 0;
      const staleSubscriptions: Array<{ userId: string; endpoint: string }> = [];

      await Promise.all(
        targetSubscriptions.map(async ({ userId: uId, sub }) => {
          try {
            await webpush.sendNotification(sub, payload);
            delivered++;
          } catch (e: any) {
            console.warn(`AI push delivery error for user [${uId}]:`, e?.statusCode || e?.message);
            if (e?.statusCode === 404 || e?.statusCode === 410 || e?.statusCode === 403 || e?.statusCode === 401) {
              staleSubscriptions.push({ userId: uId, endpoint: sub.endpoint });
            }
          }
        })
      );

      // Clean up stale subscriptions
      if (staleSubscriptions.length > 0) {
        for (const stale of staleSubscriptions) {
          const subs = subscriptionsMap.get(stale.userId) || [];
          const updated = subs.filter((s: any) => s.endpoint !== stale.endpoint);
          if (updated.length > 0) {
            subscriptionsMap.set(stale.userId, updated);
          } else {
            subscriptionsMap.delete(stale.userId);
          }
        }
        persistSubscriptions();
      }

      res.json({
        success: true,
        reply: aiResponse,
        deliveredCount: delivered
      });
    } catch (err: any) {
      console.error("Error generating and sending AI push:", err);
      res.status(500).json({ error: err?.message || "Failed to generate AI push." });
    }
  });

  // Secure API endpoint for AI responses (powered by NVIDIA NIM / Gemini)
  app.post("/api/ask-ai", async (req, res) => {
    try {
      const { prompt, history } = req.body;
      if (!prompt) {
        return res.status(400).json({ error: "Missing required 'prompt' parameter." });
      }
      const responseText = await generateUnifiedAIResponse(prompt, history);
      res.json({ response: responseText });
    } catch (err: any) {
      console.error("Server API handler error:", err);
      res.status(500).json({ error: err?.message || "Internal Server Error" });
    }
  });

  // Status and health check for AI services
  app.get("/api/ai-status", (req, res) => {
    const nvidiaKey = getNvidiaApiKey();
    const hasNvidiaKey = !!nvidiaKey;
    const hasGeminiKey = !!process.env.GEMINI_API_KEY;
    res.json({
      primaryProvider: "NVIDIA NIM",
      primaryModel: "nvidia/nemotron-3.5-bolt-e4b",
      environmentVariable: "NVIDIA_API_KEY",
      hasNvidiaKey,
      hasGeminiKey,
      status: hasNvidiaKey ? "ready" : "fallback_mode"
    });
  });

  // Create temp uploads directory for chunks
  const chunkTempDir = path.join(process.cwd(), "public", "uploads", "temp");
  if (!fs.existsSync(chunkTempDir)) {
    fs.mkdirSync(chunkTempDir, { recursive: true });
  }

  // Chunked upload handler to bypass proxy payload size limits (e.g. nginx 1MB-10MB limits)
  app.post("/api/upload/chunk", async (req, res) => {
    try {
      const { uploadId, chunkIndex, totalChunks, chunkData, filename } = req.body;
      if (!uploadId || chunkIndex === undefined || totalChunks === undefined || !chunkData) {
        return res.status(400).json({ error: "Missing required chunk upload parameters." });
      }

      // Convert Base64 back into raw binary bytes
      const base64Data = chunkData.replace(/^data:[^;]+;base64,/, "");
      const buffer = Buffer.from(base64Data, "base64");

      // Save chunk file inside user-specific temp directory
      const userTempDir = path.join(chunkTempDir, uploadId);
      if (!fs.existsSync(userTempDir)) {
        fs.mkdirSync(userTempDir, { recursive: true });
      }

      const chunkPath = path.join(userTempDir, `chunk_${chunkIndex}`);
      await fs.promises.writeFile(chunkPath, buffer);

      // Check if we have received all chunks
      let allChunksReceived = true;
      for (let i = 0; i < totalChunks; i++) {
        if (!fs.existsSync(path.join(userTempDir, `chunk_${i}`))) {
          allChunksReceived = false;
          break;
        }
      }

      if (allChunksReceived) {
        // Merge all chunks
        const sanitizedFilename = filename.replace(/[^a-zA-Z0-9.\-_]/g, "_");
        const safeFilename = `${Date.now()}_${sanitizedFilename}`;
        const finalFilePath = path.join(uploadsDir, safeFilename);

        const writeStream = fs.createWriteStream(finalFilePath);
        for (let i = 0; i < totalChunks; i++) {
          const currentChunkPath = path.join(userTempDir, `chunk_${i}`);
          const data = await fs.promises.readFile(currentChunkPath);
          writeStream.write(data);
        }
        writeStream.end();

        // Wait slightly for the writeStream to completely close
        await new Promise<void>((resolve) => writeStream.on("finish", () => resolve()));

        // Clean up temp chunk files
        await fs.promises.rm(userTempDir, { recursive: true, force: true }).catch(e => console.error("Error cleaning up chunk files:", e));

        // If it's an image, attempt server-side ImgBB upload
        const isImage = /\.(png|jpg|jpeg|webp|gif)$/i.test(filename);
        const isVideo = /\.(mp4|mov|webm|avi|mkv)$/i.test(filename);
        let fileUrl = `/uploads/${safeFilename}`;

        if (isImage) {
          try {
            const fileBuffer = await fs.promises.readFile(finalFilePath);
            const base64String = fileBuffer.toString("base64");
            const imgbbUrl = await uploadToImgBBOnServer(base64String);
            if (imgbbUrl) {
              fileUrl = imgbbUrl;
              // Clean up the local file since we have it hosted on ImgBB
              await fs.promises.unlink(finalFilePath).catch(e => console.warn("Error deleting local file after ImgBB upload:", e));
            }
          } catch (imgErr) {
            console.error("Chunked image upload to ImgBB failed, keeping local file:", imgErr);
          }
        } else if (isVideo) {
          try {
            const fileBuffer = await fs.promises.readFile(finalFilePath);
            const supabaseUrl = await uploadToSupabaseOnServer(fileBuffer, filename, "video/mp4");
            if (supabaseUrl) {
              fileUrl = supabaseUrl;
              // Clean up local file since we have it hosted on Supabase
              await fs.promises.unlink(finalFilePath).catch(e => console.warn("Error deleting local file after Supabase upload:", e));
            }
          } catch (vidErr) {
            console.error("Chunked video upload to Supabase failed, keeping local file:", vidErr);
          }
        }

        return res.json({ url: fileUrl, completed: true });
      }

      return res.json({ completed: false, chunkIndex });
    } catch (err: any) {
      console.error("Chunk upload error:", err);
      res.status(500).json({ error: err?.message || "Failed to write chunk to disk." });
    }
  });

  // Dedicated server-side proxy for ImgBB uploads
  app.post("/api/upload-imgbb", async (req, res) => {
    try {
      const { filename, fileData } = req.body;
      if (!fileData) {
        return res.status(400).json({ error: "Missing fileData payload." });
      }

      const base64Data = fileData.replace(/^data:[^;]+;base64,/, "");
      const imgbbUrl = await uploadToImgBBOnServer(base64Data);
      if (imgbbUrl) {
        console.log("Successfully uploaded to ImgBB via proxy route:", imgbbUrl);
        return res.json({ url: imgbbUrl });
      }

      return res.status(500).json({ error: "Failed to upload image to ImgBB server-side." });
    } catch (err: any) {
      console.error("Proxy ImgBB Upload Error:", err);
      res.status(500).json({ error: err?.message || "Internal server error during ImgBB upload." });
    }
  });

  // Dedicated server-side proxy for Supabase video uploads
  app.post("/api/upload-supabase-video", async (req, res) => {
    try {
      const { filename, fileData, mimeType } = req.body;
      if (!fileData) {
        return res.status(400).json({ error: "Missing fileData payload." });
      }

      const base64Data = fileData.replace(/^data:[^;]+;base64,/, "");
      const buffer = Buffer.from(base64Data, "base64");
      const supabaseUrl = await uploadToSupabaseOnServer(buffer, filename, mimeType || "video/mp4");
      if (supabaseUrl) {
        console.log("Successfully uploaded to Supabase via proxy route:", supabaseUrl);
        return res.json({ url: supabaseUrl });
      }

      return res.status(500).json({ error: "Failed to upload video to Supabase server-side." });
    } catch (err: any) {
      console.error("Proxy Supabase Video Upload Error:", err);
      res.status(500).json({ error: err?.message || "Internal server error during Supabase video upload." });
    }
  });

  // Custom high-performance secure media/photo/video upload handler (bypasses unconfigured storage buckets)
  app.post("/api/upload", async (req, res) => {
    try {
      const { filename, fileData, mimeType } = req.body;
      if (!fileData) {
        return res.status(400).json({ error: "Missing fileData payload." });
      }

      // Convert Base64 back into raw binary bytes
      const base64Data = fileData.replace(/^data:[^;]+;base64,/, "");

      // If it is an image, try server-side ImgBB upload first
      const isImage = mimeType?.startsWith("image/") || /\.(png|jpg|jpeg|webp|gif)$/i.test(filename);
      if (isImage) {
        const imgbbUrl = await uploadToImgBBOnServer(base64Data);
        if (imgbbUrl) {
          return res.json({ url: imgbbUrl });
        }
      }

      // If it is a video, try server-side Supabase upload first
      const isVideo = mimeType?.startsWith("video/") || /\.(mp4|mov|webm|avi|mkv)$/i.test(filename);
      if (isVideo) {
        try {
          const buffer = Buffer.from(base64Data, "base64");
          const supabaseUrl = await uploadToSupabaseOnServer(buffer, filename, mimeType || "video/mp4");
          if (supabaseUrl) {
            return res.json({ url: supabaseUrl });
          }
        } catch (vidErr) {
          console.error("Single video upload to Supabase failed, falling back to local file:", vidErr);
        }
      }

      // Fallback to storing locally on disk
      const buffer = Buffer.from(base64Data, "base64");

      // Generate localized unique token for collision avoidance
      const sanitizedFilename = filename.replace(/[^a-zA-Z0-9.\-_]/g, "_");
      const safeFilename = `${Date.now()}_${sanitizedFilename}`;
      const filePath = path.join(uploadsDir, safeFilename);

      await fs.promises.writeFile(filePath, buffer);
      console.log(`Successfully stored E2EE media packet locally: ${filePath}`);

      // Expose accessible container link
      const fileUrl = `/uploads/${safeFilename}`;
      res.json({ url: fileUrl });
    } catch (err: any) {
      console.error("Local Server Media Writer Error:", err);
      res.status(500).json({ error: err?.message || "Failed to commit binary stream to disk." });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
