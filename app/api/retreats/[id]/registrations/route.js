import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAdminFromRequest } from "@/lib/auth";

function serializeRegistration(reg) {
  return {
    ...reg,
    _id: reg.id,
    retreat: reg.retreatId,
    createdAt: reg.createdAt instanceof Date ? reg.createdAt.toISOString() : reg.createdAt,
    updatedAt: reg.updatedAt instanceof Date ? reg.updatedAt.toISOString() : reg.updatedAt
  };
}

export async function GET(request, { params }) {
  const admin = getAdminFromRequest(request);
  if (!admin) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  try {
    const registrations = await prisma.retreatRegistration.findMany({
      where: { retreatId: id },
      orderBy: { createdAt: "desc" }
    });

    return NextResponse.json({ registrations: registrations.map(serializeRegistration) });
  } catch (error) {
    console.error("Error fetching registrations:", error);
    return NextResponse.json({ message: "Failed to fetch registrations" }, { status: 500 });
  }
}
