import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import RetreatRegistration from "@/lib/models/RetreatRegistration";
import { getAdminFromRequest } from "@/lib/auth";

export async function GET(request, { params }) {
  const admin = getAdminFromRequest(request);
  if (!admin) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  try {
    await connectDb();
    const registrations = await RetreatRegistration.find({ retreat: id })
      .sort({ createdAt: -1 })
      .lean();

    const serialized = registrations.map((reg) => ({
      ...reg,
      _id: reg._id.toString(),
      retreat: reg.retreat.toString(),
      createdAt: reg.createdAt instanceof Date ? reg.createdAt.toISOString() : reg.createdAt,
      updatedAt: reg.updatedAt instanceof Date ? reg.updatedAt.toISOString() : reg.updatedAt
    }));

    return NextResponse.json({ registrations: serialized });
  } catch (error) {
    console.error("Error fetching registrations:", error);
    return NextResponse.json({ message: "Failed to fetch registrations" }, { status: 500 });
  }
}
