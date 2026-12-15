import { z } from "zod";

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

// Free AI only, as in GlimTalk: Groq (keeps nothing it's sent), then Gemini's free plan (it may use what it's sent to
// improve its models, so it never gets the member's name). Neither has a card on file, so at a limit they stop with an
// error instead of charging. A service without its key in the env is skipped. Every model has its own free limits, so a model at its limit (429), one that
// rejects the request (400) or one with an unusable answer passes to the next. Models come and go: update the lists
// here (checked Dec 2026).
type Service = {
  name: string;
  url: string;
  key: string | undefined;
  trains: boolean;
  text: string[];
  vision: string[]; // models that read images
  maxImages?: number; // a request with more images skips this service
  maxTokens?: number; // a request that may answer longer skips this service
  extra: (model: string) => Record<string, unknown>;
};
const services = (): Service[] =>
  [
    {
      name: "Groq",
      url: "https://api.groq.com/openai/v1/chat/completions",
      key: process.env.GROQ_API_KEY,
      trains: false,
      // Free plan, per model: about 100 requests a day and 8,000 tokens a minute, shared with GlimTalk's key. Enough
      // for chat and a menu photo, not a meal plan's 4 long answers at once (Qwen allows 1,000 output tokens a minute).
      text: ["openai/gpt-oss-120b", "qwen/qwen3.8-27b", "openai/gpt-oss-20b"],
      maxTokens: 1000,
      vision: ["qwen/qwen3.8-27b"],
      maxImages: 3, // a menu photo, not the form check's 8 frames
      // Thinking makes answers slow; these answer well with little or none.
      extra: (m: string) => (m.startsWith("openai/gpt-oss") ? { reasoning_effort: "low", include_reasoning: false } : { reasoning_effort: "none" }),
    },
    {
      name: "Gemini",
      url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
      key: process.env.GEMINI_API_KEY,
      trains: true,
      // Each model has its own free limit, so one that's busy (429/503) passes to the next. Lite first: a plan's meals in
      // about 5 s; 3.6 Flash ~9 s, 3.1 Lite ~14 s; 3.8 Flash last, it took 10 to 90 s (Dec 2026). All read pictures.
      text: ["gemini-3.5-flash-lite", "gemini-3.6-flash", "gemini-3.1-flash-lite", "gemini-3.8-flash"],
      vision: ["gemini-3.5-flash-lite", "gemini-3.6-flash", "gemini-3.1-flash-lite", "gemini-3.8-flash"],
      extra: () => ({ reasoning_effort: "low" }),
    },
  ].filter((s) => s.key);

type Ask<T> = {
  name: string;
  messages: unknown[];
  anon?: unknown[]; // the same messages without the member's name, for services that may train on them
  images: number;
  body: Record<string, unknown>;
  timeoutMs: number;
  read: (content: string) => T; // throws on an unusable answer, which passes to the next model
};

async function ask<T>({ name, messages, anon = messages, images, body, timeoutMs, read }: Ask<T>): Promise<T> {
  const failed: string[] = [];
  // Pictures go to Gemini first: Groq's free Qwen reads 3 at most, about one a minute, and picks less reliably. Menu
  // photos and form-check frames carry no name.
  const order = images ? ["Gemini", "Groq"] : ["Groq", "Gemini"];
  for (const s of services().sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name))) {
    if (images > (s.maxImages ?? Infinity) || Number(body.max_tokens) > (s.maxTokens ?? Infinity)) continue;
    for (const model of images ? s.vision : s.text) {
      try {
        const res = await fetch(s.url, {
          method: "POST",
          headers: { Authorization: `Bearer ${s.key}`, "Content-Type": "application/json" },
          body: JSON.stringify({ ...body, ...s.extra(model), model, messages: s.trains ? anon : messages }),
          signal: AbortSignal.timeout(timeoutMs),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 160)}`);
        const content = (await res.json()).choices?.[0]?.message?.content;
        if (typeof content !== "string" || !content.trim()) throw new Error("no content");
        return read(content);
      } catch (e) {
        const why = `${s.name} ${model}: ${e instanceof Error ? e.message : e}`;
        console.warn(`AI answer for ${name} unusable, trying the next model.`, why);
        failed.push(why);
      }
    }
  }
  throw new Error(`No AI could answer ${name}. ${failed.join(" | ") || "No AI keys are set."}`);
}

// One structured-JSON call. The schema is both the response format and the validator. images: data URLs the model
// looks at with the prompt; only models that read images are asked. maxTokens: free plans count it against their
// tokens-a-minute limit up front, so short answers ask for less. timeoutMs: per model; someone waiting on a short answer
// gets less, so a model that hangs passes to the next sooner.
export async function askJson<T>(prompt: string, schema: z.ZodType<T>, name: string, { images = [] as string[], temperature = 0.8, maxTokens = 6000, timeoutMs = 40_000 } = {}): Promise<T> {
  const jsonSchema = z.toJSONSchema(schema) as Record<string, unknown>;
  delete jsonSchema.$schema; // some providers reject the meta key
  const content = images.length ? [{ type: "text", text: prompt }, ...images.map((url) => ({ type: "image_url", image_url: { url } }))] : prompt;
  return ask({
    name,
    messages: [{ role: "user", content }],
    images: images.length,
    body: { response_format: { type: "json_schema", json_schema: { name, strict: true, schema: jsonSchema } }, max_tokens: maxTokens, temperature },
    timeoutMs,
    read: (s) => schema.parse(JSON.parse(s)),
  });
}

// A chat reply in plain text. Someone is waiting on it, so it gets less time than a plan. Replies are meant to be a
// few sentences; the token cap only stops a runaway one (a full day's plan still fits).
export const askChat = (messages: ChatMessage[], anon?: ChatMessage[]) =>
  ask({ name: "chat", messages, anon, images: 0, body: { max_tokens: 500, temperature: 0.7 }, timeoutMs: 25_000, read: (s) => s });
