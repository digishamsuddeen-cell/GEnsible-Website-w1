"use client";
import { useEffect, useRef } from "react";
/** Native dialog: focus trap, Escape and inert background come from the browser. */
export function Dialog({ open, onClose, label, className, children }: { open: boolean; onClose: () => void; label: string; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (open && !d.open) { d.showModal(); document.documentElement.style.overflow = "hidden"; }
    if (!open && d.open) d.close();
    return () => { if (open) document.documentElement.style.overflow = ""; };
  }, [open]);
  return (
    <dialog ref={ref} aria-label={label} className={className} onClose={onClose} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      {open && children}
    </dialog>
  );
}
