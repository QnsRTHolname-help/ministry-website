import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAdminFromRequest } from "@/lib/auth";
import { getSiteSettings } from "@/lib/data";
import { sendReplyEmail } from "@/lib/notificationChannels";

function serializeSubmission(sub) {
  return {
    ...sub,
    _id: sub.id,
    createdAt: sub.createdAt instanceof Date ? sub.createdAt.toISOString() : sub.createdAt,
    updatedAt: sub.updatedAt instanceof Date ? sub.updatedAt.toISOString() : sub.updatedAt,
    replies: (sub.replies || []).map((reply) => ({
      ...reply,
      _id: reply._id,
      sentAt: reply.sentAt instanceof Date ? reply.sentAt.toISOString() : reply.sentAt
    }))
  };
}

export async function GET(request) {
  const admin = getAdminFromRequest(request);
  if (!admin) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  try {
    const { searchParams } = new URL(request.url);
    const filter = searchParams.get("filter") || "active";
    const search = searchParams.get("search") || "";
    const where = {};

    if (filter === "unread") {
      where.isRead = false;
      where.isArchived = { not: true };
    } else if (filter === "archived") {
      where.isArchived = true;
    } else {
      where.isArchived = { not: true };
    }

    if (search.trim()) {
      where.OR = [
        { name: { contains: search.trim(), mode: "insensitive" } },
        { email: { contains: search.trim(), mode: "insensitive" } },
        { subject: { contains: search.trim(), mode: "insensitive" } },
        { message: { contains: search.trim(), mode: "insensitive" } }
      ];
    }

    const [submissions, total, unread, archived] = await Promise.all([
      prisma.contactSubmission.findMany({ where, orderBy: { createdAt: "desc" }, take: 100 }),
      prisma.contactSubmission.count(),
      prisma.contactSubmission.count({ where: { isRead: false, isArchived: { not: true } } }),
      prisma.contactSubmission.count({ where: { isArchived: true } })
    ]);

    return NextResponse.json({ submissions: submissions.map(serializeSubmission), totals: { total, unread, archived } });
  } catch (error) {
    console.error("Error fetching notifications:", error);
    return NextResponse.json({ message: "Failed to fetch notifications" }, { status: 500 });
  }
}

export async function PATCH(request) {
  const admin = getAdminFromRequest(request);
  if (!admin) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  try {
    const { id, action, markAllRead, replyBody } = await request.json();

    if (markAllRead || action === "markAllRead") {
      await prisma.contactSubmission.updateMany({
        where: { isRead: false, isArchived: { not: true } },
        data: { isRead: true, status: "read" }
      });
      return NextResponse.json({ success: true, message: "All marked as read" });
    }

    if (!id) {
      return NextResponse.json({ message: "ID is required" }, { status: 400 });
    }

    if (action === "reply") {
      const body = String(replyBody || "").trim();
      if (body.length < 3) {
        return NextResponse.json({ message: "Reply message is required." }, { status: 400 });
      }

      const submission = await prisma.contactSubmission.findUnique({ where: { id } });
      if (!submission) return NextResponse.json({ message: "Notification not found" }, { status: 404 });

      const settings = await getSiteSettings();
      const emailResult = await sendReplyEmail({
        submission: { ...submission, _id: submission.id },
        body,
        adminEmail: admin.email,
        settings
      });

      const replies = [...(submission.replies || []), {
        body,
        sentTo: submission.email,
        sentBy: admin.email,
        sentAt: new Date(),
        deliveryStatus: emailResult.status
      }];

      const updated = await prisma.contactSubmission.update({
        where: { id },
        data: {
          isRead: true,
          status: "replied",
          replies
        }
      });

      return NextResponse.json({ success: true, notification: serializeSubmission(updated) });
    }

    let updateData = { isRead: true, status: "read" };

    if (action === "unread") updateData = { isRead: false, status: "new" };
    if (action === "archive") updateData = { isArchived: true, isRead: true, status: "archived" };
    if (action === "unarchive") updateData = { isArchived: false, status: "read" };

    try {
      const updated = await prisma.contactSubmission.update({
        where: { id },
        data: updateData
      });
      return NextResponse.json({ success: true, notification: serializeSubmission(updated) });
    } catch {
      return NextResponse.json({ message: "Notification not found" }, { status: 404 });
    }
  } catch (error) {
    console.error("Error updating notification:", error);
    return NextResponse.json({ message: "Failed to update notification" }, { status: 500 });
  }
}

export async function DELETE(request) {
  const admin = getAdminFromRequest(request);
  if (!admin) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  try {
    const { id } = await request.json();
    if (!id) return NextResponse.json({ message: "ID is required" }, { status: 400 });

    try {
      await prisma.contactSubmission.delete({ where: { id } });
      return NextResponse.json({ success: true, message: "Notification deleted" });
    } catch {
      return NextResponse.json({ message: "Notification not found" }, { status: 404 });
    }
  } catch (error) {
    console.error("Error deleting notification:", error);
    return NextResponse.json({ message: "Failed to delete notification" }, { status: 500 });
  }
}
