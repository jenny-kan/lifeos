import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "LifeOS — Practical guides, smart tools and a helpful community",
    template: "%s | LifeOS",
  },
  description:
    "Editor-verified step-by-step guides, smart productivity tools and community wisdom to fix, save and live better — all in one calm, trustworthy platform.",
  keywords: [
    "productivity",
    "life hacks",
    "how-to guides",
    "money saving",
    "home repair",
    "practical skills",
    "calculators",
    "community tips",
  ],
  applicationName: "LifeOS",
  authors: [{ name: "LifeOS Team" }],
  icons: {
    icon: "/logo.svg",
  },
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  openGraph: {
    title: "LifeOS — The practical operating system for everyday life",
    description:
      "Editor-verified guides, smart tools and community tips to fix, save and live better.",
    siteName: "LifeOS",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "LifeOS",
    description: "Practical guides, smart tools and a helpful community.",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafaf9" },
    { media: "(prefers-color-scheme: dark)", color: "#0c0a09" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <Toaster richColors closeButton position="bottom-right" />
        </ThemeProvider>
      </body>
    </html>
  );
}
