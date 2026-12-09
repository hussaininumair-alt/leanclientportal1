import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { GeistSans } from "geist/font/sans";
import "./globals.css";

/** Brand accent face: Instrument Serif italic, one word per headline at most. Bundled (SIL OFL). */
const instrumentSerif = localFont({
  src: "./fonts/instrument-serif-latin-400-italic.woff2",
  style: "italic",
  weight: "400",
  variable: "--font-instrument-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Lean Workspace", template: "%s · Lean Workspace" },
  description: "Client portal and project management for Lean System.",
  robots: { index: false, follow: false }, // private application
};

export const viewport: Viewport = { themeColor: "#141412" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${instrumentSerif.variable}`}>
      <body>{children}</body>
    </html>
  );
}
