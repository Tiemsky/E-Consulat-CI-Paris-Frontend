"use client";

import { CircleAlert, LoaderCircle } from "lucide-react";
import { useI18n } from "@/components/i18n/locale-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { MessageKey } from "@/lib/i18n/messages";

const statusTones: Record<string, string> = {
  draft: "border-[#d9e2da] bg-[#f4f7f3] text-[#526456]",
  awaiting_payment: "border-[#f2d4a7] bg-[#fff7e9] text-[#9a5a12]",
  submitted: "border-[#cfe2f4] bg-[#f0f7fd] text-[#27608a]",
  in_review: "border-[#cfe2f4] bg-[#f0f7fd] text-[#27608a]",
  returned: "border-[#f2d4a7] bg-[#fff7e9] text-[#9a5a12]",
  approved: "border-[#cce6d4] bg-[#eff9f1] text-[#267040]",
  rejected: "border-[#f1d0cc] bg-[#fff3f1] text-[#a33d33]",
  accepted: "border-[#cce6d4] bg-[#eff9f1] text-[#267040]",
  validated: "border-[#cce6d4] bg-[#eff9f1] text-[#267040]",
};

export function StatusBadge({ status }: { status: string }) {
  const { t } = useI18n();
  const known = status in statusTones;
  return (
    <Badge variant="outline" className={`h-6 rounded-full px-2.5 font-semibold ${statusTones[status] ?? statusTones.draft}`}>
      {known ? t(`status.${status}` as MessageKey) : status}
    </Badge>
  );
}

export function PageHeader({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow ? <p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#8b9488]">{eyebrow}</p> : null}
        <h1 className="mt-1 text-2xl font-semibold tracking-[-.03em] text-[#23392b]">{title}</h1>
        {description ? <p className="mt-1.5 max-w-2xl text-sm leading-6 text-[#6c7a6f]">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

const statTones = {
  green: "bg-[#eaf4ec] text-[#35744a]",
  blue: "bg-[#edf4fa] text-[#3b7194]",
  orange: "bg-[#fff3e3] text-[#b87825]",
} as const;

export function StatCard({ label, value, icon, tone = "green", loading = false }: { label: string; value: number | string; icon: React.ReactNode; tone?: keyof typeof statTones; loading?: boolean }) {
  return (
    <Card className="rounded-[20px] border-0 bg-white shadow-[0_8px_24px_-22px_rgba(28,54,38,.4)] ring-1 ring-[#e8ebe4]">
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#7c897e]">{label}</p>
            <p className="mt-2 text-[28px] leading-none font-semibold tracking-[-.06em] text-[#233a2b]">{loading ? "—" : value}</p>
          </div>
          <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${statTones[tone]}`}>{icon}</span>
        </div>
      </CardContent>
    </Card>
  );
}

export function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <Card className={`rounded-[22px] border-0 bg-white shadow-[0_10px_32px_-26px_rgba(28,54,38,.36)] ring-1 ring-[#e8ebe4] ${className}`}>
      <CardContent className="p-0">{children}</CardContent>
    </Card>
  );
}

export function LoadingBlock() {
  const { t } = useI18n();
  return (
    <div role="status" className="grid min-h-48 place-items-center px-4">
      <p className="inline-flex items-center gap-3 text-sm font-medium text-[#66766a]">
        <LoaderCircle className="size-5 animate-spin text-[#16824a]" aria-hidden="true" />
        {t("common.loading")}
      </p>
    </div>
  );
}

export function EmptyBlock({ message }: { message: string }) {
  return <p className="grid min-h-40 place-items-center px-4 text-center text-sm text-[#7d897f]">{message}</p>;
}

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { t } = useI18n();
  if (!message) return null;
  return (
    <div role="alert" className="mb-5 flex flex-col gap-3 rounded-2xl border border-[#f0d3cf] bg-[#fff5f3] p-4 text-sm text-[#8f342d] sm:flex-row sm:items-center sm:justify-between">
      <span className="inline-flex items-start gap-2"><CircleAlert className="mt-0.5 size-4 shrink-0" />{message}</span>
      {onRetry ? <Button variant="outline" size="sm" onClick={onRetry} className="border-[#e7c5c0] bg-white text-[#8f342d]">{t("common.retry")}</Button> : null}
    </div>
  );
}

export function SuccessBanner({ message }: { message: string }) {
  if (!message) return null;
  return <p role="status" className="mb-5 rounded-2xl border border-[#cce6d4] bg-[#eff9f1] p-4 text-sm text-[#267040]">{message}</p>;
}

export function Pagination({ page, lastPage, onChange }: { page: number; lastPage: number; onChange: (page: number) => void }) {
  const { t } = useI18n();
  if (lastPage <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-3 border-t border-[#edf0e9] px-4 py-3.5 sm:px-5">
      <p className="text-xs text-[#869188]">{t("common.page", { page, last: lastPage })}</p>
      <div className="flex gap-2">
        <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>{t("common.previous")}</Button>
        <Button type="button" variant="outline" size="sm" disabled={page >= lastPage} onClick={() => onChange(page + 1)}>{t("common.next")}</Button>
      </div>
    </div>
  );
}

export const inputClass =
  "h-11 w-full rounded-xl border border-[#e5e9e1] bg-[#fbfcf9] px-3.5 text-sm outline-none transition placeholder:text-[#9ba59a] focus:border-[#16824a] focus:ring-4 focus:ring-[#16824a]/10";

export function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="block text-xs font-semibold text-[#52675a]">
      {label}
      <span className="mt-1.5 block">{children}</span>
    </label>
  );
}
