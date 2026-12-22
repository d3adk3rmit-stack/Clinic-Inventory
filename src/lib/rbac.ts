export type Role = "ADMIN" | "PIC" | string;

export function isAdmin(role?: string | null): boolean {
  return role?.toLowerCase() === "admin";
}

export function isClinicPic(role?: string | null): boolean {
  const r = role?.toLowerCase();
  return r === "pic" || r === "clinic pic" || r === "user" || r === "staff";
}

/**
 * Use inside API Route Handlers to block non-admin requests.
 * Example:
 *   const denied = requireAdminResponse(session?.user?.role);
 *   if (denied) return denied;
 */
export function requireAdminResponse(role?: string | null): Response | null {
  if (!isAdmin(role)) {
    return new Response(
      JSON.stringify({ error: "Forbidden: Admin access required." }),
      { status: 403, headers: { "Content-Type": "application/json" } }
    );
  }
  return null;
}
