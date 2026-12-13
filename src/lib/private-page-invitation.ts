export type InvitationErrorKey =
  | "inviteExpired"
  | "inviteNotFound"
  | "inviteRateLimited"
  | "inviteRedeemError"

export function buildInvitationNextPath(locale: string, token: string): string {
  return `/${locale}/invite/page?token=${encodeURIComponent(token)}`
}

export function getInvitationErrorKey(status: number): InvitationErrorKey {
  if (status === 410) return "inviteExpired"
  if (status === 404) return "inviteNotFound"
  if (status === 429) return "inviteRateLimited"
  return "inviteRedeemError"
}
