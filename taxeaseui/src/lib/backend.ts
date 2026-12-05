import { cookies } from "next/headers";

/** Headers for a server-side call to the API: the signed-in user's token, read from the httpOnly cookie. */
export async function backendHeaders(extra: Record<string, string> = {}): Promise<Record<string, string>> {
  const token = (await cookies()).get("taxease_token")?.value;
  return {
    "ngrok-skip-browser-warning": "true",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
}
