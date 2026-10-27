/**
 * Memuer AI Interface
 * Communicates with the server-side AI proxy powered primarily by NVIDIA NIM (and Gemini fallback)
 * to ensure maximum security, privacy, and performance.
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
        return `⚠️ Error: ${data.error}`;
      }
    }

    const errText = await rawResponse.text();
    console.warn(`Server proxy returned non-OK status ${rawResponse.status}: ${errText}`);
    return `⚠️ Could not reach Memuer AI service (Status ${rawResponse.status}). Please verify that your server is running and NVIDIA_API_KEY is configured.`;
  } catch (err: any) {
    console.error("AI server proxy request failed:", err);
    return `⚠️ Connection error: Failed to reach the Memuer AI backend. (${err?.message || err})`;
  }
}
