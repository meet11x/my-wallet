import { NextRequest, NextResponse } from "next/server";
import {
  createSessionToken,
  hashPassword,
  normalizeEmail,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
} from "@/lib/auth";
import { createUser, findUserByEmail, readState } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      email?: string;
      password?: string;
      name?: string;
    };

    const email = normalizeEmail(body.email || "");
    const password = body.password || "";
    const name = (body.name || "").trim().slice(0, 60);

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Enter a valid email address" },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }

    const existing = await findUserByEmail(email);
    if (existing) {
      return NextResponse.json(
        { error: "Account already exists. Please sign in." },
        { status: 409 }
      );
    }

    await createUser({
      email,
      name: name || email.split("@")[0],
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    });

    // Initialize user's roadmap state with their login email as notification email
    await readState(email);

    const token = createSessionToken(email);
    const res = NextResponse.json({ ok: true, email });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: SESSION_MAX_AGE_SECONDS,
      path: "/",
    });
    return res;
  } catch (error) {
    console.error("POST /api/auth/register error:", error);
    return NextResponse.json(
      { error: "Registration failed" },
      { status: 500 }
    );
  }
}
