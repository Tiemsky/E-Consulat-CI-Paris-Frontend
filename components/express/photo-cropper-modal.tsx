"use client";

import { useMemo, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import { useI18n } from "@/components/i18n/locale-provider";

const STAGE = 320;
const OUTPUT = 600;

/** Clés de champ des photos d'identité (même expression qu'Express54). */
export const PHOTO_KEY_RE = /photo.*(passport|passeport|identit|2x2|id)|passport.*photo|identit.*photo/i;

type Props = { file: File; onCropped: (file: File) => void; onClose: () => void };

/**
 * Recadrage carré d'une photo d'identité : glisser pour cadrer, curseur pour zoomer, export JPEG 600×600.
 * Reprend la mécanique de `PhotoCropperModal.vue` d'Express54 (l'image couvre toujours le cadre).
 */
export function PhotoCropperModal({ file, onCropped, onClose }: Props) {
  const { t } = useI18n();
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [minZoom, setMinZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const imageRef = useRef<HTMLImageElement>(null);
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  const url = useMemo(() => URL.createObjectURL(file), [file]);

  const clamp = (x: number, y: number, z: number, size = natural) => {
    if (!size) return { x, y };
    return {
      x: Math.min(0, Math.max(STAGE - size.w * z, x)),
      y: Math.min(0, Math.max(STAGE - size.h * z, y)),
    };
  };

  function handleLoad(event: React.SyntheticEvent<HTMLImageElement>) {
    const { naturalWidth: w, naturalHeight: h } = event.currentTarget;
    // L'image est décodée : l'URL objet n'est plus utile (et sa révocation évite toute fuite mémoire).
    URL.revokeObjectURL(url);
    const cover = STAGE / Math.min(w, h);
    setNatural({ w, h });
    setMinZoom(cover);
    setZoom(cover);
    setOffset({ x: (STAGE - w * cover) / 2, y: (STAGE - h * cover) / 2 });
  }

  function handleZoom(next: number) {
    if (!natural) return;
    const center = STAGE / 2;
    const ratio = next / zoom;
    setZoom(next);
    setOffset(clamp(center - (center - offset.x) * ratio, center - (center - offset.y) * ratio, next));
  }

  function apply() {
    const image = imageRef.current;
    if (!image || !natural) return;
    const canvas = document.createElement("canvas");
    canvas.width = OUTPUT;
    canvas.height = OUTPUT;
    const context = canvas.getContext("2d");
    if (!context) return;
    const sourceSize = STAGE / zoom;
    context.fillStyle = "#fff";
    context.fillRect(0, 0, OUTPUT, OUTPUT);
    context.drawImage(image, -offset.x / zoom, -offset.y / zoom, sourceSize, sourceSize, 0, 0, OUTPUT, OUTPUT);
    canvas.toBlob(
      (blob) => {
        if (blob) onCropped(new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.jpg`, { type: "image/jpeg" }));
      },
      "image/jpeg",
      0.92,
    );
  }

  return (
    <div role="dialog" aria-modal="true" aria-label={t("ex.photo.title")} className="fixed inset-0 z-[70] grid place-items-center bg-black/60 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
        <div className="mb-3 flex items-start justify-between gap-3">
          <h3 className="text-lg font-bold text-gray-800">{t("ex.photo.title")}</h3>
          <button type="button" aria-label={t("common.close")} onClick={onClose} className="rounded-lg p-1.5 text-muted-foreground hover:bg-gray-100">
            <X className="size-5" />
          </button>
        </div>
        <p className="mb-3 text-xs text-muted-foreground">{t("ex.photo.required")}</p>
        <div
          className="relative mx-auto touch-none overflow-hidden rounded-xl border-2 border-gray-300 bg-gray-100"
          style={{ width: STAGE, height: STAGE, maxWidth: "100%" }}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            drag.current = { x: event.clientX, y: event.clientY, ox: offset.x, oy: offset.y };
          }}
          onPointerMove={(event) => {
            if (!drag.current) return;
            setOffset(clamp(drag.current.ox + event.clientX - drag.current.x, drag.current.oy + event.clientY - drag.current.y, zoom));
          }}
          onPointerUp={() => {
            drag.current = null;
          }}
        >
          {url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              ref={imageRef}
              src={url}
              alt=""
              draggable={false}
              onLoad={handleLoad}
              className="absolute max-w-none select-none"
              style={{ left: offset.x, top: offset.y, width: natural ? natural.w * zoom : undefined, height: natural ? natural.h * zoom : undefined }}
            />
          ) : null}
        </div>
        <label className="mt-4 flex items-center gap-3 text-sm text-gray-600">
          {t("ex.photo.zoom")}
          <input
            type="range"
            min={minZoom}
            max={minZoom * 4}
            step={minZoom / 100}
            value={zoom}
            onChange={(event) => handleZoom(Number(event.target.value))}
            className="radio-theme w-full"
          />
        </label>
        <div className="mt-5 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="rounded-lg border-2 border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
            {t("ex.photo.cancel")}
          </button>
          <button type="button" disabled={!natural} onClick={apply} className="btn-theme inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
            <Check className="size-4" aria-hidden="true" />
            {t("ex.photo.apply")}
          </button>
        </div>
      </div>
    </div>
  );
}
