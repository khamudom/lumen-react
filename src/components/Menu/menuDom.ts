const MENU_ITEM_SELECTOR =
  '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]';

export function getMenuItems(menu: HTMLElement) {
  return Array.from(menu.querySelectorAll<HTMLElement>(MENU_ITEM_SELECTOR)).filter(
    (item) => {
      if (item.closest('[role="menu"]') !== menu) {
        return false;
      }

      if (
        item.hasAttribute("disabled") ||
        item.getAttribute("aria-disabled") === "true"
      ) {
        return false;
      }

      return true;
    },
  );
}

export function menuItemText(item: HTMLElement) {
  const label = item.querySelector(".lumen-menu__label");
  return (label?.textContent ?? item.textContent ?? "").trim().toLowerCase();
}

export function focusMenuItem(menu: HTMLElement, target: HTMLElement | undefined) {
  if (!target) {
    return;
  }

  const items = getMenuItems(menu);

  if (!items.includes(target)) {
    return;
  }

  for (const item of items) {
    item.tabIndex = item === target ? 0 : -1;
  }

  target.focus();
}

export function itemAt(menu: HTMLElement, which: "first" | "last") {
  const items = getMenuItems(menu);

  if (items.length === 0) {
    return undefined;
  }

  return which === "first" ? items[0] : items[items.length - 1];
}

export function itemFromOffset(
  menu: HTMLElement,
  current: HTMLElement | null,
  delta: number,
  loop: boolean,
) {
  const items = getMenuItems(menu);

  if (items.length === 0) {
    return undefined;
  }

  const currentIndex = current ? items.indexOf(current) : -1;
  let nextIndex =
    (currentIndex < 0 ? (delta > 0 ? -1 : items.length) : currentIndex) + delta;

  if (nextIndex < 0 || nextIndex >= items.length) {
    if (!loop) {
      return undefined;
    }

    nextIndex = (nextIndex + items.length) % items.length;
  }

  return items[nextIndex];
}

export function syncMenuTabStop(menu: HTMLElement) {
  const items = getMenuItems(menu);

  if (items.length === 0) {
    return;
  }

  const active = items.find((item) => item === document.activeElement);
  const currentTabStop = items.find((item) => item.tabIndex === 0);
  const next = active ?? currentTabStop ?? items[0];

  for (const item of items) {
    item.tabIndex = item === next ? 0 : -1;
  }
}
