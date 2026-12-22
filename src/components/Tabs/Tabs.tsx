import {
  createContext,
  forwardRef,
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import { cn } from "../../utils/cn";
import { mergeRefs } from "../../utils/mergeRefs";
import "./Tabs.css";

interface TabIndicatorRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

function getTabIndicatorRect(list: HTMLElement): TabIndicatorRect | null {
  const activeTab = list.querySelector<HTMLElement>(
    '[role="tab"][data-state="active"]',
  );
  if (!activeTab) {
    return null;
  }

  const listRect = list.getBoundingClientRect();
  const tabRect = activeTab.getBoundingClientRect();

  return {
    left: tabRect.left - listRect.left - list.clientLeft,
    top: tabRect.top - listRect.top - list.clientTop,
    width: tabRect.width,
    height: tabRect.height,
  };
}

function sameIndicatorRect(
  current: TabIndicatorRect | null,
  next: TabIndicatorRect | null,
) {
  if (current === next) {
    return true;
  }
  if (!current || !next) {
    return false;
  }

  return (
    current.left === next.left &&
    current.top === next.top &&
    current.width === next.width &&
    current.height === next.height
  );
}

interface TabsContextValue {
  value?: string;
  setValue: (value: string) => void;
}

const TabsContext = createContext<TabsContextValue | null>(null);

export interface TabsProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}

export interface TabsListProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
}

export interface TabsTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  value: string;
}

export interface TabsContentProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
  value: string;
}

export const Tabs = forwardRef<HTMLDivElement, TabsProps>(
  (
    { children, value, defaultValue, onValueChange, className, ...props },
    ref,
  ) => {
    const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
    const currentValue = value ?? uncontrolledValue;

    const contextValue = useMemo<TabsContextValue>(
      () => ({
        value: currentValue,
        setValue: (nextValue) => {
          if (value === undefined) {
            setUncontrolledValue(nextValue);
          }
          onValueChange?.(nextValue);
        },
      }),
      [currentValue, onValueChange, value],
    );

    return (
      <TabsContext.Provider value={contextValue}>
        <div ref={ref} className={cn("lumen-tabs", className)} {...props}>
          {children}
        </div>
      </TabsContext.Provider>
    );
  },
);

Tabs.displayName = "Tabs";

export const TabsList = forwardRef<HTMLDivElement, TabsListProps>(
  ({ className, children, ...props }, ref) => {
    const context = useContext(TabsContext);
    const listRef = useRef<HTMLDivElement>(null);
    const indicatorRectRef = useRef<TabIndicatorRect | null>(null);
    const [indicator, setIndicator] = useState<TabIndicatorRect | null>(null);

    useLayoutEffect(() => {
      const list = listRef.current;
      if (!list) {
        return;
      }

      const updateIndicator = () => {
        const next = getTabIndicatorRect(list);
        if (sameIndicatorRect(indicatorRectRef.current, next)) {
          return;
        }
        indicatorRectRef.current = next;
        setIndicator(next);
      };

      updateIndicator();

      const resizeObserver =
        typeof ResizeObserver === "undefined"
          ? null
          : new ResizeObserver(updateIndicator);

      const observeTabs = () => {
        if (!resizeObserver) {
          return;
        }
        resizeObserver.disconnect();
        resizeObserver.observe(list);
        list
          .querySelectorAll<HTMLElement>('[role="tab"]')
          .forEach((tab) => resizeObserver.observe(tab));
      };

      observeTabs();

      const mutationObserver = new MutationObserver((records) => {
        const tabsChanged = records.some((record) =>
          [...record.addedNodes, ...record.removedNodes].some((node) => {
            if (!(node instanceof HTMLElement)) {
              return false;
            }
            return (
              node.getAttribute("role") === "tab" ||
              node.querySelector('[role="tab"]') !== null
            );
          }),
        );
        if (!tabsChanged) {
          return;
        }
        observeTabs();
        updateIndicator();
      });
      mutationObserver.observe(list, { childList: true });

      return () => {
        resizeObserver?.disconnect();
        mutationObserver.disconnect();
      };
    }, [children, context?.value]);

    return (
      <div
        ref={mergeRefs(ref, listRef)}
        role="tablist"
        className={cn("lumen-tabs__list", className)}
        {...props}
      >
        {indicator ? (
          <span
            aria-hidden="true"
            className="lumen-tabs__indicator"
            style={{
              width: indicator.width,
              height: indicator.height,
              transform: `translate(${indicator.left}px, ${indicator.top}px)`,
            }}
          />
        ) : null}
        {children}
      </div>
    );
  },
);

TabsList.displayName = "TabsList";

export const TabsTrigger = forwardRef<HTMLButtonElement, TabsTriggerProps>(
  ({ className, value, disabled, onClick, ...props }, ref) => {
    const context = useContext(TabsContext);
    const isSelected = context?.value === value;

    return (
      <button
        ref={ref}
        type="button"
        role="tab"
        disabled={disabled}
        aria-selected={isSelected}
        data-state={isSelected ? "active" : "inactive"}
        className={cn(
          "lumen-tabs__trigger",
          isSelected && "lumen-tabs__trigger--active",
          className,
        )}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented && !disabled) {
            context?.setValue(value);
          }
        }}
        {...props}
      />
    );
  },
);

TabsTrigger.displayName = "TabsTrigger";

export const TabsContent = forwardRef<HTMLDivElement, TabsContentProps>(
  ({ className, children, value, ...props }, ref) => {
    const context = useContext(TabsContext);
    const generatedId = useId();
    const isSelected = context?.value === value;

    if (!isSelected) {
      return null;
    }

    return (
      <div
        ref={ref}
        id={generatedId}
        role="tabpanel"
        className={cn("lumen-tabs__content", className)}
        {...props}
      >
        {children}
      </div>
    );
  },
);

TabsContent.displayName = "TabsContent";
