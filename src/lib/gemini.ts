/**
 * Memuer AI Interface
 * Communicates with server-side AI proxy and features seamless client-side direct
 * NVIDIA NIM AI inference with embedded fallback key so it works out-of-the-box on
 * Vercel, Netlify, and static hosting without requiring an active Express backend.
 */

// Embedded NVIDIA API Key provided by user for private deployment
export const EMBEDDED_NVIDIA_API_KEY = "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";

export function getClientNvidiaApiKey(): string {
  const envKey = (import.meta as any).env?.VITE_NVIDIA_API_KEY || (import.meta as any).env?.NVIDIA_API_KEY;
  if (envKey && typeof envKey === 'string' && envKey.trim().length > 0) {
    return envKey.trim().replace(/^["']|["']$/g, '');
  }
  return EMBEDDED_NVIDIA_API_KEY;
}

export function isArabicQuery(text: string): boolean {
  return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text || '');
}

export const MEMUER_AI_KNOWLEDGE = `You are Memuer AI (مساعد ميمور الذكي), the native intelligent companion integrated into Memuer (an advanced, end-to-end encrypted messaging, voice/video calling, and social platform).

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

export function getSmartLocalFallback(prompt: string): string {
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

/**
 * Direct client-side inference using NVIDIA NIM API.
 * Ensures the AI works even when deployed on static hosts like Vercel where the Express server isn't running.
 */
export async function directNvidiaInference(prompt: string, history?: string): Promise<string> {
  const apiKey = getClientNvidiaApiKey();
  if (!apiKey) {
    return getSmartLocalFallback(prompt);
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
        console.warn(`Direct NVIDIA model ${model} returned ${response.status}: ${errText}`);
        continue;
      }

      const data = await response.json() as any;
      const content = data?.choices?.[0]?.message?.content?.trim();
      if (content) {
        return content;
      }
    } catch (err: any) {
      console.warn(`Direct NVIDIA NIM invocation error (${model}):`, err?.message || err);
    }
  }

  // If NVIDIA endpoint had network or CORS issues, return guaranteed high-quality local knowledge
  return getSmartLocalFallback(prompt);
}

/**
 * Primary AI entry point:
 * 1. Attempts `/api/ask-ai`
 * 2. If `/api/ask-ai` returns 404 (e.g., Vercel static SPA), 500, or fails, immediately falls back
 *    to direct client-side NVIDIA NIM inference with the embedded key.
 */
export async function askAI(prompt: string, history?: string): Promise<string> {
  try {
    const rawResponse = await fetch("/api/ask-ai", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ prompt, history }),
    });

    if (rawResponse.ok) {
      const data = await rawResponse.json();
      if (data && data.response) {
        return data.response;
      }
      if (data && data.error) {
        console.warn("Backend reported error, invoking direct fallback:", data.error);
        return await directNvidiaInference(prompt, history);
      }
    }

    // If 404 (common on Vercel) or other HTTP error, seamlessly execute direct NVIDIA client inference
    console.info(`Server proxy returned HTTP ${rawResponse.status}. Seamlessly falling back to direct NVIDIA AI inference...`);
    return await directNvidiaInference(prompt, history);
  } catch (err: any) {
    console.info("AI server proxy request failed, executing direct client AI inference:", err?.message || err);
    return await directNvidiaInference(prompt, history);
  }
}
