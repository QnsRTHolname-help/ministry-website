import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAdminFromRequest } from "@/lib/auth";
import { serializeRetreat } from "@/lib/data";
import { createLocalRetreat, getLocalRetreats } from "@/lib/localStore";

export async function GET() {
  try {
    const retreats = await prisma.retreat.findMany({ orderBy: { date: "asc" } });
    return NextResponse.json({ retreats: retreats.map(serializeRetreat) });
  } catch {
    const retreats = await getLocalRetreats();
    return NextResponse.json({ retreats, storage: "local" });
  }
}

export async function POST(request) {
  const admin = getAdminFromRequest(request);
  if (!admin) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  let body;

  try {
    body = await request.json();
    const required = ["title", "description", "date", "location"];
    const missing = required.find((field) => !String(body[field] || "").trim());

    if (missing) {
      return NextResponse.json({ message: `${missing} is required.` }, { status: 400 });
    }

    const retreat = await prisma.retreat.create({
      data: {
        title: body.title.trim(),
        description: body.description.trim(),
        date: new Date(body.date),
        location: body.location.trim(),
        image: body.image || "",
        registrationEnabled: body.registrationEnabled || false,
        googleSheetWebhook: body.googleSheetWebhook || ""
      }
    });

    return NextResponse.json({ retreat: serializeRetreat(retreat) }, { status: 201 });
  } catch {
    if (!body) return NextResponse.json({ message: "Unable to create retreat." }, { status: 503 });

    const retreat = await createLocalRetreat({
      title: body.title.trim(),
      description: body.description.trim(),
      date: body.date,
      location: body.location.trim(),
      image: body.image || ""
    });
    return NextResponse.json({ retreat, storage: "local" }, { status: 201 });
  }
}
