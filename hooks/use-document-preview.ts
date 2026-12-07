"use client";

import { translate } from "@/lib/i18n/translate";

import { useCallback, useEffect, useRef, useState } from "react";
import { previewMode, type PreviewMode } from "@/lib/document-preview";

export type DocumentPreview = {
  url: string | null;
  mode: PreviewMode | null;
  activeKey: string | null;
  loading: boolean;
  error: string;
  show: (document: { key: string; mime_type: string }) => Promise<void>;
  close: () => void;
};

/**
 * Aperçu d'une pièce justificative. La route de téléchargement exige le jeton, qu'aucune balise
 * `<img>` ni aucun lien ne peut joindre : le fichier est récupéré en blob puis exposé par une URL
 * d'objet locale, révoquée dès qu'on change de pièce ou qu'on quitte l'écran.
 *
 * Un compteur de génération empêche une pièce lente, demandée avant, d'écraser celle que
 * l'utilisateur regarde vraiment.
 */
export function useDocumentPreview(fetchBlob: (documentKey: string) => Promise<Blob>): DocumentPreview {
  const [url, setUrl] = useState<string | null>(null);
  const [mode, setMode] = useState<PreviewMode | null>(null);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const generation = useRef(0);
  const currentUrl = useRef<string | null>(null);
  const fetcher = useRef(fetchBlob);

  useEffect(() => {
    fetcher.current = fetchBlob;
  });

  const release = useCallback(() => {
    generation.current += 1;
    if (currentUrl.current) {
      URL.revokeObjectURL(currentUrl.current);
      currentUrl.current = null;
    }
    setUrl(null);
    setMode(null);
    setActiveKey(null);
    setError("");
    setLoading(false);
  }, []);

  const show = useCallback(
    async (document: { key: string; mime_type: string }) => {
      release();
      const mine = generation.current;
      setActiveKey(document.key);
      setMode(previewMode(document.mime_type));
      setLoading(true);
      try {
        const blob = await fetcher.current(document.key);
        const objectUrl = URL.createObjectURL(blob);
        if (mine !== generation.current) {
          URL.revokeObjectURL(objectUrl);
          return;
        }
        currentUrl.current = objectUrl;
        setUrl(objectUrl);
      } catch (caught) {
        if (mine !== generation.current) return;
        setError(caught instanceof Error ? caught.message : translate("preview.openFailed"));
      } finally {
        if (mine === generation.current) setLoading(false);
      }
    },
    [release],
  );

  useEffect(
    () => () => {
      if (currentUrl.current) URL.revokeObjectURL(currentUrl.current);
    },
    [],
  );

  return { url, mode, activeKey, loading, error, show, close: release };
}
