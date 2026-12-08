import { describe, expect, it } from "vitest";
import {
  isNationalRegistrationNext,
  nationalBallotPath,
  registrationScopeSuffix,
} from "@/lib/national-registration-flow";

describe("national registration flow", () => {
  it("detects women reps paths and national ballot slug", () => {
    expect(isNationalRegistrationNext("/women-representatives/results")).toBe(true);
    expect(isNationalRegistrationNext("/women-representatives/poll")).toBe(true);
    expect(isNationalRegistrationNext(nationalBallotPath())).toBe(true);
    expect(isNationalRegistrationNext("/polls/nairobi-woman-representative-2027-survey")).toBe(false);
  });

  it("appends scope=national when appropriate", () => {
    const ballot = nationalBallotPath();
    expect(registrationScopeSuffix(ballot)).toBe("&scope=national");
    expect(
      registrationScopeSuffix("/polls/x", { get: (k) => (k === "registerScope" ? "national" : null) })
    ).toBe("&scope=national");
    expect(registrationScopeSuffix("/polls/nairobi-woman-representative-2027-survey")).toBe("");
  });
});