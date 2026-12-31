import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { encryptHeaders } from "@/lib/crypto";
import { assertSafeUrl } from "@/lib/ssrf";
import { createMonitorSchema } from "@/lib/validations";
import { calculateUptime } from "@/lib/utils";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const monitors = await db.monitor.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    include: {
      pingLogs: {
        where: { timestamp: { gte: since24h } },
        select: { isSuccess: true, latencyMs: true, timestamp: true },
        orderBy: { timestamp: "desc" },
      },
      incidents: {
        where: { status: "ONGOING" },
        select: { id: true, startedAt: true, rootCause: true },
      },
    },
  });

  const payload = monitors.map(({ headers: _hidden, pingLogs, ...rest }) => {
    const avgLatency =
      pingLogs.length > 0
        ? Math.round(
            pingLogs.reduce((acc, log) => acc + log.latencyMs, 0) / pingLogs.length
          )
        : 0;

    return {
      ...rest,
      uptime24h: calculateUptime(pingLogs),
      avgLatency24h: avgLatency,
      hasCustomHeaders: Boolean(_hidden),
    };
  });

  return NextResponse.json({ monitors: payload });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = createMonitorSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    await assertSafeUrl(parsed.data.url);

    const encryptedHeaders =
      parsed.data.headers && Object.keys(parsed.data.headers).length > 0
        ? encryptHeaders(parsed.data.headers)
        : null;

    const monitor = await db.monitor.create({
      data: {
        userId: session.user.id,
        name: parsed.data.name,
        url: parsed.data.url,
        method: parsed.data.method,
        expectedStatus: parsed.data.expectedStatus,
        interval: parsed.data.interval,
        timeout: parsed.data.timeout,
        isPublic: parsed.data.isPublic,
        isPaused: parsed.data.isPaused,
        currentStatus: parsed.data.isPaused ? "PAUSED" : "PENDING",
        headers: encryptedHeaders,
      },
      select: {
        id: true,
        name: true,
        url: true,
        method: true,
        expectedStatus: true,
        interval: true,
        timeout: true,
        isPublic: true,
        isPaused: true,
        currentStatus: true,
        lastCheckedAt: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ monitor }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create monitor";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
