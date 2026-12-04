import type { MessageKey } from "@/lib/i18n/messages";

export type AuditEntry = {
  key: string;
  action: string;
  target_type: string;
  target_key: string;
  actor: { id: number; name: string; email: string } | null;
  before_state: Record<string, unknown> | null;
  after_state: Record<string, unknown> | null;
  created_at: string;
};

export const auditDomains = ["staff", "user", "configuration", "fee", "form_template", "issued_document_template"] as const;

export function auditDomainOf(action: string): string {
  return action.split(".")[0];
}

/** Libellé lisible d'une action ; à défaut de traduction, l'identifiant technique reste affiché. */
export function describeAuditAction(t: (key: MessageKey) => string, action: string): string {
  const key = `audit.action.${action}` as MessageKey;
  const label = t(key);
  return label === key ? action : label;
}
