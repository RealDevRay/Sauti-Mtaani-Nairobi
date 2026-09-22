import { describe, it, expect } from "vitest";
import { resolveStaffRole } from "../lib/staff";

describe("resolveStaffRole precedence", () => {
  it("profile row wins over the allowlist (deliberate demotion sticks)", () => {
    expect(resolveStaffRole("viewer", "admin")).toBe("viewer");
  });
  it("allowlist applies on first login with no profile row", () => {
    expect(resolveStaffRole(null, "editor")).toBe("editor");
  });
  it("absent from both means no access", () => {
    expect(resolveStaffRole(null, null)).toBeNull();
  });
});
