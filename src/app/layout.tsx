import type { Metadata } from "next";
import type { Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { GeistSans } from "geist/font/sans";
import { cn } from "@/lib/utils";
import { ServiceWorkerRegistration } from "@/components/service-worker-registration";

export const metadata: Metadata = {
  title: { default: "UPLIX OS", template: "%s · UPLIX OS" },
  description: "A private space for growth across every part of life.",
  applicationName: "UPLIX OS",
  appleWebApp: { capable: true, title: "UPLIX OS", statusBarStyle: "black-translucent" },
  icons: { icon: [{ url: "/icon-192.png", sizes: "192x192", type: "image/png" }] },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0c0f13",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en" className={cn("font-sans", GeistSans.variable)}><body>{children}<ServiceWorkerRegistration /></body></html>;
}
