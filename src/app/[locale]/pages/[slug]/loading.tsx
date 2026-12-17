import { getTranslations } from "next-intl/server"

export default async function PageDashboardLoading() {
  const t = await getTranslations("Common")

  return (
    <div
      className="min-h-screen bg-muted/40 px-6 py-16"
      aria-busy="true"
      aria-label={t("loading")}
    >
      <div className="mx-auto w-full max-w-4xl animate-pulse space-y-6">
        <div className="h-5 w-24 rounded bg-muted" />
        <div className="space-y-5 rounded-xl border bg-card p-6">
          <div className="h-8 w-2/5 rounded bg-muted" />
          <div className="h-5 w-24 rounded-full bg-muted" />
          <div className="h-4 w-full rounded bg-muted" />
          <div className="h-4 w-3/4 rounded bg-muted" />
        </div>
        <div className="space-y-3 rounded-xl border bg-card p-4">
          <div className="h-9 w-full rounded bg-muted" />
          {Array.from({ length: 5 }, (_, index) => (
            <div
              key={index}
              className="h-14 w-full rounded bg-muted"
            />
          ))}
        </div>
      </div>
    </div>
  )
}
