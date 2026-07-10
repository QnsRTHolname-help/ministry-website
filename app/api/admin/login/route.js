import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import Admin from "@/lib/models/Admin";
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

    await connectDb();

    let admin = await Admin.findOne({ email: normalizedEmail });

    if (!admin && normalizedEmail === process.env.ADMIN_EMAIL?.toLowerCase() && plainPassword === process.env.ADMIN_PASSWORD) {
      admin = await Admin.create({
        name: "Owner Admin",
        email: normalizedEmail,
        password: await bcrypt.hash(plainPassword, 12),
        role: "owner"
      });
    }

    if (!admin || admin.isActive === false) {
      return NextResponse.json({ message: "Invalid admin credentials." }, { status: 401 });
    }

    const valid = await bcrypt.compare(plainPassword, admin.password);
    if (!valid) {
      return NextResponse.json({ message: "Invalid admin credentials." }, { status: 401 });
    }

    admin.lastLoginAt = new Date();
    await admin.save();

    const token = signAdminToken(admin);
    const response = NextResponse.json({ ok: true, admin: { email: admin.email } });
    response.cookies.set(getAuthCookieName(), token, getAuthCookieOptions());
    return response;
  } catch (error) {
    const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const envPassword = process.env.ADMIN_PASSWORD;

    if (normalizedEmail && plainPassword && normalizedEmail === envEmail && plainPassword === envPassword) {
      const token = signAdminToken({ _id: "env-admin", email: normalizedEmail });
      const response = NextResponse.json({
        ok: true,
        admin: { email: normalizedEmail },
        warning: "Signed in with environment credentials because the database is not reachable."
      });
      response.cookies.set(getAuthCookieName(), token, getAuthCookieOptions());
      return response;
    }

    const dbError = error?.message || "Unknown error";

    // Log the full error server-side for Vercel function logs
    console.error("[Admin Login Error]", {
      message: dbError,
      stack: error?.stack,
      name: error?.name,
      code: error?.code,
      hasMongoUri: !!process.env.MONGODB_URI,
      hasJwtSecret: !!process.env.JWT_SECRET,
      hasAdminEmail: !!process.env.ADMIN_EMAIL,
      hasAdminPassword: !!process.env.ADMIN_PASSWORD,
      hasDnsServers: !!process.env.MONGODB_DNS_SERVERS
    });

    const missingVars = [];
    if (!process.env.MONGODB_URI) missingVars.push("MONGODB_URI");
    if (!process.env.JWT_SECRET) missingVars.push("JWT_SECRET");
    if (!process.env.ADMIN_EMAIL) missingVars.push("ADMIN_EMAIL");
    if (!process.env.ADMIN_PASSWORD) missingVars.push("ADMIN_PASSWORD");

    let hint = "Check your environment variables in Vercel project settings.";
    if (missingVars.length > 0) {
      hint = `Missing environment variables in Vercel: ${missingVars.join(", ")}`;
    } else if (dbError.includes("MONGODB_URI is not set")) {
      hint = "Add MONGODB_URI to your Vercel environment variables.";
    } else if (dbError.includes("ENOTFOUND") || dbError.includes("getaddrinfo")) {
      hint = "MongoDB Atlas hostname not found. Check your connection string and ensure MONGODB_DNS_SERVERS is set in Vercel.";
    } else if (dbError.toLowerCase().includes("authentication failed") || dbError.includes("bad auth") || dbError.includes("AuthMechanism")) {
      hint = "MongoDB username or password is incorrect in your connection string. Double-check the credentials in your MONGODB_URI in Vercel.";
    } else if (dbError.includes("whitelist") || dbError.includes("IP") || dbError.includes("NetworkAccess")) {
      hint = "Whitelist all IPs (0.0.0.0/0) in MongoDB Atlas Network Access for Vercel.";
    } else if (dbError.includes("timed out") || dbError.includes("timeout")) {
      hint = "MongoDB connection timed out. Check Atlas Network Access and MONGODB_DNS_SERVERS.";
    } else if (dbError.includes("Invalid IP address")) {
      hint = "Your MONGODB_DNS_SERVERS env var in Vercel is set to the MongoDB URI instead of DNS server IPs (8.8.8.8,1.1.1.1). Fix it in Vercel project settings.";
    } else if (dbError.includes("bad scheme") || dbError.includes("Invalid scheme") || dbError.includes("Invalid connection string")) {
      hint = "Your MONGODB_URI format looks wrong. It should start with mongodb:// or mongodb+srv://";
    }

    // Sanitize error to avoid leaking connection string credentials
    const sanitizedError = dbError.replace(/(mongodb(?:\+srv)?:\/\/)[^@\s]+@/g, "$1***:***@");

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
