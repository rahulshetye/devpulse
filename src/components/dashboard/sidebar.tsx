"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  Activity,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";

type SidebarProps = {
  userName?: string | null;
  statusPageSlug?: string | null;
};

export function Sidebar({ userName, statusPageSlug }: SidebarProps) {
  const pathname = usePathname();

  const links = [
    { href: "/dashboard", label: "Monitors", icon: LayoutDashboard },
    { href: "/settings", label: "Settings & Alerts", icon: Settings },
  ];

  return (
    <aside className="flex w-full flex-col border-b border-zinc-800/80 bg-zinc-950 md:min-h-screen md:w-64 md:border-b-0 md:border-r">
      <div className="flex h-14 items-center gap-2 border-b border-zinc-800/80 px-5 font-semibold tracking-tight">
        <Activity className="h-5 w-5 text-emerald-400" />
        <span>DevPulse</span>
      </div>

      <nav className="flex flex-1 flex-row gap-1 p-3 md:flex-col">
        {links.map((item) => {
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition",
                active
                  ? "bg-zinc-900 text-emerald-400"
                  : "text-zinc-400 hover:bg-zinc-900/60 hover:text-zinc-100"
              )}
            >
              <item.icon className="h-4 w-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}

        {statusPageSlug && (
          <Link
            href={`/status/${statusPageSlug}`}
            target="_blank"
            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-zinc-400 transition hover:bg-zinc-900/60 hover:text-zinc-100"
          >
            <ExternalLink className="h-4 w-4" />
            <span>Status Page</span>
          </Link>
        )}
      </nav>

      <div className="hidden border-t border-zinc-800/80 p-4 md:block">
        <div className="mb-3 truncate text-xs text-zinc-400">
          {userName ?? "Developer"}
        </div>
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/" })}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-zinc-400 transition hover:bg-zinc-900 hover:text-zinc-100"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
