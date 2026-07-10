import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAdminFromRequest } from "@/lib/auth";

export async function GET(request) {
  const admin = getAdminFromRequest(request);
  if (!admin) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  try {
    const [count, latest] = await Promise.all([
      prisma.contactSubmission.count({ where: { isRead: false, isArchived: { not: true } } }),
      prisma.contactSubmission.findFirst({
        where: { isRead: false, isArchived: { not: true } },
        orderBy: { createdAt: "desc" },
        select: { id: true, name: true, subject: true }
      })
    ]);

    return NextResponse.json({
      count,
      latest: latest ? {
        _id: latest.id,
        name: latest.name,
        subject: latest.subject
      } : null
    });
  } catch (error) {
    console.error("Error fetching unread count:", error);
    return NextResponse.json({ message: "Failed to fetch unread count" }, { status: 500 });
  }
}
