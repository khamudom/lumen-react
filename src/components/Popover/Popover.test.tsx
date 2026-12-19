import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { Dialog } from "../Dialog";
import { Popover, PopoverContent, PopoverTrigger } from "./Popover";

describe("Popover", () => {
  it("toggles content from the trigger without menu semantics", async () => {
    const user = userEvent.setup();
    render(
      <Popover>
        <PopoverTrigger>Details</PopoverTrigger>
        <PopoverContent>Last edited today</PopoverContent>
      </Popover>,
    );

    expect(screen.queryByText("Last edited today")).not.toBeInTheDocument();
    const trigger = screen.getByRole("button", { name: "Details" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).not.toHaveAttribute("aria-haspopup");

    await user.click(trigger);
    expect(screen.getByText("Last edited today")).toBeInTheDocument();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(trigger).toHaveFocus();
  });

  it("moves focus into the content when opened from the keyboard", async () => {
    const user = userEvent.setup();
    render(
      <Popover>
        <PopoverTrigger>Details</PopoverTrigger>
        <PopoverContent>Last edited today</PopoverContent>
      </Popover>,
    );

    await user.tab();
    await user.keyboard("{Enter}");
    expect(screen.getByText("Last edited today")).toHaveFocus();
  });

  it("closes on Escape and outside pointer press", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Popover>
          <PopoverTrigger>Details</PopoverTrigger>
          <PopoverContent>Last edited today</PopoverContent>
        </Popover>
        <button type="button">Outside</button>
      </>,
    );

    const trigger = screen.getByRole("button", { name: "Details" });
    await user.click(trigger);
    await user.keyboard("{Escape}");
    expect(screen.queryByText("Last edited today")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();

    await user.click(trigger);
    await user.click(screen.getByRole("button", { name: "Outside" }));
    expect(screen.queryByText("Last edited today")).not.toBeInTheDocument();
  });

  it("closes only the top overlay when a popover is open inside a dialog", async () => {
    const user = userEvent.setup();

    function Example() {
      const [open, setOpen] = useState(true);

      return (
        <Dialog open={open} onOpenChange={setOpen} heading="Invite">
          <Popover>
            <PopoverTrigger>More</PopoverTrigger>
            <PopoverContent>Popover body</PopoverContent>
          </Popover>
        </Dialog>
      );
    }

    render(<Example />);
    await user.click(screen.getByRole("button", { name: "More" }));
    expect(screen.getByText("Popover body")).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByText("Popover body")).not.toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Invite" })).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Invite" })).not.toBeInTheDocument();
  });
});
