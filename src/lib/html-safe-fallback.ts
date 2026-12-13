/**
 * Server-safe HTML stripping and escaping. No DOM/jsdom dependency.
 * Used as fallback when SanitizedHtml (DOMPurify) is loaded only on the client.
 */
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/\u00a0/g, "&nbsp;")
}

function stripTags(html: string): string {
  return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim()
}

/**
 * Returns safe HTML string for display (strip tags, then escape).
 * Only for fallback/SSR; use DOMPurify on client for rich content.
 */
export function getSafeHtmlFallback(html: string | null | undefined): string {
  if (html == null || html === "") return ""
  return escapeHtml(stripTags(html))
}
