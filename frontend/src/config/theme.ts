"use client";

import { applyTheme } from "@cloudscape-design/components/theming";

export function applyConsoleTheme() {
  applyTheme({
    theme: {
      tokens: {
        colorBackgroundButtonPrimaryDefault: "#161616",
        colorBackgroundButtonPrimaryHover: "#333333",
        colorBackgroundButtonPrimaryActive: "#000000",

        colorBorderButtonPrimaryDefault: "#161616",
        colorBorderButtonPrimaryHover: "#333333",
        colorBorderButtonPrimaryActive: "#000000",

        colorTextButtonPrimaryDefault: "#ffffff",
        colorTextButtonPrimaryHover: "#ffffff",
        colorTextButtonPrimaryActive: "#ffffff",

        colorTextLinkDefault: "#315cff",
        colorTextLinkHover: "#2348dc",
      },
    },
  });
}