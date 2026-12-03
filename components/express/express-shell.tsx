"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { FileText, Globe, Home, LoaderCircle, LogOut, Menu, User, X, FolderOpen } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { UserMenu } from "@/components/express/user-menu";
import { NotificationMenu } from "@/components/dashboard/notification-menu";
import { useI18n } from "@/components/i18n/locale-provider";
import { useRoleGuard } from "@/hooks/use-role-guard";
import type { MessageKey } from "@/lib/i18n/messages";
import type { UserRole } from "@/lib/roles";

export type ShellNavItem = { href: string; labelKey: MessageKey; icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>; exact?: boolean };
export type ShellNavSection = { titleKey: MessageKey; items: ShellNavItem[] };
const citizenSections: ShellNavSection[] = [{ titleKey:"ex.sidebar.mainMenu",items:[
  {href:"/dashboard",labelKey:"ex.sidebar.home",icon:Home,exact:true},
  {href:"/dashboard/services",labelKey:"ex.sidebar.services",icon:FolderOpen},
  {href:"/dashboard/applications",labelKey:"ex.sidebar.applications",icon:FileText},
  {href:"/dashboard/security",labelKey:"ex.sidebar.profile",icon:User},
]}];

export function ExpressShell({children,allowedRoles=["citizen"],sections=citizenSections}:{children:ReactNode;allowedRoles?:readonly UserRole[];sections?:ShellNavSection[]}) {
 const router=useRouter(),pathname=usePathname();
 const {user,signOut}=useAuth();const {t,locale,setLocale}=useI18n();const allowed=useRoleGuard(allowedRoles);
 const [menuOpen,setMenuOpen]=useState(false),[signingOut,setSigningOut]=useState(false);
 const dialogRef=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const d=dialogRef.current;if(menuOpen&&!d?.open)d?.showModal();else if(!menuOpen&&d?.open)d.close();},[menuOpen]);
 useEffect(()=>{const m=window.matchMedia('(min-width:1024px)');const close=()=>{if(m.matches)setMenuOpen(false);};m.addEventListener('change',close);return()=>m.removeEventListener('change',close);},[]);
 if(!allowed||!user)return <main className="ex-app grid min-h-screen place-items-center px-4"><p role="status" className="inline-flex items-center gap-3 text-sm text-gray-600"><LoaderCircle className="size-5 animate-spin text-theme-icon" aria-hidden="true" />{t("shell.session.check")}</p></main>;
 async function handleSignOut(){setSigningOut(true);try{await signOut();router.replace('/login');}finally{setSigningOut(false);}}
 const role=t(`shell.role.${user.role}` as MessageKey);
 const sidebar=(mobile=false)=><div className="workspace-sidebar">
  <div className="workspace-brand"><div className="flex items-center gap-3"><Link href={sections[0]?.items[0]?.href??'/'} onClick={()=>setMenuOpen(false)}><Image src="/images/logo-consulat-paris-reverse.png" alt="Consulat général de Côte d’Ivoire à Paris" width={210} height={66} className="h-auto w-full" /></Link>{mobile?<button type="button" onClick={()=>setMenuOpen(false)} aria-label={t('shell.menu.close')} className="rounded p-2 text-white"><X size={22} aria-hidden="true" /></button>:null}</div><p>e-Consulat · Paris</p></div>
  <div className="workspace-nav custom-scrollbar">{sections.map(section=><nav key={section.titleKey} aria-label={t(section.titleKey)}><p className="workspace-nav-label">{t(section.titleKey)}</p><ul>{section.items.map(item=>{const active=item.exact?pathname===item.href:pathname===item.href||pathname.startsWith(`${item.href}/`);const Icon=item.icon;return <li key={item.href}><Link href={item.href} aria-current={active?'page':undefined} onClick={()=>setMenuOpen(false)}><Icon className="size-5 shrink-0" aria-hidden />{t(item.labelKey)}</Link></li>;})}</ul></nav>)}</div>
  <div className="workspace-account"><label><Globe size={18} aria-hidden="true" /><span className="sr-only">{t('common.language')}</span><select value={locale} onChange={e=>setLocale(e.target.value==='en'?'en':'fr')}><option value="fr">Français</option><option value="en">English</option></select></label><button type="button" disabled={signingOut} onClick={()=>void handleSignOut()}>{signingOut?<LoaderCircle size={18} className="animate-spin" aria-hidden="true" />:<LogOut size={18} aria-hidden="true" />}{t('ex.auth.logout')}</button></div>
 </div>;
 return <div className="ex-app flex h-dvh overflow-hidden"><a href="#workspace-content" className="skip-link">{t('shell.skipContent')}</a><aside className="workspace-desktop-sidebar flex">{sidebar()}</aside><dialog ref={dialogRef} aria-label={t('ex.sidebar.mainMenu')} onCancel={e=>{e.preventDefault();setMenuOpen(false);}} onClose={()=>setMenuOpen(false)} className="workspace-drawer">{sidebar(true)}</dialog><div className="flex min-w-0 flex-1 flex-col"><header className="workspace-topbar"><div className="flex min-w-0 items-center gap-3"><button type="button" className="workspace-menu-toggle rounded p-2" onClick={()=>setMenuOpen(true)} aria-label={t('shell.menu.open')} aria-expanded={menuOpen} aria-haspopup="dialog"><Menu size={24} aria-hidden="true" /></button><div className="min-w-0"><strong>{t('shell.workspace')}</strong><small className="truncate">{role}</small></div></div><div className="flex min-w-0 items-center gap-3"><NotificationMenu /><UserMenu user={user} onSignOut={()=>void handleSignOut()} signingOut={signingOut} /></div></header><main id="workspace-content" tabIndex={-1} className="workspace-content"><div className="mx-auto w-full max-w-[1400px]">{children}</div></main></div></div>;
}
export function ExpressPageTitle({title,subtitle}:{title:string;subtitle?:string}){return <div className="mb-8 border-b border-border pb-6"><h1 className="text-3xl font-medium tracking-tight text-foreground sm:text-4xl">{title}</h1>{subtitle?<p className="mt-3 max-w-2xl text-base text-muted-foreground">{subtitle}</p>:null}</div>;}
