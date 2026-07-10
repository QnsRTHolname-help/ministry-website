import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAuthCookieName, getAuthCookieOptions, signAdminToken } from "@/lib/auth";

export async function POST(request) {
  let normalizedEmail = "";
  let plainPassword = "";

  try {
    const { email, password } = await request.json();
    normalizedEmail = String(email || "").trim().toLowerCase();
    plainPassword = String(password || "");

    if (!normalizedEmail || !plainPassword) {
      return NextResponse.json({ message: "Email and password are required." }, { status: 400 });
    }

    let admin = await prisma.admin.findUnique({ where: { email: normalizedEmail } });

    if (!admin && normalizedEmail === process.env.ADMIN_EMAIL?.toLowerCase() && plainPassword === process.env.ADMIN_PASSWORD) {
      admin = await prisma.admin.create({
        data: {
          name: "Owner Admin",
          email: normalizedEmail,
          password: await bcrypt.hash(plainPassword, 12),
          role: "owner"
        }
      });
    }

    if (!admin || admin.isActive === false) {
      return NextResponse.json({ message: "Invalid admin credentials." }, { status: 401 });
    }

    const valid = await bcrypt.compare(plainPassword, admin.password);
    if (!valid) {
      return NextResponse.json({ message: "Invalid admin credentials." }, { status: 401 });
    }

    admin = await prisma.admin.update({
      where: { id: admin.id },
      data: { lastLoginAt: new Date() }
    });

    const token = signAdminToken(admin);
    const response = NextResponse.json({ ok: true, admin: { email: admin.email } });
    response.cookies.set(getAuthCookieName(), token, getAuthCookieOptions());
    return response;
  } catch (error) {
    const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const envPassword = process.env.ADMIN_PASSWORD;

    if (normalizedEmail && plainPassword && normalizedEmail === envEmail && plainPassword === envPassword) {
      const token = signAdminToken({ id: "env-admin", email: normalizedEmail });
      const response = NextResponse.json({
        ok: true,
        admin: { email: normalizedEmail },
        warning: "Signed in with environment credentials because the database is not reachable."
      });
      response.cookies.set(getAuthCookieName(), token, getAuthCookieOptions());
      return response;
    }

    const dbError = error?.message || "Unknown error";

    console.error("[Admin Login Error]", {
      message: dbError,
      stack: error?.stack,
      name: error?.name,
      code: error?.code,
      hasDbUrl: !!process.env.DATABASE_URL,
      hasJwtSecret: !!process.env.JWT_SECRET,
      hasAdminEmail: !!process.env.ADMIN_EMAIL,
      hasAdminPassword: !!process.env.ADMIN_PASSWORD
    });

    const missingVars = [];
    if (!process.env.DATABASE_URL) missingVars.push("DATABASE_URL");
    if (!process.env.JWT_SECRET) missingVars.push("JWT_SECRET");
    if (!process.env.ADMIN_EMAIL) missingVars.push("ADMIN_EMAIL");
    if (!process.env.ADMIN_PASSWORD) missingVars.push("ADMIN_PASSWORD");

    let hint = "Check your environment variables in Vercel project settings.";
    if (missingVars.length > 0) {
      hint = `Missing environment variables in Vercel: ${missingVars.join(", ")}`;
    } else if (dbError.includes("DATABASE_URL") || dbError.includes("is not set")) {
      hint = "Add DATABASE_URL to your Vercel environment variables.";
    } else if (dbError.includes("ENOTFOUND") || dbError.includes("getaddrinfo")) {
      hint = "Database hostname not found. Check your connection string.";
    } else if (dbError.toLowerCase().includes("authentication failed") || dbError.includes("password auth") || dbError.includes("role")) {
      hint = "Database username or password is incorrect in your DATABASE_URL. Check your Neon credentials.";
    } else if (dbError.includes("does not exist") || dbError.includes("database") && dbError.includes("exist")) {
      hint = "The database name in your connection string does not exist in Neon.";
    } else if (dbError.includes("timed out") || dbError.includes("timeout")) {
      hint = "Database connection timed out. Check your Neon connection string.";
    }

    const sanitizedError = dbError.replace(
      /(postgres(?:ql)?:\/\/)[^@\s]+@/g,
      "$1***:***@"
    );

    return NextResponse.json(
      {
        message: "Unable to sign in. Check the database connection and environment variables.",
        hint,
        missingVars,
        dbError: sanitizedError
      },
      { status: 503 }
    );
  }
}
