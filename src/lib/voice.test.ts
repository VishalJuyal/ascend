import { describe, expect, it } from "vitest";
import { coachVoice } from "./voice";

const v = (name: string, lang = "en-US") => ({ name, lang });

describe("coachVoice", () => {
  it("never picks a novelty voice, even when it comes first", () => {
    expect(coachVoice([v("Albert"), v("Bad News"), v("Bubbles"), v("Samantha")])?.name).toBe("Samantha");
    expect(coachVoice([v("Albert"), v("Fred"), v("Grandpa"), v("Zarvox")])).toBeUndefined();
  });
  it("prefers natural voices, then the known good ones, then American English", () => {
    expect(coachVoice([v("Daniel", "en-GB"), v("Microsoft Guy Online (Natural) - English (United States)")])?.name).toMatch(/Natural/);
    expect(coachVoice([v("Albert"), v("Google UK English Male", "en-GB")])?.name).toBe("Google UK English Male");
    expect(coachVoice([v("English India", "en-IN"), v("English United States", "en_US")])?.name).toBe("English United States");
    expect(coachVoice([v("Thomas", "fr-FR"), v("Hindi", "hi-IN")])).toBeUndefined();
  });
});
