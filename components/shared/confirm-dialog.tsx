"use client";

import { useEffect, useRef } from "react";
import { useI18n } from "@/components/i18n/locale-provider";
import { Button } from "@/components/ui/button";

type ConfirmDialogProps = {
  open: boolean;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
};

/** Boîte de confirmation accessible basée sur l'élément natif `<dialog>` (focus piégé, Échap géré). */
export function ConfirmDialog({ open, message, confirmLabel, onConfirm, onCancel }: ConfirmDialogProps) {
  const { t } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog aria-label={message} ref={ref} onCancel={(event) => { event.preventDefault(); onCancel(); }} className="m-auto w-[min(92vw,420px)] rounded-2xl border-0 p-0 shadow-2xl backdrop:bg-gray-900/50">
      <div className="space-y-5 p-6">
        <p className="text-sm leading-6 text-gray-800">{message}</p>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onCancel}>{t("common.cancel")}</Button>
          <Button type="button" onClick={onConfirm}>{confirmLabel ?? t("common.confirm")}</Button>
        </div>
      </div>
    </dialog>
  );
}
