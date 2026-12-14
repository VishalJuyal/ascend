import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { z } from "zod";
import { askChat, askJson } from "./ai";

beforeEach(() => {
  vi.stubEnv("GROQ_API_KEY", "g");
  vi.stubEnv("GEMINI_API_KEY", "m");
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const reply = (content: string) => Response.json({ choices: [{ message: { content } }] });
const sent = (fetch: ReturnType<typeof vi.fn>) => fetch.mock.calls.map(([url, init]) => ({ host: new URL(url).host, ...JSON.parse(init.body) }));

it("passes a cut-off answer or a used-up free limit to the next model, Groq first, skipping services without a key", async () => {
  const fetch = vi.fn()
    .mockResolvedValueOnce(reply('{"n":'))
    .mockResolvedValueOnce(new Response("rate limited", { status: 429 }))
    .mockResolvedValueOnce(reply('{"n":1}'));
  vi.stubGlobal("fetch", fetch);
  expect(await askJson("q", z.object({ n: z.number() }), "t", { maxTokens: 800 })).toEqual({ n: 1 });
  expect(sent(fetch).map((b) => b.model)).toEqual(["openai/gpt-oss-120b", "qwen/qwen3.8-27b", "openai/gpt-oss-20b"]);
  expect(sent(fetch)[0].response_format.json_schema.name).toBe("t");
});

it("sends a long answer, like a meal plan's dishes, past Groq's small free limits", async () => {
  const fetch = vi.fn().mockResolvedValueOnce(reply('{"n":4}'));
  vi.stubGlobal("fetch", fetch);
  expect(await askJson("q", z.object({ n: z.number() }), "meals")).toEqual({ n: 4 });
  expect(sent(fetch).map((b) => b.model)).toEqual(["gemini-3.5-flash-lite"]);
});

it("asks Gemini first for a picture, then only models that read images", async () => {
  const no = () => new Response("", { status: 400 });
  const fetch = vi.fn().mockResolvedValueOnce(no()).mockResolvedValueOnce(no()).mockResolvedValueOnce(no()).mockResolvedValueOnce(no()).mockResolvedValueOnce(reply('{"n":2}'));
  vi.stubGlobal("fetch", fetch);
  expect(await askJson("q", z.object({ n: z.number() }), "t", { images: ["data:image/jpeg;base64,AA=="], maxTokens: 1000 })).toEqual({ n: 2 });
  expect(sent(fetch).map((b) => [b.host, b.model])).toEqual([
    ["generativelanguage.googleapis.com", "gemini-3.5-flash-lite"],
    ["generativelanguage.googleapis.com", "gemini-3.6-flash"],
    ["generativelanguage.googleapis.com", "gemini-3.1-flash-lite"],
    ["generativelanguage.googleapis.com", "gemini-3.8-flash"],
    ["api.groq.com", "qwen/qwen3.8-27b"],
  ]);
});

it("skips a service that takes fewer images than the request has", async () => {
  const fetch = vi.fn().mockResolvedValueOnce(reply('{"n":3}'));
  vi.stubGlobal("fetch", fetch);
  const frames = Array.from({ length: 8 }, () => "data:image/jpeg;base64,AA==");
  expect(await askJson("q", z.object({ n: z.number() }), "t", { images: frames, maxTokens: 1000 })).toEqual({ n: 3 });
  expect(sent(fetch).map((b) => b.model)).toEqual(["gemini-3.5-flash-lite"]);
});

it("never sends the member's name to Gemini, whose free plan may train on it", async () => {
  vi.stubEnv("GROQ_API_KEY", "");
  const fetch = vi.fn().mockResolvedValueOnce(reply("Hi there!"));
  vi.stubGlobal("fetch", fetch);
  const named = [{ role: "system" as const, content: "Name: Asha" }, { role: "user" as const, content: "Hi" }];
  const anon = [{ role: "system" as const, content: "Name: not given" }, { role: "user" as const, content: "Hi" }];
  expect(await askChat(named, anon)).toBe("Hi there!");
  expect(sent(fetch)[0].host).toBe("generativelanguage.googleapis.com");
  expect(JSON.stringify(sent(fetch)[0].messages)).not.toContain("Asha");
});

it("says why when no model could answer", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(reply("  ")));
  await expect(askChat([{ role: "user", content: "Hi" }])).rejects.toThrow(/No AI could answer chat\. Groq openai\/gpt-oss-120b: no content/);
});
