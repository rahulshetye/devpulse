export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const globalState = globalThis as unknown as {
    __devpulseSchedulerStarted?: boolean;
  };
  if (globalState.__devpulseSchedulerStarted) return;
  globalState.__devpulseSchedulerStarted = true;

  const port = process.env.PORT ?? "3000";
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret) {
    console.warn("[DevPulse] CRON_SECRET missing; internal scheduler disabled.");
    return;
  }

  // Run every 60 seconds after a 10s boot delay
  setTimeout(() => {
    const runCheck = async () => {
      try {
        await fetch(`http://127.0.0.1:${port}/api/cron/check`, {
          headers: { Authorization: `Bearer ${cronSecret}` },
          cache: "no-store",
        });
      } catch (err) {
        console.error("[DevPulse] Scheduled check failed:", err);
      }
    };

    runCheck();
    setInterval(runCheck, 60_000);
  }, 10_000);
}
