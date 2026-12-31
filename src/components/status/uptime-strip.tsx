"use client";

type CheckPoint = {
  isSuccess: boolean;
  latencyMs: number;
  timestamp: string;
};

export function UptimeStrip({ checks }: { checks: CheckPoint[] }) {
  const padded: (CheckPoint | null)[] = Array.from({ length: 90 }, (_, idx) => {
    const offset = checks.length - 90 + idx;
    return offset >= 0 ? checks[offset] : null;
  });

  return (
    <div className="flex items-center gap-[2px]" aria-label="90-check uptime strip">
      {padded.map((point, idx) => {
        if (!point) {
          return (
            <div
              key={idx}
              className="h-7 flex-1 rounded-[2px] bg-zinc-800/70"
              title="No data"
            />
          );
        }

        const timeLabel = new Date(point.timestamp).toLocaleString();
        const color = point.isSuccess
          ? "bg-emerald-500/90 hover:bg-emerald-400"
          : "bg-rose-500 hover:bg-rose-400";

        return (
          <div
            key={idx}
            className={`h-7 flex-1 rounded-[2px] transition ${color}`}
            title={`${point.isSuccess ? "UP" : "DOWN"} • ${point.latencyMs}ms • ${timeLabel}`}
          />
        );
      })}
    </div>
  );
}
