import { describe, it, expect } from "vitest";
import { isActive } from "../components/TabNav";
import { nationalBallotPath } from "../lib/national-registration-flow";

describe("tab active-state matching", () => {
  it("matches exact paths", () => {
    expect(isActive("/admin/polls", "/admin/polls")).toBe(true);
  });
  it("marks nested routes active under their parent", () => {
    expect(isActive("/admin/polls", "/admin/polls/new")).toBe(true);
  });
  it("matches /admin exactly (index route)", () => {
    expect(isActive("/admin", "/admin")).toBe(true);
    expect(isActive("/admin", "/admin/polls")).toBe(false);
  });
  it("matches / exactly (index route)", () => {
    expect(isActive("/", "/")).toBe(true);
    expect(isActive("/", "/polls")).toBe(false);
  });
  it("does not prefix-match siblings", () => {
    expect(isActive("/admin/review", "/admin/reports")).toBe(false);
  });
  it("keeps the national ballot and its confirmation in Women Reps", () => {
    for (const path of [nationalBallotPath(), `${nationalBallotPath()}/thanks`]) {
      expect(isActive("/women-representatives", path)).toBe(true);
      expect(isActive("/polls", path)).toBe(false);
    }
    expect(isActive("/polls", "/polls/nairobi-woman-representative-2027-survey")).toBe(true);
  });
  it("isolates home route / from sub-routes", () => {
    expect(isActive("/", "/")).toBe(true);
    expect(isActive("/", "/polls")).toBe(false);
    expect(isActive("/", "/results")).toBe(false);
    expect(isActive("/", "/methodology")).toBe(false);
    expect(isActive("/", "/privacy")).toBe(false);
  });
});
