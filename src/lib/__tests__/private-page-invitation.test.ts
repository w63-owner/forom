import { describe, expect, it } from "vitest"
import {
  buildInvitationNextPath,
  getInvitationErrorKey,
} from "@/lib/private-page-invitation"

describe("private page invitation flow", () => {
  it("builds a locale-aware return path without losing token characters", () => {
    expect(buildInvitationNextPath("fr", "token+/=?&value")).toBe(
      "/fr/invite/page?token=token%2B%2F%3D%3F%26value"
    )
  })

  it("maps redeem responses to actionable localized errors", () => {
    expect(getInvitationErrorKey(404)).toBe("inviteNotFound")
    expect(getInvitationErrorKey(410)).toBe("inviteExpired")
    expect(getInvitationErrorKey(429)).toBe("inviteRateLimited")
    expect(getInvitationErrorKey(500)).toBe("inviteRedeemError")
  })
})
