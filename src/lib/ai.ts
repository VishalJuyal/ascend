import { z } from "zod";

// Fast and cheap first; OpenRouter falls back to the next model if the first one fails.
const MODELS = ["deepseek/deepseek-v4.1-flash", "anthropic/claude-haiku-5.5"];

// One structured-JSON call. The schema is both the response format and the validator.
// A provider can answer 200 with empty or cut-off JSON, which OpenRouter's fallback doesn't catch,
// so an unusable answer is asked once more, of the fallback model only.
export async function askJson<T>(prompt: string, schema: z.ZodType<T>, name: string): Promise<T> {
  const jsonSchema = z.toJSONSchema(schema) as Record<string, unknown>;
  delete jsonSchema.$schema; // some providers reject the meta key
  const once = async (models: string[]) => {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
        "X-Title": "Ascend",
      },
      body: JSON.stringify({
        models,
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_schema", json_schema: { name, strict: true, schema: jsonSchema } },
        provider: { require_parameters: true },
        reasoning: { enabled: false },
        max_tokens: 6000,
        temperature: 0.8,
      }),
      signal: AbortSignal.timeout(40_000),
    });
    if (!res.ok) throw new Error(`AI request failed (${res.status}): ${(await res.text()).slice(0, 200)}`);
    const data = await res.json();
    const content = data.choices?.[0]?.message?.content;
    if (typeof content !== "string") throw new Error("AI returned no content");
    return schema.parse(JSON.parse(content));
  };
  try {
    return await once(MODELS);
  } catch (e) {
    console.error(`AI answer for ${name} unusable, asking the fallback model`, e);
    return once(MODELS.slice(1));
  }
}
