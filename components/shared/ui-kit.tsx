"use client";

import { CircleAlert, LoaderCircle } from "lucide-react";
import { useI18n } from "@/components/i18n/locale-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { MessageKey } from "@/lib/i18n/messages";

const statusTones: Record<string, string> = {
  draft: "bg-gray-100 text-gray-700",
  awaiting_payment: "bg-amber-100 text-amber-800",
  submitted: "bg-blue-100 text-blue-800",
  in_review: "bg-orange-100 text-orange-800",
  returned: "bg-yellow-100 text-yellow-800",
  approved: "bg-purple-100 text-purple-800",
  rejected: "bg-red-100 text-red-800",
  accepted: "bg-cyan-100 text-cyan-800",
  validated: "bg-green-100 text-green-800",
};

export function StatusBadge({ status }: { status: string }) {
  const { t } = useI18n();
  const known = status in statusTones;
  return (
    <Badge variant="outline" className={`h-6 rounded-full border-transparent px-2.5 font-semibold ${statusTones[status] ?? statusTones.draft}`}>
      {known ? t(`status.${status}` as MessageKey) : status}
    </Badge>
  );
}

export function PageHeader({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow ? <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">{eyebrow}</p> : null}
        <h1 className="text-theme-gradient mt-1 text-3xl font-bold">{title}</h1>
        <div className="mt-3 flex items-center gap-1.5" aria-hidden="true">
          <span className="bg-theme-bar h-1 w-16 rounded-full" />
          <span className="bg-theme-bar-secondary h-1 w-6 rounded-full" />
        </div>
        {description ? <p className="mt-3 max-w-2xl text-sm leading-6 text-gray-600">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

const statTones = {
  green: "bg-theme-tint text-theme-icon",
  blue: "bg-blue-50 text-blue-700",
  orange: "bg-amber-50 text-amber-700",
} as const;

export function StatCard({ label, value, icon, tone = "green", loading = false }: { label: string; value: number | string; icon: React.ReactNode; tone?: keyof typeof statTones; loading?: boolean }) {
  return (
    <Card className="rounded-xl border-0 bg-white shadow-sm ring-1 ring-gray-200 transition hover:shadow-md">
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-gray-500">{label}</p>
            <p className="mt-2 text-3xl leading-none font-bold text-gray-900">{loading ? "—" : value}</p>
          </div>
          <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${statTones[tone]}`}>{icon}</span>
        </div>
      </CardContent>
    </Card>
  );
}

export function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <Card className={`rounded-xl border-0 bg-white shadow-sm ring-1 ring-gray-200 ${className}`}>
      <CardContent className="p-0">{children}</CardContent>
    </Card>
  );
}

export function LoadingBlock() {
  const { t } = useI18n();
  return (
    <div role="status" className="grid min-h-48 place-items-center px-4">
      <p className="inline-flex items-center gap-3 text-sm font-medium text-gray-600">
        <LoaderCircle className="size-5 animate-spin text-theme-icon" aria-hidden="true" />
        {t("common.loading")}
      </p>
    </div>
  );
}

export function EmptyBlock({ message }: { message: string }) {
  return <p className="grid min-h-40 place-items-center px-4 text-center text-sm text-gray-500">{message}</p>;
}

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { t } = useI18n();
  if (!message) return null;
  return (
    <div role="alert" className="mb-5 flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between">
      <span className="inline-flex items-start gap-2"><CircleAlert className="mt-0.5 size-4 shrink-0" />{message}</span>
      {onRetry ? <Button variant="outline" size="sm" onClick={onRetry} className="border-red-200 bg-white text-red-800">{t("common.retry")}</Button> : null}
    </div>
  );
}

export function SuccessBanner({ message }: { message: string }) {
  if (!message) return null;
  return <p role="status" className="mb-5 rounded-2xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">{message}</p>;
}

export function Pagination({ page, lastPage, onChange }: { page: number; lastPage: number; onChange: (page: number) => void }) {
  const { t } = useI18n();
  if (lastPage <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-3 border-t border-gray-200 px-4 py-3.5 sm:px-5">
      <p className="text-xs text-gray-500">{t("common.page", { page, last: lastPage })}</p>
      <div className="flex gap-2">
        <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>{t("common.previous")}</Button>
        <Button type="button" variant="outline" size="sm" disabled={page >= lastPage} onClick={() => onChange(page + 1)}>{t("common.next")}</Button>
      </div>
    </div>
  );
}

export const inputClass =
  "h-11 w-full rounded-lg border-2 border-gray-300 bg-white px-3.5 text-sm outline-none transition placeholder:text-gray-400 focus:border-(--theme-primary) focus:ring-4 focus:ring-(--theme-primary)/20";

export function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="block text-xs font-semibold text-gray-700">
      {label}
      <span className="mt-1.5 block">{children}</span>
    </label>
  );
}
