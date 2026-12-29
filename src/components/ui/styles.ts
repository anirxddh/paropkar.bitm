// Shared looks from the Figma file (System page), so every page uses the same
// button, pill and field. Everything you can tap is at least 44px tall.

const btn =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] px-5 py-3 font-mono text-small font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";
/** The one main action on a screen. */
export const primary = `${btn} bg-marigold text-ink hover:bg-marigold-hover`;
export const secondary = `${btn} border border-line text-paper hover:border-paper/40`;
export const quiet = `${btn} text-paper hover:bg-ink-2`;

const pillBase = "inline-flex min-h-11 cursor-pointer items-center rounded-lg border px-4 py-2 text-small transition";
/** A filter you press. Set aria-pressed. */
export const pillButton = `${pillBase} border-line hover:border-paper/30 aria-pressed:border-marigold aria-pressed:bg-marigold aria-pressed:text-ink`;
/** A radio button's visible part: put it right after an `sr-only peer` input. */
export const pillRadio = `${pillBase} border-line hover:border-paper/30 peer-checked:border-marigold peer-checked:bg-marigold peer-checked:text-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-marigold`;

export const label = "text-small text-ink-soft";
export const field =
  "min-h-12 w-full rounded-lg border border-line bg-ink px-4 py-3 text-small text-paper placeholder:text-ink-soft focus:border-marigold focus:outline-none";
/** The same pill as a link. Set aria-current on the open one. */
export const pillLink = `${pillBase} border-line hover:border-paper/30 aria-[current]:border-marigold aria-[current]:bg-marigold aria-[current]:text-ink`;
