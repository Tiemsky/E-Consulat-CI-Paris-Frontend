import {
  BookUser,
  Copy,
  FileCheck2,
  FilePlus2,
  FileText,
  Heart,
  IdCard,
  PencilLine,
  Plane,
  RefreshCw,
  Scale,
  ScrollText,
  ShieldCheck,
  Stamp,
  type LucideIcon,
} from "lucide-react";

/**
 * Icônes par famille de démarches et par opération, choisies d'après le libellé du catalogue.
 * Un libellé inconnu garde l'icône document neutre : aucune correspondance n'est supposée.
 */
const iconRules: Array<{ pattern: RegExp; icon: LucideIcon }> = [
  { pattern: /passeport/, icon: BookUser },
  { pattern: /identification|identite|carte/, icon: IdCard },
  { pattern: /mariage/, icon: Heart },
  { pattern: /etat civil|acte de|transcription|naissance|deces/, icon: ScrollText },
  { pattern: /legalisation|juridique|procuration/, icon: Scale },
  { pattern: /visa/, icon: Stamp },
  { pattern: /voyage|laissez/, icon: Plane },
  { pattern: /attestation|certificat/, icon: FileCheck2 },
  { pattern: /autorisation/, icon: ShieldCheck },
  { pattern: /^(nouvelle|premiere)/, icon: FilePlus2 },
  { pattern: /renouvellement/, icon: RefreshCw },
  { pattern: /modification|mise a jour/, icon: PencilLine },
  { pattern: /duplicata|copie/, icon: Copy },
];

export function iconForLabel(label: string): LucideIcon {
  const normalized = label
    .toLocaleLowerCase("fr")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
  return iconRules.find((rule) => rule.pattern.test(normalized))?.icon ?? FileText;
}
