/** Les cinq conditions d'un nouveau mot de passe, dans l'ordre d'affichage. */
export const passwordRuleKeys = ["length", "uppercase", "lowercase", "digit", "special"] as const;

export type PasswordRuleKey = (typeof passwordRuleKeys)[number];

export const passwordMinLength = 10;

/** Classes Unicode : une lettre accentuée compte comme majuscule/minuscule, l'espace comme caractère spécial. */
const checks: Record<PasswordRuleKey, (value: string) => boolean> = {
  length: (value) => value.length >= passwordMinLength,
  uppercase: (value) => /\p{Lu}/u.test(value),
  lowercase: (value) => /\p{Ll}/u.test(value),
  digit: (value) => /\p{N}/u.test(value),
  special: (value) => /[\p{P}\p{S}\p{Z}]/u.test(value),
};

export type PasswordRuleState = "idle" | "met" | "missing";

/** `idle` uniquement pour un champ vide : on n'accuse pas une saisie qui n'a pas commencé. */
export function passwordRuleStates(value: string): Array<{ key: PasswordRuleKey; state: PasswordRuleState }> {
  return passwordRuleKeys.map((key) => ({ key, state: value === "" ? "idle" : checks[key](value) ? "met" : "missing" }));
}

export function isPasswordValid(value: string): boolean {
  return passwordRuleKeys.every((key) => checks[key](value));
}

/** Deux champs vides ne sont pas une confirmation. */
export function isConfirmationValid(password: string, confirmation: string): boolean {
  return password !== "" && password === confirmation;
}

export function canSubmitPassword(password: string, confirmation: string): boolean {
  return isPasswordValid(password) && isConfirmationValid(password, confirmation);
}
