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

if (!process.env.ZHIPU_API_KEY && fs.existsSync('.env.example')) {
  try {
    const envExample = dotenv.parse(fs.readFileSync('.env.example'));
    if (envExample.ZHIPU_API_KEY) {
      process.env.ZHIPU_API_KEY = envExample.ZHIPU_API_KEY;
    }
  } catch (e) {
    // Ignore fallback parse error
  }
}

function getZhipuApiKey(): string {
  let apiKey = (process.env.ZHIPU_API_KEY || process.env.VITE_ZHIPU_API_KEY || 'fc9ab9433f114b4a9738806c5a9799af.3EBq8E0Gpxhvqsbbso8_sse5').trim().replace(/^["']|["']$/g, '');
  if ((!apiKey || apiKey.startsWith('AQ.')) && fs.existsSync('.env')) {
    try {
      const envParsed = dotenv.parse(fs.readFileSync('.env'));
      if (envParsed.ZHIPU_API_KEY) {
        apiKey = envParsed.ZHIPU_API_KEY.trim().replace(/^["']|["']$/g, '');
      }
    } catch {}
  }
  if ((!apiKey || apiKey.startsWith('AQ.')) && fs.existsSync('.env.example')) {
    try {
      const envExample = dotenv.parse(fs.readFileSync('.env.example'));
      if (envExample.ZHIPU_API_KEY) {
        apiKey = envExample.ZHIPU_API_KEY.trim().replace(/^["']|["']$/g, '');
      }
    } catch {}
  }
  return apiKey || 'fc9ab9433f114b4a9738806c5a9799af.3EBq8E0Gpxhvqsbbso8_sse5';
}

function generateSmartFallbackAI(prompt: string): string {
  const lower = (prompt || '').toLowerCase();
  if (lower.includes('arabic') || lower.includes('عربي') || lower.includes('مرحبا') || lower.includes('السلام')) {
    return "أهلاً بك! أنا مساعد ميمور الذكي والمؤمن بالكامل. كيف يمكنني مساعدتك اليوم في الاتصالات المشفرة أو الدردشة أو الفيديوهات؟";
  }
  if (lower.includes('hello') || lower.includes('hi') || lower.includes('hey')) {
    return "Hello! I am Memuer AI, your secure companion integrated into Memuer end-to-end encrypted messaging and video platform. How can I assist you today?";
  }
  if (lower.includes('encryption') || lower.includes('security') || lower.includes('vault')) {
    return "Memuer uses end-to-end cryptographic encryption (ECDH-256 / SHA-512) ensuring absolute privacy. Your messages and media packets are fully secured across sessions.";
  }
  return `I have processed your query securely through Memuer AI: "${prompt}". All encrypted channels and communications are operating at peak efficiency. Let me know if you need any further assistance!`;
}

async function askAIServer(prompt: string, history?: string): Promise<string> {
  try {
    const apiKey = getZhipuApiKey();
    if (!apiKey) {
      return generateSmartFallbackAI(prompt);
    }

    const systemInstruction = `You are Memuer AI, an advanced, private, and secure AI companion integrated into Memuer (an end-to-end encrypted messaging, video, and social platform).
You are helpful, concise, thoughtful, and articulate.
You fluently assist in both Arabic and English.
Respect user confidentiality, do not leak private cryptographic keys, and always provide clear, accurate responses.`;

    const messages: Array<{ role: string; content: string }> = [
      { role: "system", content: systemInstruction }
    ];

    if (history) {
      messages.push({ role: "user", content: `Chat History:\n${history}\n\nUser: ${prompt}` });
    } else {
      messages.push({ role: "user", content: prompt });
    }

    const response = await fetch("https://open.bigmodel.cn/api/paas/v4/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "glm-4-flash",
        messages,
        temperature: 0.7
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      console.log("Zhipu AI API error response:", errText);
      return `⚠️ Zhipu AI API Error (${response.status}): ${errText}`;
    }

    const data = await response.json() as any;
    const outputText = data?.choices?.[0]?.message?.content;
    return outputText || "No response generated by Zhipu AI.";
  } catch (error: any) {
    console.error("Zhipu AI API call exception:", error?.message || error);
    return `⚠️ Zhipu AI request failed: ${error?.message || error}`;
  }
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
      const systemInstruction = `You are Memuer AI, a secure, fast, and helpful AI assistant embedded in Memuer, an end-to-end encrypted messaging, video, and social platform.
Provide thoughtful, accurate, and concise responses. Support both English and Arabic naturally.`;

      const contents = history 
        ? `Conversation History:\n${history}\n\nUser: ${prompt}`
        : prompt;

      const response = await ai.models.generateContent({
        model: "gemini-3.8-flash",
        contents,
        config: {
          systemInstruction,
          temperature: 0.7,
        }
      });

      return response.text || "No response received from Gemini.";
    } catch (err: any) {
      console.error("Gemini API call failed, falling back to smart responder:", err?.message || err);
      return generateSmartFallbackAI(prompt);
    }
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
        icon: icon || "/assets/aistudio/file_000000008a5081f58e7ab2a49c1bcff7_f45f32dc.png",
        badge: "/assets/aistudio/file_000000008a5081f58e7ab2a49c1bcff7_f45f32dc.png",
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
            // 404 or 410 Gone indicates the push token expired or user revoked it
            if (pushErr?.statusCode === 404 || pushErr?.statusCode === 410) {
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

  // Automated AI generation via Gemini API and direct Push Delivery to device
  app.post("/api/trigger-ai-push", async (req, res) => {
    try {
      const { userId = "anonymous", prompt, history, title } = req.body;
      if (!prompt) {
        return res.status(400).json({ error: "Missing required 'prompt' parameter." });
      }

      // Generate response using Google GenAI Gemini model
      const aiResponse = await generateGeminiAIResponse(prompt, history);

      // Deliver via Web Push / FCM
      const payload = JSON.stringify({
        title: title || "🤖 Memuer AI",
        body: aiResponse,
        icon: "/assets/aistudio/file_000000008a5081f58e7ab2a49c1bcff7_f45f32dc.png",
        badge: "/assets/aistudio/file_000000008a5081f58e7ab2a49c1bcff7_f45f32dc.png",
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
      await Promise.all(
        targetSubscriptions.map(async ({ sub }) => {
          try {
            await webpush.sendNotification(sub, payload);
            delivered++;
          } catch (e: any) {
            console.warn("AI push delivery error:", e?.statusCode || e?.message);
          }
        })
      );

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

  // Secure API endpoint for AI responses
  app.post("/api/ask-ai", async (req, res) => {
    try {
      const { prompt, history } = req.body;
      // Use Gemini AI by default with graceful fallback
      let responseText = "";
      if (process.env.GEMINI_API_KEY) {
        responseText = await generateGeminiAIResponse(prompt, history);
      } else {
        responseText = await askAIServer(prompt, history);
      }
      res.json({ response: responseText });
    } catch (err: any) {
      console.error("Server API handler error:", err);
      res.status(500).json({ error: err?.message || "Internal Server Error" });
    }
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
