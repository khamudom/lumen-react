import { useLayoutEffect, useRef, type RefObject } from "react";

interface DismissEntry {
  layerRef: RefObject<HTMLElement | null>;
  insideRefs: Array<RefObject<HTMLElement | null>>;
  onEscape?: () => void;
  onOutsidePointer?: () => void;
}

const entries: DismissEntry[] = [];
let listening = false;

function layerElement(entry: DismissEntry) {
  return entry.layerRef.current;
}

function topmostEntry(items: DismissEntry[]) {
  const withLayer = items.filter((entry) => layerElement(entry));
  const pool = withLayer.length > 0 ? withLayer : items;

  return pool.reduce((best, entry) => {
    const bestElement = layerElement(best);
    const element = layerElement(entry);

    if (!bestElement || !element || bestElement === element) {
      return element ? entry : best;
    }

    if (bestElement.contains(element)) {
      return entry;
    }

    if (element.contains(bestElement)) {
      return best;
    }

    const position = bestElement.compareDocumentPosition(element);
    if (position & Node.DOCUMENT_POSITION_FOLLOWING) {
      return entry;
    }

    return best;
  });
}

function isInside(entry: DismissEntry, target: Node) {
  return entry.insideRefs.some((ref) => ref.current?.contains(target));
}

function onKeyDown(event: KeyboardEvent) {
  if (event.key !== "Escape" || entries.length === 0) {
    return;
  }

  const candidates = entries.filter((entry) => entry.onEscape);

  if (candidates.length === 0) {
    return;
  }

  const top = topmostEntry(candidates);

  if (!top?.onEscape) {
    return;
  }

  event.preventDefault();
  event.stopPropagation();
  top.onEscape();
}

function onPointerDown(event: PointerEvent) {
  const target = event.target;

  if (!(target instanceof Node)) {
    return;
  }

  for (const entry of [...entries]) {
    if (!entry.onOutsidePointer || isInside(entry, target)) {
      continue;
    }

    entry.onOutsidePointer();
  }
}

function ensureListening() {
  if (listening || typeof document === "undefined") {
    return;
  }

  listening = true;
  document.addEventListener("keydown", onKeyDown);
  document.addEventListener("pointerdown", onPointerDown);
}

function stopListening() {
  if (!listening || entries.length > 0 || typeof document === "undefined") {
    return;
  }

  listening = false;
  document.removeEventListener("keydown", onKeyDown);
  document.removeEventListener("pointerdown", onPointerDown);
}

export interface UseDismissOptions {
  enabled: boolean;
  /** Element that represents this layer when several overlays are open. */
  layerRef: RefObject<HTMLElement | null>;
  /** Elements that count as inside the layer for pointer dismissal. Defaults to `layerRef`. */
  insideRefs?: Array<RefObject<HTMLElement | null>>;
  onEscape?: () => void;
  /** When set, a pointer press outside `insideRefs` requests dismissal. Modals omit this. */
  onOutsidePointer?: () => void;
}

/**
 * Shared non-modal and stacked Escape dismissal.
 * Modal focus traps stay in `useModalFocus`; this only decides which layer receives Escape
 * and which non-modal layers close on an outside pointer press.
 */
export function useDismiss({
  enabled,
  layerRef,
  insideRefs,
  onEscape,
  onOutsidePointer,
}: UseDismissOptions) {
  const onEscapeRef = useRef(onEscape);
  const onOutsidePointerRef = useRef(onOutsidePointer);
  const escapeEnabled = onEscape !== undefined;
  const outsideEnabled = onOutsidePointer !== undefined;
  onEscapeRef.current = onEscape;
  onOutsidePointerRef.current = onOutsidePointer;

  useLayoutEffect(() => {
    if (!enabled) {
      return undefined;
    }

    const entry: DismissEntry = {
      layerRef,
      insideRefs: insideRefs ?? [layerRef],
      onEscape: escapeEnabled
        ? () => {
            onEscapeRef.current?.();
          }
        : undefined,
      onOutsidePointer: outsideEnabled
        ? () => {
            onOutsidePointerRef.current?.();
          }
        : undefined,
    };

    entries.push(entry);
    ensureListening();

    return () => {
      const index = entries.indexOf(entry);
      if (index >= 0) {
        entries.splice(index, 1);
      }
      stopListening();
    };
  }, [enabled, escapeEnabled, insideRefs, layerRef, outsideEnabled]);
}
