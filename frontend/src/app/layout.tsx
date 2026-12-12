import type { Metadata } from "next";

import "@cloudscape-design/global-styles/index.css";
import "./globals.css";

import Providers from "@/providers/Providers";

export const metadata: Metadata = {
  title: "Route 53 | AWS Console",
  description: "Simulated AWS Route 53 management console",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}