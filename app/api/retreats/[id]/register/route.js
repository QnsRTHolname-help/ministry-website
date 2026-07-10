import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function POST(request, { params }) {
  try {
    const { id } = await params;
    const body = await request.json();

    // Basic validation
    if (!body.name || !body.email || !body.guests) {
      return NextResponse.json({ message: "Name, email, and number of guests are required." }, { status: 400 });
    }

    const retreat = await prisma.retreat.findUnique({ where: { id } });

    if (!retreat) {
      return NextResponse.json({ message: "Retreat not found." }, { status: 404 });
    }

    if (!retreat.registrationEnabled) {
      return NextResponse.json({ message: "Registration is not enabled for this retreat." }, { status: 403 });
    }

    // Save registration to database
    const registration = await prisma.retreatRegistration.create({
      data: {
        retreatId: retreat.id,
        retreatTitle: retreat.title,
        name: body.name.trim(),
        email: body.email.trim().toLowerCase(),
        phone: (body.phone || "").trim(),
        guests: Number(body.guests) || 1,
        notes: (body.notes || "").trim(),
        meta: {
          ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || request.headers.get("cf-connecting-ip") || "",
          userAgent: request.headers.get("user-agent") || ""
        }
      }
    });

    // Send to Google Sheets Webhook if configured
    if (retreat.googleSheetWebhook) {
      try {
        const payload = {
          retreatId: retreat.id,
          retreatTitle: retreat.title,
          retreatDate: retreat.date,
          registrationId: registration.id,
          name: body.name,
          email: body.email,
          phone: body.phone || "",
          guests: body.guests,
          notes: body.notes || "",
          timestamp: new Date().toISOString()
        };

        const googleResponse = await fetch(retreat.googleSheetWebhook, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(5000)
        });

        if (!googleResponse.ok) {
          console.error("Google Sheets webhook returned error:", await googleResponse.text());
        }
      } catch (err) {
        console.error("Failed to ping Google Sheets webhook:", err);
      }
    }

    return NextResponse.json({ message: "Registration successful", registrationId: registration.id }, { status: 201 });
  } catch (error) {
    console.error("Registration error:", error);
    return NextResponse.json({ message: "An error occurred during registration." }, { status: 500 });
  }
}
