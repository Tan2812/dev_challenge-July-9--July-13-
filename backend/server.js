import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { InferenceClient } from "@huggingface/inference";

dotenv.config();

const app = express();

app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:5173"
}));
app.use(express.json());

const client = new InferenceClient(process.env.HF_TOKEN);

// Try these in order. Provider is intentionally left unset so the SDK picks
// one that actually supports chat-completions for that model ("auto" mode).
// Hardcoding provider: "hf-inference" causes hard 400 errors on many chat
// models — that route often doesn't support /v1/chat/completions at all.
const MODEL_FALLBACKS = [
  { model: "Qwen/Qwen2.5-Coder-7B-Instruct" },
  { model: "meta-llama/Llama-3.1-8B-Instruct" },
  { model: "mistralai/Mistral-7B-Instruct-v0.3" },
];

function classifyError(err) {
  const status = err?.response?.status || err?.status || err?.httpStatus;
  const body = err?.response?.data || err?.body || err?.message || "";
  if (status === 429) return { code: "RATE_LIMITED", status, body };
  if (status === 402) return { code: "CREDITS_EXHAUSTED", status, body };
  if (status === 404) return { code: "MODEL_UNAVAILABLE", status, body };
  if (status === 400) return { code: "BAD_REQUEST", status, body };
  return { code: "UNKNOWN", status: status || 500, body };
}

// Tries each candidate model in turn. For rate limits, waits briefly and
// retries the SAME model once before moving on (a 429 is often transient).
// For anything else (bad request, model not found, out of credits), it moves
// straight to the next candidate since retrying the same model won't help.
async function chatWithFallback(messages, opts = {}) {
  let lastErr;
  for (const { model, provider } of MODEL_FALLBACKS) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return await client.chatCompletion({ model, provider, messages, ...opts });
      } catch (err) {
        lastErr = err;
        const { code, body } = classifyError(err);
        console.warn(`[AI] ${model} (provider: ${provider || "auto"}) failed (${code}), attempt ${attempt + 1}:`, body);
        if (code === "RATE_LIMITED" && attempt === 0) {
          await new Promise((r) => setTimeout(r, 1500));
          continue; // retry same model once
        }
        break; // move to next model candidate
      }
    }
  }
  throw lastErr;
}

app.get("/test", async (req, res) => {
  try {
    const result = await client.chatCompletion({
      model: "Qwen/Qwen2.5-Coder-7B-Instruct",
      messages: [
        {
          role: "user",
          content: "Say hello."
        }
      ]
    });

    res.json(result);

  } catch (err) {
    console.error(err);
    res.status(500).json(err);
  }
});

app.post("/api/ai", async (req, res) => {
  try {
    const { prompt, maxTokens } = req.body;

    if (!prompt) {
      return res.status(400).json({
        error: "Prompt is required"
      });
    }

    // A short reflection needs ~150 tokens; a 12-month roadmap's JSON can run
    // into the thousands. Let the caller ask for what it needs (clamped to a
    // sane ceiling) instead of a single fixed value that truncates long output.
    const tokenBudget = Math.max(256, Math.min(8000, Number(maxTokens) || 1500));

    const response = await chatWithFallback(
      [
        {
          role: "user",
          content: prompt
        }
      ],
      { max_tokens: tokenBudget, temperature: 0.7 }
    );

    const answer =
      response?.choices?.[0]?.message?.content || "";

    if (!answer) {
      return res.status(500).json({
        error: "No response returned from Hugging Face"
      });
    }

    res.json({
      answer
    });

  } catch (err) {
    console.error("HF Error (all fallback models exhausted):", err);

    const { code, status, body } = classifyError(err);
    const friendly = {
      RATE_LIMITED: "The AI is rate-limited right now. Wait a moment and try again.",
      CREDITS_EXHAUSTED: "Free AI usage credits are used up for now (resets monthly, or upgrade to HF PRO).",
      MODEL_UNAVAILABLE: "The AI model isn't available right now.",
      BAD_REQUEST: "The AI provider rejected this request.",
      UNKNOWN: "The AI request failed."
    }[code];

    res.status(status === 429 || status === 402 ? status : 500).json({
      error: friendly,
      code,
      detail: typeof body === "string" ? body : JSON.stringify(body)
    });
  }
});

app.listen(5000, () => {
  console.log("Backend running on port 5000");
});