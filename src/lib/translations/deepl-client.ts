type TranslateParams = {
  text: string
  targetLang: "FR" | "EN"
  sourceLang?: "FR" | "EN"
  isHtml?: boolean
}

type TranslateResult = {
  translatedText: string
  detectedSourceLang: string
}

type DeepLTranslation = {
  detected_source_language: string
  text: string
}

type DeepLResponse = {
  translations: DeepLTranslation[]
}

const DEEPL_API_URL = "https://api-free.deepl.com/v2/translate"

/** Exponential back-off delays for 429 retries (ms). */
const RETRY_DELAYS_MS = [1_000, 3_000]

async function attemptTranslation(
  params: TranslateParams,
  apiKey: string
): Promise<Response> {
  const body = new URLSearchParams({
    text: params.text,
    target_lang: params.targetLang,
    ...(params.sourceLang ? { source_lang: params.sourceLang } : {}),
    ...(params.isHtml ? { tag_handling: "html" } : {}),
  })

  return fetch(DEEPL_API_URL, {
    method: "POST",
    headers: {
      Authorization: `DeepL-Auth-Key ${apiKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
  })
}

export async function translateText(
  params: TranslateParams
): Promise<TranslateResult> {
  const apiKey = process.env.DEEPL_API_KEY
  if (!apiKey) throw new Error("DEEPL_API_KEY is not configured.")

  let response: Response | null = null

  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
    response = await attemptTranslation(params, apiKey)

    if (response.status !== 429) break

    const delay = RETRY_DELAYS_MS[attempt]
    if (delay === undefined) break // exhausted retries

    // Honour Retry-After header when present
    const retryAfter = response.headers.get("Retry-After")
    const waitMs = retryAfter ? Math.min(Number(retryAfter) * 1_000, 10_000) : delay
    console.warn(`[deepl-client] 429 on attempt ${attempt + 1}, retrying in ${waitMs}ms`)
    await new Promise((resolve) => setTimeout(resolve, waitMs))
  }

  if (!response) throw new Error("DeepL request never attempted.")

  if (response.status === 429) {
    throw new Error("DeepL rate limit exceeded after retries. Please try again later.")
  }
  if (response.status === 456) {
    throw new Error("DeepL translation quota exceeded.")
  }
  if (!response.ok) {
    throw new Error(`DeepL translation error: ${response.status}`)
  }

  const data = (await response.json()) as DeepLResponse
  const first = data.translations[0]
  if (!first) throw new Error("DeepL returned empty translations.")

  return {
    translatedText: first.text,
    detectedSourceLang: first.detected_source_language.toLowerCase(),
  }
}
