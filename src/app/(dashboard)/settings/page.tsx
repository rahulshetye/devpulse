"use client";

import { useCallback, useEffect, useState } from "react";
import { Bell, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

type AlertChannel = {
  id: string;
  type: "DISCORD" | "SLACK" | "WEBHOOK";
  targetUrl: string;
  isEnabled: boolean;
};

export default function SettingsPage() {
  const [slug, setSlug] = useState("");
  const [savingSlug, setSavingSlug] = useState(false);

  const [channels, setChannels] = useState<AlertChannel[]>([]);
  const [type, setType] = useState<AlertChannel["type"]>("DISCORD");
  const [targetUrl, setTargetUrl] = useState("");

  const loadChannels = useCallback(async () => {
    const res = await fetch("/api/alerts");
    const data = await res.json();
    setChannels(data.channels ?? []);
  }, []);

  useEffect(() => {
    loadChannels();
  }, [loadChannels]);

  async function saveSlug(e: React.FormEvent) {
    e.preventDefault();
    setSavingSlug(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ statusPageSlug: slug }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Could not save slug");
        return;
      }
      toast.success(`Public status page live at /status/${data.user.statusPageSlug}`);
    } finally {
      setSavingSlug(false);
    }
  }

  async function addChannel(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, targetUrl, isEnabled: true }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error ?? "Failed to add alert channel");
      return;
    }
    setTargetUrl("");
    toast.success("Alert channel added");
    loadChannels();
  }

  async function toggleChannel(ch: AlertChannel) {
    await fetch(`/api/alerts/${ch.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isEnabled: !ch.isEnabled }),
    });
    loadChannels();
  }

  async function deleteChannel(ch: AlertChannel) {
    await fetch(`/api/alerts/${ch.id}`, { method: "DELETE" });
    toast.success("Alert channel removed");
    loadChannels();
  }

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings & Alerts</h1>
        <p className="text-sm text-zinc-400">
          Configure your public status page URL and incident webhooks.
        </p>
      </div>

      <form
        onSubmit={saveSlug}
        className="space-y-4 rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-6"
      >
        <h2 className="text-sm font-semibold">Public Status Page Slug</h2>
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="flex flex-1 items-center rounded-lg border border-zinc-800 bg-zinc-950 px-3">
            <span className="font-mono text-xs text-zinc-500">/status/</span>
            <input
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="my-team"
              className="w-full bg-transparent py-2 pl-1 font-mono text-sm outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={savingSlug}
            className="rounded-lg bg-emerald-500 px-5 py-2 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50"
          >
            {savingSlug ? "Saving..." : "Save Slug"}
          </button>
        </div>
      </form>

      <div className="space-y-5 rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-6">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-emerald-400" />
          <h2 className="text-sm font-semibold">Webhook Alert Channels</h2>
        </div>

        <form onSubmit={addChannel} className="flex flex-col gap-3 sm:flex-row">
          <select
            value={type}
            onChange={(e) => setType(e.target.value as AlertChannel["type"])}
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-emerald-500"
          >
            <option value="DISCORD">Discord</option>
            <option value="SLACK">Slack</option>
            <option value="WEBHOOK">Generic Webhook</option>
          </select>
          <input
            required
            type="url"
            value={targetUrl}
            onChange={(e) => setTargetUrl(e.target.value)}
            placeholder="https://discord.com/api/webhooks/..."
            className="flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-sm outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-zinc-100 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-white"
          >
            <Plus className="h-4 w-4" />
            Add
          </button>
        </form>

        <div className="divide-y divide-zinc-800/70">
          {channels.length === 0 ? (
            <p className="py-4 text-sm text-zinc-500">
              No webhook channels configured yet.
            </p>
          ) : (
            channels.map((ch) => (
              <div
                key={ch.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <span className="mr-2 rounded bg-zinc-800 px-2 py-0.5 font-mono text-[11px] font-medium text-zinc-300">
                    {ch.type}
                  </span>
                  <span className="break-all font-mono text-xs text-zinc-400">
                    {ch.targetUrl}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => toggleChannel(ch)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                      ch.isEnabled
                        ? "bg-emerald-500/15 text-emerald-400"
                        : "bg-zinc-800 text-zinc-400"
                    }`}
                  >
                    {ch.isEnabled ? "Enabled" : "Paused"}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteChannel(ch)}
                    className="rounded-md p-1 text-zinc-500 hover:bg-rose-500/10 hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
