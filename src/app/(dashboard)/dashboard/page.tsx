"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Pause, Play, Plus, Trash2, Activity } from "lucide-react";
import { toast } from "sonner";
import { MonitorModal } from "@/components/dashboard/monitor-modal";
import { formatLatency } from "@/lib/utils";

type MonitorItem = {
  id: string;
  name: string;
  url: string;
  method: string;
  interval: number;
  isPaused: boolean;
  currentStatus: "UP" | "DOWN" | "PENDING" | "PAUSED";
  uptime24h: number;
  avgLatency24h: number;
  incidents: { id: string }[];
};

const statusStyles: Record<string, string> = {
  UP: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  DOWN: "bg-rose-500/15 text-rose-400 border-rose-500/30",
  PAUSED: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  PENDING: "bg-indigo-500/15 text-indigo-400 border-indigo-500/30",
};

export default function DashboardPage() {
  const [monitors, setMonitors] = useState<MonitorItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const loadMonitors = useCallback(async () => {
    try {
      const res = await fetch("/api/monitors");
      const data = await res.json();
      setMonitors(data.monitors ?? []);
    } catch {
      toast.error("Failed to load monitors");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMonitors();
  }, [loadMonitors]);

  async function togglePause(m: MonitorItem) {
    await fetch(`/api/monitors/${m.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPaused: !m.isPaused }),
    });
    toast.success(m.isPaused ? `Resumed ${m.name}` : `Paused ${m.name}`);
    loadMonitors();
  }

  async function deleteMonitor(m: MonitorItem) {
    if (!confirm(`Delete monitor "${m.name}" and all logs?`)) return;
    await fetch(`/api/monitors/${m.id}`, { method: "DELETE" });
    toast.success(`Deleted ${m.name}`);
    loadMonitors();
  }

  const total = monitors.length;
  const activeIncidents = monitors.reduce((n, m) => n + m.incidents.length, 0);
  const overallUptime =
    total > 0
      ? (monitors.reduce((s, m) => s + m.uptime24h, 0) / total).toFixed(2)
      : "100.00";
  const avgLatency =
    total > 0
      ? Math.round(monitors.reduce((s, m) => s + m.avgLatency24h, 0) / total)
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Monitors</h1>
          <p className="text-sm text-zinc-400">
            Real-time health overview across your HTTP endpoints.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
        >
          <Plus className="h-4 w-4" />
          Add Monitor
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total Monitors", value: String(total) },
          { label: "24h Uptime", value: `${overallUptime}%` },
          {
            label: "Active Incidents",
            value: String(activeIncidents),
            danger: activeIncidents > 0,
          },
          { label: "Avg Latency", value: formatLatency(avgLatency) },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-4"
          >
            <p className="text-xs font-medium text-zinc-400">{kpi.label}</p>
            <p
              className={`font-mono-metrics mt-1 font-mono text-2xl font-semibold ${
                kpi.danger ? "text-rose-400" : "text-zinc-100"
              }`}
            >
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-zinc-900" />
          ))}
        </div>
      ) : monitors.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800 bg-zinc-900/30 py-16 text-center">
          <Activity className="mb-3 h-8 w-8 text-zinc-600" />
          <h3 className="font-semibold text-zinc-200">No monitors yet</h3>
          <p className="mt-1 max-w-sm text-sm text-zinc-400">
            Add your first API endpoint to start tracking uptime and latency.
          </p>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-emerald-400"
          >
            <Plus className="h-4 w-4" />
            Create First Monitor
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-zinc-800/80 bg-zinc-900/40">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-800 bg-zinc-900/80 text-xs uppercase tracking-wide text-zinc-500">
                <tr>
                  <th className="px-4 py-3">Monitor</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">24h Uptime</th>
                  <th className="px-4 py-3">Latency</th>
                  <th className="px-4 py-3">Interval</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {monitors.map((m) => (
                  <tr key={m.id} className="transition hover:bg-zinc-900/70">
                    <td className="px-4 py-3">
                      <Link
                        href={`/monitors/${m.id}`}
                        className="font-medium text-zinc-100 hover:text-emerald-400"
                      >
                        {m.name}
                      </Link>
                      <div className="max-w-xs truncate font-mono text-xs text-zinc-500">
                        {m.method} {m.url}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 font-mono text-xs font-medium ${statusStyles[m.currentStatus]}`}
                      >
                        {m.currentStatus}
                      </span>
                    </td>
                    <td className="font-mono-metrics px-4 py-3 font-mono text-zinc-200">
                      {m.uptime24h.toFixed(2)}%
                    </td>
                    <td className="font-mono-metrics px-4 py-3 font-mono text-zinc-300">
                      {formatLatency(m.avgLatency24h)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-zinc-400">
                      {m.interval}m
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => togglePause(m)}
                          title={m.isPaused ? "Resume" : "Pause"}
                          className="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
                        >
                          {m.isPaused ? (
                            <Play className="h-4 w-4" />
                          ) : (
                            <Pause className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteMonitor(m)}
                          title="Delete"
                          className="rounded-md p-1.5 text-zinc-400 hover:bg-rose-500/10 hover:text-rose-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <MonitorModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={loadMonitors}
      />
    </div>
  );
}
