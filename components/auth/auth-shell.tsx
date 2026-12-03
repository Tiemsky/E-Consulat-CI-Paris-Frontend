"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, FileText, FolderOpen, CircleCheck } from "lucide-react";

export function AuthShell({ eyebrow, title, description, children, footer }: {
  eyebrow: string; title: string; description: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode;
}) {
  return (
    <div className="ex-app auth-layout">
      <a href="#auth-content" className="skip-link">Aller au formulaire</a>
      <aside className="auth-aside">
        <Link href="/" className="auth-brand"><Image src="/images/logo-consulat-paris-reverse.png" alt="Consulat général de Côte d’Ivoire à Paris" width={240} height={76} priority /></Link>
        <div className="auth-aside-content"><p className="design-eyebrow">Votre consulat en ligne</p><h2>Un espace pour<br />vos démarches.<br /><em>Un suivi à chaque étape.</em></h2><p>Préparez votre dossier et retrouvez les informations utiles à votre demande.</p><ul><li><FileText size={20} aria-hidden="true" />Préparez vos pièces et informations</li><li><FolderOpen size={20} aria-hidden="true" />Retrouvez vos demandes en cours</li><li><CircleCheck size={20} aria-hidden="true" />Consultez les prochaines étapes</li></ul></div>
        <p className="auth-aside-footer">Côte d’Ivoire · Paris</p>
      </aside>
      <div className="auth-main"><Link href="/" className="auth-back"><ArrowLeft size={16} aria-hidden="true" /> Retour à l’accueil</Link><main id="auth-content" tabIndex={-1} className="auth-form-container"><p className="design-eyebrow">{eyebrow}</p><h1>{title}</h1><p className="auth-description">{description}</p>{children}{footer?<div className="auth-form-footer">{footer}</div>:null}</main><p className="auth-bottom">Consulat général de Côte d’Ivoire à Paris</p></div>
    </div>
  );
}
