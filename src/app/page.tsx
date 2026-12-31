import Link from "next/link";
import { Activity, ArrowRight, Bell, ShieldCheck, Globe } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-zinc-950">
      <header className="border-b border-zinc-800/80 px-6 py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div className="flex items-center gap-2 font-semibold tracking-tight">
            <Activity className="h-5 w-5 text-emerald-400" />
            <span>DevPulse</span>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <Link
              href="/status/demo-status"
              className="text-zinc-400 transition hover:text-zinc-100"
            >
              Live Demo Status
            </Link>
            <Link
              href="/login"
              className="rounded-md bg-emerald-500 px-3.5 py-1.5 font-medium text-zinc-950 transition hover:bg-emerald-400"
            >
              Sign In
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-6 py-24 text-center">
        <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 font-mono text-xs text-emerald-400">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
          Open-Source API Monitoring
        </span>
        <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-6xl">
          Know your API is down{" "}
          <span className="text-emerald-400">before your users do.</span>
        </h1>
        <p className="mt-6 max-w-2xl text-base text-zinc-400 sm:text-lg">
          Add HTTP endpoints in seconds, track millisecond latency, get instant
          Discord or Slack alerts, and share a crisp public status page with no
          bloat.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-6 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
          >
            Start Monitoring Free
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/status/demo-status"
            className="rounded-lg border border-zinc-800 bg-zinc-900 px-6 py-3 text-sm font-medium text-zinc-200 transition hover:bg-zinc-800"
          >
            View Demo Status Page
          </Link>
        </div>

        <div className="mt-20 grid w-full gap-4 text-left sm:grid-cols-3">
          {[
            {
              icon: Bell,
              title: "Retry-Verified Alerts",
              desc: "Confirms failures with 1 immediate retry before alerting Discord, Slack, or webhooks.",
            },
            {
              icon: Globe,
              title: "Public Status Pages",
              desc: "Shareable /status/slug route and embeddable SVG badges for your GitHub READMEs.",
            },
            {
              icon: ShieldCheck,
              title: "SSRF-Safe by Default",
              desc: "Blocks private/loopback IP ranges and encrypts custom auth headers with AES-256-GCM.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-5"
            >
              <item.icon className="mb-3 h-5 w-5 text-emerald-400" />
              <h3 className="font-semibold text-zinc-100">{item.title}</h3>
              <p className="mt-1.5 text-sm text-zinc-400">{item.desc}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
