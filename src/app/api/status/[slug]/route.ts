import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { calculateUptime } from "@/lib/utils";

type Params = { params: Promise<{ slug: string }> };

export async function GET(req: Request, { params }: Params) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`status:${ip}`, 60, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  const { slug } = await params;
  const user = await db.user.findUnique({
    where: { statusPageSlug: slug },
    select: {
      name: true,
      statusPageSlug: true,
      monitors: {
        where: { isPublic: true },
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          currentStatus: true,
          lastCheckedAt: true,
          pingLogs: {
            orderBy: { timestamp: "desc" },
            take: 90,
            select: { isSuccess: true, latencyMs: true, timestamp: true },
          },
          incidents: {
            orderBy: { startedAt: "desc" },
            take: 10,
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

  if (!user) {
    return NextResponse.json({ error: "Status page not found" }, { status: 404 });
  }

  const monitors = user.monitors.map((m) => ({
    id: m.id,
    name: m.name,
    currentStatus: m.currentStatus,
    lastCheckedAt: m.lastCheckedAt,
    uptime: calculateUptime(m.pingLogs),
    recentChecks: m.pingLogs.slice().reverse(),
    incidents: m.incidents,
  }));

  const hasOutage = monitors.some((m) => m.currentStatus === "DOWN");

  return NextResponse.json({
    pageTitle: user.name ?? slug,
    slug: user.statusPageSlug,
    overallStatus: hasOutage ? "DEGRADED" : "OPERATIONAL",
    monitors,
  });
}
