/** Rôles exposés par l'API Paris (`UserRole`). */
export type UserRole = "citizen" | "agent" | "supervisor" | "consular_admin";

const homeByRole: Record<UserRole, string> = {
  citizen: "/dashboard",
  agent: "/staff",
  supervisor: "/staff",
  consular_admin: "/admin",
};

export function isKnownRole(role: string | undefined | null): role is UserRole {
  return role === "citizen" || role === "agent" || role === "supervisor" || role === "consular_admin";
}

/** Espace d'atterrissage d'un rôle ; un rôle inconnu retombe sur l'espace usager. */
export function homeForRole(role: string | undefined | null): string {
  return isKnownRole(role) ? homeByRole[role] : "/dashboard";
}

export function isStaffRole(role: string | undefined | null): boolean {
  return role === "agent" || role === "supervisor";
}
