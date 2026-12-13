import { describe, expect, it } from "vitest"
import { POST } from "@/app/api/votes/toggle/route"

const VALID_UUID = "11111111-1111-4111-8111-111111111111"

describe("votes/toggle security", () => {
  it("rejects when Origin is missing", async () => {
    const req = new Request("http://localhost:3000/api/votes/toggle", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ propositionId: VALID_UUID }),
    })
    const res = await POST(req)
    expect(res.status).toBe(403)
  })

  it("rejects when Origin is a foreign host", async () => {
    const req = new Request("http://localhost:3000/api/votes/toggle", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "https://evil.example.com",
      },
      body: JSON.stringify({ propositionId: VALID_UUID }),
    })
    const res = await POST(req)
    expect(res.status).toBe(403)
  })

  it("rejects when body is missing propositionId", async () => {
    const req = new Request("http://localhost:3000/api/votes/toggle", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:3000",
      },
      body: JSON.stringify({}),
    })
    const res = await POST(req)
    // 401 (Supabase not configured / unauthenticated) or 400 (validation)
    expect([400, 401, 500]).toContain(res.status)
  })

  it("rejects when propositionId is not a valid UUID", async () => {
    const req = new Request("http://localhost:3000/api/votes/toggle", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:3000",
      },
      body: JSON.stringify({ propositionId: "not-a-uuid" }),
    })
    const res = await POST(req)
    expect([400, 401, 500]).toContain(res.status)
  })

  it("rejects malformed JSON body", async () => {
    const req = new Request("http://localhost:3000/api/votes/toggle", {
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
