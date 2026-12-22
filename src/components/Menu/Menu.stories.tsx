import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../Collapsible";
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

const meta: Meta<typeof Menu> = {
  title: "Components/Menu",
  component: Menu,
  parameters: {
    docs: {
      description: {
        component:
          "Arrow keys move between items. Home and End jump to the ends. Put Menu in Popover for a menu button, or in Collapsible when the actions stay in the page flow.",
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof Menu>;

export const Default: Story = {
  args: {
    "aria-label": "Document actions",
  },
  render: (args) => (
    <Menu {...args}>
      <MenuItem>Rename</MenuItem>
      <MenuItem>Move</MenuItem>
      <MenuItem disabled>Delete</MenuItem>
    </Menu>
  ),
};

export const WithSelection: Story = {
  render: () => {
    const [bold, setBold] = useState(true);
    const [size, setSize] = useState("medium");

    return (
      <Menu aria-label="Format">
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
          <MenuRadioItem value="large">Large</MenuRadioItem>
        </MenuRadioGroup>
      </Menu>
    );
  },
};

export const MenuButton: Story = {
  render: () => (
    <Popover>
      <MenuTrigger>Actions</MenuTrigger>
      <PopoverContent>
        <Menu>
          <MenuItem>Rename</MenuItem>
          <MenuItem>Move</MenuItem>
          <MenuSeparator />
          <MenuItem>Delete</MenuItem>
        </Menu>
      </PopoverContent>
    </Popover>
  ),
};

export const Submenu: Story = {
  render: () => (
    <Popover>
      <MenuTrigger>File</MenuTrigger>
      <PopoverContent>
        <Menu>
          <MenuItem>New</MenuItem>
          <MenuSub>
            <MenuSubTrigger>Share</MenuSubTrigger>
            <MenuSubContent>
              <Menu>
                <MenuItem>Email</MenuItem>
                <MenuItem>Copy link</MenuItem>
              </Menu>
            </MenuSubContent>
          </MenuSub>
        </Menu>
      </PopoverContent>
    </Popover>
  ),
};

export const InCollapsible: Story = {
  render: () => (
    <Collapsible>
      <CollapsibleTrigger>Document actions</CollapsibleTrigger>
      <CollapsibleContent>
        <Menu aria-label="Document actions">
          <MenuItem>Rename</MenuItem>
          <MenuItem>Move</MenuItem>
        </Menu>
      </CollapsibleContent>
    </Collapsible>
  ),
};
