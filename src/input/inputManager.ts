const CONTROL_SELECTOR =
  "button, input, select, textarea, a[href], [contenteditable]:not([contenteditable='false']), [role='button']";

export function createInputManager(
  surface: Pick<HTMLElement, "getBoundingClientRect"> & EventTarget,
  windowTarget: EventTarget,
  onEscape: () => void,
) {
  const events = new AbortController();
  const options = { signal: events.signal };
  const held = new Set<string>();
  const pressed = new Set<string>();
  let pointerId: number | undefined;
  const pointer = { x: 0, y: 0, inside: false, buttons: 0 };

  function clear() {
    held.clear();
    pressed.clear();
    pointerId = undefined;
    Object.assign(pointer, { x: 0, y: 0, inside: false, buttons: 0 });
  }

  function handleKeyDown(event: Event) {
    const key = event as KeyboardEvent;
    const target = key.target as HTMLElement | null;
    if (
      key.defaultPrevented ||
      key.repeat ||
      !key.code ||
      held.has(key.code) ||
      (target?.closest?.(CONTROL_SELECTOR) &&
        !(
          target.closest("button") &&
          /^(Key[WASD]|ShiftLeft|ShiftRight)$/.test(key.code)
        ))
    )
      return;
    if (
      key.code === "Escape" &&
      (key.altKey || key.ctrlKey || key.metaKey || key.shiftKey)
    )
      return;
    held.add(key.code);
    if (key.code === "Escape") onEscape();
    else pressed.add(key.code);
  }

  function trackPointer(event: Event) {
    const input = event as PointerEvent;
    if (
      !input.isPrimary ||
      (pointerId !== undefined && pointerId !== input.pointerId)
    )
      return;
    const bounds = surface.getBoundingClientRect();
    const x = input.clientX - bounds.left;
    const y = input.clientY - bounds.top;
    if (
      ![x, y, bounds.width, bounds.height].every(Number.isFinite) ||
      bounds.width <= 0 ||
      bounds.height <= 0
    ) {
      pointer.x = 0;
      pointer.y = 0;
      pointer.inside = false;
      pointer.buttons = 0;
      pointerId = undefined;
      return;
    }
    pointer.x = x;
    pointer.y = y;
    pointer.inside =
      (event.type !== "pointerup" || event.target === surface) &&
      x >= 0 &&
      y >= 0 &&
      x < bounds.width &&
      y < bounds.height;
    pointer.buttons =
      input.type === "pointerdown" && pointer.inside
        ? input.buttons
        : pointerId === undefined
          ? 0
          : input.buttons;
    pointerId = pointer.buttons ? input.pointerId : undefined;
  }

  function cancelPointer(event: Event) {
    if (
      (event as PointerEvent).isPrimary &&
      (pointerId === undefined ||
        (event as PointerEvent).pointerId === pointerId)
    ) {
      pointer.buttons = 0;
      pointer.inside = false;
      pointerId = undefined;
    }
  }

  windowTarget.addEventListener("keydown", handleKeyDown, options);
  windowTarget.addEventListener(
    "keyup",
    (event) => held.delete((event as KeyboardEvent).code),
    options,
  );
  surface.addEventListener("pointerdown", trackPointer, options);
  surface.addEventListener("pointermove", trackPointer, options);
  surface.addEventListener(
    "pointerleave",
    () => {
      pointer.inside = false;
    },
    options,
  );
  windowTarget.addEventListener("pointerup", trackPointer, options);
  windowTarget.addEventListener("pointercancel", cancelPointer, options);
  surface.addEventListener(
    "lostpointercapture",
    (event) => {
      if (pointerId !== undefined) cancelPointer(event);
    },
    options,
  );

  return {
    heldCodes: () => [...held],
    isHeld: (code: string) => held.has(code),
    consumePress: (code: string) => pressed.delete(code),
    endStep: () => pressed.clear(),
    pointer: () => ({ ...pointer }),
    clear,
    dispose() {
      events.abort();
      clear();
    },
  };
}
