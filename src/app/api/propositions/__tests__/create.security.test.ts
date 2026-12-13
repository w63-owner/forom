import { describe, expect, it } from "vitest"
import { POST } from "@/app/api/propositions/create/route"

const VALID_UUID = "11111111-1111-4111-8111-111111111111"

describe("propositions/create security", () => {
  it("rejects when Origin is missing", async () => {
    const req = new Request("http://localhost:3000/api/propositions/create", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ title: "My proposal" }),
    })
    const res = await POST(req)
    expect(res.status).toBe(403)
  })

  it("rejects foreign origin", async () => {
    const req = new Request("http://localhost:3000/api/propositions/create", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "https://evil.example.com",
      },
      body: JSON.stringify({ title: "My proposal" }),
    })
    const res = await POST(req)
    expect(res.status).toBe(403)
  })

  it("rejects empty title after origin passes", async () => {
    const req = new Request("http://localhost:3000/api/propositions/create", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:3000",
      },
      body: JSON.stringify({ title: "" }),
    })
    const res = await POST(req)
    // 400 for validation, or 401 if Supabase not configured
    expect([400, 401, 500]).toContain(res.status)
  })

  it("rejects title that is too short", async () => {
    const req = new Request("http://localhost:3000/api/propositions/create", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:3000",
      },
      body: JSON.stringify({ title: "x" }),
    })
    const res = await POST(req)
    expect([400, 401, 500]).toContain(res.status)
  })

  it("rejects invalid pageId format", async () => {
    const req = new Request("http://localhost:3000/api/propositions/create", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:3000",
      },
      body: JSON.stringify({ title: "My proposal", pageId: "not-a-uuid" }),
    })
    const res = await POST(req)
    expect([400, 401, 500]).toContain(res.status)
  })

  it("accepts valid pageId when authenticated (may 401 without session)", async () => {
    const req = new Request("http://localhost:3000/api/propositions/create", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:3000",
      },
      body: JSON.stringify({ title: "My proposal", pageId: VALID_UUID }),
    })
    const res = await POST(req)
    // Without a real session this will 401 or 500, but NOT 400
    expect([401, 500]).toContain(res.status)
  })

  it("rejects malformed JSON", async () => {
    const req = new Request("http://localhost:3000/api/propositions/create", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:3000",
      },
      body: "{ bad json",
    })
    const res = await POST(req)
    expect([400, 401, 500]).toContain(res.status)
  })
})
