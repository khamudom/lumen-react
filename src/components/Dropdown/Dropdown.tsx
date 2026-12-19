import {
  forwardRef,
  useEffect,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import { Menu, MenuItem } from "../Menu";
import { Popover, PopoverContent, PopoverTrigger } from "../Popover";
import { cn } from "../../utils/cn";
import { warnDeprecated } from "../../utils/warnDeprecated";
import "./Dropdown.css";

type DropdownAlign = "start" | "end";
export type DropdownTriggerShape = "default" | "circle";

export interface DropdownProps extends Omit<HTMLAttributes<HTMLElement>, "children"> {
  /** @deprecated Use `Popover` with `Menu` instead. */
  trigger: ReactNode;
  children?: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  align?: DropdownAlign;
  /** Shape of the trigger control. Use `circle` for avatar or icon menus. @default "default" */
  triggerShape?: DropdownTriggerShape;
}

export interface DropdownItemProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children?: ReactNode;
  closeOnSelect?: boolean;
}

/**
 * @deprecated Use `Popover` and `Menu` for an action menu.
 * Use `Collapsible` when the content should stay in the page flow.
 *
 * The root is no longer a `<details>` element. `open`, `defaultOpen`,
 * `onOpenChange`, `align`, `trigger`, and `triggerShape` still work.
 *
 * @example
 * ```tsx
 * <Popover>
 *   <PopoverTrigger hasPopup="menu">Actions</PopoverTrigger>
 *   <PopoverContent align="start">
 *     <Menu aria-label="Actions">
 *       <MenuItem>Edit</MenuItem>
 *     </Menu>
 *   </PopoverContent>
 * </Popover>
 * ```
 */
export const Dropdown = forwardRef<HTMLElement, DropdownProps>(
  (
    {
      trigger,
      children,
      open,
      defaultOpen = false,
      onOpenChange,
      align = "start",
      triggerShape = "default",
      className,
      ...props
    },
    ref,
  ) => {
    useEffect(() => {
      warnDeprecated(
        "Dropdown",
        "Popover and Menu. Use Collapsible for in-flow disclosure",
      );
    }, []);

    return (
      <Popover
        {...props}
        ref={ref}
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={onOpenChange}
        className={cn("lumen-dropdown", className)}
      >
        <PopoverTrigger
          hasPopup="menu"
          className={cn(
            "lumen-dropdown__trigger",
            triggerShape !== "default" && `lumen-dropdown__trigger--${triggerShape}`,
          )}
        >
          {trigger}
        </PopoverTrigger>
        <PopoverContent
          align={align}
          className={cn("lumen-dropdown__content", `lumen-dropdown__content--${align}`)}
        >
          <Menu>{children}</Menu>
        </PopoverContent>
      </Popover>
    );
  },
);

Dropdown.displayName = "Dropdown";

/**
 * @deprecated Use `MenuItem` inside `Menu`.
 */
export const DropdownItem = forwardRef<HTMLButtonElement, DropdownItemProps>(
  ({ closeOnSelect = true, className, ...props }, ref) => {
    useEffect(() => {
      warnDeprecated("DropdownItem", "MenuItem");
    }, []);

    return (
      <MenuItem
        {...props}
        ref={ref}
        closeOnSelect={closeOnSelect}
        className={cn("lumen-dropdown__item", className)}
      />
    );
  },
);

DropdownItem.displayName = "DropdownItem";
