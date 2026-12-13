"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import debounce from "lodash/debounce"
import { useLocale, useTranslations } from "next-intl"
import { getSupabaseClient } from "@/utils/supabase/client"

export type PageResult = {
  id: string
  name: string
  slug: string
}

type UsePageSearchOptions = {
  initialPageId?: string
  initialPageName?: string
  enabled: boolean
}

export function usePageSearch({
  initialPageId = "",
  initialPageName = "",
  enabled,
}: UsePageSearchOptions) {
  const t = useTranslations("PageSearch")
  const locale = useLocale()
  const [query, setQuery] = useState(initialPageName)
  const [results, setResults] = useState<PageResult[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedPage, setSelectedPage] = useState<PageResult | null>(null)
  const [initialLoaded, setInitialLoaded] = useState(!initialPageId.trim())
  const [touched, setTouched] = useState(false)
  const isAbortLikeError = (err: unknown) =>
    Boolean(
      err &&
        typeof err === "object" &&
        "name" in err &&
        (err as { name?: unknown }).name === "AbortError"
    ) ||
    (err instanceof Error &&
      (err.message.toLowerCase().includes("signal is aborted") ||
        err.message.toLowerCase().includes("aborted without reason")))

  const activeControllerRef = useRef<AbortController | null>(null)

  const debouncedSearch = useMemo(
    () =>
      debounce(async (value: string) => {
        activeControllerRef.current?.abort()
        const controller = new AbortController()
        activeControllerRef.current = controller
        setLoading(true)
        setError(null)
        const timeout = setTimeout(() => controller.abort("timeout"), 5000)
        try {
          const response = await fetch(
            `/api/pages/search?q=${encodeURIComponent(
              value.trim()
            )}&locale=${locale}`,
            { signal: controller.signal }
          )
          const payload = (await response.json()) as {
            data?: PageResult[]
            error?: string
          }

          if (!response.ok || payload.error) {
            setError(payload.error ?? t("fetchError"))
            setResults([])
          } else {
            setResults(payload.data ?? [])
          }
        } catch (err) {
          if (isAbortLikeError(err)) {
            setError(null)
            setResults([])
          } else {
            setError(t("fetchError"))
            setResults([])
          }
        } finally {
          clearTimeout(timeout)
          setLoading(false)
        }
      }, 300),
    [locale, t]
  )

  useEffect(() => {
    if (!initialPageId.trim() || initialLoaded) return
    const loadInitialPage = async () => {
      try {
        const supabase = getSupabaseClient()
        if (!supabase) {
          setQuery(initialPageName || initialPageId)
          if (initialPageId.trim()) {
            setSelectedPage({
              id: initialPageId.trim(),
              name: initialPageName || initialPageId,
              slug: "",
            })
          }
          setInitialLoaded(true)
          return
        }
        const { data } = await supabase
          .from("pages")
          .select("id, name, slug")
          .eq("id", initialPageId.trim())
          .maybeSingle()
        if (data) {
          setSelectedPage({ ...data, slug: data.slug ?? "" })
          setQuery(data.name)
        } else {
          setQuery(initialPageName || initialPageId)
          if (initialPageId.trim()) {
            setSelectedPage({
              id: initialPageId.trim(),
              name: initialPageName || initialPageId,
              slug: "",
            })
          }
        }
      } catch (error) {
        if (!isAbortLikeError(error)) {
          setQuery(initialPageName || initialPageId)
        }
      } finally {
        setInitialLoaded(true)
      }
    }
    void loadInitialPage()
  }, [initialPageId, initialPageName, initialLoaded])

  useEffect(() => {
    if (!enabled) return
    if (!touched) return
    if (!query.trim()) {
      debouncedSearch.cancel()
      setResults([])
      setError(null)
      setLoading(false)
      return
    }
    debouncedSearch(query)
    return () => debouncedSearch.cancel()
  }, [debouncedSearch, enabled, query, touched])

  useEffect(() => {
    if (enabled) return
    debouncedSearch.cancel()
    activeControllerRef.current?.abort()
    setResults([])
    setError(null)
    setLoading(false)
  }, [debouncedSearch, enabled])

  useEffect(() => {
    return () => {
      activeControllerRef.current?.abort()
    }
  }, [])

  const onQueryChange = (
    value: string,
    options?: { keepSelection?: boolean; touched?: boolean }
  ) => {
    setQuery(value)
    if (!options?.keepSelection) {
      setSelectedPage(null)
    }
    setTouched(options?.touched ?? true)
  }

  const clearResults = useCallback(() => {
    setResults([])
  }, [])

  return {
    query,
    setQuery: onQueryChange,
    results,
    loading,
    error,
    selectedPage,
    setSelectedPage,
    touched,
    setTouched,
    clearResults,
  }
}