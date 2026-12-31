import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { assertSafeUrl } from "@/lib/ssrf";
import { updateAlertChannelSchema } from "@/lib/validations";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const existing = await db.alertChannel.findFirst({
    where: { id, userId: session.user.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Alert channel not found" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = updateAlertChannelSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  if (parsed.data.targetUrl) {
    await assertSafeUrl(parsed.data.targetUrl);
  }

  const channel = await db.alertChannel.update({
    where: { id },
    data: parsed.data,
  });

  return NextResponse.json({ channel });
}

export async function DELETE(_req: Request, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const existing = await db.alertChannel.findFirst({
    where: { id, userId: session.user.id },
    select: { id: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "Alert channel not found" }, { status: 404 });
  }

  await db.alertChannel.delete({ where: { id } });
  return NextResponse.json({ deleted: true });
}
