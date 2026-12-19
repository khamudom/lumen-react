import {
  createContext,
  useContext,
  type MutableRefObject,
  type RefObject,
} from "react";

export type PopoverFocusIntent = "first" | "last" | "content";

export interface PopoverCloseOptions {
  restoreFocus?: boolean;
}

export interface PopoverContextValue {
  open: boolean;
  triggerId: string;
  contentId: string;
  triggerRef: RefObject<HTMLButtonElement | null>;
  contentRef: RefObject<HTMLDivElement | null>;
  focusIntentRef: MutableRefObject<PopoverFocusIntent | null>;
  restoreFocusRef: MutableRefObject<boolean>;
  focusMenuItemsRef: MutableRefObject<((intent: "first" | "last") => void) | null>;
  setOpen: (open: boolean) => void;
  closeSelf: (options?: PopoverCloseOptions) => void;
  closeAll: (options?: PopoverCloseOptions) => void;
}

export const PopoverContext = createContext<PopoverContextValue | null>(null);

export function usePopoverContext() {
  return useContext(PopoverContext);
}

export function usePopoverContextRequired(component: string) {
  const context = usePopoverContext();

  if (!context) {
    throw new Error(`${component} must be used within Popover.`);
  }

  return context;
}
