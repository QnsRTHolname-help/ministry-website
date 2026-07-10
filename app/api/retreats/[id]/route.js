import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAdminFromRequest } from "@/lib/auth";
import { serializeRetreat } from "@/lib/data";
import { deleteLocalRetreat, updateLocalRetreat } from "@/lib/localStore";

export async function PUT(request, { params }) {
  const admin = getAdminFromRequest(request);
  if (!admin) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  let body;
  const { id } = await params;

  try {
    body = await request.json();
    const required = ["title", "description", "date", "location"];
    const missing = required.find((field) => !String(body[field] || "").trim());

    if (missing) {
      return NextResponse.json({ message: `${missing} is required.` }, { status: 400 });
    }

    const retreat = await prisma.retreat.update({
      where: { id },
      data: {
        title: body.title.trim(),
        description: body.description.trim(),
        date: new Date(body.date),
        location: body.location.trim(),
        image: body.image || "",
        registrationEnabled: body.registrationEnabled !== undefined ? body.registrationEnabled : false,
        googleSheetWebhook: body.googleSheetWebhook || ""
      }
    });

    return NextResponse.json({ retreat: serializeRetreat(retreat) });
  } catch (error) {
    if (error?.code === "P2025") {
      return NextResponse.json({ message: "Retreat not found." }, { status: 404 });
    }

    if (!body) return NextResponse.json({ message: "Unable to update retreat." }, { status: 503 });

    const retreat = await updateLocalRetreat(id, {
      title: body.title.trim(),
      description: body.description.trim(),
      date: body.date,
      location: body.location.trim(),
      image: body.image || ""
    });

    if (!retreat) return NextResponse.json({ message: "Retreat not found." }, { status: 404 });
    return NextResponse.json({ retreat, storage: "local" });
  }
}

export async function DELETE(request, { params }) {
  const admin = getAdminFromRequest(request);
  if (!admin) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  try {
    await prisma.retreat.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    await deleteLocalRetreat(id);
    return NextResponse.json({ ok: true, storage: "local" });
  }
}
