import { performance } from "perf_hooks";
import type { Monitor } from "@prisma/client";
import { assertSafeUrl } from "./ssrf";
import { decryptHeaders } from "./crypto";

export type PingResult = {
  statusCode: number | null;
  latencyMs: number;
  isSuccess: boolean;
  errorMessage: string | null;
};

async function executeSinglePing(monitor: Monitor): Promise<PingResult> {
  const safeUrl = await assertSafeUrl(monitor.url);
  const customHeaders = decryptHeaders(monitor.headers);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), monitor.timeout);

  const startedAt = performance.now();

  try {
    const response = await fetch(safeUrl.toString(), {
      method: monitor.method,
      headers: {
        "User-Agent": "DevPulse-Uptime-Monitor/1.0",
        ...customHeaders,
      },
      redirect: "manual",
      cache: "no-store",
      signal: controller.signal,
    });

    const latencyMs = Math.max(1, Math.round(performance.now() - startedAt));
    const isSuccess = response.status === monitor.expectedStatus;

    return {
      statusCode: response.status,
      latencyMs,
      isSuccess,
      errorMessage: isSuccess
        ? null
        : `Expected status ${monitor.expectedStatus}, received ${response.status}`,
    };
  } catch (err) {
    const latencyMs = Math.max(1, Math.round(performance.now() - startedAt));
    const isTimeout = err instanceof Error && err.name === "AbortError";
    return {
      statusCode: null,
      latencyMs,
      isSuccess: false,
      errorMessage: isTimeout
        ? `Request timed out after ${monitor.timeout}ms`
        : err instanceof Error
          ? err.message
          : "Network error",
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function checkMonitorWithRetry(monitor: Monitor): Promise<PingResult> {
  try {
    const firstAttempt = await executeSinglePing(monitor);
    if (firstAttempt.isSuccess) return firstAttempt;

    await new Promise((resolve) => setTimeout(resolve, 1000));
    return await executeSinglePing(monitor);
  } catch (err) {
    return {
      statusCode: null,
      latencyMs: 0,
      isSuccess: false,
      errorMessage:
        err instanceof Error ? err.message : "SSRF or URL validation failure",
    };
  }
}
