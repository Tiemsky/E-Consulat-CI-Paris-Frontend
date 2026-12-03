export type PreviewMode = "image" | "pdf" | "download";

/**
 * Choisit comment montrer une pièce. Le repli est toujours le téléchargement : un type que le
 * navigateur ne sait pas rendre doit sortir de la page plutôt que d'y afficher un cadre vide.
 * Le `mime_type` fait foi, pas l'extension d'un nom que l'envoi a pu falsifier.
 */
export function previewMode(mimeType: string): PreviewMode {
  const type = mimeType.split(";")[0].trim().toLowerCase();
  if (type.startsWith("image/")) return "image";
  if (type === "application/pdf") return "pdf";
  return "download";
}

/** Extension de fichier pour nommer le téléchargement. */
export function extensionFor(mimeType: string): string {
  const type = mimeType.split(";")[0].trim().toLowerCase();
  if (type === "application/pdf") return "pdf";
  if (type === "image/png") return "png";
  if (type === "image/jpeg") return "jpg";
  return "bin";
}
