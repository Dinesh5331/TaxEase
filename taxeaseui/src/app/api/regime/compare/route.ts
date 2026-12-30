import { NextResponse } from "next/server";
import { backendHeaders, backendUrl } from "@/lib/backend";

const BACKEND = backendUrl();

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const res = await fetch(`${BACKEND}/api/regime/compare`, {
      method: "POST",
      headers: await backendHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({ detail: "Unknown backend error" }));
    if (!res.ok) {
      const error = typeof data.detail === "string" ? data.detail : "Could not compare the regimes";
      return NextResponse.json({ error }, { status: res.status });
    }
    return NextResponse.json(data);
  } catch (error) {
    console.error("[/api/regime/compare] error:", error);
    return NextResponse.json({ error: "Failed to reach TaxAssist backend" }, { status: 503 });
  }
}
