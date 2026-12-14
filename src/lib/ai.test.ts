import { afterEach, expect, it, vi } from "vitest";
import { z } from "zod";
import { askChat, askJson } from "./ai";

afterEach(() => vi.unstubAllGlobals());

const reply = (content: string) => Response.json({ choices: [{ message: { content } }] });

it("asks the fallback model when the first answer is empty or cut off", async () => {
  const fetch = vi.fn().mockResolvedValueOnce(reply('{"n":')).mockResolvedValueOnce(reply('{"n":1}'));
  vi.stubGlobal("fetch", fetch);
  vi.spyOn(console, "error").mockImplementation(() => {});
  expect(await askJson("q", z.object({ n: z.number() }), "t")).toEqual({ n: 1 });
  expect(fetch.mock.calls.map(([, init]) => JSON.parse(init.body).models)).toEqual([
    ["deepseek/deepseek-v4.1-flash", "anthropic/claude-haiku-5.5"],
    ["anthropic/claude-haiku-5.5"],
  ]);
});

it("asks the fallback model when a chat answer comes back empty", async () => {
  const fetch = vi.fn().mockResolvedValueOnce(reply("  ")).mockResolvedValueOnce(reply("Hi Asha!"));
  vi.stubGlobal("fetch", fetch);
  vi.spyOn(console, "error").mockImplementation(() => {});
  expect(await askChat([{ role: "user", content: "Hi" }])).toBe("Hi Asha!");
  expect(fetch.mock.calls.map(([, init]) => JSON.parse(init.body).models)).toEqual([
    ["deepseek/deepseek-v4.1-flash", "anthropic/claude-haiku-5.5"],
    ["anthropic/claude-haiku-5.5"],
  ]);
});
