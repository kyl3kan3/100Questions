import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AppHeader } from "@/components/app-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { getOperationsSnapshot, isOperationsUser } from "@/lib/operations";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Operations",
  robots: { index: false, follow: false },
};

const queueLabels = {
  unclaimed: "Unclaimed purchases",
  billing_failed: "Failed billing events",
  dispatch_failed: "Failed dispatches",
  stale_runs: "Stale runs",
} as const;

export default async function OperationsPage() {
  const user = await getAuthenticatedUser();
  if (!user || !isOperationsUser(user.id)) notFound();
  const data = await getOperationsSnapshot();

  return (
    <>
      <AppHeader email={user.email} userId={user.id} />
      <main className="page-shell space-y-6 py-10 tabular-nums sm:py-14">
        <div className="space-y-3">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Operations
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-muted">
            The queues include all outstanding records. Run metrics cover the
            last 30 days of retained benchmarks. Refresh to update.
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {Object.entries(queueLabels).map(([key, label]) => (
            <div
              key={key}
              className="flex flex-col justify-between rounded-3xl border border-line bg-white p-4 shadow-sm sm:p-6"
            >
              <dt className="text-sm font-medium text-muted">{label}</dt>
              <dd className="mt-3 text-3xl font-semibold tracking-tight">
                {data.billing[key as keyof typeof queueLabels].toLocaleString(
                  "en-US",
                )}
              </dd>
            </div>
          ))}
        </dl>
        <Card>
          <CardHeader>
            <CardTitle as="h2" className="text-xl">
              Run outcomes and cost
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.runs.length ? (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[36rem] text-right text-sm">
                    <thead>
                      <tr className="text-muted">
                        <th scope="col" className="pb-3 text-left font-medium">
                          Status
                        </th>
                        <th scope="col" className="pb-3 font-medium">
                          Runs
                        </th>
                        <th scope="col" className="pb-3 font-medium">
                          Mean accounted cost
                        </th>
                        <th scope="col" className="pb-3 font-medium">
                          Fully reported costs
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.runs.map((row) => (
                        <tr className="border-t border-line" key={row.status}>
                          <th
                            scope="row"
                            className="py-3 text-left font-medium capitalize"
                          >
                            {row.status.replaceAll("_", " ")}
                          </th>
                          <td>{row.count.toLocaleString("en-US")}</td>
                          <td>${(row.cost / 1_000_000).toFixed(3)}</td>
                          <td>
                            {row.actual_count} / {row.count}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mt-3 text-sm leading-6 text-muted">
                  Mean costs may include estimates. The last column shows how
                  many runs had all costs reported by the provider or gateway.
                </p>
              </>
            ) : (
              <p className="text-sm text-muted">
                No runs recorded in this period.
              </p>
            )}
          </CardContent>
        </Card>
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle as="h2" className="text-xl">
                Provider coverage
              </CardTitle>
            </CardHeader>
            <CardContent>
              {data.providers.length ? (
                <dl className="space-y-5">
                  {data.providers.map((row) => (
                    <div
                      className="flex flex-wrap items-center justify-between gap-2 text-sm"
                      key={row.provider}
                    >
                      <dt className="font-semibold">{row.provider}</dt>
                      <dd className="text-muted">
                        {row.eligible} / {row.planned} eligible answers{" "}
                        <span className="ml-1 inline-block rounded-full bg-tint px-2.5 py-1 text-xs font-semibold text-accent">
                          {row.planned
                            ? Math.round((row.eligible / row.planned) * 100)
                            : 0}
                          %
                        </span>
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="text-sm text-muted">
                  No provider responses in this period.
                </p>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle as="h2" className="text-xl">
                Failure codes
              </CardTitle>
            </CardHeader>
            <CardContent>
              {data.failures.length ? (
                <dl className="space-y-4">
                  {data.failures.map((row) => (
                    <div
                      key={row.code}
                      className="flex justify-between gap-3 text-sm"
                    >
                      <dt className="font-mono text-muted [overflow-wrap:anywhere]">
                        {row.code}
                      </dt>
                      <dd className="font-semibold">
                        {row.count.toLocaleString("en-US")}
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="text-sm text-muted">
                  No recorded failures in this period.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </>
  );
}
