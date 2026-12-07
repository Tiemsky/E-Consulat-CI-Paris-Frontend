"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { LoaderCircle } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { useI18n } from "@/components/i18n/locale-provider";
import { ErrorBanner, Field, LoadingBlock, PageHeader, Panel, SuccessBanner, inputClass } from "@/components/shared/ui-kit";
import { Button } from "@/components/ui/button";
import { useApiResource } from "@/hooks/use-api-resource";
import { AuthApiError } from "@/lib/auth-api";
import { localizedName, type NamedItem } from "@/lib/localized";

type Agent = { name: string; email: string };
type Scope = { kind: "service" | "sub-service"; key: string; label: string };
type CatalogItem = NamedItem & { key?: string };
type CatalogService = NamedItem & { key: string; configurations?: Array<{ sub_service?: CatalogItem | null }> };

export function TeamAssignments() {
  const { authenticatedRequest } = useAuth();
  const { t, locale } = useI18n();
  const agents = useApiResource<Agent[]>("/staff/agents");
  const catalog = useApiResource<CatalogService[]>("/services");
  const [scopeId, setScopeId] = useState("");
  const [emails, setEmails] = useState("");
  const [loadingScope, setLoadingScope] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const scopes = useMemo<Scope[]>(() => {
    const result: Scope[] = [];
    const seen = new Set<string>();
    for (const service of catalog.data ?? []) {
      result.push({ kind: "service", key: service.key, label: localizedName(service, locale) ?? service.key });
      for (const configuration of service.configurations ?? []) {
        const sub = configuration.sub_service;
        if (sub?.key && !seen.has(sub.key)) {
          seen.add(sub.key);
          result.push({ kind: "sub-service", key: sub.key, label: `${localizedName(service, locale)} › ${localizedName(sub, locale)}` });
        }
      }
    }
    return result;
  }, [catalog.data, locale]);

  const scope = scopes.find((item) => `${item.kind}:${item.key}` === scopeId);
  const endpoint = scope ? `/staff/${scope.kind === "service" ? "services" : "sub-services"}/${scope.key}/agents` : null;

  useEffect(() => {
    if (!endpoint) return;
    let active = true;
    void Promise.resolve().then(async () => {
      setLoadingScope(true);
      setError("");
      try {
        const response = await authenticatedRequest<Agent[]>(endpoint, { method: "GET" });
        if (active) setEmails((response.data ?? []).map((agent) => agent.email).join("\n"));
      } catch (caught) {
        if (active) setError(caught instanceof Error ? caught.message : t("common.error"));
      } finally {
        if (active) setLoadingScope(false);
      }
    });
    return () => {
      active = false;
    };
  }, [authenticatedRequest, endpoint, t]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!endpoint) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const list = [...new Set(emails.split(/[\s,;]+/).map((email) => email.trim().toLowerCase()).filter(Boolean))];
      await authenticatedRequest(endpoint, { method: "PUT", body: { agent_emails: list } });
      setMessage(t("staff.team.saved"));
    } catch (caught) {
      setError(caught instanceof AuthApiError || caught instanceof Error ? caught.message : t("common.error"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader eyebrow={t("staff.title")} title={t("staff.team.title")} />
      <ErrorBanner message={error || agents.error || catalog.error} />
      <SuccessBanner message={message} />

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Panel>
          <form onSubmit={(event) => void save(event)} className="space-y-4 p-5">
            <Field label={`${t("staff.team.service")} / ${t("staff.team.sub-service")}`} htmlFor="team-scope">
              <select id="team-scope" value={scopeId} onChange={(event) => { setScopeId(event.target.value); setMessage(""); }} className={inputClass}>
                <option value="">-</option>
                {scopes.map((item) => <option key={`${item.kind}:${item.key}`} value={`${item.kind}:${item.key}`}>{item.label}</option>)}
              </select>
            </Field>
            {scope ? (
              <>
                <Field label={t("staff.team.emails")} htmlFor="team-emails">
                  <textarea id="team-emails" rows={8} disabled={loadingScope} value={emails} onChange={(event) => setEmails(event.target.value)} className={`${inputClass} h-auto py-2.5 font-mono`} />
                </Field>
                <Button type="submit" disabled={saving || loadingScope} className="h-10 rounded-xl">{saving ? <LoaderCircle className="size-4 animate-spin" /> : null}{t("staff.team.save")}</Button>
              </>
            ) : null}
          </form>
        </Panel>

        <Panel>
          <div className="p-5">
            <h2 className="text-base font-semibold text-gray-900">{t("staff.team.agents")}</h2>
            {agents.loading && !agents.data ? <LoadingBlock /> : (
              <ul className="mt-3 space-y-2">
                {(agents.data ?? []).map((agent) => (
                  <li key={agent.email} className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5">
                    <p className="text-sm font-medium text-gray-800">{agent.name}</p>
                    <p className="text-xs text-muted-foreground">{agent.email}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Panel>
      </div>
    </>
  );
}
