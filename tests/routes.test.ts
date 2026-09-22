import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("next/headers", () => ({
  cookies: vi.fn(),
  headers: vi.fn(() => new Headers()),
}));

const serverUser = { value: null as { id: string } | null };
vi.mock("@/lib/supabase-server", () => ({
  createSupabaseServerClient: vi.fn(() => ({
    auth: { getUser: async () => ({ data: { user: serverUser.value } }) },
  })),
  createSupabaseServiceClient: vi.fn(async () => {
    throw new Error("no db in route tests");
  }),
}));

vi.mock("@/lib/staff", async (importOriginal) => {
  const orig = (await importOriginal()) as Record<string, unknown>;
  const getStaffRole = vi.fn(async (_userId: string) => null);
  return {
    ...orig,
    getStaffRole,
    // Routes resolve via getStaffRoleForUser (profile, then allowlist fallback);
    // in route tests the profile mock is the role source.
    getStaffRoleForUser: vi.fn(async (userId: string) => getStaffRole(userId)),
    writeAudit: vi.fn(async () => undefined),
  };
});

import { cookies } from "next/headers";
import { getStaffRole } from "@/lib/staff";
import { requireStaffRole, roleAtLeast } from "@/lib/staff";
import { POST as consentPOST } from "@/app/api/consent/route";
import { POST as registerPOST } from "@/app/api/register/route";
import { GET as resultsGET } from "@/app/api/results/[id]/route";
import { POST as themesPOST } from "@/app/api/admin/themes/route";
import { POST as assistPOST } from "@/app/api/assist/ask/route";
import { POST as submissionsPOST } from "@/app/api/submissions/route";

function req(body: unknown): Request {
  return new Request("http://localhost/x", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  serverUser.value = null;
  vi.mocked(cookies).mockReturnValue({
    get: () => undefined,
    set: () => undefined,
  } as unknown as ReturnType<typeof cookies>);
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
});

describe("requireStaffRole helper", () => {
  it("returns 501 when the backend is not configured", async () => {
    expect(await requireStaffRole("viewer", async () => "u1")).toEqual({
      ok: false,
      status: 501,
      message: "Backend not configured.",
    });
  });
  it("returns 401 when signed out, 403 below the needed role, ok at the boundary", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    expect(await requireStaffRole("viewer", async () => null)).toMatchObject({ ok: false, status: 401 });
    expect(await requireStaffRole("editor", async () => "u1", async () => "viewer")).toMatchObject({
      ok: false,
      status: 403,
    });
    expect(await requireStaffRole("editor", async () => "u1", async () => "editor")).toEqual({
      ok: true,
      userId: "u1",
    });
    expect(roleAtLeast("viewer", "viewer")).toBe(true);
    expect(roleAtLeast("viewer", "editor")).toBe(false);
  });
});

describe("POST /api/consent (server-owned identifier)", () => {
  it("rejects invalid consent bodies", async () => {
    expect((await consentPOST(req({}))).status).toBe(400);
    expect((await consentPOST(req({ consentVersion: "v1", agreed: false }))).status).toBe(400);
  });
  it("mints server-side and returns nothing identifying", async () => {
    const res = await consentPOST(req({ consentVersion: "v1", agreed: true }));
    expect(res.status).toBe(200);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body).toEqual({ ok: true });
    expect("voterUuid" in body).toBe(false);
  });
});

describe("POST /api/register (cookie-authoritative)", () => {
  const ward = { wardSlug: "kangemi", ageBand: "18–24", gender: "Female" };
  it("rejects malformed bodies and unknown wards", async () => {
    expect((await registerPOST(req({}))).status).toBe(400);
    expect((await registerPOST(req({ ...ward, wardSlug: "nope" }))).status).toBe(400);
  });
  it("400s when the body identifier disagrees with the cookie", async () => {
    vi.mocked(cookies).mockReturnValue({
      get: () => ({ value: "aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa" }),
      set: () => undefined,
    } as unknown as ReturnType<typeof cookies>);
    const res = await registerPOST(
      req({ ...ward, voterUuid: "bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb" })
    );
    expect(res.status).toBe(400);
  });
  it("400s with neither cookie nor legacy identifier", async () => {
    const res = await registerPOST(req(ward));
    expect(res.status).toBe(400);
  });
});

describe("GET /api/results/[id]", () => {
  it("400s on a non-UUID id instead of a Supabase-shaped error", async () => {
    const res = await resultsGET(new Request("http://localhost/x"), { params: { id: "not-a-uuid" } });
    expect(res.status).toBe(400);
  });
});

describe("POST /api/admin/themes (role boundary + validation)", () => {
  const body = { responseId: "aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa", themeIds: [] };
  it("401 when signed out", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    expect((await themesPOST(req(body))).status).toBe(401);
  });
  it("403 for viewer (needs editor)", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    serverUser.value = { id: "u1" };
    vi.mocked(getStaffRole).mockResolvedValue("viewer");
    expect((await themesPOST(req(body))).status).toBe(403);
  });
  it("400 on invalid body as editor (before any DB write)", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    serverUser.value = { id: "u1" };
    vi.mocked(getStaffRole).mockResolvedValue("editor");
    expect((await themesPOST(req({ nope: 1 }))).status).toBe(400);
  });
});

describe("POST /api/assist/ask + /api/submissions (validation layer)", () => {
  it("assist rejects an empty question without touching the DB", async () => {
    expect((await assistPOST(req({ question: "", lang: "en" }))).status).toBe(400);
    expect((await assistPOST(req({}))).status).toBe(400);
  });
  it("submissions rejects a malformed browser signal", async () => {
    expect((await submissionsPOST(req({ pollId: "x" }))).status).toBe(400);
  });
});
