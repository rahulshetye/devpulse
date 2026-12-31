import type { AlertChannel, Monitor } from "@prisma/client";
import { assertSafeUrl } from "./ssrf";

export type IncidentNotification = {
  event: "DOWN" | "RECOVERED";
  monitor: Pick<Monitor, "id" | "name" | "url">;
  reason: string;
  timestamp: string;
  statusCode: number | null;
  latencyMs: number;
};

function buildPayload(channelType: AlertChannel["type"], info: IncidentNotification) {
  const isDown = info.event === "DOWN";
  const emoji = isDown ? "🔴" : "🟢";
  const headline = isDown
    ? `${emoji} Monitor DOWN: ${info.monitor.name}`
    : `${emoji} Monitor RECOVERED: ${info.monitor.name}`;

  if (channelType === "DISCORD") {
    return {
      username: "DevPulse",
      embeds: [
        {
          title: headline,
          color: isDown ? 0xef4444 : 0x10b981,
          fields: [
            { name: "Endpoint", value: `\`${info.monitor.url}\``, inline: false },
            { name: "Status Code", value: String(info.statusCode ?? "N/A"), inline: true },
            { name: "Latency", value: `${info.latencyMs}ms`, inline: true },
            { name: "Details", value: info.reason, inline: false },
          ],
          timestamp: info.timestamp,
        },
      ],
    };
  }

  if (channelType === "SLACK") {
    return {
      text: `${headline}\n*Endpoint:* ${info.monitor.url}\n*Details:* ${info.reason} (Code: ${info.statusCode ?? "N/A"}, Latency: ${info.latencyMs}ms)`,
    };
  }

  return {
    event: info.event,
    monitor: {
      id: info.monitor.id,
      name: info.monitor.name,
      url: info.monitor.url,
    },
    statusCode: info.statusCode,
    latencyMs: info.latencyMs,
    reason: info.reason,
    timestamp: info.timestamp,
  };
}

export async function dispatchAlerts(
  channels: AlertChannel[],
  info: IncidentNotification
): Promise<void> {
  const activeChannels = channels.filter((c) => c.isEnabled);
  if (activeChannels.length === 0) return;

  await Promise.allSettled(
    activeChannels.map(async (channel) => {
      try {
        const safeUrl = await assertSafeUrl(channel.targetUrl);
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);

        await fetch(safeUrl.toString(), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(buildPayload(channel.type, info)),
          signal: controller.signal,
        });

        clearTimeout(timer);
      } catch (err) {
        console.error(
          `[DevPulse] Failed to send ${channel.type} alert (${channel.id}):`,
          err instanceof Error ? err.message : err
        );
      }
    })
  );
}
