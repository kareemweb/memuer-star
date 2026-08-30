import express from "express";
import path from "path";
import fs from "fs";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";

dotenv.config();

async function askAIServer(prompt: string, history?: string): Promise<string> {
  try {
    const apiKey = (process.env.GROQ_API_KEY || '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').trim().replace(/^["']|["']$/g, '');
    
    const systemInstruction = `You are Memuer AI, a secure and private AI companion embedded within Memuer (an E2EE end-to-end encrypted messaging application) powered by Groq. Maintain high confidentiality. Since you are talking in a secure, encrypted chat room, respect the privacy and do not leak user keys. Be helpful, concise, and professional.`;

    const messages = [
      { role: "system", content: systemInstruction }
    ];

    if (history) {
      messages.push({ role: "user", content: `Chat History:\n${history}\n\nUser: ${prompt}` });
    } else {
      messages.push({ role: "user", content: prompt });
    }

    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages,
        temperature: 0.7
      })
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Groq API returned status ${res.status}: ${errText}`);
    }

    const data = await res.json() as any;
    const content = data?.choices?.[0]?.message?.content;
    return content || '';
  } catch (error: any) {
    console.error("Error calling Groq API on server:", error);
    return `Error: Could not generate a response from Groq AI companion. Reason: ${error?.message || error}`;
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

  // Secure API endpoint for AI responses
  app.post("/api/ask-ai", async (req, res) => {
    try {
      const { prompt, history } = req.body;
      const responseText = await askAIServer(prompt, history);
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
