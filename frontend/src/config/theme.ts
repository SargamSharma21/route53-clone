"use client";

import { applyTheme } from "@cloudscape-design/components/theming";

export function applyConsoleTheme() {
  applyTheme({
    theme: {
      tokens: {
        borderRadiusContainer: "0px",
        borderRadiusButton: "4px",
        borderRadiusInput: "4px",
        borderRadiusDropdown: "4px",
        borderRadiusPopover: "4px",
        borderRadiusAlert: "0px",
        colorBackgroundButtonPrimaryDefault: "#161616",
        colorBackgroundButtonPrimaryHover: "#333333",
        colorBackgroundButtonPrimaryActive: "#000000",

        colorBorderButtonPrimaryDefault: "#161616",
        colorBorderButtonPrimaryHover: "#333333",
        colorBorderButtonPrimaryActive: "#000000",

        colorTextButtonPrimaryDefault: "#ffffff",
        colorTextButtonPrimaryHover: "#ffffff",
        colorTextButtonPrimaryActive: "#ffffff",

        colorTextButtonNormalDefault: "#414141",
        colorTextButtonNormalHover: "#161616",
        colorBorderButtonNormalDefault: "#a1a1a1",
        colorBorderButtonNormalHover: "#414141",
        colorTextLinkDefault: "#315cff",
        colorTextLinkHover: "#2348dc",
      },
    },
  });
}