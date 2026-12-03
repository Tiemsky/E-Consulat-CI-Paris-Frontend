"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { authRequest } from "@/lib/auth-api";
import { Button } from "@/components/ui/button";
import { LoaderCircle, ArrowRight } from "lucide-react";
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
  return (
    <JourneyShell
      title={sub?.name_fr ?? service?.name_fr ?? "Services consulaires"}
    >
      <nav
        aria-label="Fil d’Ariane"
        className="mb-6 flex flex-wrap gap-2 text-sm text-primary"
      >
        <Link href={root}>Services</Link>
        {service && (
          <>
            › <Link href={`${root}/${service.key}`}>{service.name_fr}</Link>
          </>
        )}
        {sub && (
          <>
            › <span aria-current="page">{sub.name_fr}</span>
          </>
        )}
      </nav>
      <input
        aria-label="Rechercher dans cette étape"
        placeholder="Rechercher dans cette étape…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="mb-6 h-12 w-full rounded-xl border bg-white px-4"
      />
      {error && <p role="alert">{error}</p>}
      {loading || !user ? (
        <p role="status">Chargement…</p>
      ) : (
        <>
          {!entries.length && !error && (
            <p>
              {invalid
                ? "Ce choix ne figure plus au catalogue."
                : "Aucun résultat pour cette sélection."}
            </p>
          )}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {entries.map((item) => {
              const config = item.configuration;
              const active = config?.status === "active";
              const external =
                active &&
                config.application_mode !== "internal" &&
                config.external_url;
              const available = active && config.form_url;
              return (
                <article
                  key={item.key}
                  className="flex flex-col gap-4 rounded-2xl border bg-white p-6"
                >
                  <h2 className="text-lg font-semibold">{item.label}</h2>
                  {item.detail && (
                    <p className="text-sm text-muted-foreground">
                      {item.detail}
                    </p>
                  )}
                  <div className="mt-auto">
                    {item.href ? (
                      <Button asChild>
                        <Link href={item.href}>
                          Choisir <ArrowRight />
                        </Link>
                      </Button>
                    ) : external ? (
                      <Button asChild>
                        <a
                          href={external}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Accéder au prestataire ↗
                        </a>
                      </Button>
                    ) : available ? (
                      <Button
                        disabled={!!pending}
                        onClick={() => void start(config)}
                      >
                        {pending === config.key && (
                          <LoaderCircle className="animate-spin" />
                        )}
                        Commencer
                      </Button>
                    ) : (
                      <span className="text-sm text-muted-foreground">
                        {config?.status === "suspended"
                          ? "Prestation suspendue"
                          : "Formulaire indisponible"}
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </JourneyShell>
  );
}
