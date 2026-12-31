import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { encryptHeaders } from "@/lib/crypto";
import { assertSafeUrl } from "@/lib/ssrf";
import { updateMonitorSchema } from "@/lib/validations";
import { calculateUptime } from "@/lib/utils";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const now = Date.now();
  const d30 = new Date(now - 30 * 24 * 60 * 60 * 1000);
  const d7 = new Date(now - 7 * 24 * 60 * 60 * 1000);
  const d1 = new Date(now - 24 * 60 * 60 * 1000);

  const monitor = await db.monitor.findFirst({
    where: { id, userId: session.user.id },
    include: {
      pingLogs: {
        where: { timestamp: { gte: d30 } },
        orderBy: { timestamp: "desc" },
        take: 500,
      },
      incidents: {
        orderBy: { startedAt: "desc" },
        take: 25,
      },
    },
  });

  if (!monitor) {
    return NextResponse.json({ error: "Monitor not found" }, { status: 404 });
  }

  const { headers: _hidden, ...safeMonitor } = monitor;
  const logs24h = monitor.pingLogs.filter((l) => l.timestamp >= d1);
  const logs7d = monitor.pingLogs.filter((l) => l.timestamp >= d7);

  return NextResponse.json({
    monitor: {
      ...safeMonitor,
      hasCustomHeaders: Boolean(_hidden),
      metrics: {
        uptime24h: calculateUptime(logs24h),
        uptime7d: calculateUptime(logs7d),
        uptime30d: calculateUptime(monitor.pingLogs),
      },
    },
  });
}

export async function PATCH(req: Request, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const existing = await db.monitor.findFirst({
    where: { id, userId: session.user.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Monitor not found" }, { status: 404 });
  }

  try {
    const body = await req.json();
    const parsed = updateMonitorSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    if (parsed.data.url) {
      await assertSafeUrl(parsed.data.url);
    }

    const updated = await db.monitor.update({
      where: { id },
      data: {
        ...(parsed.data.name !== undefined && { name: parsed.data.name }),
        ...(parsed.data.url !== undefined && { url: parsed.data.url }),
        ...(parsed.data.method !== undefined && { method: parsed.data.method }),
        ...(parsed.data.expectedStatus !== undefined && {
          expectedStatus: parsed.data.expectedStatus,
        }),
        ...(parsed.data.interval !== undefined && { interval: parsed.data.interval }),
        ...(parsed.data.timeout !== undefined && { timeout: parsed.data.timeout }),
        ...(parsed.data.isPublic !== undefined && { isPublic: parsed.data.isPublic }),
        ...(parsed.data.isPaused !== undefined && {
          isPaused: parsed.data.isPaused,
          currentStatus: parsed.data.isPaused ? "PAUSED" : "PENDING",
        }),
        ...(parsed.data.headers !== undefined && {
          headers:
            Object.keys(parsed.data.headers).length > 0
              ? encryptHeaders(parsed.data.headers)
              : null,
        }),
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
      },
    });

    return NextResponse.json({ monitor: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update monitor";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(_req: Request, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const existing = await db.monitor.findFirst({
    where: { id, userId: session.user.id },
    select: { id: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "Monitor not found" }, { status: 404 });
  }

  await db.monitor.delete({ where: { id } });
  return NextResponse.json({ deleted: true });
}
