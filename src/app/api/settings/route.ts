import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { updateSettingsSchema } from "@/lib/validations";

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = updateSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const conflict = await db.user.findFirst({
    where: {
      statusPageSlug: parsed.data.statusPageSlug,
      NOT: { id: session.user.id },
    },
    select: { id: true },
  });

  if (conflict) {
    return NextResponse.json(
      { error: "That status page slug is already taken." },
      { status: 409 }
    );
  }

  const user = await db.user.update({
    where: { id: session.user.id },
    data: { statusPageSlug: parsed.data.statusPageSlug },
    select: { id: true, statusPageSlug: true },
  });

  return NextResponse.json({ user });
}
