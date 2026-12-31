import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { assertSafeUrl } from "@/lib/ssrf";
import { createAlertChannelSchema } from "@/lib/validations";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const channels = await db.alertChannel.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ channels });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = createAlertChannelSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    await assertSafeUrl(parsed.data.targetUrl);

    const channel = await db.alertChannel.create({
      data: {
        userId: session.user.id,
        type: parsed.data.type,
        targetUrl: parsed.data.targetUrl,
        isEnabled: parsed.data.isEnabled,
      },
    });

    return NextResponse.json({ channel }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid webhook URL";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
