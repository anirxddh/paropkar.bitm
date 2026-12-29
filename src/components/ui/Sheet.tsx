"use client";

import { Check, X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

/** A form over the page: a dialog on desktop, a bottom sheet on phones. */
export function Sheet({
  title,
  sub,
  onClose,
  children,
}: {
  title: ReactNode;
  sub?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={typeof title === "string" ? title : undefined}
      onCancel={(e) => {
        // Escape also fires "cancel" on file inputs inside; only ours counts.
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        onClose();
      }}
      // The dialog itself is only hit when the press lands outside its panel.
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
      className="mx-auto mt-auto mb-0 max-h-none w-full max-w-none bg-transparent p-0 text-left text-paper backdrop:bg-ink/80 sm:my-auto sm:w-[520px]"
    >
      <div className="grid max-h-[92dvh] gap-5 overflow-y-auto rounded-t-2xl border border-paper/30 bg-ink-2 px-5 pt-3 pb-8 shadow-[0_16px_40px_rgb(0_0_0/0.45)] sm:rounded-2xl sm:p-8">
        <span aria-hidden className="mx-auto h-1 w-10 rounded-full bg-paper/30 sm:hidden" />
        <div className="flex items-center gap-4">
          <div className="min-w-0 flex-1">
            <h2 className="leading-[1.4] font-semibold break-words">{title}</h2>
            {sub && <p className="mt-0.5 text-small text-ink-soft">{sub}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-3 grid size-11 shrink-0 place-items-center rounded-lg text-ink-soft hover:text-paper"
          >
            <X size={20} aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

/** One answer in a short list, with a line explaining it. */
export function ChoiceRow({
  name,
  value,
  checked,
  onChange,
  title,
  sub,
}: {
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  title: string;
  sub?: string;
}) {
  return (
    <label className="group cursor-pointer">
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className="peer sr-only" />
      <span className="flex min-h-14 items-center gap-3 rounded-xl border border-line bg-ink px-4 py-3 transition group-hover:border-paper/30 peer-checked:border-marigold peer-focus-visible:outline-2 peer-focus-visible:outline-marigold">
        <span className="min-w-0 flex-1">
          <span className="block leading-[1.4] font-medium">{title}</span>
          {sub && <span className="block text-small text-ink-soft">{sub}</span>}
        </span>
        {checked && <Check size={18} aria-hidden className="shrink-0 text-marigold" />}
      </span>
    </label>
  );
}
