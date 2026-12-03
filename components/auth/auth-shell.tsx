"use client";

import Link from "next/link";
import { ArrowLeft, Landmark, ShieldCheck } from "lucide-react";

export function AuthShell({
  eyebrow,
  title,
  description,
  children,
  footer,
}: {
  eyebrow: string;
  title: string;
  description: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <main className="min-h-screen bg-[#f7f8f2] px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-6xl flex-col">
        <header className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#16824a]">
            <span className="relative grid size-11 place-items-center overflow-hidden rounded-full border border-[#e0e7dc] bg-white shadow-sm">
              <span className="absolute inset-y-0 left-0 w-1/3 bg-[#f28e2b]" />
              <span className="absolute inset-y-0 right-0 w-1/3 bg-[#13834b]" />
              <span className="relative rounded-full bg-white px-1.5 py-1 text-[10px] font-black tracking-tight text-[#173c2b] shadow-sm">CI</span>
            </span>
            <span className="leading-tight">
              <span className="block text-base font-bold tracking-[-.04em] text-[#173c2b]">e-Consulat</span>
              <span className="mt-1 block text-[9px] font-semibold tracking-[.16em] text-[#777c70]">CÔTE D’IVOIRE · PARIS</span>
            </span>
          </Link>
          <Link href="/" className="inline-flex items-center gap-2 rounded-md px-2 py-2 text-sm font-medium text-[#53675b] transition hover:text-[#087a43] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16824a]">
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">Retour à l’accueil</span>
          </Link>
        </header>

        <div className="my-auto grid items-center gap-8 py-10 lg:grid-cols-[1fr_0.86fr] lg:gap-16 lg:py-16">
          <section className="relative hidden min-h-[480px] overflow-hidden rounded-[2rem] bg-[#173c2b] p-10 text-white shadow-[0_32px_80px_-45px_rgba(23,60,43,.65)] lg:flex lg:flex-col lg:justify-between xl:p-14">
            <div aria-hidden="true" className="absolute -right-28 -top-32 size-[28rem] rounded-full border border-white/10 bg-[radial-gradient(circle_at_40%_40%,rgba(27,153,88,.48),transparent_68%)]" />
            <div aria-hidden="true" className="absolute -bottom-44 -left-24 size-[27rem] rounded-full border border-white/10 bg-[radial-gradient(circle_at_60%_40%,rgba(242,142,43,.26),transparent_70%)]" />
            <div className="relative z-10">
              <span className="grid size-14 place-items-center rounded-2xl border border-white/15 bg-white/10 text-[#f4b04e] backdrop-blur">
                <Landmark className="size-7" strokeWidth={1.6} aria-hidden="true" />
              </span>
              <p className="mt-10 text-xs font-bold tracking-[.2em] text-[#f4b04e]">ESPACE USAGER</p>
              <h1 className="mt-4 max-w-lg text-4xl font-semibold leading-[1.08] tracking-[-.055em] xl:text-5xl">Vos démarches consulaires, dans un espace sûr.</h1>
              <p className="mt-6 max-w-md text-base leading-7 text-white/72">Créez votre espace personnel pour préparer et suivre vos démarches auprès du Consulat général de Côte d’Ivoire à Paris.</p>
            </div>
            <div className="relative z-10 flex items-center gap-3 border-t border-white/15 pt-5 text-sm text-white/75">
              <ShieldCheck className="size-4 text-[#85d39a]" aria-hidden="true" />
              Vos informations sont protégées.
            </div>
            <span aria-hidden="true" className="absolute bottom-0 right-0 h-1.5 w-full bg-gradient-to-r from-[#f28e2b] via-white to-[#13834b]" />
          </section>

          <section className="mx-auto w-full max-w-[480px]">
            <div className="mb-6 lg:hidden">
              <span className="section-eyebrow">Espace usager</span>
            </div>
            <div className="rounded-[1.6rem] border border-[#e5e9df] bg-white p-6 shadow-[0_24px_70px_-45px_rgba(23,60,43,.36)] sm:p-9">
              <div className="mb-7">
                <p className="section-eyebrow">{eyebrow}</p>
                <h2 className="mt-2 text-3xl font-semibold tracking-[-.05em] text-[#173c2b]">{title}</h2>
                <p className="mt-3 text-sm leading-6 text-[#68756b]">{description}</p>
              </div>
              {children}
              {footer ? <div className="mt-6 border-t border-[#edf0e9] pt-5 text-center text-sm text-[#68756b]">{footer}</div> : null}
            </div>
            <p className="mt-5 text-center text-xs leading-5 text-[#7b877d]">Consulat général de Côte d’Ivoire à Paris</p>
          </section>
        </div>
      </div>
    </main>
  );
}
