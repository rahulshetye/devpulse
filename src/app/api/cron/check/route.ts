import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { checkMonitorWithRetry } from "@/lib/pinger";
import { dispatchAlerts } from "@/lib/webhooks";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request) {
  const authHeader = req.headers.get("authorization");
  const expectedSecret = process.env.CRON_SECRET;

  if (!expectedSecret || authHeader !== `Bearer ${expectedSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const activeMonitors = await db.monitor.findMany({
    where: { isPaused: false },
    include: {
      user: {
        include: { alertChannels: true },
      },
    },
  });

  const dueMonitors = activeMonitors.filter((monitor) => {
    if (!monitor.lastCheckedAt) return true;
    const elapsedMinutes =
      (now.getTime() - monitor.lastCheckedAt.getTime()) / 60_000;
    return elapsedMinutes >= monitor.interval - 0.1;
  });

  const summary = {
    checked: dueMonitors.length,
    up: 0,
    down: 0,
    incidentsOpened: 0,
    incidentsResolved: 0,
  };

  await Promise.allSettled(
    dueMonitors.map(async (monitor) => {
      const result = await checkMonitorWithRetry(monitor);
      const nextStatus = result.isSuccess ? "UP" : "DOWN";
      const prevStatus = monitor.currentStatus;

      if (result.isSuccess) summary.up += 1;
      else summary.down += 1;

      await db.$transaction([
        db.pingLog.create({
          data: {
            monitorId: monitor.id,
            statusCode: result.statusCode,
            latencyMs: result.latencyMs,
            isSuccess: result.isSuccess,
            errorMessage: result.errorMessage,
          },
        }),
        db.monitor.update({
          where: { id: monitor.id },
          data: {
            currentStatus: nextStatus,
            lastCheckedAt: new Date(),
          },
        }),
      ]);

      if (!result.isSuccess && prevStatus !== "DOWN") {
        await db.incident.create({
          data: {
            monitorId: monitor.id,
            status: "ONGOING",
            rootCause: result.errorMessage ?? "Health check failed",
          },
        });
        summary.incidentsOpened += 1;

        await dispatchAlerts(monitor.user.alertChannels, {
          event: "DOWN",
          monitor: { id: monitor.id, name: monitor.name, url: monitor.url },
          reason: result.errorMessage ?? "Health check failed",
          timestamp: new Date().toISOString(),
          statusCode: result.statusCode,
          latencyMs: result.latencyMs,
        });
      }

      if (result.isSuccess && prevStatus === "DOWN") {
        await db.incident.updateMany({
          where: { monitorId: monitor.id, status: "ONGOING" },
          data: { status: "RESOLVED", resolvedAt: new Date() },
        });
        summary.incidentsResolved += 1;

        await dispatchAlerts(monitor.user.alertChannels, {
          event: "RECOVERED",
          monitor: { id: monitor.id, name: monitor.name, url: monitor.url },
          reason: `Endpoint recovered with HTTP ${result.statusCode}`,
          timestamp: new Date().toISOString(),
          statusCode: result.statusCode,
          latencyMs: result.latencyMs,
        });
      }
    })
  );

  return NextResponse.json({ ok: true, timestamp: now.toISOString(), summary });
}
