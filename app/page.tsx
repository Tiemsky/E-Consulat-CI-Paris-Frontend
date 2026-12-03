import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Building2,
  CalendarDays,
  FileCheck2,
  FileText,
  HeartHandshake,
  Landmark,
  LockKeyhole,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { buttonVariants } from "@/components/ui/button";

const services = [
  {
    number: "01",
    icon: FileText,
    title: "État civil",
    description:
      "Actes de naissance, mariage et décès, transcription et livret de famille.",
    tags: ["Actes", "Transcriptions"],
    color: "green",
  },
  {
    number: "02",
    icon: Landmark,
    title: "Identité et passeport",
    description:
      "Retrouvez les informations utiles pour vos démarches d’identité et de passeport.",
    tags: ["CNI", "Passeport"],
    color: "orange",
  },
  {
    number: "03",
    icon: Building2,
    title: "Visas et séjour",
    description:
      "Consultez les catégories de visas et préparez les pièces de votre demande.",
    tags: ["Visas", "Séjour"],
    color: "blue",
  },
  {
    number: "04",
    icon: FileCheck2,
    title: "Certificats et actes",
    description:
      "Attestations, légalisations, procurations et autres actes consulaires.",
    tags: ["Attestations", "Légalisation"],
    color: "purple",
  },
];

const steps = [
  {
    number: "1",
    title: "Choisissez votre démarche",
    description: "Parcourez les services et repérez les pièces nécessaires.",
  },
  {
    number: "2",
    title: "Préparez votre dossier",
    description: "Complétez les informations et ajoutez vos justificatifs.",
  },
  {
    number: "3",
    title: "Suivez votre demande",
    description: "Retrouvez les prochaines étapes de votre dossier en ligne.",
  },
];

export default function Home() {
  return (
    <main className="overflow-hidden">
      <div className="bg-[#13382a] text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-2.5 text-xs font-medium tracking-wide sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p className="flex items-center gap-2 text-white/85">
            <MapPin className="size-3.5 text-[#f3ae4b]" aria-hidden="true" />
            Consulat général de Côte d’Ivoire à Paris
          </p>
          <p className="text-white/65">Portail des démarches consulaires</p>
        </div>
      </div>

      <header className="sticky top-0 z-40 border-b border-[#e8e8df] bg-[#fffefa]/95 backdrop-blur-xl">
        <nav
          aria-label="Navigation principale"
          className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8"
        >
          <Link href="#accueil" className="group flex items-center gap-3">
            <span className="relative grid size-11 place-items-center overflow-hidden rounded-full border border-[#e7e7dd] bg-white shadow-sm">
              <span className="absolute inset-y-0 left-0 w-1/3 bg-[#f28e2b]" />
              <span className="absolute inset-y-0 right-0 w-1/3 bg-[#13834b]" />
              <span className="relative rounded-full bg-white px-1.5 py-1 text-[10px] font-black tracking-tight text-[#173c2b] shadow-sm">
                CI
              </span>
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-[17px] font-bold tracking-[-0.04em] text-[#173c2b]">
                e-Consulat
              </span>
              <span className="mt-1 text-[9px] font-semibold tracking-[0.16em] text-[#777c70]">
                CÔTE D’IVOIRE · PARIS
              </span>
            </span>
          </Link>

          <div className="hidden items-center gap-8 md:flex">
            <a className="nav-link" href="#services">
              Services
            </a>
            <a className="nav-link" href="#fonctionnement">
              Comment ça marche
            </a>
            <a className="nav-link" href="#contact">
              Le consulat
            </a>
          </div>

          <Link
            href="/connexion"
            className={buttonVariants({
              size: "lg",
              className:
                "hidden rounded-full px-5 shadow-[0_8px_20px_-12px_rgba(8,122,67,.65)] sm:inline-flex",
            })}
          >
            Espace usager <ArrowUpRight className="ml-1 size-4" aria-hidden="true" />
          </Link>
          <a
            href="#services"
            aria-label="Aller aux services consulaires"
            className={buttonVariants({
              variant: "outline",
              size: "icon",
              className: "rounded-full sm:hidden",
            })}
          >
            <ArrowDown className="size-4" aria-hidden="true" />
          </a>
        </nav>
      </header>

      <section id="accueil" className="hero-wash relative isolate">
        <div className="hero-grid absolute inset-0 -z-10 opacity-50" />
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-16 sm:px-8 sm:pb-28 sm:pt-24 lg:grid-cols-[1.04fr_.96fr] lg:gap-10 lg:py-24">
          <div className="relative z-10">
            <Badge className="mb-7 gap-2 rounded-full border border-[#dceade] bg-white/75 px-3 py-1.5 text-[11px] font-semibold text-[#22623e] shadow-sm hover:bg-white/75">
              <span className="size-1.5 rounded-full bg-[#1b9958]" />
              Le service consulaire, en ligne
            </Badge>
            <h1 className="max-w-[680px] text-[clamp(3rem,6vw,5.7rem)] leading-[.99] font-semibold tracking-[-.065em] text-[#173c2b]">
              Vos démarches,
              <br />
              <span className="text-[#16824a]">plus simples.</span>
            </h1>
            <p className="mt-7 max-w-xl text-base leading-7 text-[#59665d] sm:text-lg sm:leading-8">
              Préparez vos démarches consulaires auprès de la Côte d’Ivoire à
              Paris, à votre rythme et depuis un seul espace.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <a
                href="#services"
                className={buttonVariants({
                  size: "lg",
                  className:
                    "h-12 rounded-full px-6 text-sm font-semibold shadow-[0_12px_24px_-14px_rgba(8,122,67,.7)]",
                })}
              >
                Découvrir les démarches
                <ArrowRight className="ml-1 size-4" aria-hidden="true" />
              </a>
              <a
                href="#fonctionnement"
                className="inline-flex h-12 items-center justify-center rounded-full px-5 text-sm font-semibold text-[#385d49] transition-colors hover:bg-white/70"
              >
                Comprendre le parcours
              </a>
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-[#dce6d9] pt-6 text-xs font-medium text-[#68756b]">
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="size-4 text-[#13834b]" aria-hidden="true" />
                Un espace sécurisé
              </span>
              <span className="inline-flex items-center gap-2">
                <BadgeCheck className="size-4 text-[#13834b]" aria-hidden="true" />
                Un suivi centralisé
              </span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[560px] lg:ml-auto">
            <div className="hero-orbit absolute left-1/2 top-1/2 aspect-square w-[88%] -translate-x-1/2 -translate-y-1/2 rounded-full" />
            <div className="relative mx-auto grid aspect-[1.08/1] w-full place-items-center">
              <div className="relative grid size-[min(68vw,330px)] place-items-center rounded-full border border-[#dce8d9] bg-white/45 shadow-[0_30px_80px_-45px_rgba(23,60,43,.36)] backdrop-blur-sm">
                <div className="relative grid size-[78%] place-items-center rounded-full border border-white bg-[radial-gradient(circle_at_35%_30%,#ffffff_0%,#f4f8ed_58%,#e1eddf_100%)] shadow-[inset_0_2px_20px_rgba(255,255,255,.9)]">
                  <span className="absolute inset-x-[14%] top-[22%] h-[7%] rounded-full bg-[#f28e2b]" />
                  <span className="absolute inset-x-[14%] bottom-[22%] h-[7%] rounded-full bg-[#13834b]" />
                  <div className="relative grid size-[42%] place-items-center rounded-[28%] bg-white text-[#17613d] shadow-[0_16px_40px_-18px_rgba(23,60,43,.36)]">
                    <Landmark className="size-[48%] stroke-[1.45]" aria-hidden="true" />
                  </div>
                  <span className="absolute bottom-[12%] text-[9px] font-bold tracking-[.24em] text-[#567364]">
                    RÉPUBLIQUE DE CÔTE D’IVOIRE
                  </span>
                </div>
              </div>

              <Card className="absolute left-0 top-[11%] w-[205px] gap-3 rounded-2xl border-white/80 bg-white/95 py-4 shadow-[0_18px_48px_-25px_rgba(23,60,43,.32)] sm:left-2">
                <CardContent className="flex items-center gap-3 px-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#eaf5ec] text-[#16824a]">
                    <FileCheck2 className="size-5" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-xs font-semibold text-[#183b2c]">
                      Dossier préparé
                    </span>
                    <span className="mt-1 block text-[10px] text-[#7b877d]">
                      À votre rythme
                    </span>
                  </span>
                </CardContent>
              </Card>

              <Card className="absolute bottom-[10%] right-0 w-[218px] gap-3 rounded-2xl border-white/80 bg-white/95 py-4 shadow-[0_18px_48px_-25px_rgba(23,60,43,.32)] sm:right-1">
                <CardContent className="flex items-center gap-3 px-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#fff3e2] text-[#c87418]">
                    <CalendarDays className="size-5" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-xs font-semibold text-[#183b2c]">
                      Un parcours guidé
                    </span>
                    <span className="mt-1 block text-[10px] text-[#7b877d]">
                      Étape par étape
                    </span>
                  </span>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      <section id="services" className="bg-[#fffefa] py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="section-eyebrow">Vos services</p>
              <h2 className="section-title mt-3">Que souhaitez-vous faire ?</h2>
            </div>
            <p className="max-w-md text-sm leading-6 text-[#69756c] sm:pb-1">
              Retrouvez les grandes catégories de démarches et les informations
              utiles pour préparer votre dossier.
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {services.map((service) => {
              const Icon = service.icon;

              return (
                <Card
                  key={service.number}
                  className="service-card group flex min-h-[268px] flex-col rounded-2xl border-[#e8e9df] bg-white p-0 shadow-[0_10px_32px_-28px_rgba(27,54,38,.45)] transition-all duration-300 hover:-translate-y-1 hover:border-[#c7ddcb] hover:shadow-[0_20px_42px_-28px_rgba(27,82,49,.34)]"
                >
                  <CardHeader className="gap-5 p-5 pb-3 sm:p-6 sm:pb-3">
                    <div className="flex items-start justify-between">
                      <span className={`service-icon service-icon-${service.color}`}>
                        <Icon className="size-5" strokeWidth={1.8} aria-hidden="true" />
                      </span>
                      <span className="pt-1 text-[10px] font-bold tracking-[.15em] text-[#a6ada4]">
                        {service.number}
                      </span>
                    </div>
                    <div className="space-y-2">
                      <CardTitle className="text-[17px] font-semibold tracking-[-.025em] text-[#173c2b]">
                        {service.title}
                      </CardTitle>
                      <CardDescription className="min-h-[66px] text-[13px] leading-[1.65] text-[#6b756d]">
                        {service.description}
                      </CardDescription>
                    </div>
                  </CardHeader>
                  <CardContent className="mt-auto flex items-center justify-between gap-2 px-5 pb-5 sm:px-6 sm:pb-6">
                    <div className="flex flex-wrap gap-1.5">
                      {service.tags.map((tag) => (
                        <Badge
                          key={tag}
                          variant="secondary"
                          className="rounded-full px-2.5 py-1 text-[10px] font-medium text-[#547060]"
                        >
                          {tag}
                        </Badge>
                      ))}
                    </div>
                    <Link
                      href="/connexion"
                      aria-label={`En savoir plus sur ${service.title}`}
                      className="grid size-8 shrink-0 place-items-center rounded-full text-[#6a8b73] transition-all group-hover:bg-[#eaf5ec] group-hover:text-[#087a43]"
                    >
                      <ArrowUpRight className="size-4" aria-hidden="true" />
                    </Link>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      <section id="fonctionnement" className="relative bg-[#f1f5ed] py-20 sm:py-24">
        <div className="absolute inset-y-0 right-0 hidden w-[38%] bg-[radial-gradient(ellipse_at_100%_50%,rgba(215,234,216,.7),transparent_67%)] lg:block" />
        <div className="relative mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[.78fr_1.22fr] lg:gap-20">
          <div className="max-w-md">
            <p className="section-eyebrow">Simple et accompagné</p>
            <h2 className="section-title mt-3">Une démarche claire, du début à la fin.</h2>
            <p className="mt-5 text-sm leading-7 text-[#657269]">
              Le portail est pensé pour vous aider à préparer votre demande et à
              comprendre chaque étape, sans multiplier les démarches.
            </p>
            <Link
              href="/connexion"
              className={buttonVariants({
                variant: "outline",
                size: "lg",
                className:
                  "mt-7 rounded-full border-[#cbdacb] bg-white/75 px-5 text-[#20553a] hover:bg-white",
              })}
            >
              Découvrir le portail <ArrowRight className="ml-1 size-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid gap-3">
            {steps.map((step, index) => (
              <div
                key={step.number}
                className="flex gap-5 rounded-2xl border border-[#e1e9dd] bg-white/80 p-5 sm:items-center sm:gap-6 sm:px-6"
              >
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#e8f3e9] text-sm font-bold text-[#19814b]">
                  {step.number}
                </span>
                <div className="flex-1">
                  <h3 className="text-sm font-semibold text-[#173c2b] sm:text-[15px]">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-5 text-[#69756c] sm:text-[13px]">
                    {step.description}
                  </p>
                </div>
                {index < 2 && (
                  <span className="hidden text-[10px] font-semibold uppercase tracking-[.14em] text-[#a5b2a6] sm:block">
                    Étape 0{index + 1}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="espace-usager" className="bg-[#fffefa] px-5 py-20 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="portal-panel relative isolate overflow-hidden rounded-[2rem] px-6 py-10 sm:px-12 sm:py-14 lg:px-16">
            <div className="absolute -right-24 -top-40 -z-10 size-[420px] rounded-full border border-white/10" />
            <div className="absolute -right-3 -top-20 -z-10 size-[280px] rounded-full border border-white/10" />
            <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
              <div className="max-w-2xl">
                <Badge className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-semibold tracking-[.08em] text-white hover:bg-white/10">
                  ESPACE PERSONNEL
                </Badge>
                <h2 className="mt-5 text-3xl leading-tight font-semibold tracking-[-.045em] text-white sm:text-4xl">
                  Retrouvez vos démarches au même endroit.
                </h2>
                <p className="mt-4 max-w-xl text-sm leading-6 text-white/75">
                  Connectez-vous ou créez votre espace pour préparer et suivre
                  vos démarches consulaires.
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
                <Link href="/connexion" className={buttonVariants({ size: "lg", className: "rounded-full px-5" })}>
                  Se connecter <ArrowRight className="ml-1 size-4" aria-hidden="true" />
                </Link>
                <Link href="/inscription" className="inline-flex h-11 items-center justify-center rounded-full border border-white/35 bg-white/10 px-5 text-sm font-semibold text-white transition hover:bg-white/20">
                  Créer un compte
                </Link>
              </div>
            </div>
            <div className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-xs font-medium text-white/70">
              <span className="inline-flex items-center gap-2">
                <LockKeyhole className="size-4" aria-hidden="true" />
                Accès personnel sécurisé
              </span>
              <span className="inline-flex items-center gap-2">
                <HeartHandshake className="size-4" aria-hidden="true" />
                Assistance consulaire
              </span>
            </div>
          </div>
        </div>
      </section>

      <footer id="contact" className="border-t border-[#e8e8df] bg-[#fafaf5]">
        <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
          <div className="flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-full bg-[#173c2b] text-xs font-bold text-white">
                CI
              </span>
              <div>
                <p className="text-sm font-semibold text-[#173c2b]">
                  Consulat général de Côte d’Ivoire à Paris
                </p>
                <p className="mt-1 text-xs text-[#788178]">
                  Portail des démarches consulaires
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#68756c]">
              <a href="#services" className="footer-link">
                Services
              </a>
              <a href="#fonctionnement" className="footer-link">
                Comment ça marche
              </a>
              <a href="#contact" className="footer-link">
                Contact
              </a>
              <span className="text-[#a6ada4]">© 2026 e-Consulat</span>
            </div>
          </div>
          <Separator className="my-7 bg-[#e8e8df]" />
          <p className="max-w-3xl text-[10px] leading-5 text-[#8a9189]">
            Les informations et services présentés sur cette page constituent
            une base de présentation du portail. Les démarches disponibles et
            leurs conditions seront publiées après validation par le Consulat.
          </p>
        </div>
      </footer>
    </main>
  );
}
