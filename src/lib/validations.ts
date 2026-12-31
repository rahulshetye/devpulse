import { z } from "zod";

export const httpMethodEnum = z.enum(["GET", "POST", "HEAD"]);
export const alertTypeEnum = z.enum(["DISCORD", "SLACK", "WEBHOOK"]);

export const createMonitorSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(80),
  url: z
    .string()
    .trim()
    .url("Must be a valid URL")
    .refine(
      (v) => v.startsWith("http://") || v.startsWith("https://"),
      "URL must start with http:// or https://"
    ),
  method: httpMethodEnum.default("GET"),
  expectedStatus: z.coerce.number().int().min(100).max(599).default(200),
  interval: z.union([z.literal(1), z.literal(5), z.literal(15)]).default(5),
  timeout: z.coerce.number().int().min(1000).max(30000).default(10000),
  isPublic: z.boolean().default(true),
  isPaused: z.boolean().default(false),
  headers: z.record(z.string(), z.string()).optional(),
});

export const updateMonitorSchema = createMonitorSchema.partial();

export const createAlertChannelSchema = z.object({
  type: alertTypeEnum,
  targetUrl: z
    .string()
    .trim()
    .url("Webhook URL must be valid")
    .refine(
      (v) => v.startsWith("https://") || v.startsWith("http://"),
      "Webhook URL must use HTTP or HTTPS"
    ),
  isEnabled: z.boolean().default(true),
});

export const updateAlertChannelSchema = createAlertChannelSchema.partial();

export const updateSettingsSchema = z.object({
  statusPageSlug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Slug must be at least 3 characters")
    .max(40, "Slug must be under 40 characters")
    .regex(
      /^[a-z0-9-]+$/,
      "Slug may only contain lowercase letters, numbers, and hyphens"
    ),
});
