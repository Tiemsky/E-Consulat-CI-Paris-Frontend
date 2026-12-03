"use client";

import { useEffect, useState } from "react";
import { Download, LoaderCircle } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { useI18n } from "@/components/i18n/locale-provider";
import { StatusBadge } from "@/components/shared/ui-kit";
import { Button } from "@/components/ui/button";
import type { MessageKey } from "@/lib/i18n/messages";

type TimelineEvent = { from_status?: string; to_status: string; actor_role?: string | null; reason?: string | null; created_at: string };
type IssuedDocument = { key: string; type: string; reference: string };

const roleKeys = new Set(["citizen", "agent", "supervisor", "consular_admin"]);

export function ApplicationTracking({ applicationKey }: { applicationKey: string }) {
  const { authenticatedRequest, authenticatedDownload } = useAuth();
  const { t, formatDate } = useI18n();
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [documents, setDocuments] = useState<IssuedDocument[]>([]);
  const [error, setError] = useState("");
  const [pending, setPending] = useState("");

  useEffect(() => {
    let active = true;
    void Promise.all([
      authenticatedRequest<TimelineEvent[]>(`/applications/${applicationKey}/timeline`, { method: "GET" }),
      authenticatedRequest<IssuedDocument[]>(`/applications/${applicationKey}/issued-documents`, { method: "GET" }),
    ])
      .then(([timeline, docs]) => {
        if (!active) return;
        setEvents(timeline.data ?? []);
        setDocuments(docs.data ?? []);
      })
      .catch((e: Error) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [applicationKey, authenticatedRequest]);

  async function download(path: string, name: string) {
    setPending(path);
    setError("");
    try {
      const blob = await authenticatedDownload(`/applications/${applicationKey}/${path}`);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = name;
      document.body.append(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("tracking.downloadError"));
    } finally {
      setPending("");
    }
  }

  const dateTime: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" };

  return (
    <section aria-labelledby="tracking-title" className="mt-8 space-y-6 rounded-[10px] border border-[#b7c5bc] bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="tracking-title" className="text-xl font-semibold">{t("tracking.title")}</h2>
        <Button variant="outline" disabled={!!pending} onClick={() => void download("receipt", `receipt-${applicationKey}.pdf`)}>
          {pending === "receipt" ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <Download aria-hidden="true" />}
          {t("tracking.receipt")}
        </Button>
      </div>
      {error ? <p role="alert" className="text-sm text-red-800">{error}</p> : null}

      {events.length === 0 ? (
        <p className="text-sm text-[#52645c]">{t("tracking.empty")}</p>
      ) : (
        <ol className="relative space-y-0">
          {events.map((event, index) => {
            const current = index === 0;
            const last = index === events.length - 1;
            return (
              <li key={`${event.created_at}-${index}`} className="relative flex gap-4 pb-6 last:pb-0" aria-current={current ? "step" : undefined}>
                {!last ? <span aria-hidden="true" className="absolute left-[7px] top-5 h-full w-px bg-[#b7c5bc]" /> : null}
                <span aria-hidden="true" className={`relative mt-1.5 size-[15px] shrink-0 rounded-full border-2 ${current ? "border-[#145c40] bg-[#145c40]" : "border-[#b7c5bc] bg-white"}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={event.to_status} />
                    {current ? <span className="text-xs font-semibold text-[#145c40]">{t("tracking.current")}</span> : null}
                  </div>
                  <p className="mt-1.5 text-sm text-[#52645c]">
                    <time dateTime={event.created_at}>{formatDate(event.created_at, dateTime)}</time>
                    {event.actor_role && roleKeys.has(event.actor_role) ? ` · ${t("tracking.by", { role: t(`role.${event.actor_role}` as MessageKey).toLowerCase() })}` : null}
                  </p>
                  {event.reason ? <p className="mt-2 max-w-prose text-sm leading-6 text-[#192f27]">{event.reason}</p> : null}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {documents.length > 0 ? (
        <div>
          <h3 className="text-sm font-semibold">{t("tracking.documents")}</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {documents.map((doc) => (
              <Button key={doc.key} variant="outline" disabled={!!pending} onClick={() => void download(`issued-documents/${doc.key}`, `${doc.reference}.pdf`)}>
                {pending === `issued-documents/${doc.key}` ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <Download aria-hidden="true" />}
                {doc.type} · {doc.reference}
              </Button>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
