import { NextResponse } from "next/server";
import { backendUrl } from "@/lib/backend";

const BACKEND = backendUrl();

export async function GET() {
  try {
    const res = await fetch(`${BACKEND}/api/health`, {
      cache: "no-store",
      headers: {
        "ngrok-skip-browser-warning": "true",
      },
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json(
      { status: "unavailable", error: "Backend unreachable" },
      { status: 503 }
    );
  }
}