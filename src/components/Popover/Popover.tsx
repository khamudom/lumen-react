import {
  forwardRef,
  useCallback,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import { cn } from "../../utils/cn";
import { mergeRefs } from "../../utils/mergeRefs";
import { useControllableState } from "../../utils/useControllableState";
import { useDismiss } from "../../utils/useDismiss";
import {
  PopoverContext,
  usePopoverContext,
  usePopoverContextRequired,
  type PopoverCloseOptions,
  type PopoverContextValue,
  type PopoverFocusIntent,
} from "./context";
import "../../styles/overlay.css";
import "./Popover.css";

export type PopoverSide = "top" | "right" | "bottom" | "left";
export type PopoverAlign = "start" | "center" | "end";
export type PopoverHasPopup = boolean | "menu" | "listbox" | "tree" | "grid" | "dialog";

type PopoverRootElement = "div" | "li";

export interface PopoverProps extends HTMLAttributes<HTMLElement> {
  children?: ReactNode;
  /** Element used for the positioning root. Use `li` inside a menu. @default "div" */
  as?: PopoverRootElement;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export interface PopoverTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /**
   * Sets `aria-haspopup`. Pass `"menu"` when the content is a Menu so arrow keys
   * open it and move focus into the items.
   */
  hasPopup?: PopoverHasPopup;
}

export interface PopoverContentProps extends HTMLAttributes<HTMLDivElement> {
  /** Edge of the trigger the content anchors to. @default "bottom" */
  side?: PopoverSide;
  /** Alignment along that edge. @default "start" */
  align?: PopoverAlign;
}

function hasPopupValue(hasPopup: PopoverHasPopup | undefined) {
  if (hasPopup === undefined) {
    return undefined;
  }

  return hasPopup === true ? "true" : hasPopup;
}

export const Popover = forwardRef<HTMLElement, PopoverProps>(
  (
    {
      as = "div",
      children,
      open: openProp,
      defaultOpen = false,
      onOpenChange,
      className,
      ...props
    },
    ref,
  ) => {
    const parentPopover = usePopoverContext();
    const generatedId = useId();
    const triggerId = `${generatedId}-trigger`;
    const contentId = `${generatedId}-content`;
    const triggerRef = useRef<HTMLButtonElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const focusIntentRef = useRef<PopoverFocusIntent | null>(null);
    const restoreFocusRef = useRef(false);
    const focusMenuItemsRef = useRef<((intent: "first" | "last") => void) | null>(null);
    const wasOpenRef = useRef(false);
    const [open, setOpenState] = useControllableState({
      value: openProp,
      defaultValue: defaultOpen,
      onChange: onOpenChange,
    });
    const isOpen = open ?? false;
    const insideRefs = useMemo(() => [triggerRef, contentRef], []);

    const closeSelf = useCallback(
      (options?: PopoverCloseOptions) => {
        restoreFocusRef.current = options?.restoreFocus ?? false;
        setOpenState(false);
      },
      [setOpenState],
    );

    const closeAll = useCallback(
      (options?: PopoverCloseOptions) => {
        if (parentPopover) {
          parentPopover.closeAll(options);
          restoreFocusRef.current = false;
        } else {
          restoreFocusRef.current = options?.restoreFocus ?? false;
        }

        setOpenState(false);
      },
      [parentPopover, setOpenState],
    );

    const contextValue = useMemo<PopoverContextValue>(
      () => ({
        open: isOpen,
        triggerId,
        contentId,
        triggerRef,
        contentRef,
        focusIntentRef,
        restoreFocusRef,
        focusMenuItemsRef,
        setOpen: setOpenState,
        closeSelf,
        closeAll,
      }),
      [closeAll, closeSelf, contentId, isOpen, setOpenState, triggerId],
    );

    useDismiss({
      enabled: isOpen,
      layerRef: contentRef,
      insideRefs,
      onEscape: () => {
        restoreFocusRef.current = true;
        setOpenState(false);
      },
      onOutsidePointer: () => {
        restoreFocusRef.current = false;
        setOpenState(false);
      },
    });

    useLayoutEffect(() => {
      if (wasOpenRef.current && !isOpen && restoreFocusRef.current) {
        restoreFocusRef.current = false;
        triggerRef.current?.focus();
      }

      wasOpenRef.current = isOpen;
    }, [isOpen]);

    const rootProps: HTMLAttributes<HTMLElement> = {
      ...props,
      className: cn("lumen-popover", className),
    };
    const assignRef = (node: HTMLElement | null) => {
      if (typeof ref === "function") {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    };
    const state = isOpen ? "open" : "closed";

    return (
      <PopoverContext.Provider value={contextValue}>
        {as === "li" ? (
          <li {...rootProps} ref={assignRef} data-state={state}>
            {children}
          </li>
        ) : (
          <div {...rootProps} ref={assignRef} data-state={state}>
            {children}
          </div>
        )}
      </PopoverContext.Provider>
    );
  },
);

Popover.displayName = "Popover";

export const PopoverTrigger = forwardRef<HTMLButtonElement, PopoverTriggerProps>(
  (
    {
      hasPopup,
      className,
      type = "button",
      onClick,
      onKeyDown,
      onPointerDown,
      ...props
    },
    ref,
  ) => {
    const popover = usePopoverContextRequired("PopoverTrigger");
    const inputSourceRef = useRef<"pointer" | "keyboard">("pointer");

    const openPopover = (intent: PopoverFocusIntent | null) => {
      popover.focusIntentRef.current = intent;
      popover.setOpen(true);
    };

    return (
      <button
        {...props}
        ref={mergeRefs(ref, popover.triggerRef)}
        id={popover.triggerId}
        type={type}
        className={cn("lumen-popover__trigger", className)}
        aria-haspopup={hasPopupValue(hasPopup)}
        aria-expanded={popover.open}
        aria-controls={popover.contentId}
        data-state={popover.open ? "open" : "closed"}
        onPointerDown={(event) => {
          onPointerDown?.(event);
          inputSourceRef.current = "pointer";
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented) {
            return;
          }

          inputSourceRef.current = "keyboard";
          const menuButton =
            hasPopup === "menu" && !event.currentTarget.closest('[role="menu"]');

          if (!menuButton) {
            return;
          }

          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            const intent = event.key === "ArrowDown" ? "first" : "last";

            if (popover.open) {
              popover.focusMenuItemsRef.current?.(intent);
              return;
            }

            openPopover(intent);
            return;
          }

          if ((event.key === "Enter" || event.key === " ") && !popover.open) {
            popover.focusIntentRef.current = "first";
          }
        }}
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented) {
            return;
          }

          if (popover.open) {
            if (event.currentTarget.closest('[role="menu"]')) {
              return;
            }

            popover.closeSelf({ restoreFocus: false });
            return;
          }

          if (hasPopup === "menu") {
            openPopover("first");
            return;
          }

          openPopover(inputSourceRef.current === "keyboard" ? "content" : null);
        }}
      />
    );
  },
);

PopoverTrigger.displayName = "PopoverTrigger";

export const PopoverContent = forwardRef<HTMLDivElement, PopoverContentProps>(
  ({ side = "bottom", align = "start", className, children, ...props }, ref) => {
    const popover = usePopoverContextRequired("PopoverContent");

    useLayoutEffect(() => {
      if (!popover.open || popover.focusIntentRef.current !== "content") {
        return;
      }

      popover.focusIntentRef.current = null;
      popover.contentRef.current?.focus();
    }, [popover]);

    if (!popover.open) {
      return null;
    }

    return (
      <div
        {...props}
        ref={mergeRefs(ref, popover.contentRef)}
        id={popover.contentId}
        tabIndex={-1}
        data-state="open"
        data-side={side}
        data-align={align}
        className={cn(
          "lumen-popover__content",
          "lumen-overlay",
          `lumen-popover__content--${side}-${align}`,
          className,
        )}
      >
        {children}
      </div>
    );
  },
);

PopoverContent.displayName = "PopoverContent";
