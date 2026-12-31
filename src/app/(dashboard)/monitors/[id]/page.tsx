"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Copy } from "lucide-react";
import { toast } from "sonner";
import { LatencyChart } from "@/components/dashboard/latency-chart";
import { UptimeStrip } from "@/components/status/uptime-strip";
import { formatLatency } from "@/lib/utils";

type DetailData = {
  id: string;
  name: string;
  url: string;
  method: string;
  expectedStatus: number;
  currentStatus: string;
  isPublic: boolean;
  metrics: { uptime24h: number; uptime7d: number; uptime30d: number };
  pingLogs: {
    id: string;
    statusCode: number | null;
    latencyMs: number;
    isSuccess: boolean;
    errorMessage: string | null;
    timestamp: string;
  }[];
};

export default function MonitorDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [monitor, setMonitor] = useState<DetailData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/monitors/${id}`)
      .then((res) => res.json())
      .then((data) => setMonitor(data.monitor ?? null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <div className="h-96 animate-pulse rounded-xl bg-zinc-900" />;
  }

  if (!monitor) {
    return (
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-8 text-center">
        <p className="text-zinc-400">Monitor not found.</p>
        <Link href="/dashboard" className="mt-3 inline-block text-emerald-400">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const badgeMarkdown = `![${monitor.name}](${typeof window !== "undefined" ? window.location.origin : ""}/api/badge/${monitor.id})`;

  function copyBadge() {
    navigator.clipboard.writeText(badgeMarkdown);
    toast.success("README badge markdown copied!");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/dashboard"
            className="mb-2 inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-zinc-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Monitors
          </Link>
          <h1 className="text-2xl font-bold">{monitor.name}</h1>
          <p className="font-mono text-xs text-zinc-400">
            {monitor.method} {monitor.url} (Expect {monitor.expectedStatus})
          </p>
        </div>

        {monitor.isPublic && (
          <button
            type="button"
            onClick={copyBadge}
            className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
          >
            <Copy className="h-3.5 w-3.5" />
            Copy README Badge
          </button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "24 Hours", val: monitor.metrics.uptime24h },
          { label: "7 Days", val: monitor.metrics.uptime7d },
          { label: "30 Days", val: monitor.metrics.uptime30d },
        ].map((w) => (
          <div
            key={w.label}
            className="rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-4"
          >
            <p className="text-xs text-zinc-400">{w.label}</p>
            <p className="font-mono-metrics mt-1 font-mono text-2xl font-semibold text-emerald-400">
              {w.val.toFixed(2)}%
            </p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-5">
        <div className="mb-3 flex items-center justify-between text-xs text-zinc-400">
          <span>Last 90 Checks</span>
          <span className="font-mono">{monitor.currentStatus}</span>
        </div>
        <UptimeStrip checks={monitor.pingLogs.slice(0, 90).reverse()} />
      </div>

      <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-5">
        <h2 className="mb-4 text-sm font-semibold">Response Time (ms)</h2>
        <LatencyChart logs={monitor.pingLogs.slice(0, 120)} />
      </div>

      <div className="overflow-hidden rounded-xl border border-zinc-800/80 bg-zinc-900/40">
        <div className="border-b border-zinc-800 px-5 py-3 text-sm font-semibold">
          Recent Check Logs
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-xs">
            <thead className="bg-zinc-900/70 text-zinc-500">
              <tr>
                <th className="px-4 py-2.5">Timestamp</th>
                <th className="px-4 py-2.5">Code</th>
                <th className="px-4 py-2.5">Latency</th>
                <th className="px-4 py-2.5">Result</th>
                <th className="px-4 py-2.5">Message</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/50">
              {monitor.pingLogs.slice(0, 25).map((log) => (
                <tr key={log.id}>
                  <td className="px-4 py-2 text-zinc-400">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td className="px-4 py-2 text-zinc-200">
                    {log.statusCode ?? "ERR"}
                  </td>
                  <td className="px-4 py-2 text-zinc-300">
                    {formatLatency(log.latencyMs)}
                  </td>
                  <td
                    className={`px-4 py-2 font-semibold ${
                      log.isSuccess ? "text-emerald-400" : "text-rose-400"
                    }`}
                  >
                    {log.isSuccess ? "OK" : "FAIL"}
                  </td>
                  <td className="max-w-xs truncate px-4 py-2 text-zinc-400">
                    {log.errorMessage ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
