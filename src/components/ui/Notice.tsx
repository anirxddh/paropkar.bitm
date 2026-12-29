"use client";

import { useEffect, useState } from "react";

type Message = { text: string; undo?: () => void };
let show: ((m: Message) => void) | undefined;

/** Says what just happened, with Undo when it can be taken back. */
export function notify(text: string, undo?: () => void) {
  show?.({ text, undo });
}

/** Lives once, in the root layout. */
export function Notices() {
  const [message, setMessage] = useState<Message | null>(null);

  useEffect(() => {
    show = setMessage;
    return () => {
      show = undefined;
    };
  }, []);

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(null), message.undo ? 8000 : 5000);
    return () => clearTimeout(t);
  }, [message]);

  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-6 z-[60] flex justify-center">
      {message && (
        <div className="pointer-events-auto flex min-h-13 items-center gap-5 rounded-[10px] bg-paper px-5 text-small font-semibold text-ink shadow-[0_16px_40px_rgb(0_0_0/0.45)]">
          <span className="py-3">{message.text}</span>
          {message.undo && (
            <button
              type="button"
              onClick={() => {
                message.undo?.();
                setMessage(null);
              }}
              className="min-h-11 underline underline-offset-4"
            >
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}
