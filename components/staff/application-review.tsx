"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, Download, Eye, FileText, LoaderCircle, LogIn, Receipt, ShieldCheck } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { useI18n } from "@/components/i18n/locale-provider";
import { localized } from "@/lib/localized";
import { DocumentPreviewPanel } from "@/components/shared/document-preview-panel";
import { PayloadView } from "@/components/shared/payload-view";
import { EmptyBlock, ErrorBanner, Field, LoadingBlock, Panel, StatusBadge, SuccessBanner, inputClass } from "@/components/shared/ui-kit";
import { Button } from "@/components/ui/button";
import { useApiResource } from "@/hooks/use-api-resource";
import { useDocumentPreview } from "@/hooks/use-document-preview";
import { useServiceLabels } from "@/hooks/use-service-labels";
import { AuthApiError } from "@/lib/auth-api";
import { extensionFor } from "@/lib/document-preview";
import { openBlob } from "@/lib/download";
import type { MessageKey } from "@/lib/i18n/messages";
import type { ApplicationStatus, IssuedDocument, SchemaField, SchemaStep, StaffApplication, TimelineEntry } from "@/lib/types";

type Action = "start-review" | "approve" | "return" | "reject" | "accept" | "validate";

const actionsByRole: Record<string, Partial<Record<ApplicationStatus, Action[]>>> = {
  agent: { submitted: ["start-review"], in_review: ["approve", "return", "reject"] },
  supervisor: { approved: ["accept", "return", "reject"], accepted: ["validate"] },
};

const needsReason = new Set<Action>(["return", "reject"]);
const destructive = new Set<Action>(["reject", "return"]);

type Signature = { signed_at: string; valid: boolean; key_fingerprint: string };

/** Libellé du champ d'une pièce, retrouvé dans le schéma du formulaire (à défaut, la clé technique). */
function documentLabel(steps: SchemaStep[] | undefined, fieldKey: string, locale: string): string {
  const search = (fields: SchemaField[]): string | undefined => {
    for (const field of fields) {
      if (field.field_key === fieldKey) return localized(field, "label", locale) ?? field.label;
      const nested = field.sub_fields ? search(field.sub_fields) : undefined;
      if (nested) return nested;
    }
    return undefined;
  };
  for (const step of steps ?? []) {
    const found = search(step.fields ?? []);
    if (found) return found;
  }
  return fieldKey;
}

function errorMessage(caught: unknown): string {
  return caught instanceof AuthApiError || caught instanceof Error ? caught.message : "";
}

export function ApplicationReview({ applicationKey }: { applicationKey: string }) {
  const { user, authenticatedRequest, authenticatedDownload } = useAuth();
  const { t, formatDate, locale } = useI18n();
  const serviceLabel = useServiceLabels();
  const base = `/staff/applications/${applicationKey}`;
  const application = useApiResource<StaffApplication>(base);
  const timeline = useApiResource<TimelineEntry[]>(`${base}/timeline`);
  const issued = useApiResource<IssuedDocument[]>(`${base}/issued-documents`);

  const preview = useDocumentPreview((documentKey) => authenticatedDownload(`${base}/documents/${documentKey}`));
  const [signature, setSignature] = useState<Signature | null>(null);
  const [reason, setReason] = useState("");
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const isSupervisor = user?.role === "supervisor";
  const current = application.data;

  const loadSignature = useCallback(async () => {
    try {
      const response = await authenticatedRequest<Signature>(`${base}/signature`, { method: "GET" });
      setSignature(response.data ?? null);
    } catch {
      setSignature(null);
    }
  }, [authenticatedRequest, base]);

  useEffect(() => {
    if (!user) return;
    const timer = window.setTimeout(() => void loadSignature(), 0);
    return () => window.clearTimeout(timer);
  }, [loadSignature, user]);

  async function run<T>(label: string, task: () => Promise<T>, success?: string): Promise<T | undefined> {
    setPendingAction(label);
    setError("");
    setMessage("");
    try {
      const result = await task();
      if (success) setMessage(success);
      return result;
    } catch (caught) {
      setError(errorMessage(caught) || t("common.error"));
      return undefined;
    } finally {
      setPendingAction(null);
    }
  }

  async function reloadAll() {
    await Promise.all([application.reload(), timeline.reload(), issued.reload(), loadSignature()]);
  }

  async function decide(action: Action) {
    if (needsReason.has(action) && reason.trim() === "") {
      setError(t("staff.action.reason.required"));
      return;
    }
    const done = await run(action, () => authenticatedRequest(`${base}/${action}`, {
      method: "POST",
      body: needsReason.has(action) ? { reason: reason.trim() } : {},
    }), t("staff.action.done"));
    if (done) {
      setReason("");
      await reloadAll();
    }
  }

  async function checkIn() {
    const done = await run("check-in", () => authenticatedRequest(`${base}/check-in`, { method: "POST", body: {} }), t("staff.action.done"));
    if (done) await reloadAll();
  }

  async function openReceipt() {
    const blob = await run("receipt", () => authenticatedDownload(`${base}/receipt`));
    if (blob) openBlob(blob);
  }

  async function openDocument(documentKey: string, fileName: string) {
    const blob = await run(`doc-${documentKey}`, () => authenticatedDownload(`${base}/documents/${documentKey}`));
    if (blob) openBlob(blob, fileName);
  }

  async function openIssued(document: IssuedDocument) {
    const blob = await run(`issued-${document.key}`, () => authenticatedDownload(`${base}/issued-documents/${document.key}`));
    if (blob) openBlob(blob);
  }

  const returnCount = (timeline.data ?? []).filter((entry) => entry.to_status === "returned").length;
  const availableActions = current ? (actionsByRole[user?.role ?? ""]?.[current.status] ?? []) : [];

  return (
    <>
      <Link href="/staff/applications" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-green-800 hover:text-green-900">
        <ArrowLeft className="size-4" aria-hidden />{t("staff.review.back")}
      </Link>

      <ErrorBanner message={application.error || error} onRetry={application.error ? () => void application.reload() : undefined} />
      <SuccessBanner message={message} />
      {application.loading && !current ? <LoadingBlock /> : null}

      {current ? (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="min-w-0 space-y-6">
            <Panel>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 py-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[.15em] text-muted-foreground">{t("staff.review.applicant")}</p>
                  <h1 className="mt-1 text-xl font-semibold tracking-[-.03em] text-gray-900">{serviceLabel(current.service_configuration_key)}</h1>
                  <p className="mt-1 font-mono text-xs text-gray-600">{current.key}</p>
                </div>
                <StatusBadge status={current.status} />
              </div>
              <div className="space-y-5 px-5 py-5">
                {current.form_schema?.steps && current.payload ? <PayloadView steps={current.form_schema.steps} payload={current.payload} /> : <EmptyBlock message={t("common.empty")} />}
              </div>
            </Panel>

            <Panel>
              <h2 className="border-b border-gray-200 px-5 py-4 text-base font-semibold text-gray-900">{t("staff.review.documents")}</h2>
              {(current.documents ?? []).length === 0 ? <EmptyBlock message={t("common.empty")} /> : (
                <ul className="divide-y divide-gray-200">
                  {(current.documents ?? []).map((document) => {
                    const label = documentLabel(current.form_schema?.steps, document.field_key, locale);
                    const open = preview.activeKey === document.key;
                    return (
                      <li key={document.key} className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <FileText className="size-4 shrink-0 text-green-800" aria-hidden />
                          <span className="min-w-0 flex-1 truncate text-sm text-gray-800">{label}</span>
                          <span className="text-xs text-muted-foreground">{Math.max(1, Math.round(document.size / 1024))} Ko</span>
                          <Button type="button" variant="outline" size="sm" aria-expanded={open} onClick={() => (open ? preview.close() : void preview.show(document))}>
                            <Eye className="size-3.5" />{t("ex.preview.open")}
                          </Button>
                          <Button type="button" variant="outline" size="sm" disabled={pendingAction === `doc-${document.key}`} onClick={() => void openDocument(document.key, `${label}.${extensionFor(document.mime_type)}`)}>
                            {pendingAction === `doc-${document.key}` ? <LoaderCircle className="size-3.5 animate-spin" /> : <Download className="size-3.5" />}{t("staff.review.document.download")}
                          </Button>
                        </div>
                        {open ? <DocumentPreviewPanel title={label} fileName={`${label}.${extensionFor(document.mime_type)}`} preview={preview} /> : null}
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>

            <Panel>
              <h2 className="border-b border-gray-200 px-5 py-4 text-base font-semibold text-gray-900">{t("staff.review.timeline")}</h2>
              {timeline.loading && !timeline.data ? <LoadingBlock /> : (
                <ol className="space-y-4 px-5 py-5">
                  {(timeline.data ?? []).map((entry) => (
                    <li key={`${entry.created_at}-${entry.to_status}`} className="border-l-2 border-gray-200 pl-4">
                      <p className="flex flex-wrap items-center gap-2 text-sm text-gray-800"><StatusBadge status={entry.to_status} />{entry.actor_role ? <span className="text-xs font-medium text-gray-600">{t(`shell.role.${entry.actor_role}` as MessageKey)}</span> : null}<span className="text-xs text-muted-foreground">{formatDate(entry.created_at, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</span></p>
                      {entry.reason ? <p className="mt-1.5 text-sm text-gray-600">{entry.reason}</p> : null}
                    </li>
                  ))}
                </ol>
              )}
            </Panel>
          </div>

          <aside className="space-y-6">
            {availableActions.length === 0 ? (
              <Panel>
                <div className="space-y-2 p-5">
                  <h2 className="text-base font-semibold text-gray-900">{t("common.actions")}</h2>
                  <p role="status" className="text-sm text-gray-600">{t(`staff.decision.none.${current.status}` as MessageKey)}</p>
                </div>
              </Panel>
            ) : (
              <Panel>
                <div className="space-y-4 p-5">
                  <h2 className="text-base font-semibold text-gray-900">{t("common.actions")}</h2>
                  {returnCount >= 2 ? (
                    <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">{t("staff.decision.repeatedReturns", { count: String(returnCount) })}</p>
                  ) : null}
                  {availableActions.some((action) => needsReason.has(action)) ? (
                    <Field label={t("staff.action.reason")} htmlFor="decision-reason">
                      <textarea id="decision-reason" rows={3} maxLength={1000} value={reason} onChange={(event) => setReason(event.target.value)} className={`${inputClass} h-auto py-2.5`} />
                    </Field>
                  ) : null}
                  <div className="flex flex-col gap-2">
                    {availableActions.map((action) => (
                      <Button key={action} type="button" variant={destructive.has(action) ? "outline" : "default"} disabled={pendingAction !== null} onClick={() => void decide(action)} className="h-10 justify-center rounded-xl">
                        {pendingAction === action ? <LoaderCircle className="size-4 animate-spin" /> : null}
                        {t(`staff.action.${action}` as MessageKey)}
                      </Button>
                    ))}
                  </div>
                </div>
              </Panel>
            )}

            {isSupervisor && (current.status === "accepted" || signature) ? (
              <SignaturePanel applicationBase={base} signature={signature} onSigned={reloadAll} />
            ) : null}

            <Panel>
              <div className="space-y-3 p-5">
                <h2 className="text-base font-semibold text-gray-900">{t("staff.review.appointment")}</h2>
                {current.appointment ? (
                  <>
                    <p className="text-sm text-gray-800">{formatDate(current.appointment.appointment_at, { dateStyle: "long", timeStyle: "short" })}</p>
                    {current.appointment.checked_in_at ? (
                      <p className="text-xs font-medium text-green-800">{t("staff.review.checkin.done", { date: formatDate(current.appointment.checked_in_at, { dateStyle: "short", timeStyle: "short" }) })}</p>
                    ) : (
                      <Button type="button" variant="outline" size="sm" disabled={pendingAction !== null} onClick={() => void checkIn()}>
                        <LogIn className="size-3.5" />{t("staff.review.checkin")}
                      </Button>
                    )}
                  </>
                ) : <p className="text-sm text-muted-foreground">{t("staff.review.appointment.none")}</p>}
                <Button type="button" variant="outline" size="sm" disabled={pendingAction !== null} onClick={() => void openReceipt()}>
                  {pendingAction === "receipt" ? <LoaderCircle className="size-3.5 animate-spin" /> : <Receipt className="size-3.5" />}{t("staff.review.receipt")}
                </Button>
              </div>
            </Panel>

            <Panel>
              <div className="space-y-3 p-5">
                <h2 className="text-base font-semibold text-gray-900">{t("staff.documents.title")}</h2>
                {(issued.data ?? []).length === 0 ? <p className="text-sm text-muted-foreground">{t("staff.documents.none")}</p> : (
                  <ul className="space-y-2">
                    {(issued.data ?? []).map((document) => (
                      <li key={document.key} className="flex items-center justify-between gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm">
                        <span className="min-w-0"><span className="block truncate font-medium text-gray-800">{document.type}</span><span className="block truncate text-xs text-muted-foreground">{document.reference}</span></span>
                        <Button type="button" variant="ghost" size="icon" aria-label={t("staff.review.document.download")} disabled={pendingAction !== null} onClick={() => void openIssued(document)}><Download className="size-4" /></Button>
                      </li>
                    ))}
                  </ul>
                )}
                {isSupervisor && (current.status === "accepted" || current.status === "validated") ? (
                  <IssueDocumentForm applicationBase={base} onIssued={reloadAll} />
                ) : null}
              </div>
            </Panel>
          </aside>
        </div>
      ) : null}
    </>
  );
}

function SignaturePanel({ applicationBase, signature, onSigned }: { applicationBase: string; signature: Signature | null; onSigned: () => Promise<void> }) {
  const { authenticatedRequest } = useAuth();
  const { t, formatDate } = useI18n();
  const [confirmation, setConfirmation] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      await authenticatedRequest(`${applicationBase}/sign`, {
        method: "POST",
        body: { signature_confirm: confirmation.trim(), current_password: password },
      });
      setPassword("");
      await onSigned();
    } catch (caught) {
      setError(errorMessage(caught) || t("common.error"));
    } finally {
      setPending(false);
    }
  }

  return (
    <Panel>
      <div className="space-y-3 p-5">
        <h2 className="inline-flex items-center gap-2 text-base font-semibold text-gray-900"><ShieldCheck className="size-4 text-(--theme-primary)" aria-hidden />{t("staff.sign.title")}</h2>
        {signature ? (
          <p className="text-sm text-green-800">{t("staff.sign.done", { date: formatDate(signature.signed_at, { dateStyle: "long", timeStyle: "short" }) })}</p>
        ) : (
          <form onSubmit={(event) => void submit(event)} className="space-y-3">
            <ErrorBanner message={error} />
            <Field label={t("staff.sign.confirm")} htmlFor="signature-confirm"><input id="signature-confirm" required maxLength={150} autoComplete="name" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} className={inputClass} /></Field>
            <Field label={t("staff.sign.password")} htmlFor="signature-password"><input id="signature-password" required type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className={inputClass} /></Field>
            <Button type="submit" disabled={pending} className="h-10 w-full rounded-xl">{pending ? <LoaderCircle className="size-4 animate-spin" /> : null}{t("staff.sign.submit")}</Button>
          </form>
        )}
      </div>
    </Panel>
  );
}

function IssueDocumentForm({ applicationBase, onIssued }: { applicationBase: string; onIssued: () => Promise<void> }) {
  const { authenticatedRequest, authenticatedDownload } = useAuth();
  const { t } = useI18n();
  const [type, setType] = useState("");
  const [reference, setReference] = useState("");
  const [pending, setPending] = useState<"preview" | "issue" | null>(null);
  const [error, setError] = useState("");

  async function preview() {
    setPending("preview");
    setError("");
    try {
      openBlob(await authenticatedDownload(`${applicationBase}/issued-documents/preview`, { method: "POST", body: {} }));
    } catch (caught) {
      setError(errorMessage(caught) || t("common.error"));
    } finally {
      setPending(null);
    }
  }

  async function issue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending("issue");
    setError("");
    try {
      await authenticatedRequest(`${applicationBase}/issued-documents`, { method: "POST", body: { type: type.trim(), reference: reference.trim() } });
      setType("");
      setReference("");
      await onIssued();
    } catch (caught) {
      setError(errorMessage(caught) || t("common.error"));
    } finally {
      setPending(null);
    }
  }

  return (
    <form onSubmit={(event) => void issue(event)} className="space-y-3 border-t border-gray-200 pt-4">
      <h3 className="text-sm font-semibold text-gray-900">{t("staff.documents.issue")}</h3>
      <ErrorBanner message={error} />
      <Field label={t("staff.documents.type")} htmlFor="issued-type"><input id="issued-type" required pattern="[a-z][a-z0-9_]*" maxLength={80} value={type} onChange={(event) => setType(event.target.value)} className={inputClass} /></Field>
      <Field label={t("staff.documents.reference")} htmlFor="issued-reference"><input id="issued-reference" required maxLength={80} value={reference} onChange={(event) => setReference(event.target.value)} className={inputClass} /></Field>
      <div className="flex gap-2">
        <Button type="button" variant="outline" disabled={pending !== null} onClick={() => void preview()} className="h-10 flex-1 rounded-xl">{pending === "preview" ? <LoaderCircle className="size-4 animate-spin" /> : null}{t("staff.documents.preview")}</Button>
        <Button type="submit" disabled={pending !== null} className="h-10 flex-1 rounded-xl">{pending === "issue" ? <LoaderCircle className="size-4 animate-spin" /> : null}{t("staff.documents.issue")}</Button>
      </div>
    </form>
  );
}
