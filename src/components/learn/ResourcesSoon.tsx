import { Upload } from "lucide-react";

// Placeholder for the Notes and PYQs tabs until uploads go live (sign-in + R2).
export function ResourcesSoon({ kind, title }: { kind: "notes" | "pyqs"; title: string }) {
  const what = kind === "notes" ? "notes" : "old question papers";
  return (
    <div className="grid place-items-center gap-4 rounded-2xl border border-dashed border-line px-6 py-16 text-center">
      <span className="grid size-12 place-items-center rounded-xl bg-ink-2 text-marigold">
        <Upload size={22} aria-hidden />
      </span>
      <div>
        <p className="font-semibold">No {what} for {title} yet</p>
        <p className="mx-auto mt-2 max-w-[46ch] text-small text-ink-soft">
          Uploads open soon. Sign in with your BIT Mesra email and share your {what} with every campus.
        </p>
      </div>
    </div>
  );
}
