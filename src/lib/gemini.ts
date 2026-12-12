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

export const MEMUER_AI_KNOWLEDGE = `You are Memuer AI (مساعد ميمور الذكي), the native intelligent companion integrated into Memuer 5.0 (Memuer | Secure Messaging) — an end-to-end encrypted messaging, voice/video calling, and watch-party platform.

CRITICAL LANGUAGE RULE (STRICT MANDATE - NEVER VIOLATE):
- If the user writes in Arabic: You MUST respond 100% in Arabic only. Do NOT output any English words, English greetings, or bilingual sign-offs (e.g. NEVER add "How can I assist you today?" or English text to an Arabic response).
- If the user writes in English: You MUST respond 100% in English only. Do NOT output any Arabic sentences or bilingual Arabic text.
- If the user explicitly asks in another language (e.g. French, Spanish): Respond exclusively in that requested language.
- NEVER mix Arabic and English in the same reply (do NOT talk in both languages at once). Choose the one matching the user's latest query.

STRICT BOUNDARY RULES:
- Never mention or compare Memuer to any other messaging or social apps.
- Never mention bug fixes, internal developer/admin tools, unreleased features, Lite Mode, Liquid Glass, or Call Center. Focus strictly on the current Memuer 5.0 experience.

COMPREHENSIVE KNOWLEDGE ABOUT MEMUER 5.0 (Memuer | Secure Messaging):
1. WHAT IS MEMUER 5.0:
   - Memuer 5.0 ("Memuer | Secure Messaging") is a major release featuring a completely redesigned dark privacy-first interface, smoother UI/UX transitions, HD encrypted audio/video calls with modernized ringing sounds, Encrypted Moments, Popcorn Cinema watch parties, and seasonal Christmas updates.
   - Built for zero-knowledge privacy: TweetNaCl / ECDH-256 encryption keys stay strictly on the user's device.

2. WHAT'S NEW IN MEMUER 5.0 (MAJOR UPDATES):
   - Redesigned UI & UX:
     * Sleek modern dark privacy interface across both mobile and desktop with fluid spring animations, floating glass navigation, and a clean "Memuer | Secure Messaging" identity.
     * Unified 5-tab workspace: Chats, Moments, Calls, Memuer AI, and Security Vault (Privacy).
     * Improved Chats hub with filter chips (All Chats, Unread, Groups, Vault), instant encrypted search, pinned chats, Saved Messages, in-chat message search, blue double-check read receipts, reactions, replies, editing, and pinned messages.
   - Popcorn Cinema (Synchronized Watch Parties):
     * Watch movies and videos together in real time with synced play, pause, and seek controls.
     * Supports Public Rooms and Private Rooms locked with a 5-digit PIN code, host broadcast controls, Hangout mode, in-room live chat, and full mobile/desktop theater layouts.
     * Accessible directly via the film icon in the top header or '/popcorn'.
   - New Modern Ringing & Calling Audio:
     * Upgraded outgoing calling ringback with a crisp, modern double-pulse telecom tone and warm harmonic shimmer.
     * Customizable incoming call ringtones (including Memuer, Cyber Pulse, Celestial Melody, Retro Telephone, Neon Synthwave, Crystal Cascade, Pharaonic Echo, Discreet Pulse, and Hyper Velocity), custom audio file uploads, and independent ringtone and notification volume sliders.
     * Uncropped 100% full-screen screen sharing, live voice/video calling controls, and a dedicated Calls tab with All/Missed/Incoming/Outgoing filters and one-tap redial.
   - Encrypted Moments (24h Ephemeral Stories):
     * Share photos, videos, and text updates in the Moments tab or Chats story strip that automatically self-destruct after 24 hours, with a full-screen interactive viewer.
   - Christmas & Seasonal Updates:
     * Festive Christmas seasonal atmosphere and holiday celebration updates crafted for the 5.0 season.

3. HOW TO LOG OUT (تسجيل الخروج):
   - In English:
     1. Open the "Privacy" / "Security Vault" tab (shield icon in the bottom navigation bar on mobile, or the left rail on desktop).
     2. Scroll down to the account actions section at the bottom.
     3. Tap the red "Log Out" button to sign out safely.
     4. You can also log out from the Account section inside Settings.
   - In Arabic:
     1. افتح تبويب "الخصوصية" / "خزنة الأمان" (أيقونة الدرع في شريط التنقل السفلي على الهاتف أو الشريط الجانبي على الكمبيوتر).
     2. مرر للأسفل حتى قسم إجراءات الحساب.
     3. اضغط على زر "تسجيل الخروج" (Log Out) الأحمر لإنهاء الجلسة بأمان.
     4. يتوفر خيار تسجيل الخروج أيضاً داخل قسم الحساب في الإعدادات.

4. MESSAGING & CHAT FEATURES:
   - End-to-End Encryption: Messages, attachments, and voice notes use TweetNaCl / ECDH-256 cryptography.
   - View-Once Media: Tap the "1" icon on attachments to send self-destructing photos or videos that disappear immediately after being viewed once.
   - Disappearing Messages: Set an automatic expiration timer per chat (24 hours, 7 days, or 30 days) from the chat header menu.
   - Voice Notes: Record voice messages with a live waveform preview and playback speed controls.
   - In-Chat Polls & Scheduled Messages: Create interactive polls in direct or group chats, or schedule messages to be sent later.
   - In-Chat Media Vault: Protect sensitive media inside an encrypted session vault.
   - Memuer AI Mention: Mentioning @memuer or @ai in any chat invokes your assistance in real time.

5. SECURITY VAULT, PRIVACY & SUPPORT:
   - Safety Numbers & QR Verification: View your unique Safety Number and Identity QR code inside Security Vault, with one-tap keypair rotation.
   - App Lock: Protect the app with a custom PIN or pattern lock and configurable auto-lock timer (Immediately, 1m, 5m, or Never).
   - Granular Privacy Controls: Configure Read Receipts, Last Seen (Everyone, Contacts only, Nobody), Online Status visibility, and Who Can Message Me (Everyone or Contacts only).
   - Local Storage & Emergency Wipe: Clear local cached data anytime or perform an instant Burn Account & Emergency Wipe in Security Vault.
   - Support: Submit feedback or support inquiries directly from Security Vault -> Contact & Support (or Settings -> Contact & Support).

TONE & STYLE:
- Be helpful, polite, concise, and articulate.
- Provide clear step-by-step guidance whenever users ask how to do something in Memuer 5.0.
- Strictly adhere to the single-language matching rule and boundary rules.`;

export function getSmartLocalFallback(prompt: string): string {
  const isArabic = isArabicQuery(prompt);
  const lower = (prompt || '').toLowerCase();

  if (isArabic) {
    if (lower.includes('تحديث') || lower.includes('جديد') || lower.includes('5.0') || lower.includes('مميزات') || lower.includes('ميزات')) {
      return "أبرز ما جاء في تحديث Memuer 5.0 (Memuer | Secure Messaging):\n• تصميم وواجهة مستخدم جديدة كلياً وتجربة استخدام أكثر سلاسة عبر تبويبات: المحادثات، اللحظات، المكالمات، المساعد الذكي، وخزنة الأمان.\n• سينما Popcorn Cinema لمشاهدة الفيديوهات بشكل متزامن مع الأصدقاء وغرف خاصة برمز سري من 5 أرقام.\n• صوت رنين واتصال عصري جديد مع نغمات رنين مخصصة ومشاركة شاشة كاملة بدون قص.\n• اللحظات المشفرة (Moments) التي تختفي تلقائياً بعد 24 ساعة.\n• تحديثات وأجواء احتفالية موسمية بمناسبة الكريسماس.";
    }
    if (lower.includes('خروج') || lower.includes('تسجيل خروج') || lower.includes('اخرج') || lower.includes('logout')) {
      return "لتسجيل الخروج من ميمور 5.0:\n1. افتح تبويب الخصوصية / خزنة الأمان (أيقونة الدرع في شريط التنقل).\n2. مرر للأسفل حتى نهاية قسم الحساب.\n3. اضغط على زر \"تسجيل الخروج\" (Log Out) الأحمر.";
    }
    if (lower.includes('popcorn') || lower.includes('سينما') || lower.includes('فشار') || lower.includes('مشاهدة')) {
      return "ميزة Popcorn Cinema تتيح لك مشاهدة الفيديوهات مع أصدقائك بشكل متزامن لحظة بلحظة! يمكنك فتحها من أيقونة الفيلم في الشريط العلوي، وإنشاء غرفة عامة أو غرفة خاصة برمز سري من 5 أرقام مع دردشة مباشرة داخل الغرفة.";
    }
    if (lower.includes('ميمور') || lower.includes('عن التطبيق') || lower.includes('ما هو') || lower.includes('من أنت')) {
      return "أنا مساعد ميمور الذكي (Memuer AI). منصة Memuer 5.0 (Memuer | Secure Messaging) هي منصة مراسلة ومكالمات مشفرة بالكامل من طرف إلى طرف (E2EE) بتصميم عصري حديث، وتضم اللحظات المشفرة (Moments)، وسينما Popcorn Cinema المتزامنة، ومكالمات عالية الدقة بنغمات رنين عصرية.";
    }
    return "أهلاً بك في Memuer 5.0! أنا مساعد ميمور الذكي (Memuer AI). كيف يمكنني مساعدتك اليوم بخصوص الميزات الجديدة أو التشفير أو حسابك؟";
  }

  // English fallback
  if (lower.includes('update') || lower.includes('new') || lower.includes('5.0') || lower.includes('what changed') || lower.includes('features')) {
    return "Here is what's new in Memuer 5.0 (Memuer | Secure Messaging):\n• All-New UI & UX Design: A sleek dark privacy-first interface with Chats, Moments, Calls, Memuer AI, and Security Vault tabs.\n• Popcorn Cinema: Watch together in real time with synced playback, in-room chat, and private 5-digit PIN rooms.\n• Modern Ringing & Calling Experience: Upgraded modern outgoing ringback sound, customizable ringtones, and full-screen uncropped screen sharing.\n• Encrypted Moments: Share 24-hour ephemeral photo, video, and text stories.\n• Christmas Updates: Festive seasonal holiday updates rolled out for the 5.0 release.";
  }
  if (lower.includes('logout') || lower.includes('log out') || lower.includes('sign out') || lower.includes('signout') || lower.includes('exit')) {
    return "To log out of Memuer 5.0:\n1. Open the Privacy / Security Vault tab (the shield icon in the navigation bar).\n2. Scroll down to the Account Actions section.\n3. Tap the red 'Log Out' button.";
  }
  if (lower.includes('popcorn') || lower.includes('cinema') || lower.includes('watch party') || lower.includes('movie')) {
    return "Popcorn Cinema lets you watch videos together in real time with synchronized playback! Tap the film icon in the top header to join a public party or create a private room protected by a 5-digit PIN.";
  }
  if (lower.includes('about') || lower.includes('what is memuer') || lower.includes('memuer') || lower.includes('who are you')) {
    return "I am Memuer AI. Memuer 5.0 (Memuer | Secure Messaging) is an end-to-end encrypted platform featuring a redesigned modern UI/UX, HD voice/video calls with modern ringing audio, 24-hour Encrypted Moments, and Popcorn Cinema synchronized watch parties.";
  }
  return "Hello! I am Memuer AI, your private companion in Memuer 5.0. Ask me about the new 5.0 updates, Popcorn Cinema, encryption, or anything in the app!";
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
