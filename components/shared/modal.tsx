"use client";
import { useEffect, useRef } from "react";

/** Native modal supplies focus containment, Escape and focus restoration. */
export function Modal({ label, onClose, children }: { label: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const dialog = ref.current; if (dialog && !dialog.open) dialog.showModal(); return () => { dialog?.close(); }; }, []);
  return <dialog ref={ref} aria-label={label} onCancel={event => { event.preventDefault(); onClose(); }} className="m-auto max-h-[90dvh] w-[min(92vw,560px)] overflow-y-auto rounded-lg border border-border bg-white p-6 shadow-xl backdrop:bg-black/50">{children}</dialog>;
}
