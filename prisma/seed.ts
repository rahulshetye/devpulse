import {
  PrismaClient,
  HttpMethod,
  MonitorStatus,
  IncidentStatus,
  AlertType,
} from "@prisma/client";

const prisma = new PrismaClient();

function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

async function main() {
  console.log("Seeding DevPulse database...");

  const user = await prisma.user.upsert({
    where: { email: "demo@devpulse.dev" },
    update: {},
    create: {
      email: "demo@devpulse.dev",
      name: "Demo Developer",
      statusPageSlug: "demo-status",
    },
  });

  await prisma.monitor.deleteMany({ where: { userId: user.id } });
  await prisma.alertChannel.deleteMany({ where: { userId: user.id } });

  const now = new Date();

  const monitorDefinitions = [
    {
      name: "Core REST API",
      url: "https://api.github.com/zen",
      method: HttpMethod.GET,
      expectedStatus: 200,
      interval: 5,
      timeout: 8000,
      isPublic: true,
      currentStatus: MonitorStatus.UP,
      baseLatency: [85, 190] as [number, number],
      failureWindow: null as { startMinutesAgo: number; endMinutesAgo: number; code: number | null; error: string } | null,
    },
    {
      name: "Auth & OAuth Service",
      url: "https://httpbin.org/status/200",
      method: HttpMethod.GET,
      expectedStatus: 200,
      interval: 5,
      timeout: 10000,
      isPublic: true,
      currentStatus: MonitorStatus.UP,
      baseLatency: [120, 260] as [number, number],
      failureWindow: {
        startMinutesAgo: 420,
        endMinutesAgo: 400,
        code: 503,
        error: "Expected status 200, received 503 Service Unavailable",
      },
    },
    {
      name: "Billing Webhook Endpoint",
      url: "https://httpbin.org/status/502",
      method: HttpMethod.POST,
      expectedStatus: 200,
      interval: 5,
      timeout: 5000,
      isPublic: true,
      currentStatus: MonitorStatus.DOWN,
      baseLatency: [180, 340] as [number, number],
      failureWindow: {
        startMinutesAgo: 25,
        endMinutesAgo: 0,
        code: 502,
        error: "Expected status 200, received 502 Bad Gateway",
      },
    },
    {
      name: "Internal Docs CDN",
      url: "https://example.com",
      method: HttpMethod.HEAD,
      expectedStatus: 200,
      interval: 15,
      timeout: 5000,
      isPublic: false,
      currentStatus: MonitorStatus.UP,
      baseLatency: [35, 95] as [number, number],
      failureWindow: null,
    },
  ];

  for (const def of monitorDefinitions) {
    const monitor = await prisma.monitor.create({
      data: {
        userId: user.id,
        name: def.name,
        url: def.url,
        method: def.method,
        expectedStatus: def.expectedStatus,
        interval: def.interval,
        timeout: def.timeout,
        isPublic: def.isPublic,
        isPaused: false,
        currentStatus: def.currentStatus,
        lastCheckedAt: now,
      },
    });

    const step = def.interval;
    const totalPoints = Math.floor((24 * 60) / step);
    const logs = [];

    for (let i = totalPoints; i >= 0; i--) {
      const minutesAgo = i * step;
      const timestamp = new Date(now.getTime() - minutesAgo * 60 * 1000);
      const inFailure =
        def.failureWindow !== null &&
        minutesAgo <= def.failureWindow.startMinutesAgo &&
        minutesAgo >= def.failureWindow.endMinutesAgo;

      logs.push({
        monitorId: monitor.id,
        statusCode: inFailure ? def.failureWindow!.code : def.expectedStatus,
        latencyMs: inFailure
          ? randomBetween(900, 2400)
          : randomBetween(def.baseLatency[0], def.baseLatency[1]),
        isSuccess: !inFailure,
        errorMessage: inFailure ? def.failureWindow!.error : null,
        timestamp,
      });
    }

    await prisma.pingLog.createMany({ data: logs });

    if (def.failureWindow) {
      const startedAt = new Date(
        now.getTime() - def.failureWindow.startMinutesAgo * 60 * 1000
      );
      const isOngoing = def.failureWindow.endMinutesAgo === 0;
      const resolvedAt = isOngoing
        ? null
        : new Date(now.getTime() - def.failureWindow.endMinutesAgo * 60 * 1000);

      await prisma.incident.create({
        data: {
          monitorId: monitor.id,
          status: isOngoing ? IncidentStatus.ONGOING : IncidentStatus.RESOLVED,
          startedAt,
          resolvedAt,
          rootCause: def.failureWindow.error,
        },
      });
    }
  }

  await prisma.alertChannel.create({
    data: {
      userId: user.id,
      type: AlertType.DISCORD,
      targetUrl: "https://discord.com/api/webhooks/YOUR_ID/YOUR_TOKEN",
      isEnabled: false,
    },
  });

  console.log("Seed complete! Public status slug: /status/demo-status");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
