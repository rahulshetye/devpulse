import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      statusPageSlug?: string | null;
    } & DefaultSession["user"];
  }
}
