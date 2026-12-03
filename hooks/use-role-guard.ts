"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { homeForRole, type UserRole } from "@/lib/roles";

/**
 * Protège un espace : sans session on renvoie vers la connexion, avec un rôle non autorisé
 * vers l'espace propre à ce rôle. Retourne `true` uniquement quand l'accès est accordé.
 */
export function useRoleGuard(allowedRoles: readonly UserRole[]): boolean {
  const router = useRouter();
  const { user, isCheckingSession } = useAuth();
  const allowed = Boolean(user && (allowedRoles as readonly string[]).includes(user.role));

  useEffect(() => {
    if (isCheckingSession) return;
    if (!user) router.replace("/login");
    else if (!allowed) router.replace(homeForRole(user.role));
  }, [allowed, isCheckingSession, router, user]);

  return allowed;
}
