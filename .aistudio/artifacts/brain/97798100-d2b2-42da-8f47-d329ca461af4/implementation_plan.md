# Implementation Plan - Memuer Vercel & AI Integration

## Problem Identified
When deploying Memuer to Vercel as a standard Single Page Application (SPA), the Node/Express backend (`server.ts`) is not running continuously. As a result, calls to `/api/ask-ai` returned a `404 Not Found` status:
> `⚠️ Could not reach Memuer AI service (Status 404). Please verify that your server is running and NVIDIA_API_KEY is configured.`

## Implemented Solutions

1. **Embedded NVIDIA API Key & Direct Client-Side Fallback (`src/lib/gemini.ts`)**:
   - Integrated the user's NVIDIA API key: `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` into the client AI interface with support for `import.meta.env.VITE_NVIDIA_API_KEY`.
   - Updated `askAI(prompt, history)`:
     - First queries `/api/ask-ai`.
     - If `/api/ask-ai` returns `404`, `500`, or a network error, it seamlessly triggers `directNvidiaInference()` using the embedded key directly from the browser to `https://integrate.api.nvidia.com/v1/chat/completions`.
     - Preserves all Memuer platform instructions (logout guide, E2EE, view-once media, call center, Social+, etc.) and strict language matching (100% Arabic when asked in Arabic, 100% English when asked in English).
     - Incorporates local instant smart fallback if external network is offline.

2. **Vercel Serverless Function Support (`api/ask-ai.ts`)**:
   - Created a native Vercel Serverless Function handler at `/api/ask-ai.ts`.
   - Vercel automatically deploys files in `/api` as serverless functions, allowing backend API requests to succeed in serverless mode.

3. **Vercel Configuration (`vercel.json`)**:
   - Configured rewrites to ensure `/api/*` routes are handled by the serverless functions and all other paths route cleanly to `/index.html`.

4. **Environment Configuration (`.env.example`)**:
   - Documented `VITE_NVIDIA_API_KEY` and `NVIDIA_API_KEY`.
