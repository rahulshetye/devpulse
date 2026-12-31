import { notFound } from "next/navigation";
import { Activity, CheckCircle2, AlertTriangle } from "lucide-react";
import { db } from "@/lib/db";
import { calculateUptime } from "@/lib/utils";
import { UptimeStrip } from "@/components/status/uptime-strip";

export const revalidate = 60;

type Props = { params: Promise<{ slug: string }> };

export default async function PublicStatusPage({ params }: Props) {
  const { slug } = await params;

  const user = await db.user.findUnique({
    where: { statusPageSlug: slug },
    select: {
      name: true,
      monitors: {
        where: { isPublic: true },
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          currentStatus: true,
          pingLogs: {
            orderBy: { timestamp: "desc" },
            take: 90,
            select: { isSuccess: true, latencyMs: true, timestamp: true },
          },
          incidents: {
            orderBy: { startedAt: "desc" },
            take: 5,
            select: {
              id: true,
              status: true,
              startedAt: true,
              resolvedAt: true,
              rootCause: true,
            },
          },
        },
      },
    },
  });

  if (!user) notFound();

  const hasOutage = user.monitors.some((m) => m.currentStatus === "DOWN");

  return (
    <div className="min-h-screen bg-zinc-950 px-4 py-12">
      <div className="mx-auto max-w-3xl space-y-8">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold">
            <Activity className="h-5 w-5 text-emerald-400" />
            <span>{user.name ?? slug} Status</span>
          </div>
          <span className="font-mono text-xs text-zinc-500">
            Powered by DevPulse
          </span>
        </header>

        <div
          className={`flex items-center gap-3 rounded-xl border p-5 ${
            hasOutage
              ? "border-rose-500/30 bg-rose-500/10 text-rose-300"
              : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
          }`}
        >
          {hasOutage ? (
            <AlertTriangle className="h-6 w-6 shrink-0" />
          ) : (
            <CheckCircle2 className="h-6 w-6 shrink-0" />
          )}
          <div>
            <h1 className="text-lg font-semibold">
              {hasOutage
                ? "Partial Service Disruption"
                : "All Systems Operational"}
            </h1>
            <p className="text-xs opacity-80">
              Updated automatically every 60 seconds.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {user.monitors.map((m) => {
            const uptime = calculateUptime(m.pingLogs);
            const checks = m.pingLogs
              .slice()
              .reverse()
              .map((c) => ({ ...c, timestamp: c.timestamp.toISOString() }));

            return (
              <div
                key={m.id}
                className="rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-5"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-medium text-zinc-100">{m.name}</span>
                  <div className="flex items-center gap-3 font-mono text-xs">
                    <span className="text-zinc-400">{uptime.toFixed(2)}%</span>
                    <span
                      className={
                        m.currentStatus === "DOWN"
                          ? "text-rose-400"
                          : "text-emerald-400"
                      }
                    >
                      {m.currentStatus === "DOWN" ? "Down" : "Operational"}
                    </span>
                  </div>
                </div>
                <UptimeStrip checks={checks} />
              </div>
            );
          })}
        </div>

        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-zinc-300">
            Recent Incidents
          </h2>
          {user.monitors.flatMap((m) =>
            m.incidents.map((inc) => ({ ...inc, monitorName: m.name }))
          ).length === 0 ? (
            <p className="rounded-xl border border-zinc-800/70 bg-zinc-900/30 p-4 text-sm text-zinc-500">
              No incidents reported recently.
            </p>
          ) : (
            user.monitors
              .flatMap((m) =>
                m.incidents.map((inc) => ({ ...inc, monitorName: m.name }))
              )
              .sort(
                (a, b) => b.startedAt.getTime() - a.startedAt.getTime()
              )
              .slice(0, 8)
              .map((inc) => (
                <div
                  key={inc.id}
                  className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-4 text-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-zinc-200">
                      {inc.monitorName}
                    </span>
                    <span
                      className={`font-mono text-xs ${
                        inc.status === "ONGOING"
                          ? "text-rose-400"
                          : "text-emerald-400"
                      }`}
                    >
                      {inc.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-zinc-400">
                    {inc.rootCause ?? "Endpoint check failed"}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-zinc-500">
                    Started: {inc.startedAt.toLocaleString()}
                    {inc.resolvedAt
                      ? ` • Resolved: ${inc.resolvedAt.toLocaleString()}`
                      : ""}
                  </p>
                </div>
              ))
          )}
        </section>
      </div>
    </div>
  );
}
