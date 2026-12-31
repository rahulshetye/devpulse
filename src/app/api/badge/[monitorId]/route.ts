import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

type Params = { params: Promise<{ monitorId: string }> };

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildBadgeSvg(label: string, status: string, color: string): string {
  const safeLabel = escapeXml(label);
  const safeStatus = escapeXml(status);
  const labelWidth = Math.max(58, safeLabel.length * 7 + 16);
  const statusWidth = Math.max(48, safeStatus.length * 7 + 16);
  const totalWidth = labelWidth + statusWidth;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="20" role="img" aria-label="${safeLabel}: ${safeStatus}">
  <linearGradient id="s" x2="0" y2="100%">
    <stop offset="0" stop-color="#bbb" stop-opacity=".1"/>
    <stop offset="1" stop-opacity=".1"/>
  </linearGradient>
  <clipPath id="r"><rect width="${totalWidth}" height="20" rx="3" fill="#fff"/></clipPath>
  <g clip-path="url(#r)">
    <rect width="${labelWidth}" height="20" fill="#18181b"/>
    <rect x="${labelWidth}" width="${statusWidth}" height="20" fill="${color}"/>
    <rect width="${totalWidth}" height="20" fill="url(#s)"/>
  </g>
  <g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" text-rendering="geometricPrecision" font-size="11">
    <text x="${labelWidth / 2}" y="14">${safeLabel}</text>
    <text x="${labelWidth + statusWidth / 2}" y="14">${safeStatus}</text>
  </g>
</svg>`;
}

export async function GET(req: Request, { params }: Params) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`badge:${ip}`, 120, 60_000);
  if (!rl.allowed) {
    return new NextResponse("Rate limit exceeded", { status: 429 });
  }

  const { monitorId } = await params;
  const monitor = await db.monitor.findFirst({
    where: { id: monitorId, isPublic: true },
    select: { name: true, currentStatus: true },
  });

  if (!monitor) {
    const svg = buildBadgeSvg("DevPulse", "not found", "#71717a");
    return new NextResponse(svg, {
      status: 404,
      headers: { "Content-Type": "image/svg+xml", "Cache-Control": "no-cache" },
    });
  }

  const statusMap: Record<string, { text: string; color: string }> = {
    UP: { text: "operational", color: "#10b981" },
    DOWN: { text: "down", color: "#ef4444" },
    PAUSED: { text: "paused", color: "#f59e0b" },
    PENDING: { text: "pending", color: "#6366f1" },
  };

  const badge = statusMap[monitor.currentStatus] ?? statusMap.PENDING;
  const svg = buildBadgeSvg(monitor.name, badge.text, badge.color);

  return new NextResponse(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=60, s-maxage=60",
    },
  });
}
