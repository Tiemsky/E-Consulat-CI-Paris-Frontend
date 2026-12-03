"use client";

import Link from "next/link";

/**
 * Coquille des pages d'authentification, reprise de la connexion Express54 : photo plein écran
 * floutée et assombrie, carte vitrée centrée, logo, champs translucides, bouton en dégradé.
 * Les couleurs des champs sont surchargées par `.ex-auth` (voir express-theme.css).
 */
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
    <main className="ex-app ex-auth relative flex min-h-screen items-center justify-center overflow-hidden p-4">
      <div aria-hidden="true" className="absolute inset-0 scale-105 bg-cover bg-center blur-sm" style={{ backgroundImage: "url(/images/login-bg.jpg)" }} />
      <div aria-hidden="true" className="absolute inset-0 bg-black/40" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-r from-white/50 via-transparent to-transparent" />

      <div className="relative z-10 my-6 w-full max-w-md">
        <div className="rounded-2xl border border-white/40 bg-white/25 p-6 shadow-2xl backdrop-blur-2xl sm:p-7">
          <Link href="/" className="mx-auto mb-4 block w-44 rounded-xl bg-white p-2 shadow-xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/logo-ci.png" alt="Consulat général de Côte d’Ivoire à Paris" className="mx-auto h-12 w-auto object-contain" />
          </Link>
          <div className="mb-5 text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[.2em] text-white/70">{eyebrow}</p>
            <h1 className="mt-1 text-2xl font-bold text-white">{title}</h1>
            <p className="mt-2 text-sm text-white/80">{description}</p>
          </div>
          {children}
          {footer ? <div className="mt-5 border-t border-white/20 pt-4 text-center text-sm text-white/80">{footer}</div> : null}
        </div>
        <p className="mt-4 text-center text-xs text-white/60">Consulat général de Côte d’Ivoire à Paris</p>
      </div>
    </main>
  );
}
