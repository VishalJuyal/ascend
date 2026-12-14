import { z } from "zod";

// Fast and cheap first; OpenRouter falls back to the next model if the first one fails.
const MODELS = ["deepseek/deepseek-v4.1-flash", "anthropic/claude-haiku-5.5"];

async function complete(body: Record<string, unknown>, timeoutMs: number) {
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
      "X-Title": "Ascend",
    },
    body: JSON.stringify({ reasoning: { enabled: false }, ...body }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`AI request failed (${res.status}): ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  const content = data.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) throw new Error("AI returned no content");
  return content;
}

// A provider can answer 200 with an empty or cut-off answer, which OpenRouter's fallback doesn't catch,
// so an unusable answer is asked once more, of the fallback model only.
async function withFallback<T>(name: string, once: (models: string[]) => Promise<T>) {
  try {
    return await once(MODELS);
  } catch (e) {
    console.error(`AI answer for ${name} unusable, asking the fallback model`, e);
    return once(MODELS.slice(1));
  }
}

// One structured-JSON call. The schema is both the response format and the validator.
export async function askJson<T>(prompt: string, schema: z.ZodType<T>, name: string): Promise<T> {
  const jsonSchema = z.toJSONSchema(schema) as Record<string, unknown>;
  delete jsonSchema.$schema; // some providers reject the meta key
  return withFallback(name, async (models) => {
    const content = await complete({
      models,
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_schema", json_schema: { name, strict: true, schema: jsonSchema } },
      provider: { require_parameters: true },
      max_tokens: 6000,
      temperature: 0.8,
    }, 40_000);
    return schema.parse(JSON.parse(content));
  });
}

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

// A chat reply in plain text. Someone is waiting on it, so it gets less time than a plan. Replies are meant to be a
// few sentences; the token cap only stops a runaway one (a full day's plan still fits).
export const askChat = (messages: ChatMessage[]) =>
  withFallback("chat", (models) => complete({ models, messages, max_tokens: 500, temperature: 0.7 }, 25_000));
