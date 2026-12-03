"use client";

import { Download, FileText, LoaderCircle, X } from "lucide-react";
import { useI18n } from "@/components/i18n/locale-provider";
import type { DocumentPreview } from "@/hooks/use-document-preview";

/**
 * Cadre d'aperçu d'une pièce, partagé par l'usager (son dossier) et les agents (instruction) :
 * même rendu, même hook. Le parent possède l'état et décide quelle pièce est active.
 */
export function DocumentPreviewPanel({ title, fileName, preview }: { title: string; fileName: string; preview: DocumentPreview }) {
  const { t } = useI18n();

  return (
    <div className="mt-3 border-t border-gray-200 pt-3" aria-live="polite" data-testid="document-preview">
      {preview.loading ? (
        <p className="flex items-center justify-center gap-2 py-6 text-xs text-muted-foreground">
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          {t("ex.preview.loading")}
        </p>
      ) : preview.error ? (
        <p role="alert" className="py-2 text-xs text-red-600">
          {preview.error}
        </p>
      ) : preview.url ? (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
          <div className="flex items-center justify-between gap-2 border-b border-gray-200 bg-white px-3 py-2 text-xs">
            <span className="flex min-w-0 items-center gap-2 font-medium text-gray-800">
              <FileText className="size-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{title}</span>
              {preview.mode ? <span className="rounded border border-gray-200 bg-gray-50 px-1.5 py-0.5 font-mono text-xs uppercase text-muted-foreground">{preview.mode}</span> : null}
            </span>
            <span className="flex shrink-0 items-center gap-1.5">
              <a href={preview.url} download={fileName} className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1 font-medium text-gray-800 hover:bg-gray-50">
                <Download className="size-3.5" aria-hidden="true" />
                {t("ex.preview.download")}
              </a>
              <button type="button" onClick={preview.close} className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 font-medium text-red-700 hover:bg-red-100">
                <X className="size-3.5" aria-hidden="true" />
                {t("ex.preview.close")}
              </button>
            </span>
          </div>
          {preview.mode === "image" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview.url} alt={title} className="mx-auto max-h-96 object-contain p-2" />
          ) : preview.mode === "pdf" ? (
            <iframe src={preview.url} title={title} className="h-96 w-full" />
          ) : (
            <div className="p-6 text-center">
              <a href={preview.url} download={fileName} className="inline-flex items-center gap-2 rounded-xl bg-gray-800 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-700">
                <Download className="size-4" aria-hidden="true" />
                {t("ex.preview.downloadFile")}
              </a>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
