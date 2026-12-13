import { describe, expect, it } from "vitest";
import { googleMetaToCopy } from "./profile";

const google = { provider: "google", identity_data: { full_name: "Asha Rao", avatar_url: "https://lh3.googleusercontent.com/a/x" } };

describe("googleMetaToCopy", () => {
  it("copies Google's name and photo onto a guest who just linked Google", () => {
    expect(googleMetaToCopy({ identities: [google], user_metadata: {} })).toEqual({
      full_name: "Asha Rao",
      avatar_url: "https://lh3.googleusercontent.com/a/x",
    });
  });

  it("leaves a Google sign-up alone, it already has them", () => {
    expect(googleMetaToCopy({ identities: [google], user_metadata: { full_name: "Asha Rao" } })).toBeNull();
  });

  it("does nothing for a guest without Google", () => {
    expect(googleMetaToCopy({ identities: [], user_metadata: {} })).toBeNull();
  });
});
