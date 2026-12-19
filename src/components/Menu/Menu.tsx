import {
  createContext,
  forwardRef,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
  type PopoverContentProps,
  type PopoverProps,
  type PopoverTriggerProps,
} from "../Popover";
import { usePopoverContext, usePopoverContextRequired } from "../Popover/context";
import { cn } from "../../utils/cn";
import { getFocusableElements } from "../../utils/focus";
import { mergeRefs } from "../../utils/mergeRefs";
import { useControllableState } from "../../utils/useControllableState";
import {
  focusMenuItem,
  getMenuItems,
  itemAt,
  itemFromOffset,
  menuItemText,
  syncMenuTabStop,
} from "./menuDom";
import "../../styles/overlay.css";
import "./Menu.css";

type MenuOrientation = "vertical" | "horizontal";
type CheckedState = boolean | "mixed";

interface MenuContextValue {
  depth: number;
  orientation: MenuOrientation;
}

interface MenuRadioContextValue {
  value?: string;
  setValue: (value: string) => void;
}

const MenuContext = createContext<MenuContextValue | null>(null);
const MenuRadioContext = createContext<MenuRadioContextValue | null>(null);

export interface MenuProps extends HTMLAttributes<HTMLUListElement> {
  children?: ReactNode;
  /** Arrow-key axis. Submenus are vertical. @default "vertical" */
  orientation?: MenuOrientation;
  /** Wrap from the last item to the first. @default true */
  loop?: boolean;
}

export interface MenuItemProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children?: ReactNode;
  /** Closes the surrounding popover after activation. @default true */
  closeOnSelect?: boolean;
}

export interface MenuCheckboxItemProps
  extends Omit<MenuItemProps, "checked" | "defaultChecked" | "onChange"> {
  checked?: CheckedState;
  defaultChecked?: CheckedState;
  onCheckedChange?: (checked: CheckedState) => void;
}

export interface MenuRadioGroupProps extends HTMLAttributes<HTMLLIElement> {
  children?: ReactNode;
  label: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}

export interface MenuRadioItemProps extends Omit<MenuItemProps, "value"> {
  value: string;
}

export interface MenuGroupProps extends HTMLAttributes<HTMLLIElement> {
  children?: ReactNode;
  label?: string;
}

interface MenuItemButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  itemRole: "menuitem" | "menuitemcheckbox" | "menuitemradio";
  closeOnSelect?: boolean;
  indicator?: ReactNode;
  trailing?: ReactNode;
  onActivate?: (event: MouseEvent<HTMLButtonElement>) => void;
}

function nextCheckedState(checked: CheckedState | undefined): CheckedState {
  return checked === true ? false : true;
}

const MenuItemButton = forwardRef<HTMLButtonElement, MenuItemButtonProps>(
  (
    {
      itemRole,
      closeOnSelect = true,
      indicator,
      trailing,
      onActivate,
      className,
      children,
      onClick,
      type = "button",
      tabIndex = -1,
      ...props
    },
    ref,
  ) => {
    const popover = usePopoverContext();

    return (
      <li role="none" className="lumen-menu__item-shell">
        <button
          {...props}
          ref={ref}
          type={type}
          role={itemRole}
          tabIndex={tabIndex}
          className={cn("lumen-menu__item", className)}
          onClick={(event) => {
            onClick?.(event);
            if (event.defaultPrevented) {
              return;
            }

            onActivate?.(event);
            if (event.defaultPrevented || !closeOnSelect) {
              return;
            }

            popover?.closeAll({ restoreFocus: true });
          }}
        >
          {indicator}
          <span className="lumen-menu__label">{children}</span>
          {trailing}
        </button>
      </li>
    );
  },
);

MenuItemButton.displayName = "MenuItemButton";

function CheckIndicator({ checked }: { checked?: CheckedState }) {
  const mark = checked === true ? "✓" : checked === "mixed" ? "–" : null;

  return (
    <span className="lumen-menu__indicator" aria-hidden="true">
      {mark}
    </span>
  );
}

export const Menu = forwardRef<HTMLUListElement, MenuProps>(
  (
    {
      className,
      children,
      orientation = "vertical",
      loop = true,
      onKeyDown,
      onFocus,
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledBy,
      ...props
    },
    ref,
  ) => {
    const parentMenu = useContext(MenuContext);
    const popover = usePopoverContext();
    const menuRef = useRef<HTMLUListElement>(null);
    const typeaheadRef = useRef("");
    const typeaheadTimerRef = useRef<number | undefined>(undefined);
    const depth = parentMenu ? parentMenu.depth + 1 : 0;
    const menuContext = useMemo<MenuContextValue>(
      () => ({ depth, orientation }),
      [depth, orientation],
    );

    useEffect(
      () => () => {
        window.clearTimeout(typeaheadTimerRef.current);
      },
      [],
    );

    useLayoutEffect(() => {
      if (!popover) {
        return undefined;
      }

      const focusItems = (intent: "first" | "last") => {
        if (!menuRef.current) {
          return;
        }

        focusMenuItem(menuRef.current, itemAt(menuRef.current, intent));
      };

      popover.focusMenuItemsRef.current = focusItems;

      return () => {
        if (popover.focusMenuItemsRef.current === focusItems) {
          popover.focusMenuItemsRef.current = null;
        }
      };
    }, [popover]);

    useLayoutEffect(() => {
      const menu = menuRef.current;

      if (!menu) {
        return;
      }

      const intent = popover?.focusIntentRef.current;

      if ((intent === "first" || intent === "last") && popover) {
        popover.focusIntentRef.current = null;
        focusMenuItem(menu, itemAt(menu, intent));
        return;
      }

      syncMenuTabStop(menu);
    }, [children, popover]);

    const runTypeahead = (key: string) => {
      const menu = menuRef.current;

      if (!menu) {
        return;
      }

      window.clearTimeout(typeaheadTimerRef.current);
      typeaheadRef.current += key.toLowerCase();
      typeaheadTimerRef.current = window.setTimeout(() => {
        typeaheadRef.current = "";
      }, 500);

      const items = getMenuItems(menu);
      const query = typeaheadRef.current;
      const current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      const currentIndex = current ? items.indexOf(current) : -1;
      const start = currentIndex < 0 ? 0 : currentIndex;
      const ordered = [...items.slice(start + 1), ...items.slice(0, start + 1)];
      const match = ordered.find((item) => menuItemText(item).startsWith(query));
      focusMenuItem(menu, match);
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
      onKeyDown?.(event);

      if (event.defaultPrevented) {
        return;
      }

      const menu = menuRef.current;

      if (!menu) {
        return;
      }

      const horizontal = orientation === "horizontal";
      const nextKey = horizontal ? "ArrowRight" : "ArrowDown";
      const previousKey = horizontal ? "ArrowLeft" : "ArrowUp";

      if (event.key === nextKey || event.key === previousKey) {
        event.preventDefault();
        event.stopPropagation();
        const current =
          document.activeElement instanceof HTMLElement ? document.activeElement : null;
        const delta = event.key === nextKey ? 1 : -1;
        focusMenuItem(menu, itemFromOffset(menu, current, delta, loop));
        return;
      }

      if (event.key === "Home" || event.key === "End") {
        event.preventDefault();
        event.stopPropagation();
        focusMenuItem(menu, itemAt(menu, event.key === "Home" ? "first" : "last"));
        return;
      }

      if (!horizontal && event.key === "ArrowLeft" && depth > 0 && popover) {
        event.preventDefault();
        event.stopPropagation();
        popover.closeSelf({ restoreFocus: true });
        return;
      }

      if (event.key === "Tab" && popover) {
        event.preventDefault();
        event.stopPropagation();
        const focusable = getFocusableElements(document.body);
        const current =
          document.activeElement instanceof HTMLElement ? document.activeElement : null;
        const index = current ? focusable.indexOf(current) : -1;
        const step = event.shiftKey ? -1 : 1;

        for (
          let nextIndex = index + step;
          nextIndex >= 0 && nextIndex < focusable.length;
          nextIndex += step
        ) {
          const candidate = focusable[nextIndex];

          if (candidate.tabIndex < 0 || candidate.closest('[role="menu"]')) {
            continue;
          }

          popover.closeAll({ restoreFocus: false });
          candidate.focus();
          return;
        }

        popover.closeAll({ restoreFocus: false });
        return;
      }

      if (
        event.key.length === 1 &&
        event.key !== " " &&
        !event.altKey &&
        !event.ctrlKey &&
        !event.metaKey
      ) {
        event.preventDefault();
        event.stopPropagation();
        runTypeahead(event.key);
      }
    };

    return (
      <MenuContext.Provider value={menuContext}>
        <ul
          {...props}
          ref={mergeRefs(ref, menuRef)}
          role="menu"
          aria-label={ariaLabel}
          aria-labelledby={
            ariaLabelledBy ?? (ariaLabel ? undefined : popover?.triggerId)
          }
          aria-orientation={orientation}
          data-orientation={orientation}
          className={cn(
            "lumen-menu",
            "lumen-overlay",
            orientation === "horizontal" && "lumen-menu--horizontal",
            className,
          )}
          onKeyDown={handleKeyDown}
          onFocus={(event) => {
            onFocus?.(event);
            const menu = menuRef.current;
            const target = event.target;

            if (!menu || !(target instanceof HTMLElement)) {
              return;
            }

            if (target.closest('[role="menu"]') !== menu) {
              return;
            }

            const items = getMenuItems(menu);

            if (!items.includes(target)) {
              return;
            }

            for (const item of items) {
              item.tabIndex = item === target ? 0 : -1;
            }
          }}
        >
          {children}
        </ul>
      </MenuContext.Provider>
    );
  },
);

Menu.displayName = "Menu";

export const MenuItem = forwardRef<HTMLButtonElement, MenuItemProps>(
  ({ closeOnSelect = true, ...props }, ref) => (
    <MenuItemButton
      ref={ref}
      itemRole="menuitem"
      closeOnSelect={closeOnSelect}
      {...props}
    />
  ),
);

MenuItem.displayName = "MenuItem";

export const MenuCheckboxItem = forwardRef<HTMLButtonElement, MenuCheckboxItemProps>(
  (
    {
      checked,
      defaultChecked = false,
      onCheckedChange,
      closeOnSelect = false,
      ...props
    },
    ref,
  ) => {
    const [isChecked, setChecked] = useControllableState<CheckedState>({
      value: checked,
      defaultValue: defaultChecked,
      onChange: onCheckedChange,
    });
    const state = isChecked ?? false;

    return (
      <MenuItemButton
        {...props}
        ref={ref}
        itemRole="menuitemcheckbox"
        closeOnSelect={closeOnSelect}
        aria-checked={state === "mixed" ? "mixed" : state}
        data-state={
          state === true ? "checked" : state === "mixed" ? "mixed" : "unchecked"
        }
        indicator={<CheckIndicator checked={state} />}
        onActivate={() => {
          setChecked(nextCheckedState(state));
        }}
      />
    );
  },
);

MenuCheckboxItem.displayName = "MenuCheckboxItem";

export const MenuRadioGroup = forwardRef<HTMLLIElement, MenuRadioGroupProps>(
  (
    { label, value, defaultValue, onValueChange, className, children, ...props },
    ref,
  ) => {
    const [currentValue, setValue] = useControllableState({
      value,
      defaultValue,
      onChange: onValueChange,
    });
    const radioContext = useMemo<MenuRadioContextValue>(
      () => ({
        value: currentValue,
        setValue,
      }),
      [currentValue, setValue],
    );

    return (
      <MenuRadioContext.Provider value={radioContext}>
        <li
          {...props}
          ref={ref}
          role="none"
          className={cn("lumen-menu__group-shell", className)}
        >
          <ul role="group" aria-label={label} className="lumen-menu__group">
            <li aria-hidden="true" className="lumen-menu__label">
              {label}
            </li>
            {children}
          </ul>
        </li>
      </MenuRadioContext.Provider>
    );
  },
);

MenuRadioGroup.displayName = "MenuRadioGroup";

export const MenuRadioItem = forwardRef<HTMLButtonElement, MenuRadioItemProps>(
  ({ value, closeOnSelect = false, ...props }, ref) => {
    const radio = useContext(MenuRadioContext);
    const checked = radio?.value === value;

    return (
      <MenuItemButton
        {...props}
        ref={ref}
        itemRole="menuitemradio"
        closeOnSelect={closeOnSelect}
        aria-checked={checked}
        data-state={checked ? "checked" : "unchecked"}
        indicator={<CheckIndicator checked={checked} />}
        onActivate={() => {
          radio?.setValue(value);
        }}
      />
    );
  },
);

MenuRadioItem.displayName = "MenuRadioItem";

export const MenuGroup = forwardRef<HTMLLIElement, MenuGroupProps>(
  ({ label, className, children, ...props }, ref) => (
    <li
      {...props}
      ref={ref}
      role="none"
      className={cn("lumen-menu__group-shell", className)}
    >
      <ul role="group" aria-label={label} className="lumen-menu__group">
        {label ? (
          <li aria-hidden="true" className="lumen-menu__label">
            {label}
          </li>
        ) : null}
        {children}
      </ul>
    </li>
  ),
);

MenuGroup.displayName = "MenuGroup";

export const MenuLabel = forwardRef<HTMLLIElement, HTMLAttributes<HTMLLIElement>>(
  ({ className, ...props }, ref) => (
    <li
      {...props}
      ref={ref}
      aria-hidden="true"
      className={cn("lumen-menu__label", className)}
    />
  ),
);

MenuLabel.displayName = "MenuLabel";

export const MenuSeparator = forwardRef<HTMLLIElement, HTMLAttributes<HTMLLIElement>>(
  ({ className, ...props }, ref) => {
    const menu = useContext(MenuContext);
    const orientation = menu?.orientation === "horizontal" ? "vertical" : "horizontal";

    return (
      <li
        {...props}
        ref={ref}
        role="separator"
        aria-orientation={orientation}
        className={cn(
          "lumen-menu__separator",
          `lumen-menu__separator--${orientation}`,
          className,
        )}
      />
    );
  },
);

MenuSeparator.displayName = "MenuSeparator";

export const MenuTrigger = forwardRef<HTMLButtonElement, PopoverTriggerProps>(
  (props, ref) => <PopoverTrigger ref={ref} {...props} hasPopup="menu" />,
);

MenuTrigger.displayName = "MenuTrigger";

export const MenuSub = forwardRef<HTMLElement, Omit<PopoverProps, "as">>(
  (
    {
      open: openProp,
      defaultOpen = false,
      onOpenChange,
      onPointerEnter,
      onPointerLeave,
      className,
      ...props
    },
    ref,
  ) => {
    const rootRef = useRef<HTMLElement>(null);
    const timerRef = useRef<number | undefined>(undefined);
    const [open, setOpen] = useControllableState({
      value: openProp,
      defaultValue: defaultOpen,
      onChange: onOpenChange,
    });
    const isOpen = open ?? false;
    const openRef = useRef(isOpen);
    openRef.current = isOpen;

    const clearTimer = () => {
      window.clearTimeout(timerRef.current);
    };

    useEffect(() => () => clearTimer(), []);

    return (
      <Popover
        {...props}
        ref={mergeRefs(ref, rootRef)}
        as="li"
        role="none"
        className={cn("lumen-menu__sub", className)}
        open={isOpen}
        onOpenChange={setOpen}
        onPointerEnter={(event) => {
          onPointerEnter?.(event);
          if (event.defaultPrevented) {
            return;
          }

          clearTimer();
          if (!openRef.current) {
            setOpen(true);
          }
        }}
        onPointerLeave={(event) => {
          onPointerLeave?.(event);
          if (event.defaultPrevented) {
            return;
          }

          clearTimer();
          timerRef.current = window.setTimeout(() => {
            const content = rootRef.current?.querySelector(".lumen-popover__content");

            if (content?.contains(document.activeElement)) {
              return;
            }

            if (openRef.current) {
              setOpen(false);
            }
          }, 150);
        }}
      />
    );
  },
);

MenuSub.displayName = "MenuSub";

export const MenuSubTrigger = forwardRef<HTMLButtonElement, PopoverTriggerProps>(
  ({ className, children, onKeyDown, ...props }, ref) => {
    const menu = useContext(MenuContext);
    const popover = usePopoverContextRequired("MenuSubTrigger");
    const openKey = menu?.orientation === "horizontal" ? "ArrowDown" : "ArrowRight";
    const closeKey = menu?.orientation === "horizontal" ? "ArrowUp" : "ArrowLeft";

    return (
      <PopoverTrigger
        {...props}
        ref={ref}
        hasPopup="menu"
        role="menuitem"
        tabIndex={-1}
        className={cn("lumen-menu__item", "lumen-menu__sub-trigger", className)}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented) {
            return;
          }

          if (event.key === openKey) {
            event.preventDefault();
            event.stopPropagation();
            popover.focusIntentRef.current = "first";

            if (popover.open) {
              popover.focusMenuItemsRef.current?.("first");
              return;
            }

            popover.setOpen(true);
            return;
          }

          if (event.key === closeKey && popover.open) {
            event.preventDefault();
            event.stopPropagation();
            popover.closeSelf({ restoreFocus: true });
          }
        }}
      >
        <span className="lumen-menu__label">{children}</span>
        <span className="lumen-menu__submenu-indicator" aria-hidden="true">
          {menu?.orientation === "horizontal" ? "▾" : "›"}
        </span>
      </PopoverTrigger>
    );
  },
);

MenuSubTrigger.displayName = "MenuSubTrigger";

export const MenuSubContent = forwardRef<HTMLDivElement, PopoverContentProps>(
  ({ side = "right", align = "start", className, ...props }, ref) => (
    <PopoverContent
      {...props}
      ref={ref}
      side={side}
      align={align}
      className={cn("lumen-menu__sub-content", className)}
    />
  ),
);

MenuSubContent.displayName = "MenuSubContent";
