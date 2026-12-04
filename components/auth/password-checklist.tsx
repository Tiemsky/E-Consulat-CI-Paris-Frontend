"use client";

import { Check, Circle, X } from "lucide-react";
import { useI18n } from "@/components/i18n/locale-provider";
import type { MessageKey } from "@/lib/i18n/messages";
import { passwordRuleStates, type PasswordRuleState } from "@/lib/password-rules";

const icons = { met: Check, missing: X, idle: Circle } as const;
const tones: Record<PasswordRuleState, string> = { met: "text-emerald-700", missing: "text-red-700", idle: "text-[#52645c]" };

/** Liste visible dès l'arrivée sur l'écran : les règles se lisent avant de taper, pas après un échec. */
export function PasswordChecklist({ value }: { value: string }) {
  const { t } = useI18n();
  const states = passwordRuleStates(value);
  const met = states.filter((rule) => rule.state === "met").length;
  const announcement = value === "" ? "" : t("pw.progress", { met, total: states.length });

  return (
    <div className="-mt-2">
      <ul className="space-y-1">
        {states.map(({ key, state }) => {
          const Icon = icons[state];
          return (
            <li key={key} className={`flex items-center gap-2 text-sm ${tones[state]}`}>
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              <span>{t(`pw.rule.${key}` as MessageKey)}</span>
            </li>
          );
        })}
      </ul>
      <p className="sr-only" aria-live="polite">{announcement}</p>
    </div>
  );
}

/** N'apparaît qu'une fois la confirmation commencée. */
export function PasswordMismatch({ password, confirmation }: { password: string; confirmation: string }) {
  const { t } = useI18n();
  if (confirmation === "" || password === confirmation) return null;
  return <p role="alert" className="-mt-2 text-sm text-red-700">{t("pw.mismatch")}</p>;
}
