import { cookies } from "next/headers";

/**
 * Where the API lives. `API_URL` is the private name (use it on Vercel if the NEXT_PUBLIC_ prefix is refused);
 * NEXT_PUBLIC_API_URL still works. Only server routes read it, so it is never sent to the browser.
 */
export function backendUrl(): string {
  return (process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/+$/, "");
}

/** Headers for a server-side call to the API: the signed-in user's token, read from the httpOnly cookie. */
export async function backendHeaders(extra: Record<string, string> = {}): Promise<Record<string, string>> {
  const token = (await cookies()).get("taxease_token")?.value;
  return {
    "ngrok-skip-browser-warning": "true",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
}
