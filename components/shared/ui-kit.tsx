"use client";

import { BadgeCheck, CheckCheck, CircleAlert, CircleX, CreditCard, Hourglass, LoaderCircle, PencilLine, Send, ShieldCheck, Undo2, type LucideIcon } from "lucide-react";
import { useI18n } from "@/components/i18n/locale-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { MessageKey } from "@/lib/i18n/messages";

const statusTones: Record<string, string> = {
  draft: "border-slate-300 bg-slate-100 text-slate-800",
  awaiting_payment: "border-amber-300 bg-amber-50 text-amber-900",
  submitted: "border-blue-300 bg-blue-50 text-blue-900",
  in_review: "border-orange-300 bg-orange-50 text-orange-900",
  returned: "border-yellow-400 bg-yellow-50 text-yellow-900",
  approved: "border-purple-300 bg-purple-50 text-purple-900",
  rejected: "border-red-300 bg-red-50 text-red-900",
  accepted: "border-cyan-300 bg-cyan-50 text-cyan-900",
  validated: "border-green-300 bg-green-50 text-green-900",
  active: "border-emerald-200 bg-emerald-50 text-emerald-800",
  inactive: "border-gray-300 bg-gray-50 text-gray-700",
  suspended: "border-amber-200 bg-amber-50 text-amber-900",
};

const statusIcons: Record<string, LucideIcon> = {
  draft: PencilLine,
  awaiting_payment: CreditCard,
  submitted: Send,
  in_review: Hourglass,
  returned: Undo2,
  approved: BadgeCheck,
  rejected: CircleX,
  accepted: CheckCheck,
  validated: ShieldCheck,
};

/** Geometry belongs here: consumers supply state and content, never spacing overrides. */
export function StatusPill({ status, label, icon = statusIcons[status] }: { status: string; label: string; icon?: LucideIcon | null }) {
  const Icon = icon;
  return (
    <span data-slot="status-pill" className={`m-0 inline-flex h-7 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0 align-middle text-sm font-semibold leading-none ${statusTones[status] ?? statusTones.draft}`}>
      {Icon ? <Icon className="size-3.5 shrink-0" aria-hidden="true" /> : null}
      {label}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const { t } = useI18n();
  return <StatusPill status={status} label={status in statusIcons ? t(`status.${status}` as MessageKey) : status} />;
}

export function PageHeader({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow ? <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{eyebrow}</p> : null}
        <h1 className="mt-1 text-3xl font-medium tracking-tight text-foreground">{title}</h1>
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

export function StatCard({ label, value, icon, tone = "green", loading = false, hint }: { label: string; value: number | string; icon: React.ReactNode; tone?: keyof typeof statTones; loading?: boolean; hint?: string }) {
  return (
    <Card className="rounded-lg border border-border bg-white shadow-none">
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-gray-600">{label}</p>
            <p className="mt-2 text-3xl leading-none font-bold tabular-nums text-gray-900">{loading ? "-" : value}</p>
            {hint ? <p className="mt-2 text-sm text-muted-foreground">{hint}</p> : null}
          </div>
          <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${statTones[tone]}`}>{icon}</span>
        </div>
      </CardContent>
    </Card>
  );
}

export function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <Card className={`rounded-lg border border-border bg-white shadow-none ${className}`}>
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
  return <p className="grid min-h-40 place-items-center px-4 text-center text-sm text-muted-foreground">{message}</p>;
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

const pageSizes = [10, 20, 50];

function pageWindow(page: number, lastPage: number): Array<number | "gap"> {
  const wanted = new Set([1, lastPage, page - 1, page, page + 1].filter((value) => value >= 1 && value <= lastPage));
  const sorted = [...wanted].sort((first, second) => first - second);
  const items: Array<number | "gap"> = [];
  sorted.forEach((value, index) => {
    if (index > 0 && value - sorted[index - 1] > 1) items.push("gap");
    items.push(value);
  });
  return items;
}

export function Pagination({ page, lastPage, onChange, total, pageSize, onPageSizeChange }: {
  page: number;
  lastPage: number;
  onChange: (page: number) => void;
  total?: number;
  pageSize?: number;
  onPageSizeChange?: (size: number) => void;
}) {
  const { t } = useI18n();
  const showSizes = Boolean(onPageSizeChange && pageSize && total !== undefined && total > pageSizes[0]);
  if (lastPage <= 1 && !showSizes) return null;
  const from = total && pageSize ? (page - 1) * pageSize + 1 : null;
  const to = total && pageSize ? Math.min(total, page * pageSize) : null;
  return (
    <nav aria-label={t("common.page", { page, last: lastPage })} className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 px-4 py-3.5 sm:px-5">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {from !== null && to !== null && total !== undefined ? t("common.range", { from, to, total }) : t("common.page", { page, last: lastPage })}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        {showSizes ? (
          <label className="flex items-center gap-2 text-sm text-gray-700">
            {t("common.per-page")}
            <select value={pageSize} onChange={(event) => onPageSizeChange?.(Number(event.target.value))} className="h-10 rounded-md border border-input bg-white px-2 text-sm">
              {pageSizes.map((size) => <option key={size} value={size}>{size}</option>)}
            </select>
          </label>
        ) : null}
        {lastPage > 1 ? (
          <div className="flex items-center gap-1">
            <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>{t("common.previous")}</Button>
            {pageWindow(page, lastPage).map((item, index) => item === "gap" ? (
              <span key={`gap-${index}`} className="px-1 text-muted-foreground" aria-hidden="true">…</span>
            ) : (
              <button
                key={item}
                type="button"
                aria-label={t("common.go-to-page", { page: item })}
                aria-current={item === page ? "page" : undefined}
                onClick={() => onChange(item)}
                className={`min-h-10 min-w-10 rounded-md border px-2 text-sm font-semibold tabular-nums transition ${item === page ? "border-transparent bg-(--theme-primary) text-white" : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"}`}
              >
                {item}
              </button>
            ))}
            <Button type="button" variant="outline" size="sm" disabled={page >= lastPage} onClick={() => onChange(page + 1)}>{t("common.next")}</Button>
          </div>
        ) : null}
      </div>
    </nav>
  );
}

export const inputClass =
  "h-12 w-full rounded-md border border-input bg-white px-3.5 text-sm outline-none transition placeholder:text-muted-foreground focus:border-(--theme-primary) focus:ring-4 focus:ring-(--theme-primary)/20";

export function Field({ label, htmlFor, hint, children }: { label: string; htmlFor: string; hint?: string; children: React.ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="block text-xs font-semibold text-gray-700">
      {label}
      <span className="mt-1.5 block">{children}</span>
      {hint ? <span className="mt-1 block text-xs font-normal text-muted-foreground">{hint}</span> : null}
    </label>
  );
}
