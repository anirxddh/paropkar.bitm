"use client";

import { useState, useTransition } from "react";
import { deleteUpload } from "@/app/learn/actions";
import { notify } from "@/components/ui/Notice";
import { Sheet } from "@/components/ui/Sheet";
import { primary, secondary } from "@/components/ui/styles";
import { refreshMe } from "@/lib/supabase/use-me";

/** Asks first, because the file is gone for good. */
export function DeleteUpload({ id, title, onClose }: { id: string; title: string; onClose: () => void }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function confirm() {
    start(async () => {
      const res = await deleteUpload(id);
      if (!res.ok) return setError(res.error);
      notify("File deleted");
      refreshMe();
      onClose();
    });
  }

  return (
    <Sheet title="Delete this file?" onClose={() => !pending && onClose()}>
      <div className="grid gap-2">
        <p className="font-medium break-words">{title}</p>
        <p className="text-small text-ink-soft">
          It comes down for everyone, along with its upvotes. You can&apos;t undo this.
        </p>
      </div>
      {error && (
        <p role="alert" className="text-small text-marigold">
          {error}
        </p>
      )}
      <div className="grid gap-2">
        <button type="button" onClick={confirm} disabled={pending} className={primary}>
          {pending ? "Deleting…" : "Delete it"}
        </button>
        <button type="button" onClick={onClose} disabled={pending} className={secondary}>
          Keep it
        </button>
      </div>
    </Sheet>
  );
}
