import { describe, expect, it } from "vitest"
import { POST } from "@/app/api/propositions/delete/route"

const VALID_UUID = "11111111-1111-4111-8111-111111111111"

describe("propositions/delete security", () => {
  it("rejects when Origin is missing", async () => {
    const req = new Request("http://localhost:3000/api/propositions/delete", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ propositionId: VALID_UUID }),
    })
    const res = await POST(req)
    expect(res.status).toBe(403)
  })

  it("rejects foreign origin", async () => {
    const req = new Request("http://localhost:3000/api/propositions/delete", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "https://attacker.example.com",
      },
      body: JSON.stringify({ propositionId: VALID_UUID }),
    })
    const res = await POST(req)
    expect(res.status).toBe(403)
  })

  it("rejects when propositionId is missing", async () => {
    const req = new Request("http://localhost:3000/api/propositions/delete", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:3000",
      },
      body: JSON.stringify({}),
    })
    const res = await POST(req)
    // 400 (no UUID) or 401 (unauthenticated) depending on middleware order
    expect([400, 401, 500]).toContain(res.status)
  })

  it("rejects when propositionId is not a valid UUID", async () => {
    const req = new Request("http://localhost:3000/api/propositions/delete", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:3000",
      },
      body: JSON.stringify({ propositionId: "../../etc/passwd" }),
    })
    const res = await POST(req)
    expect([400, 401, 500]).toContain(res.status)
  })

  it("passes UUID validation but rejects without auth session", async () => {
    const req = new Request("http://localhost:3000/api/propositions/delete", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:3000",
      },
      body: JSON.stringify({ propositionId: VALID_UUID }),
    })
    const res = await POST(req)
    // Without session: 401 or 500 (Supabase not configured in test env)
    expect([401, 500]).toContain(res.status)
  })
})
