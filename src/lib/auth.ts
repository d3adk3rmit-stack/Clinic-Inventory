import crypto from "crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "ci_session";

export interface SessionUser {
  userId: string;
  name: string;
  email: string;
  role: string;
}

function getSecret(): string {
  return process.env.SESSION_SECRET || "dev-only-clinic-inventory-secret-change-me";
}

export function createSessionToken(payload: SessionUser): string {
  const data = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(data)
    .digest("base64url");
  return `${data}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionUser | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [data, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getSecret())
    .update(data)
    .digest("base64url");

  if (sig !== expectedSig) return null;

  try {
    return JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as SessionUser;
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  return verifySessionToken(store.get(SESSION_COOKIE)?.value);
}
