import type { PointerEvent as ReactPointerEvent } from "react";

type Handlers = {
  onStart?: () => void;
  onMove: (x: number, y: number) => void;
  /** Not called when the drag is cancelled. */
  onDrop: (x: number, y: number) => void;
  /** Always called last, however the drag ended. */
  onEnd: () => void;
};

/**
 * Follows one drag from a pointerdown. A mouse starts after moving 5px; a finger
 * has to press and hold first, so scrolling still works. Escape cancels.
 */
export function startDrag(e: ReactPointerEvent, { onStart, onMove, onDrop, onEnd }: Handlers) {
  if (e.button !== 0 || !e.isPrimary) return;
  const { clientX: x0, clientY: y0, pointerId } = e;
  const mouse = e.pointerType === "mouse";
  let dragging = false;
  let last = { x: x0, y: y0 };

  function begin() {
    dragging = true;
    if (!mouse) navigator.vibrate?.(10);
    onStart?.();
    onMove(last.x, last.y);
  }
  const hold = mouse ? undefined : setTimeout(begin, 400);

  function move(ev: PointerEvent) {
    if (ev.pointerId !== pointerId) return;
    last = { x: ev.clientX, y: ev.clientY };
    const far = Math.hypot(ev.clientX - x0, ev.clientY - y0);
    if (dragging) onMove(ev.clientX, ev.clientY);
    else if (mouse && far > 5) begin();
    else if (!mouse && far > 10) stop(); // The finger is scrolling.
  }
  function up(ev: PointerEvent) {
    if (ev.pointerId !== pointerId) return;
    if (dragging) {
      onDrop(ev.clientX, ev.clientY);
      swallowClick();
    }
    stop();
  }
  function cancel(ev: PointerEvent) {
    if (ev.pointerId === pointerId) stop();
  }
  function key(ev: KeyboardEvent) {
    if (ev.key !== "Escape" || !dragging) return;
    swallowClick();
    stop();
  }
  // Stops the page scrolling, and the phone's own menu, under a held class.
  function hush(ev: Event) {
    if (dragging && ev.cancelable) ev.preventDefault();
  }

  function stop() {
    clearTimeout(hold);
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", cancel);
    window.removeEventListener("keydown", key);
    window.removeEventListener("touchmove", hush);
    window.removeEventListener("contextmenu", hush);
    onEnd();
  }
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", cancel);
  window.addEventListener("keydown", key);
  window.addEventListener("touchmove", hush, { passive: false });
  window.addEventListener("contextmenu", hush);
}

/** Letting go after a drag also counts as a click. That one shouldn't open anything. */
function swallowClick() {
  const stop = (e: Event) => {
    e.stopPropagation();
    e.preventDefault();
  };
  window.addEventListener("click", stop, { capture: true, once: true });
  setTimeout(() => window.removeEventListener("click", stop, { capture: true }), 100);
}
