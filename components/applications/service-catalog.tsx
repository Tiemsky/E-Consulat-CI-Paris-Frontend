"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/components/i18n/locale-provider";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { authRequest } from "@/lib/auth-api";
import { ArrowLeft, ArrowRight, ExternalLink, FileText, LoaderCircle, Search } from "lucide-react";
import { JourneyShell } from "./journey-shell";
export type Configuration = {
  key: string;
  slug: string;
  status: string;
  application_mode: string;
  external_url?: string;
  form_url?: string;
  requires_esignature?: boolean;
  payment_enabled?: boolean;
  allows_third_party?: boolean;
  delivery_available?: boolean;
  pickup_available?: boolean;
  premium_available?: boolean;
  sub_service?: { key: string; name_fr: string };
  operation?: { name_fr: string };
  fees?: { amount_minor: number; currency: string }[];
};
type Service = {
  key: string;
  name_fr: string;
  configurations: Configuration[];
};

type Choice = {
  key: string;
  label: string;
  href?: string;
  configuration?: Configuration;
  detail?: string;
};

const root = "/dashboard/services";

function branch(
  key: string,
  label: string,
  configurations: Configuration[],
  href: string,
): Choice {
  if (configurations.length === 1)
    return { key, label, configuration: configurations[0] };
  return { key, label, href, detail: `${configurations.length} opérations` };
}

function subServices(service: Service) {
  return new Map(
    service.configurations.flatMap((config) =>
      config.sub_service
        ? [[config.sub_service.key, config.sub_service] as const]
        : [],
    ),
  );
}

function choices(
  services: Service[],
  service?: Service,
  subKey?: string,
): Choice[] {
  if (!service) {
    return services.map((item) => {
      const href = `${root}/${item.key}`;
      const groups = subServices(item);
      if (item.configurations.length === 1)
        return branch(item.key, item.name_fr, item.configurations, href);
      const [onlyGroup] = groups.size === 1 ? Array.from(groups.values()) : [];
      if (onlyGroup)
        return branch(item.key, item.name_fr, item.configurations, `${href}/${onlyGroup.key}`);
      return groups.size
        ? {
            key: item.key,
            label: item.name_fr,
            href,
            detail: `${groups.size} sous-service(s)`,
          }
        : branch(item.key, item.name_fr, item.configurations, href);
    });
  }

  const href = `${root}/${service.key}`;
  const groups = subKey
    ? []
    : Array.from(subServices(service).values()).map((sub) =>
        branch(
          sub.key,
          sub.name_fr,
          service.configurations.filter(
            (config) => config.sub_service?.key === sub.key,
          ),
          `${href}/${sub.key}`,
        ),
      );
  const operations = service.configurations.filter((config) =>
    subKey ? config.sub_service?.key === subKey : !config.sub_service,
  );
  return [
    ...groups,
    ...operations.map((config) => ({
      key: config.key,
      label:
        config.operation?.name_fr ??
        config.sub_service?.name_fr ??
        service.name_fr,
      configuration: config,
    })),
  ];
}

export function ServiceCatalog({ selection }: { selection: string[] }) {
  const { t } = useI18n();
  const { user, isCheckingSession, authenticatedRequest } = useAuth();
  const router = useRouter();
  const [services, setServices] = useState<Service[]>([]);
  const [query, setQuery] = useState("");
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!isCheckingSession && !user) router.replace("/login");
  }, [user, isCheckingSession, router]);
  useEffect(() => {
    let active = true;
    authRequest<Service[]>("/services", { method: "GET" })
      .then((result) => {
        if (active) setServices(result.data ?? []);
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function start(config: Configuration) {
    setPending(config.key);
    setError("");
    try {
      const result = await authenticatedRequest<{ key: string }>(
        "/applications",
        { body: { service_configuration_key: config.key } },
      );
      if (!result.data) throw new Error("Le dossier n’a pas pu être créé.");
      router.push(`/dashboard/applications/${result.data.key}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "La création a échoué.");
      setPending("");
    }
  }

  const service = services.find((item) => item.key === selection[0]);
  const sub = service && subServices(service).get(selection[1]);
  const invalid =
    selection.length > 2 ||
    (selection.length > 0 && !service) ||
    (selection.length === 2 && !sub);
  const entries = invalid
    ? []
    : choices(services, service, sub?.key).filter((item) =>
        item.label
          .toLocaleLowerCase("fr")
          .includes(query.trim().toLocaleLowerCase("fr")),
      );
  const singleSub = Boolean(service && subServices(service).size === 1);
  const backHref = sub && service && !singleSub ? `${root}/${service.key}` : service ? root : "/dashboard";
  const backLabel = sub && service && !singleSub
    ? t("ex.service.backToService", { name: service.name_fr })
    : service
      ? t("ex.service.backToServices")
      : t("ex.sidebar.home");
  const title = (singleSub ? service?.name_fr : sub?.name_fr) ?? service?.name_fr ?? t("ex.sidebar.services");
  const subtitle = sub ? t("ex.operation.pageSubtitle") : t("ex.service.selectService");

  return (
    <JourneyShell title={title} subtitle={subtitle}>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Link href={backHref} className="inline-flex items-center gap-2 rounded-lg border-2 border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50">
          <ArrowLeft className="size-4" aria-hidden="true" />
          {backLabel}
        </Link>
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" aria-hidden="true" />
          <input
            aria-label={t("ex.common.search")}
            placeholder={t("ex.common.search")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="field-input pl-10!"
          />
        </div>
      </div>
      {error && <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {loading || !user ? (
        <p role="status" className="flex items-center justify-center gap-2 py-16 text-gray-500">
          <LoaderCircle className="size-5 animate-spin text-theme-icon" />
          {t("ex.common.loading")}
        </p>
      ) : (
        <>
          {!entries.length && !error && (
            <p className="py-16 text-center text-gray-500">{invalid ? t("ex.service.notFound") : t("ex.service.noCatalog")}</p>
          )}
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {entries.map((item, index) => {
              const config = item.configuration;
              const active = config?.status === "active";
              const external = active && config.application_mode !== "internal" && config.external_url;
              const available = active && config.form_url;
              const cardClass = "card-animate group relative flex h-full flex-col items-center rounded-2xl border border-gray-200 bg-white p-6 text-center shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-theme-hover hover:shadow-xl";
              const content = (
                <>
                  <span className="relative mb-5 mt-2 grid size-16 place-items-center">
                    <span className="bg-theme-glow absolute inset-0 rotate-45 rounded-xl blur-md transition group-hover:blur-lg" aria-hidden="true" />
                    <span className="bg-theme-icon-bg absolute inset-0 rotate-45 rounded-xl shadow-md" aria-hidden="true" />
                    <FileText className="relative size-7 text-white" aria-hidden="true" />
                  </span>
                  <h2 className="text-lg font-bold text-gray-800">{item.label}</h2>
                  {item.detail ? <p className="mt-1 text-sm text-gray-500">{item.detail}</p> : null}
                  <span className="mt-auto flex items-center gap-2 pt-5 text-sm font-semibold text-theme-link">
                    {item.href ? (
                      <>{t("ex.service.viewDetails")} <ArrowRight className="size-4 transition group-hover:translate-x-1" aria-hidden="true" /></>
                    ) : external ? (
                      <>{t("ex.service.external")} <ExternalLink className="size-4" aria-hidden="true" /></>
                    ) : available ? (
                      <>{pending === config.key ? <LoaderCircle className="size-4 animate-spin" /> : null}{t("ex.service.start")} <ArrowRight className="size-4 transition group-hover:translate-x-1" aria-hidden="true" /></>
                    ) : (
                      <span className="text-gray-400">{config?.status === "suspended" ? t("ex.service.suspended") : t("ex.service.formUnavailable")}</span>
                    )}
                  </span>
                </>
              );
              const style = { animationDelay: `${Math.min(index, 12) * 60}ms` };
              if (item.href) return <Link key={item.key} href={item.href} className={cardClass} style={style}>{content}</Link>;
              if (external) return <a key={item.key} href={external} target="_blank" rel="noopener noreferrer" className={cardClass} style={style}>{content}</a>;
              if (available) return <button key={item.key} type="button" disabled={!!pending} onClick={() => void start(config)} className={cardClass} style={style}>{content}</button>;
              return <div key={item.key} className={`${cardClass} opacity-60`} style={style}>{content}</div>;
            })}
          </div>
        </>
      )}
    </JourneyShell>
  );
}
