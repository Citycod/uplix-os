import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { GeistSans } from "geist/font/sans";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: { default: "UPLIX OS", template: "%s · UPLIX OS" },
  description: "A private space for growth across every part of life.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en" className={cn("font-sans", GeistSans.variable)}><body>{children}</body></html>;
}
