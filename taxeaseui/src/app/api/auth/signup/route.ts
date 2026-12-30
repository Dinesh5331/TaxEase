import { NextResponse } from "next/server";
import { backendUrl } from "@/lib/backend";

const BACKEND = backendUrl();

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const res = await fetch(`${BACKEND}/api/auth/signup`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "true",
      },
      body: JSON.stringify({
        name: body.name,
        email: body.email,
        password: body.password,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      return NextResponse.json(
        { error: data.detail ?? "Signup failed" },
        { status: res.status }
      );
    }
    const response = NextResponse.json({ user: data.user });
    response.cookies.set("taxease_token", data.access_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });
    return response;
  } catch {
    return NextResponse.json(
      { error: "Could not reach auth server. Is the backend running?" },
      { status: 503 }
    );
  }
}