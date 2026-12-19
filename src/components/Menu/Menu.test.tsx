import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Popover, PopoverContent } from "../Popover";
import {
  Menu,
  MenuCheckboxItem,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from "./Menu";

describe("Menu", () => {
  it("renders a menu with menu items", () => {
    render(
      <Menu aria-label="Actions">
        <MenuItem>Edit</MenuItem>
        <MenuItem>Delete</MenuItem>
      </Menu>,
    );

    expect(screen.getByRole("menu", { name: "Actions" })).toBeInTheDocument();
    expect(screen.getAllByRole("menuitem")).toHaveLength(2);
  });

  it("calls item click handlers", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Menu>
        <MenuItem onClick={onClick}>Edit</MenuItem>
      </Menu>,
    );

    await user.click(screen.getByRole("menuitem", { name: "Edit" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("moves focus with arrow keys, Home, and End, skipping disabled items", async () => {
    const user = userEvent.setup();
    render(
      <Menu aria-label="Actions">
        <MenuItem>Edit</MenuItem>
        <MenuItem disabled>Delete</MenuItem>
        <MenuItem>Archive</MenuItem>
      </Menu>,
    );

    await user.tab();
    expect(screen.getByRole("menuitem", { name: "Edit" })).toHaveFocus();

    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Archive" })).toHaveFocus();

    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Edit" })).toHaveFocus();

    await user.keyboard("{End}");
    expect(screen.getByRole("menuitem", { name: "Archive" })).toHaveFocus();

    await user.keyboard("{Home}");
    expect(screen.getByRole("menuitem", { name: "Edit" })).toHaveFocus();
  });

  it("moves focus to a matching item when typing", async () => {
    const user = userEvent.setup();
    render(
      <Menu aria-label="Actions">
        <MenuItem>Edit</MenuItem>
        <MenuItem>Move</MenuItem>
        <MenuItem>Delete</MenuItem>
      </Menu>,
    );

    await user.tab();
    await user.keyboard("d");
    expect(screen.getByRole("menuitem", { name: "Delete" })).toHaveFocus();
  });

  it("toggles checkbox items without closing and selects radio items", async () => {
    const user = userEvent.setup();

    function Example() {
      const [bold, setBold] = useState(false);
      const [size, setSize] = useState("small");

      return (
        <Popover>
          <MenuTrigger>Format</MenuTrigger>
          <PopoverContent>
            <Menu>
              <MenuCheckboxItem
                checked={bold}
                onCheckedChange={(checked) => setBold(checked === true)}
              >
                Bold
              </MenuCheckboxItem>
              <MenuSeparator />
              <MenuRadioGroup label="Size" value={size} onValueChange={setSize}>
                <MenuRadioItem value="small">Small</MenuRadioItem>
                <MenuRadioItem value="medium">Medium</MenuRadioItem>
              </MenuRadioGroup>
            </Menu>
          </PopoverContent>
        </Popover>
      );
    }

    render(<Example />);
    await user.click(screen.getByRole("button", { name: "Format" }));

    const bold = screen.getByRole("menuitemcheckbox", { name: "Bold" });
    await user.click(bold);
    expect(bold).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("menu")).toBeInTheDocument();

    await user.click(screen.getByRole("menuitemradio", { name: "Medium" }));
    expect(screen.getByRole("menuitemradio", { name: "Medium" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(screen.getByRole("menuitemradio", { name: "Small" })).toHaveAttribute(
      "aria-checked",
      "false",
    );
  });

  it("opens from the menu button and closes on Escape, selection, and Tab", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();

    render(
      <>
        <Popover>
          <MenuTrigger>Actions</MenuTrigger>
          <PopoverContent>
            <Menu>
              <MenuItem onClick={onSelect}>Edit</MenuItem>
              <MenuItem>Delete</MenuItem>
            </Menu>
          </PopoverContent>
        </Popover>
        <button type="button">After</button>
      </>,
    );

    const trigger = screen.getByRole("button", { name: "Actions" });
    await user.tab();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Edit" })).toHaveFocus();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();

    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("menuitem", { name: "Delete" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();

    await user.click(trigger);
    await user.keyboard("{Tab}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("opens a submenu with ArrowRight and closes it with ArrowLeft", async () => {
    const user = userEvent.setup();
    render(
      <Popover>
        <MenuTrigger>Actions</MenuTrigger>
        <PopoverContent>
          <Menu aria-label="Actions">
            <MenuItem>Edit</MenuItem>
            <MenuSub>
              <MenuSubTrigger>Share</MenuSubTrigger>
              <MenuSubContent>
                <Menu aria-label="Share">
                  <MenuItem>Email</MenuItem>
                  <MenuItem>Copy link</MenuItem>
                </Menu>
              </MenuSubContent>
            </MenuSub>
          </Menu>
        </PopoverContent>
      </Popover>,
    );

    await user.tab();
    await user.keyboard("{ArrowDown}");
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Share" })).toHaveFocus();

    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("menuitem", { name: "Email" })).toHaveFocus();
    expect(screen.getByRole("menu", { name: "Actions" })).toBeInTheDocument();

    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("menuitem", { name: "Share" })).toHaveFocus();
    expect(screen.queryByRole("menu", { name: "Share" })).not.toBeInTheDocument();
    expect(screen.getByRole("menu", { name: "Actions" })).toBeInTheDocument();
  });
});
