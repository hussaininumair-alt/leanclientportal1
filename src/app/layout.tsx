import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Lean Workspace", template: "%s · Lean Workspace" },
  description: "Client portal and project management for Lean System.",
  robots: { index: false, follow: false }, // private application
};

export const viewport: Viewport = { themeColor: "#0b1628" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
