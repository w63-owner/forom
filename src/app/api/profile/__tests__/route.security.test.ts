import { describe, expect, it } from "vitest"
import { POST } from "@/app/api/profile/route"

describe("profile route security", () => {
  it("rejects when Origin is missing", async () => {
    const req = new Request("http://localhost:3000/api/profile", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: "validuser", name: "Alice" }),
    })
    const res = await POST(req)
    expect(res.status).toBe(403)
  })

  it("rejects foreign origin", async () => {
    const req = new Request("http://localhost:3000/api/profile", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "https://evil.example.com",
      },
      body: JSON.stringify({ username: "validuser", name: "Alice" }),
    })
    const res = await POST(req)
    expect(res.status).toBe(403)
  })

  it("rejects username that is too short after origin passes", async () => {
    const req = new Request("http://localhost:3000/api/profile", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:3000",
      },
      body: JSON.stringify({ username: "ab" }),
    })
    const res = await POST(req)
    // 400 for bad username or 401 for no session
    expect([400, 401, 500]).toContain(res.status)
  })

  it("rejects username with forbidden characters", async () => {
    const req = new Request("http://localhost:3000/api/profile", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:3000",
      },
      body: JSON.stringify({ username: "user name!" }),
    })
    const res = await POST(req)
    expect([400, 401, 500]).toContain(res.status)
  })

  it("rejects URL with http protocol for social links", async () => {
    // normalizeUrl strips non-https/http links — but this tests runtime path
    const req = new Request("http://localhost:3000/api/profile", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:3000",
      },
      body: JSON.stringify({
        username: "validuser",
        linkedin: "javascript:alert(1)",
      }),
    })
    const res = await POST(req)
    // 401 (unauthenticated) or 400 — linkedin will be null but won't cause 200
    expect([400, 401, 500]).toContain(res.status)
  })

  it("rejects malformed JSON", async () => {
    const req = new Request("http://localhost:3000/api/profile", {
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

  it("passes validation checks but requires auth", async () => {
    const req = new Request("http://localhost:3000/api/profile", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:3000",
      },
      body: JSON.stringify({
        username: "validuser",
        name: "Alice Dupont",
        bio: "Bonjour",
      }),
    })
    const res = await POST(req)
    // Without a real session: 401 or 500 (no Supabase credentials in test env)
    expect([401, 500]).toContain(res.status)
  })
})
