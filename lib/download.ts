/** Ouvre un PDF dans un nouvel onglet ou le télécharge, puis libère l'URL objet. */
export function openBlob(blob: Blob, filename?: string): void {
  const url = URL.createObjectURL(blob);

  if (filename) {
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
  } else {
    window.open(url, "_blank", "noopener,noreferrer");
  }

  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
