import Image from "next/image";
import Link from "next/link";
import { consulate } from "@/lib/consulate";
import { ArrowRight, ArrowUpRight, ChevronRight, Menu } from "lucide-react";
import { iconForLabel } from "@/components/applications/service-icons";
import { fetchPublicFamilies } from "@/lib/public-catalog";

// The catalogue is read from the API at request time (its address comes from the host environment, not the build).
export const dynamic = "force-dynamic";

export default async function Home() {
  const families = await fetchPublicFamilies();
  return (
    <div className="public-site">
      <a href="#contenu" className="skip-link">Aller au contenu</a>
      <div className="public-masthead"><div className="public-container">République de Côte d’Ivoire <span>Union · Discipline · Travail</span></div></div>
      <header className="public-header">
        <div className="public-container public-nav">
          <Link href="/" aria-label="e-Consulat Paris - accueil" className="public-brand"><Image src="/images/logo-consulat-paris.png" alt="Consulat général de Côte d’Ivoire à Paris" width={190} height={60} priority /><span>e-Consulat<span>Votre espace de démarches</span></span></Link>
          <nav aria-label="Navigation principale"><a href="#demarches">Les démarches</a><a href="#parcours">Préparer ma demande</a></nav>
          <div className="public-nav-actions">
            <Link href="/login" className="design-button">Mon espace <ArrowUpRight size={17} aria-hidden="true" /></Link>
            <details className="public-menu"><summary aria-label="Menu"><Menu size={22} aria-hidden="true" /></summary><nav aria-label="Menu mobile"><a href="#demarches">Les démarches</a><a href="#parcours">Préparer ma demande</a><Link href="/login">Se connecter</Link><Link href="/register">Créer un compte</Link></nav></details>
          </div>
        </div>
      </header>
      <main id="contenu" tabIndex={-1}>
        <section className="public-hero">
          <div className="public-container public-hero-grid">
            <div><p className="design-eyebrow">Côte d’Ivoire · Paris</p><h2>Le consulat, <em>à vos côtés</em></h2><p className="public-lead">Vos démarches consulaires, de la préparation au suivi. Retrouvez vos documents et vos prochaines étapes dans un même espace.</p><div className="public-actions"><Link href="/dashboard/services" className="design-button">Commencer une démarche <ArrowRight size={18} aria-hidden="true" /></Link><Link href="/login" className="design-text-link">Suivre ma demande <ChevronRight size={17} aria-hidden="true" /></Link></div><p className="public-note">Vous n’avez pas encore de compte ? <Link href="/register">Créer mon espace</Link></p></div>
            <aside className="public-guide" aria-labelledby="guide-title"><div className="public-guide-head"><span className="design-eyebrow">Avant de commencer</span><span className="public-guide-index" aria-hidden="true">01-03</span></div><h2 id="guide-title">Une demande<br />bien préparée.</h2><ol>{[
              ["Choisir la bonne démarche", "Consultez les services disponibles et leurs conditions."],
              ["Rassembler vos documents", "Préparez les informations et justificatifs demandés."],
              ["Retrouver votre suivi", "Consultez l’avancement et les actions à effectuer."],
            ].map(([title,description],i)=><li key={title}><span aria-hidden="true">0{i+1}</span><div><h3>{title}</h3><p>{description}</p></div></li>)}</ol><a href="#parcours" className="design-text-link">Comprendre le parcours <ArrowRight size={17} aria-hidden="true" /></a></aside>
          </div>
        </section>
        <section id="demarches" className="public-services public-container" aria-labelledby="services-title"><div className="public-section-intro"><div><p className="design-eyebrow">Les démarches consulaires</p><h2 id="services-title">De quoi avez-vous besoin ?</h2></div><p>Voici les familles de démarches publiées. Le catalogue de votre espace précise les conditions de chacune.</p></div><div className="public-service-list">{families===null?<p className="public-note">Le catalogue est momentanément indisponible. Connectez-vous à votre espace pour consulter les démarches.</p>:families.length===0?<p className="public-note">Le catalogue est en cours de publication.</p>:families.map(({slug,name,kind,count})=>{const Icon=iconForLabel(name);return <Link key={slug} href="/dashboard/services" className="public-service"><Icon className="public-service-icon" size={26} strokeWidth={1.5} aria-hidden="true" /><div><h3>{name}</h3><p>{count} {kind==="operations"?(count>1?"opérations":"opération"):(count>1?"démarches":"démarche")}</p></div><ArrowUpRight size={22} aria-hidden="true" /></Link>})}</div></section>
        <section id="parcours" className="public-process"><div className="public-container public-process-grid"><div><p className="design-eyebrow">Votre espace personnel</p><h2>Votre dossier avance.<br />Vous gardez le fil.</h2><p>Enregistrez votre préparation, retrouvez vos demandes et consultez les prochaines étapes indiquées pour votre dossier.</p><Link href="/register" className="design-button">Créer mon espace <ArrowRight size={18} aria-hidden="true" /></Link></div><dl><div><dt>Préparer</dt><dd>Complétez les informations et ajoutez les pièces demandées dans le formulaire.</dd></div><div><dt>Déposer</dt><dd>Vérifiez votre dossier et suivez les instructions de dépôt et de paiement, lorsqu’il est requis.</dd></div><div><dt>Suivre</dt><dd>Retrouvez les demandes de complément, les rendez-vous et les documents disponibles.</dd></div></dl></div></section>
      </main>
      <footer className="public-footer"><div className="public-container"><div><strong>e-Consulat Paris</strong><p>{consulate.name}</p></div><address className="not-italic text-sm leading-6 text-[#52645c]">{consulate.street}<br />{consulate.postalCode} {consulate.city}, {consulate.country}<br /><a className="underline" href={consulate.phoneHref}>{consulate.phone}</a><br /><a className="underline" href={`mailto:${consulate.email}`}>{consulate.email}</a></address><nav aria-label="Navigation de pied de page"><Link href="/login">Se connecter</Link><Link href="/register">Créer un compte</Link><a href="#demarches">Les démarches</a><Link href="/mentions-legales">Mentions légales</Link></nav><p className="public-footer-note">La disponibilité et les conditions de chaque démarche sont précisées dans le catalogue de services.</p></div></footer>
    </div>
  );
}
