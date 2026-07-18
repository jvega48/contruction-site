import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";

export async function GET() {
  const user = await requireApiSession();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({
    data: { id: user.id, email: user.email, fullName: user.fullName, role: user.role },
  });
}
