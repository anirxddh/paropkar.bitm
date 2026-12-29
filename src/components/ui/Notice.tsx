"use client";

import { useEffect, useState } from "react";

type Action = { label: string; run: () => void };
type Message = { text: string; undo?: () => void; other?: Action };
let show: ((m: Message) => void) | undefined;

/** Says what just happened, with Undo when it can be taken back, and at most one other choice. */
export function notify(text: string, undo?: () => void, other?: Action) {
  show?.({ text, undo, other });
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

  const actions = [message?.other, message?.undo && { label: "Undo", run: message.undo }].filter((a): a is Action => Boolean(a));

  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-6 z-[60] flex justify-center">
      {message && (
        <div className="pointer-events-auto flex min-h-13 flex-wrap items-center gap-x-5 rounded-[10px] bg-paper px-5 text-small font-semibold text-ink shadow-[0_16px_40px_rgb(0_0_0/0.45)]">
          <span className="py-3">{message.text}</span>
          {actions.map((a) => (
            <button
              key={a.label}
              type="button"
              onClick={() => {
                // Clear first, so a notice the action shows isn't wiped.
                setMessage(null);
                a.run();
              }}
              className="min-h-11 underline underline-offset-4"
            >
              {a.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
