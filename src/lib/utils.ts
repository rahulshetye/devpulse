import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatLatency(ms: number): string {
  if (ms >= 1000) return `${(ms / 1000).toFixed(2)}s`;
  return `${Math.round(ms)}ms`;
}

export function calculateUptime(logs: { isSuccess: boolean }[]): number {
  if (logs.length === 0) return 100;
  const ok = logs.filter((l) => l.isSuccess).length;
  return Number(((ok / logs.length) * 100).toFixed(2));
}
