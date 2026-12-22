import type { Meta, StoryObj } from "@storybook/react";
import { Popover, PopoverContent, PopoverTrigger } from "./Popover";

const meta: Meta<typeof Popover> = {
  title: "Components/Popover",
  component: Popover,
  parameters: {
    docs: {
      description: {
        component:
          "Non-modal overlay anchored to its trigger. Escape and outside pointer presses dismiss it, and focus is not trapped. Use Menu inside Popover for action menus. Use Collapsible when the content should stay in the page flow.",
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof Popover>;

export const Default: Story = {
  args: {
    defaultOpen: false,
  },
  render: (args) => (
    <Popover {...args}>
      <PopoverTrigger>Details</PopoverTrigger>
      <PopoverContent>
        <p style={{ margin: 0 }}>Last edited today by Avery.</p>
      </PopoverContent>
    </Popover>
  ),
};

export const AlignEnd: Story = {
  render: () => (
    <div style={{ display: "flex", justifyContent: "flex-end", padding: "4rem 0" }}>
      <Popover>
        <PopoverTrigger>Notifications</PopoverTrigger>
        <PopoverContent align="end" side="bottom">
          <p style={{ margin: 0 }}>No new notifications.</p>
        </PopoverContent>
      </Popover>
    </div>
  ),
};
