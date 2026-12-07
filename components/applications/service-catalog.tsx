"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/components/i18n/locale-provider";
import { localizedName, type NamedItem } from "@/lib/localized";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { authRequest } from "@/lib/auth-api";
import { ArrowLeft, ArrowRight, ExternalLink, LoaderCircle, Search } from "lucide-react";
import { iconForLabel } from "./service-icons";
import { JourneyShell } from "./journey-shell";
export type FeeAmounts = {
  currency: string;
  service_amount_minor: number;
  platform_amount_minor: number;
  delivery_amount_minor: number;
};
export type ExternalPaymentLink = { label_fr: string; label_en: string; url: string };
export type Configuration = {
  coming_soon?: boolean;
  external_payment_links?: ExternalPaymentLink[];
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
  /** Vrai tant que la livraison FedEx n'est pas active : la livraison est proposée mais indisponible. */
  delivery_coming_soon?: boolean;
  premium_available?: boolean;
  service?: NamedItem;
  sub_service?: NamedItem & { key: string };
  operation?: NamedItem;
  embassy_payment?: { links?: ExternalPaymentLink[]; url: string; provider: string; qr_payload?: string; receipt_field_key?: string } | null;
  /** Prestation payante (`paid`), gratuite (`free`) ou réglée hors plateforme (`external`). */
  pricing_type?: "paid" | "free" | "external";
  /** Tarifs en vigueur par vitesse ; `null` quand aucun tarif (gratuit, externe). */
  fees?: Partial<Record<"normal" | "premium", FeeAmounts | null>>;
};
type Service = NamedItem & {
  key: string;
  configurations: Configuration[];
};

type Choice = {
  key: string;
  label: string;
  /** Libellé français, stable d'une langue à l'autre : il choisit l'icône. */
  iconLabel: string;
  href?: string;
  configuration?: Configuration;
  detailCount?: { kind: "operations" | "procedures"; count: number };
};

const root = "/dashboard/services";

function branch(
  key: string,
  item: NamedItem,
  configurations: Configuration[],
  href: string,
  locale: string,
): Choice {
  const label = localizedName(item, locale) ?? key;
  const iconLabel = item.name_fr ?? label;
  if (configurations.length === 1)
    return { key, label, iconLabel, configuration: configurations[0] };
  return { key, label, iconLabel, href, detailCount: { kind: "operations", count: configurations.length } };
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
  locale: string,
  service?: Service,
  subKey?: string,
): Choice[] {
  if (!service) {
    return services.map((item) => {
      const href = `${root}/${item.key}`;
      const groups = subServices(item);
      if (item.configurations.length === 1)
        return branch(item.key, item, item.configurations, href, locale);
      const [onlyGroup] = groups.size === 1 ? Array.from(groups.values()) : [];
      if (onlyGroup)
        return branch(item.key, item, item.configurations, `${href}/${onlyGroup.key}`, locale);
      return groups.size
        ? {
            key: item.key,
            label: localizedName(item, locale) ?? item.key,
            iconLabel: item.name_fr ?? item.key,
            href,
            detailCount: { kind: "procedures", count: groups.size },
          }
        : branch(item.key, item, item.configurations, href, locale);
    });
  }

  const href = `${root}/${service.key}`;
  const groups = subKey
    ? []
    : Array.from(subServices(service).values()).map((sub) =>
        branch(
          sub.key,
          sub,
          service.configurations.filter(
            (config) => config.sub_service?.key === sub.key,
          ),
          `${href}/${sub.key}`,
          locale,
        ),
      );
  const operations = service.configurations.filter((config) =>
    subKey ? config.sub_service?.key === subKey : !config.sub_service,
  );
  return [
    ...groups,
    ...operations.map((config) => {
      const named = config.operation ?? config.sub_service ?? service;
      return {
        key: config.key,
        label: localizedName(named, locale) ?? config.slug,
        iconLabel: named.name_fr ?? config.slug,
        configuration: config,
      };
    }),
  ];
}

export function ServiceCatalog({ selection }: { selection: string[] }) {
  const { t, locale } = useI18n();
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
    if (config.coming_soon) return;
    setPending(config.key);
    setError("");
    try {
      const result = await authenticatedRequest<{ key: string }>(
        "/applications",
        { body: { service_configuration_key: config.key } },
      );
      if (!result.data) throw new Error(t("catalog.createFailedNoData"));
      router.push(`/dashboard/applications/${result.data.key}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("catalog.createFailed"));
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
    : choices(services, locale, service, sub?.key).filter((item) =>
        item.label
          .toLocaleLowerCase(locale)
          .includes(query.trim().toLocaleLowerCase(locale)),
      );
  const singleSub = Boolean(service && subServices(service).size === 1);
  const backHref = sub && service && !singleSub ? `${root}/${service.key}` : service ? root : "/dashboard";
  const backLabel = sub && service && !singleSub
    ? t("ex.service.backToService", { name: localizedName(service, locale) ?? service.key })
    : service
      ? t("ex.service.backToServices")
      : t("ex.sidebar.home");
  const title = localizedName(singleSub ? service : sub, locale) ?? localizedName(service, locale) ?? t("ex.sidebar.services");
  const subtitle = sub ? t("ex.operation.pageSubtitle") : t("ex.service.selectService");

  return (
    <JourneyShell title={title} subtitle={subtitle}>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Link href={backHref} className="inline-flex items-center gap-2 rounded-lg border-2 border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50">
          <ArrowLeft className="size-4" aria-hidden="true" />
          {backLabel}
        </Link>
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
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
        <p role="status" className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
          <LoaderCircle className="size-5 animate-spin text-theme-icon" />
          {t("ex.common.loading")}
        </p>
      ) : (
        <>
          {!entries.length && !error && (
            <p className="py-16 text-center text-muted-foreground">{invalid ? t("ex.service.notFound") : t("ex.service.noCatalog")}</p>
          )}
          <div className="procedure-grid">
            {entries.map((item) => {
              const config = item.configuration;
              const Icon = iconForLabel(item.iconLabel);
              const active = !config?.coming_soon && config?.status === "active";
              const external = active && config.application_mode !== "internal" && config.external_url;
              const available = active && config.form_url;
              const cardClass = "procedure-choice group";
              const content = (
                <>
                  <span className="procedure-choice-icon"><Icon className="size-6" aria-hidden="true" /></span><div className="min-w-0 flex-1">
                  <h2 className="text-foreground">{item.label}</h2>
                  {config?.coming_soon ? <p className="mt-1 text-sm text-muted-foreground">{t("ex.service.comingSoonMessage")}</p> : null}
                  {item.detailCount ? <p className="mt-1 text-sm text-muted-foreground">{t(item.detailCount.kind === "operations" ? "ex.service.operations" : "ex.service.procedures", { count: item.detailCount.count })}</p> : null}
                  <span className="procedure-choice-action">
                    {config?.coming_soon ? (
                      <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">{t("ex.service.comingSoon")}</span>
                    ) : item.href ? (
                      <>{t("ex.service.viewDetails")} <ArrowRight className="size-4 transition group-hover:translate-x-1" aria-hidden="true" /></>
                    ) : external ? (
                      <>{t("ex.service.external")} <ExternalLink className="size-4" aria-hidden="true" /></>
                    ) : available ? (
                      <>{pending === config.key ? <LoaderCircle className="size-4 animate-spin" /> : null}{t("ex.service.start")} <ArrowRight className="size-4 transition group-hover:translate-x-1" aria-hidden="true" /></>
                    ) : (
                      <span className="text-muted-foreground">{config?.status === "suspended" ? t("ex.service.suspended") : t("ex.service.formUnavailable")}</span>
                    )}
                  </span></div>
                </>
              );
              if (item.href) return <Link key={item.key} href={item.href} className={cardClass}>{content}</Link>;
              if (external) return <a key={item.key} href={external} target="_blank" rel="noopener noreferrer" className={cardClass}>{content}</a>;
              if (available) return <button key={item.key} type="button" disabled={!!pending} onClick={() => void start(config)} className={cardClass}>{content}</button>;
              return <div key={item.key} aria-disabled="true" className={`${cardClass} cursor-not-allowed bg-muted`}>{content}</div>;
            })}
          </div>
        </>
      )}
    </JourneyShell>
  );
}
