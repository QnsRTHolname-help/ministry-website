import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAdminFromRequest } from "@/lib/auth";
import { getSiteSettings } from "@/lib/data";
import { updateLocalSettings } from "@/lib/localStore";

export async function GET() {
  const settings = await getSiteSettings();
  return NextResponse.json({ settings });
}

export async function PUT(request) {
  const admin = getAdminFromRequest(request);
  if (!admin) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  let body;

  try {
    body = await request.json();

    if (!String(body.heroTitle || "").trim() || !String(body.heroDescription || "").trim()) {
      return NextResponse.json({ message: "Homepage title and description are required." }, { status: 400 });
    }

    // Upsert the SiteSettings (single-row config store with JSON data column)
    const existing = await prisma.siteSettings.findFirst({ orderBy: { createdAt: "asc" } });

    let settings;
    if (existing) {
      settings = await prisma.siteSettings.update({
        where: { id: existing.id },
        data: { data: body }
      });
    } else {
      settings = await prisma.siteSettings.create({
        data: { data: body }
      });
    }

    return NextResponse.json({
      settings: {
        ...settings.data,
        _id: settings.id,
        createdAt: settings.createdAt.toISOString(),
        updatedAt: settings.updatedAt.toISOString()
      }
    });
  } catch {
    if (!body) return NextResponse.json({ message: "Unable to update settings." }, { status: 503 });
    const settings = await updateLocalSettings(body);
    return NextResponse.json({ settings, storage: "local" });
  }
}
